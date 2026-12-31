# Publishing in Chinese and English

Keep each original in `_posts/` at its existing URL. Put the translation in `_translations/` with an explicit `permalink`. Set `lang` to `zh-CN` or `en`, give both files the same date and set each file’s `alternate` to the other’s public path. Keep section IDs stable so a reader can change language halfway through a piece.

The archives, home pages, search indexes and language feeds use `_includes/edition.html` to join the collections and select a language. The original `/feed.xml` still includes only posts. To change shared labels, see `_data/ui.yml`. Keep source transcriptions in the original script alongside translated explanations.

Run from the repository root with the GitHub Pages bundle installed.

```sh
JEKYLL_ENV=production bundle exec jekyll build
bundle exec ruby _checks/editions.rb
```
