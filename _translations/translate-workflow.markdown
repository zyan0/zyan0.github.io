---
alternate: "/posts/2025/01/01/translate-workflow.html"
lang: "zh-CN"
topic: "技术"
plate: tape
deck: "用 Whisper 转写日语音频，生成 SRT，让 GPT-4 翻译，再用 FFmpeg 把字幕封装进视频。"
layout: post
title: "从日语音频到中文字幕"
date:   2024-12-31 17:56:54 -0800
categories: posts
permalink: "/zh/posts/2025/01/01/translate-workflow.html"
---

这篇文章用日语音频和中文字幕演示，一段录音怎样变成一条能在播放器里开关的字幕轨。略改几处代码，也可以换成**其他语言的音频**，生成**指定语言的字幕**。
文中的脚本都用 Python 写，由 ChatGPT o1 生成。
（其实文章本身也是 ChatGPT o1 和 4o 一起写的。）

1. **转写音频**。用 [OpenAI 的 Whisper API](https://platform.openai.com/docs/guides/speech-to-text) 把声音转成带时间戳的文字。
2. **生成 SRT**。按时间顺序把每段文字写进同一个字幕文件。
3. **把日语字幕译成中文**。让 GPT-4 先了解上下文，再分批翻译。
4. **把字幕封装进视频**。用 `ffmpeg` 给视频加一条字幕轨。

最后再检查各批字幕有没有漏译。

<h2 id="prerequisites">准备工作</h2>

- **Python 3.9+**
- 用 **pip** 安装以下依赖
  - `openai>=1.0.0`
  - `pydub`
  - `tqdm`
  - `python-srt`
- 在 [OpenAI 平台](https://platform.openai.com/signup/) 注册并获取 **API 密钥**，然后设置环境变量。
  ```bash
  export OPENAI_API_KEY="..."
  ```

---

<h1 id="1-transcribing-audio-with-transcribe_audiopy">1. 用 <code>transcribe_audio.py</code> 转写音频</h1>

整段**音频**可能超过原文写作时 Whisper API 的 25 MB 上传限制。先**切成小段**，比如每段十分钟，再逐段调用 `openai.Audio.transcribe`。

把下面的代码保存为 **`transcribe_audio.py`**。

```python
#!/usr/bin/env python3

import argparse
import os
import json
from pydub import AudioSegment
import openai
from tqdm import tqdm

def split_audio(input_file: str, chunk_length_minutes: float) -> list[str]:
    """
    Splits the input audio file into multiple chunks of `chunk_length_minutes`.
    Saves each chunk as a separate .mp3 file in the same directory as the input.
    Returns a list of chunk file paths.
    """
    audio = AudioSegment.from_file(input_file)
    chunk_length_ms = int(chunk_length_minutes * 60 * 1000)

    base_name = os.path.splitext(os.path.basename(input_file))[0]
    directory = os.path.dirname(os.path.abspath(input_file))

    chunks = []
    start = 0
    end = len(audio)
    chunk_count = 0

    while start < end:
        chunk_count += 1
        chunk_audio = audio[start:start + chunk_length_ms]
        chunk_path = os.path.join(directory, f"{base_name}_chunk_{chunk_count}.mp3")
        chunk_audio.export(chunk_path, format="mp3")
        chunks.append(chunk_path)
        start += chunk_length_ms

    return chunks

def transcribe_file(file_path: str, model: str = "whisper-1", language: str = "ja"):
    """
    Transcribes a single audio file using OpenAI Whisper API (up to 25 MB).
    Returns the verbose_json response as a Python dict.
    """
    if not openai.api_key:
        raise ValueError("No OPENAI_API_KEY found in environment variables.")

    with open(file_path, "rb") as audio_file:
        response = openai.Audio.transcribe(
            file=audio_file,
            model=model,
            language=language,
            response_format="verbose_json",
            timestamp_granularity="segment"
        )
    return response

def main():
    parser = argparse.ArgumentParser(
        description="Split a large audio file into smaller chunks, then transcribe each chunk with OpenAI Whisper."
    )
    parser.add_argument("--input", required=True, help="Path to the input audio file (e.g., .mp3, .m4a, .wav).")
    parser.add_argument("--chunk_minutes", type=float, default=10.0,
                        help="Length (in minutes) of each chunk. Default: 10 minutes.")
    parser.add_argument("--model", default="whisper-1", help="OpenAI Whisper model to use (default: whisper-1).")
    parser.add_argument("--language", default="ja", help="Language in ISO-639-1 code (e.g., 'ja' for Japanese).")
    parser.add_argument("--output_json", default="transcript.json",
                        help="Path to save the combined transcription JSON.")
    args = parser.parse_args()

    openai.api_key = os.environ.get("OPENAI_API_KEY")
    if not openai.api_key:
        raise ValueError("No OPENAI_API_KEY found in environment variables.")

    # 1) Split the audio
    print(f"Splitting '{args.input}' into chunks of {args.chunk_minutes} minute(s)...")
    chunk_paths = split_audio(args.input, args.chunk_minutes)
    print(f"Created {len(chunk_paths)} chunk file(s).")

    # 2) Transcribe each chunk
    combined_results = []
    for chunk_path in tqdm(chunk_paths, desc="Transcribing chunks"):
        try:
            result = transcribe_file(chunk_path, model=args.model, language=args.language)
            combined_results.append({
                "chunk_file": chunk_path,
                "transcription": result
            })
        except openai.error.OpenAIError as e:
            print(f"[ERROR] Failed to transcribe {chunk_path}: {e}")

    # 3) Save the combined results to JSON
    with open(args.output_json, "w", encoding="utf-8") as f:
        json.dump(combined_results, f, ensure_ascii=False, indent=2)
    print(f"\nDone! Combined transcription saved to {args.output_json}")

if __name__ == "__main__":
    main()
```

---

<h1 id="2-generating-srt-with-generate_srtpy">2. 用 <code>generate_srt.py</code> 生成字幕文件</h1>

上一步的 **JSON 转写文件**可能包含好几段录音的结果，每段各有一个 `transcription` 对象。切开的音频都从零开始计时。要合成**一份 SRT**，得给每条字幕加上这段音频在原文件里的起始时间，再按先后顺序写入。

```python
#!/usr/bin/env python3

import srt
from datetime import timedelta
import json
import argparse
import os

def segments_to_srt(segments, out_path="output_subtitles.srt"):
    """
    segments = [
      {"start": 1.23, "end": 5.67, "text": "some line"},
      {"start": 5.67, "end": 10.00, "text": "next line"},
      ...
    ]
    Writes them to an SRT file at out_path.
    """
    subtitles = []
    for i, seg in enumerate(segments, start=1):
        start_td = timedelta(seconds=seg["start"])
        end_td = timedelta(seconds=seg["end"])
        subtitles.append(
            srt.Subtitle(index=i, start=start_td, end=end_td, content=seg["text"])
        )

    srt_text = srt.compose(subtitles)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(srt_text)
    print(f"SRT saved to {out_path}")

def load_transcript_json(json_path):
    """
    Loads the JSON file from transcribe_audio.py.
    Returns a merged list of segments.
    """
    with open(json_path, "r", encoding="utf-8") as f:
        chunked_data = json.load(f)

    final_segments = []
    for chunk_info in chunked_data:
        trans_segments = chunk_info["transcription"]["segments"]
        final_segments.extend(trans_segments)

    final_segments.sort(key=lambda s: s["start"])
    return final_segments

def main():
    parser = argparse.ArgumentParser(
        description="Generate a single SRT from the JSON output of chunked Whisper transcriptions."
    )
    parser.add_argument("--input_json", required=True, help="Path to the combined transcript JSON")
    parser.add_argument("--output_srt", default="output_subtitles.srt", help="Path for the generated SRT")
    args = parser.parse_args()

    # Load & merge segments
    segments = load_transcript_json(args.input_json)

    # Convert segments to a single SRT
    segments_to_srt(segments, out_path=args.output_srt)

if __name__ == "__main__":
    main()
```

---

<h1 id="3-translating-japanese-srt-to-chinese-with-translate_srt_jp_to_cnpy">3. 用 <code>translate_srt_jp_to_cn.py</code> 把日语字幕译成中文</h1>

现在可以分批翻译 SRT 了。下面的脚本把字幕切成适合 GPT-4 处理的小块。要让相隔几分钟的两句对白译得前后一致，还有几件事要做。

* **异步生成摘要**。先概括整份字幕，给各批翻译提供共同的上下文。
* **分批翻译**。把较短的字幕块并发交给 GPT-4 处理。
* **人工校对**。你可以阅读并修改自动生成的摘要，纠正对情节或语境的误解。
* **保留双语**。输出文件同时保留原文和译文，方便逐条对照。

```python
#!/usr/bin/env python3

import asyncio
import openai
import argparse
import os
from tqdm import tqdm

###############################################################################
#                              ASYNC SUMMARIZATION
###############################################################################

async def async_summarize_srt(srt_text: str) -> str:
    """
    Asynchronously summarizes the given SRT text using GPT-4o-2024-11-20.
    Return the summarized text as a string.
    """
    response = openai.chat.completions.create(
        model="gpt-4o-2024-11-20",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a helpful assistant that summarizes a movie or show's subtitle text "
                    "into a concise description of the overall context, plot, and key topics."
                ),
            },
            {
                "role": "user",
                "content": (
                    "Please summarize the following subtitle text. Include essential plot points, "
                    "characters, and overall style or tone. Keep it concise:\n\n"
                    f"{srt_text}"
                ),
            },
        ],
        temperature=0.5,
    )
    return response.choices[0].message.content.strip()


async def async_summarize_two_parts(srt_full_text: str) -> str:
    """
    Split the SRT text into two halves, do a two-step summarization:
      1) Summarize Part 1 -> summary1
      2) Combine (summary1 + Part 2) -> final_summary
    """
    # Naive split by character length
    half = len(srt_full_text) // 2
    part1 = srt_full_text[:half]
    part2 = srt_full_text[half:]

    # 1) Summarize first half
    print("Summarizing Part 1 (first half of text)...")
    summary1 = await async_summarize_srt(part1)
    print("--- Summary of Part 1 ---")
    print(summary1)
    print("-------------------------\n")

    # 2) Summarize (summary1 + Part 2)
    print("Summarizing (Summary1 + Part 2) to get the final summary...")
    combined_text = summary1 + "\n\n" + part2
    final_summary = await async_summarize_srt(combined_text)
    return final_summary


###############################################################################
#                           ASYNC TRANSLATION UTILS
###############################################################################

async def async_translate_batch(
    block_texts: list[str],
    summary_context: str
) -> list[str]:
    """
    Asynchronously translates a batch of Japanese subtitle blocks into Chinese
    using GPT-4o-2024-11-20, with summary_context as background knowledge.

    Returns a list of translations, one for each text in block_texts.
    """
    delimiter = "|||"
    joined_text = f"\n{delimiter}\n".join(block_texts)

    user_prompt = (
        "You have the following background/context for the entire show:\n\n"
        f"{summary_context}\n\n"
        "Now, translate the following Japanese subtitle blocks into Chinese. "
        f"Each block is separated by the delimiter '{delimiter}'. "
        "Output them in the same order, separated by that same delimiter, and do not add extra commentary.\n\n"
        f"{joined_text}"
    )

    response = openai.chat.completions.create(
        model="gpt-4o-2024-11-20",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a helpful assistant that accurately translates "
                    "Japanese text into Chinese, considering the background context. "
                    "Preserve meaning, style, and tone."
                ),
            },
            {
                "role": "user",
                "content": user_prompt,
            },
        ],
        temperature=0.2,
    )

    full_translation = response.choices[0].message.content.strip()
    translated_blocks = [t.strip() for t in full_translation.split(delimiter)]
    return translated_blocks


async def async_process_chunk(
    chunk_index: int,
    block_indices: list[int],
    block_texts: list[str],
    summary_context: str,
    results_container: dict[int, str],
) -> None:
    """
    Translates the batch of `block_texts` (all from a single chunk) asynchronously.
    Stores each translation in `results_container[index] = translation_text`.
    """
    translations = await async_translate_batch(block_texts, summary_context)
    for i, trans in zip(block_indices, translations):
        results_container[i] = trans


###############################################################################
#                         MAIN TRANSLATION LOGIC
###############################################################################

async def process_srt_with_summary_and_async(
    input_file: str,
    output_file: str,
    chunk_size: int = 5,
    sample_interval: int = 10
):
    """
    1. Two-step Summarize the entire SRT text for context (async).
    2. Prompt user to confirm or edit that final summary.
    3. Translate SRT blocks in chunks (in parallel) using async, with the final summary as context.
    4. Save bilingual SRT.
    """

    # ------------------- Read entire SRT and parse blocks ---------------------
    with open(input_file, "r", encoding="utf-8") as f:
        lines = f.read().splitlines()
    srt_full_text = "\n".join(lines)

    blocks = []
    current_block = []
    for line in lines:
        if line.strip() == "":
            if current_block:
                blocks.append(current_block)
                current_block = []
        else:
            current_block.append(line)
    if current_block:
        blocks.append(current_block)

    # ------------------- Two-part Summarization (Async) -----------------------
    print("Performing two-part summarization of the entire SRT for context...")
    final_summary = await async_summarize_two_parts(srt_full_text)
    print("\n------ PROPOSED FINAL SUMMARY ------")
    print(final_summary)
    print("------ END SUMMARY ------\n")

    # Prompt user for confirmation or edits
    confirm = input("Do you want to use this final summary as is? (y/n) ")
    if confirm.lower().strip() != "y":
        print("Please type in the corrected/edited summary (or press Enter to keep it as is):")
        user_edited = input("> ").strip()
        if user_edited:
            final_summary = user_edited

    # ------------------- Prepare block placeholders & gather JP text ----------
    new_srt_blocks = []
    block_texts_jp = []
    for block in blocks:
        if len(block) < 3:
            # Malformed or no text
            new_srt_blocks.append(block)
            block_texts_jp.append("")
            continue

        index_line = block[0]
        time_line = block[1]
        subtitle_text_lines = block[2:]
        subtitle_jp = "\n".join(subtitle_text_lines)

        new_srt_blocks.append([index_line, time_line, subtitle_jp, None])
        block_texts_jp.append(subtitle_jp)

    print("\nTranslating with background context...\n")
    total_blocks = len(block_texts_jp)
    print(f"Total blocks to translate: {total_blocks}")

    # ------------------- Build async tasks for chunk parallelization ----------
    tasks = []
    results_container = {}  # {block_index: "translated text"}

    block_ranges = range(0, total_blocks, chunk_size)
    for start in block_ranges:
        end = start + chunk_size
        chunk = block_texts_jp[start:end]

        # Indices of non-empty blocks in this chunk
        chunk_indices = [i for i, txt in enumerate(chunk, start=start) if txt.strip() != ""]
        actual_texts = [block_texts_jp[i] for i in chunk_indices]

        if not actual_texts:
            continue

        # Create an async task for each chunk
        task = asyncio.create_task(
            async_process_chunk(
                chunk_index=start // chunk_size,
                block_indices=chunk_indices,
                block_texts=actual_texts,
                summary_context=final_summary,
                results_container=results_container
            )
        )
        tasks.append(task)

    # Run all chunk translations concurrently, with a progress bar
    for f in tqdm(asyncio.as_completed(tasks), total=len(tasks), desc="Translating chunks"):
        await f

    # Show sample translations (by chunk) for user to see progress
    chunk_count = (total_blocks + chunk_size - 1) // chunk_size
    for c in range(chunk_count):
        if (c+1) % sample_interval == 0:
            start = c * chunk_size
            end = start + chunk_size
            chunk_indices = [i for i in range(start, min(end, total_blocks)) if block_texts_jp[i].strip() != ""]
            if not chunk_indices:
                continue
            sample_ix = chunk_indices[-1]
            if sample_ix in results_container:
                jp_text = block_texts_jp[sample_ix]
                cn_text = results_container[sample_ix]
                print("\n--- Translation Sample ---")
                print(f"Block {sample_ix+1} Japanese:\n{jp_text}")
                print(f"Block {sample_ix+1} Chinese:\n{cn_text}")
                print("--- End Sample ---\n")

    # ------------------- Write out bilingual SRT ------------------------------
    with open(output_file, "w", encoding="utf-8") as out:
        for i, block in enumerate(new_srt_blocks):
            if len(block) == 4:
                jp_text = block[2]
                cn_text = results_container.get(i)
                if cn_text:
                    out.write(block[0] + "\n")  # index
                    out.write(block[1] + "\n")  # time
                    # out.write(jp_text + "\n")  # original JP
                    out.write(cn_text + "\n")  # translated CN
                    out.write("\n")
                else:
                    for line in block[:3]:
                        out.write(line + "\n")
                    out.write("\n")
            else:
                for line in block:
                    out.write(line + "\n")
                out.write("\n")

    print(f"\nTranslation complete. Output saved to '{output_file}'.")


###############################################################################
#                                  ENTRY POINT
###############################################################################

def main():
    parser = argparse.ArgumentParser(
        description=(
            "Translate an SRT file from Japanese to Chinese using GPT-4o-2024-11-20 with:\n"
            "1) Two-part summarization for context.\n"
            "2) Async parallel chunked translation.\n"
            "3) Bilingual output.\n"
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--input", required=True, help="Path to the input Japanese SRT file")
    parser.add_argument("--output", required=True, help="Path to save the output bilingual SRT file")
    parser.add_argument("--chunk_size", type=int, default=5, help="Number of blocks to translate per chunk")
    parser.add_argument("--sample_interval", type=int, default=10, help="Print a sample translation every N chunks")

    args = parser.parse_args()

    openai.api_key = os.environ.get("OPENAI_API_KEY")
    if not openai.api_key:
        raise ValueError("No OPENAI_API_KEY found in environment variables.")

    asyncio.run(
        process_srt_with_summary_and_async(
            input_file=args.input,
            output_file=args.output,
            chunk_size=args.chunk_size,
            sample_interval=args.sample_interval,
        )
    )

if __name__ == "__main__":
    main()
```

---

<h2 id="4-combine-srt-into-video">4. 把 SRT 封装进视频</h2>

用 `ffmpeg` 把字幕文件加进 MP4。下面的命令会保留原来的音轨和画面。

```
ffmpeg \
  -i input_video.mp4 \
  -i "big_subtitles_cn.srt" \
  -map 0:v -map 0:a -map 1:0 \
  -c copy -c:s mov_text \
  -metadata:s:s:0 language=zho \
  -disposition:s:0 default \
  output_video.mp4
```

<h3 id="explanation-of-parameters">命令里的参数</h3>
- **`-i input_video.mp4`** 指定输入视频。
- **`-i "big_subtitles_cn.srt"`** 指定输入字幕。
- **`-map 0:v -map 0:a -map 1:0`** 选取第一个文件的视频和音频，以及第二个文件的第一条流，也就是字幕。
- **`-c copy`** 直接复制视频和音频，省去重新编码。
- **`-c:s mov_text`** 将字幕编码为 MP4 支持的 `mov_text`。
- **`-metadata:s:s:0 language=zho`** 把第一条字幕轨的语言标为中文（`zho`）。
- **`-disposition:s:0 default`** 将这条字幕轨设为默认。

<h3 id="tips">两点提醒</h3>
- 检查 SRT 的格式，尤其要看视频末尾的字幕是否还和声音同步。
- 如果碰到字幕编码不受支持的情况，可以试着改用 ASS 等字幕格式，或换用 MKV 等封装格式。

<h3 id="output">输出文件</h3>
新生成的 `output_video.mp4` 带有字幕轨，多数播放器都能直接播放。

---

<h2 id="putting-it-all-together">把各步串起来</h2>

三个脚本都存好以后，可以按下面的顺序执行。

```bash
python transcribe_audio.py \
  --input input_video.mp4 \
  --chunk_minutes 10 \
  --model whisper-1 \
  --language ja \
  --output_json transcript.json

python generate_srt.py \
  --input_json transcript.json \
  --output_srt output_subtitles.srt

python translate_srt_jp_to_cn.py \
  --input_srt output_subtitles.srt \
  --output_srt big_subtitles_cn.srt

ffmpeg \
  -i input_video.mp4 \
  -i "big_subtitles_cn.srt" \
  -map 0:v -map 0:a -map 1:0 \
  -c copy -c:s mov_text \
  -metadata:s:s:0 language=zho \
  -disposition:s:0 default \
  output_video.mp4
```


---

<h1 id="conclusion">小结</h1>

用 **OpenAI Whisper** 把日语语音转成文字，再用 **GPT-4o** 结合上下文翻译，就能给日语视频配上中文字幕。遇到长录音，先切小段，再把时间戳对齐。翻译时保留整段内容的摘要，前后的对白也更容易接得上。

可以按自己的需要改动这些脚本，处理其他日语内容。
