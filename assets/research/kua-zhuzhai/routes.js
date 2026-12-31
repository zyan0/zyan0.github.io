// The transcript list is the source of both plot columns and the non-scripted view.
(() => {
  const root = document.querySelector('.kua-routes');
  if (!root) return;
  const explorer = root.querySelector('[data-explorer]');
  const details = root.querySelector('.route-sources');
  const pairs = Array.from(root.querySelectorAll('[data-pair]'));
  const menus = Array.from(root.querySelectorAll('select'));
  const lanes = Array.from(root.querySelectorAll('ol'));
  const plot = root.querySelector('svg');
  const readout = root.querySelector('.route-readout');
  const records = new Map(Array.from(details.querySelectorAll('[data-beats]'), section => [
    section.id.slice(6), {
      name: section.querySelector('b').textContent,
      link: section.querySelector('a'),
      beats: JSON.parse(section.dataset.beats),
      cues: JSON.parse(section.dataset.cues || '{}'),
      note: section.querySelector('span').textContent
    }
  ]));
  const english = document.documentElement.lang.startsWith('en');
  const labels = JSON.parse(root.dataset.labels || '{}');
  const labelFor = beat => labels[beat] || beat;
  const insights = english ? {
    'fang long': 'Follow the five green lines. Ma Sanli does turns three to seven of Chang Baofang’s act, in order. Both get to a penalty. Then one heads for Flower-Fruit Mountain, the other into the Wangs’ home.',
    'kun tong': 'Sleeping Dragon Ridge crosses Grand View Garden. After the oath Chang gets the house wrong again. Tong is already describing Father’s study. Both end up burying Father.',
    'tong long': 'What’s smaller than your privy? Tong says Grand View Garden. Ma says the garden of the Lady of West Lake. Both have it seating more than a hundred people.',
    'jing long': 'Ma Jingbo makes four wrong turns, then swears an oath about a balloon. Ma Sanli adds the Lady of West Lake and an argument over a fine. Both go inside and wind up moving a clock shop.',
    'bookKua long': 'In print the nickname Wang Half-the-Street takes us straight to the gate. The recording takes a detour from about 09:55 to 17:44. Nearly eight minutes between two lines.',
    'bookAn bookKua': 'Same book, two routes. From Lord Guan’s temple to Flower-Fruit Mountain, or from Wang Half-the-Street to the clock shop. No overlap among these selections.',
    'jing jingLive': 'Same partners. In print, “get in a car” leads straight to the house. On tape, he has to be hit by a toy car and then by a truck.'
  } : {
    'fang long': '顺着五条青线看。常宝方从第三番到第七番，马三立全说了，次序也一样。再往下，同样说到罚，一边去了花果山，一边进了王家。',
    'kun tong': '卧龙岗这条线穿过了大观园。常宝堃赌完咒还要夸错，佟有为已经说到爸爸的书房。再往下，两边都把爸爸埋了。',
    'tong long': '哪儿还不如您家茅房大？佟有为说大观园，马三立说《西湖主》里的园子。两边连能容下一百多人的玩笑都一样。',
    'jing long': '马敬伯夸错四回，接撞气球。马三立多了西湖主，后来又争着受罚。两人进了大门，最后却都在给钟表铺搬家。',
    'bookKua long': '选本转录里刚解释完“王半街”就到大门。录音却从约 09:55 绕到 17:44。两句之间，隔了将近八分钟。',
    'bookAn bookKua': '同一部选集，两篇各走各的。一篇从关帝庙到花果山，一篇从王半街到钟表铺。图里选的这些情节，没有一处重合。',
    'jing jingLive': '同一对搭档。书里刚把撞车换成坐车，就开始夸宅子。录音还要撞小孩玩的汽车，接着又换了卡车。'
  };
  const tips = english ? {
    '说罚': 'Chang offers dinner if he gets it wrong again. Ma has already got it wrong and offers to pay a fine.',
    '比茅房': 'This is the privy compared to a garden or palace. The privy in the west side court comes later.',
    '撞气球': 'An oath. The balloon becomes a car. Some get into the car. Others get their partner involved.',
    '进宅子': 'At last, the partner’s home. The gateway, second gate, yard and furnishings count as one step here.',
    '王半街': 'Father’s houses take up half the street. See how many famous places can fit between his nickname and the gate.',
    '西湖主': 'The garden in Strange Tales. Wang recognizes another wrong turn when Ma gets to the swing.',
    '吕蒙正夸官': 'Include the temple and bathhouse and we have eight turns. Flower-Fruit Mountain is the ending.',
    '关帝庙': 'Chang Baokun calls it the Lord’s temple. The couplet identifies Guan Yu.'
  } : {
    '说罚': '常宝方怕下一回说错，拿请客打赌。马三立说错在先，要掏钱赔罪。只比两处怎样拿罚开玩笑。',
    '比茅房': '这里只记拿名园或宫殿跟茅房比大小。进宅后数东、西跨院的茅房另算。',
    '撞气球': '先赌咒，再把气球换成汽车。有人改口说坐车，有人又把捧哏的也拉上了。',
    '进宅子': '从这里开始正经夸搭档的宅子。图里把大门、二门、院子和屋里的陈设合成一步。',
    '王半街': '房子占了半条街，爸爸才有了这个外号。留意它和大门之间还能塞进几番。',
    '西湖主': '这里指《聊斋》里的园子。马三立说到秋千，就让王凤山知道又认错了。',
    '吕蒙正夸官': '把前面的关帝庙、澡堂子一并数进来，到这里正好八番。花果山另作结尾。',
    '关帝庙': '常宝堃说的是老爷庙。门上的对联点出了关羽。'
  };
  const group = beat => ['铜雀台','阿房宫','卧龙岗','西湖主','大观园'].includes(beat) ? 'scene' :
    ['说罚','比茅房','撞气球','玩具车','卡车'].includes(beat) ? 'joke' : 'frame';
  function describe(title, message) {
    const headline = document.createElement('b');
    headline.textContent = title;
    readout.replaceChildren(headline, document.createTextNode(message));
  }
  function render() {
    const ids = menus.map(menu => menu.value);
    const sides = ids.map(id => records.get(id));
    const height = Math.max(...sides.map(s => s.beats.length));
    pairs.forEach(button => button.setAttribute('aria-pressed', String(ids.join(' ') === button.dataset.pair)));
    plot.replaceChildren();
    const shared = sides[0].beats.filter(b => sides[1].beats.includes(b));
    const nodes = [];
    let selected;
    function explain(beat) {
      selected = selected === beat ? null : beat;
      nodes.forEach(el => {
        const active = el.dataset.beat === selected;
        if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(active));
        el.classList.toggle('dim', !!selected && !active);
        if (active && el.parentNode === plot) plot.append(el);
      });
      if (!selected) {
        const reading = insights[ids.join(' ')] || insights[ids.slice().reverse().join(' ')];
        const five = ids.includes('fang') && ids.includes('long');
        const title = english
          ? five ? 'Five shared turns, two penalties' : shared.length ? shared.length + (shared.length === 1 ? ' match' : ' matches') : 'No overlap in these selections'
          : five ? '五番相同，罚法不同' : shared.length ? '有 ' + shared.length + ' 处相照应' : '选出的情节没有重合';
        describe(title, reading || sides.map(s => s.name + (english ? '. ' : '，') + s.note).join(' '));
        return;
      }
      const neighbors = sides.map((s,i) => {
        const n = s.beats.indexOf(beat);
        if (english) {
          const column = i ? 'Right' : 'Left';
          if (n < 0) return column + ' skips this. ';
          return column + (s.beats[n+1] ? ' goes on to “' + labelFor(s.beats[n+1]) + '.” ' : ' ends here. ');
        }
        return (i ? '右栏' : '左栏') + (n < 0 ? '没有这一处。' : s.beats[n+1] ? '接“' + s.beats[n+1] + '”。' : '到此收尾。');
      });
      describe(labelFor(beat), neighbors.join('') + (tips[beat] || ''));
      for (const side of sides) {
        const seconds = side.cues[beat];
        if (seconds === undefined) continue;
        const audio = document.createElement('a');
        const target = new URL(side.link.href);
        target.searchParams.set('t', seconds);
        audio.href = target.href;
        const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
        const who = english ? 'Hear ' + side.link.textContent.split(' and ')[0] : '听' + side.link.textContent.split('、')[0];
        audio.textContent = who + '　' + time + ' ↗';
        readout.append(audio);
      }
    }
    sides.forEach((side,i) => {
      const menu = menus[i];
      const label = menu.nextElementSibling;
      const [speaker, piece] = side.name.split(english ? ' · ' : '《');
      const small = document.createElement('small');
      small.textContent = english ? piece : '《' + piece;
      label.replaceChildren(document.createTextNode(speaker), small);
      const link = menu.parentElement.nextElementSibling;
      link.href = side.link.href;
      link.textContent = side.link.textContent + ' ↗';
      const lane = lanes[i];
      lane.setAttribute('aria-label', english ? 'Order in ' + side.name : side.name + '次序');
      lane.replaceChildren();
      lane.style.gridTemplateRows = 'repeat(' + height + ', 1fr)';
      side.beats.forEach((beat,index) => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = group(beat) + (shared.includes(beat) ? ' shared' : '');
        button.dataset.beat = beat;
        button.textContent = labelFor(beat);
        button.addEventListener('click', () => explain(beat));
        li.append(button);
        lane.append(li);
        nodes.push(button);
      });
    });
    plot.setAttribute('viewBox', '0 0 100 ' + height * 40);
    shared.forEach(beat => {
      const [a,b] = sides.map(s => s.beats.indexOf(beat) * 40 + 20);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M0 ' + a + ' C43 ' + a + ' 57 ' + b + ' 100 ' + b);
      path.setAttribute('class', group(beat));
      path.dataset.beat = beat;
      plot.append(path);
      nodes.push(path);
    });
    explain(null);
    menus.forEach((menu,i) => { menu.dataset.current = ids[i]; });
  }
  function choose(button) {
    const ids = button.dataset.pair.split(' ');
    menus.forEach((menu,i) => { menu.value = ids[i]; });
    render();
  }
  pairs.forEach(button => button.addEventListener('click', () => choose(button)));
  menus.forEach((menu,i) => menu.addEventListener('change', () => {
    if (menu.value === menus[1-i].value) menus[1-i].value = menu.dataset.current;
    render();
  }));
  choose(pairs[0]);
  details.open = false;
  explorer.hidden = false;
  root.querySelector('[data-hint]').hidden = false;
})();
