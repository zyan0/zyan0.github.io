(() => {
  const $ = id => document.getElementById(id);
  // Eye, point of interest, vertical field of view, minimum horizontal field, annotations.
  const stops = [
    ['全景','跟着贯口走一趟','宅子在路北。沿着正中的大路，从影壁走到正房。点「二门」，再点「回头」，对读两面的题字。',
      [28,41,57],[0,0,11.5],43,56,[['正房',0,6,-12],['二门',2.28,5,9],['大门',-2.25,5.1,18],['八字影壁',0,3,27]]],
    ['影壁','先站在大门里，往街对过儿看','“八字”说的是形状。影壁两头向门口拢，正中一段平直。转过身来，街这边才是大门。',
      [0,2.9,20.2],[0,1.38,26.65],61,115,[['八字影壁',0,3.3,27]]],
    ['大门','四棵门槐，两条懒凳','门外有上马石、下马石和拴马桩。顺着两盏电灯往下看，门洞里留着两条长凳。',
      [1.38,2.58,26.3],[0,2.58,19.54],58,96,[['懒凳',-2.09,.78,19.28],['拴马桩',5.89,1.7,21.39]]],
    ['二门','二门正面，斋庄中正','四扇绿屏风，洒着金星。斗方从右往左读。《小八义》写作“齐庄中正”，第一字也读 zhāi。',
      [.55,1.84,14.14],[0,1.92,9.17],48,67,[]],
    ['回头','走到屏风背后，严肃整齐','从右往左念。《大八义》里，李翠看见这四个字，次序是“整齐严肃”。更要紧的是，伙计还没推门。',
      [-.44,1.9,3.78],[0,1.91,8.94],48,67,[]],
    ['内院','方砖墁地，花木成双','正北五间上房，东西两边各有厢房。选「花木」，转向东厢房，看看贯口里这三样东西怎么摆。',
      [-.15,2.46,7.38],[0,1.5,-5.54],51,110,[['石榴树',5.12,3.4,-4.87],['养鱼缸',-4.25,.96,-.24],['正房',0,5.79,-12.2]]],
    ['俯看','东跨院和西跨院，哪边是厨房？','初始视角上北下南，右东左西。按马敬伯、王宝童本，东边是厨房，西边是茅房。南边朝北开门的，是倒座书房。',
      [0,59,6.3],[0,0,5.8],47,50,[['正房五间',0,5,-12],['西厢房',-11.27,4,-1],['东厢房',11.27,4,-1],['茅房',-19.7,3.9,-1],['厨房',19.7,3.9,-1],['倒座书房',-10.24,4.8,16],['二门',0,4,9],['街门',0,5,18]]],
    ['花木','石榴树、养鱼缸、夹竹桃','从左往右念，正好是贯口里的次序。这里照《燕京岁时记》说的“榴竹之间必以鱼缸配之”，把鱼缸摆在当中。',
      [-2.65,3.85,-.24],[4.6,1.55,-.24],54,94,[['石榴树',5.11,3.05,-4.87],['养鱼缸',4.25,.96,-.24],['夹竹桃',5.68,2.5,4.38]]],
    ['屋里','倒座书房，留作待客厅','“案前摆硬木八仙桌，一边一把花梨太师椅。”接着报文房四宝、名画和钟表。画按题材示意，钟摆在哪儿，台词没说。',
      [1.28,2.44,6.06],[0,1.848,-.35],44,64,[['笔墨纸砚',-.044,1,.947],['座钟',-2.702,1.989,-.56],['挂钟',3.04,3.561,-.81],['美人图',-.83,3.81,-1.148],['山水',.83,3.81,-1.148]]]
  ];
  const canopy = ['天棚','夏景天，高搭天棚','说到“吉星高照”，院子上空又多了一层。这里把天棚画成苇席，取“三丈六”的高敞之意，高度未按尺折算。',
      [10,13.5,22],[0,5,1],42,60,[['吉星高照',0,9.18,4.8]]];
  const english = document.documentElement.lang === 'en';
  // Camera settings and annotation positions stay shared across editions.
  if (english) {
    const descriptions = [
      ['Overview', 'From the street to the house', 'The house is on the north side of the street. Follow the central path from the screen wall. Try “Gate 2” and “Look back” to read both sides.'],
      ['Wall', 'Look across the street', 'The two wings of the screen wall angle in toward you, like the strokes of 八. Turn around to face the front gate.'],
      ['Gate 1', 'Four scholar trees, two benches', 'Outside, stones for mounting and dismounting and a post to tie up a horse. Look below the two electric lamps for the benches.'],
      ['Gate 2', '斋庄中正 · Dignity and uprightness', 'Four green panels, flecked with gold. Read the squares from right to left. Xiao Bayi writes the first character 齐, also pronounced zhāi here.'],
      ['Look back', '严肃整齐 · Solemnity and order', 'Read right to left. In Da Bayi, Li Cui sees the same words in reverse order, 整齐严肃. The waiter hasn’t even opened the gate yet.'],
      ['Court', 'Square paving, plants in pairs', 'Five bays to the north, a wing on either side. Select “Garden” to face the east wing and see three things named in one breath.'],
      ['Plan', 'Which side gets the kitchen?', 'North starts at the top. Ma Jingbo and Wang Baotong put the kitchen east, the privy west. The study at the south end faces north.'],
      ['Garden', 'Pomegranate, fish tank, oleander', 'Left to right, just as the comic lists them. A Record of the Seasons in Beijing says to put the fish tank between the two plants.'],
      ['Inside', 'A study for receiving guests', 'A square hardwood table and two rosewood chairs. Then writing tools, paintings and clocks. I chose where to put the clocks and illustrated the subjects of the paintings.'],
      ['Awning', 'Raise the summer awning', '“A lucky star shines above.” A reed mat canopy goes up over the court. The recital gives a height of 3 zhang and 6 chi. The model suggests the height without reproducing it to scale.']
    ];
    [...stops, canopy].forEach((stop, i) => stop.splice(0, 3, ...descriptions[i]));
  }
  const params = new URLSearchParams(location.search);
  const initial=Number(params.get('view'));
  let index = stops[initial] ? initial : 0, roof=false, labels=true, model;
  const embedded = window.self !== window.top;
  const localPage = english ? './en.html' : './';
  const otherPage = english ? './' : './en.html';
  if (!embedded) {
    $('open').removeAttribute('target');
    $('open').textContent = english ? '中文' : 'English';
    $('open').hreflang = english ? 'zh-CN' : 'en';
    $('open').lang = $('open').hreflang;
  }
  const buttons = stops.map(([name],i)=>{
    const btn = document.createElement('button');
    btn.textContent=name;
    btn.dataset.view=i;
    btn.onclick=()=>go(i);
    $('tour').append(btn);
    return btn;
  });
  function go(i, showRoof=false) {
    index=(i+stops.length)%stops.length;
    roof=showRoof;
    const view=roof?canopy:stops[index];
    const query = '?view='+index+(roof?'&awning=1':'');
    $('open').href=(embedded ? localPage : otherPage) + query;
    const current = new URL(localPage + query, location.href);
    // Standalone links preserve the viewpoint when copied or reloaded.
    if (!embedded && location.protocol.startsWith('http') && location.href!==current.href) {
      history.replaceState(history.state,'',current.href);
    }
    if(!model) $('poster').src='views/'+(roof?7:index===7?'flowers':index)+'.jpg?v=2';
    $('poster').alt=view[1]+(english?'. ':'。')+view[2];
    $('title').textContent=view[1];
    $('copy').textContent=view[2];
    buttons.forEach((btn,i)=>{
      if(i===index && !roof) btn.setAttribute('aria-current','step');
      else btn.removeAttribute('aria-current');
    });
    // The static views work while the 3D module loads. Only the model has labels.
    $('labels').hidden=!model;
    $('awning').hidden=view===stops[8];
    $('toggles').hidden=$('awning').hidden && $('labels').hidden;
    $('awning').setAttribute('aria-pressed',roof);
    $('awning').textContent=english ? (roof?'Fold awning':'Awning') : (roof?'收天棚':'搭天棚');
    if (model) model.show(view,roof,labels,view===stops[8]);
  }
  $('next').onclick=()=>go(index+1);
  $('prev').onclick=()=>go(index-1);
  window.addEventListener('keydown', e=>{
    if(e.key==='ArrowLeft') go(index-1);
    if(e.key==='ArrowRight') go(index+1);
  });
  function fallback(){
    model=null;
    $('stage').querySelector('canvas')?.remove();
    $('names').replaceChildren();
    $('tools').hidden=true;
    $('poster').hidden=false;
    $('guide').textContent=english ? 'Still views · Choose below' : '静态视图 · 点下方切换';
    go(index,roof);
  }
  $('awning').onclick=()=>go(index,!roof);
  go(index,params.get('awning')==='1');
  import('./viewer.js?v=4').then(({createViewer})=>{
    const links = {'正房':5,'正房五间':5,'二门':3,'大门':2,'街门':2,'八字影壁':1,'倒座书房':8};
    const jump = {};
    for (const [name,id] of Object.entries(links)) jump[name]=()=>{
      go(id);
      buttons[id].focus({preventScroll:true});
    };
    model=createViewer($('stage'),$('names'),embedded,fallback,jump);
    $('tools').hidden=false;
    $('plus').onclick=()=>model.zoom(.8);
    $('minus').onclick=()=>model.zoom(1.25);
    $('reset').onclick=()=>go(index,roof);
    $('labels').onclick=()=>{
      labels=!labels;
      $('labels').setAttribute('aria-pressed',labels);
      $('names').hidden=!labels;
    };
    const touch = matchMedia('(pointer:coarse)').matches;
    $('guide').textContent=english ? (touch?'Drag · Pinch':'Drag · Zoom ±') : (touch?'拖动旋转 · 双指缩放':'拖动旋转 · 点按缩放');
    go(index,roof);
    $('poster').hidden=true;
  }).catch(error=>{
    console.warn('3D view unavailable',error);
    fallback();
  });
})();
