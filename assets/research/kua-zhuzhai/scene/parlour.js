import * as T from './lib/three.module.min.js';
import { workshop, panel } from './architecture.js?v=3';

// Cutaway for the spoken inventory. These two sketches illustrate subjects in
// the list. Neither purports to reproduce a particular painting.
function scroll(landscape) {
  return panel(384, 896, c => {
    function shape(ink, path) {
      c.fillStyle = ink;
      c.fill(new Path2D(path));
    }
    function dot(ink, x, y, r, h = r) {
      c.beginPath();
      c.ellipse(x,y,r,h,0,0,Math.PI*2);
      c.fillStyle=ink;
      c.fill();
    }
    const grey='#384848', red='#a44931', silk='#f5ead1';
    c.fillStyle=silk;
    c.fillRect(0,0,384,896);
    if(landscape){
      dot('#d07850',250,146,50);
      shape('#c4c9b8','M0 310 Q32 297 74 211 Q104 122 149 232 L174 215 Q194 221 200 258 L279 300 L384 245 V398 H0');
      shape('#899c94','M0 424 Q68 354 99 377 C147 410 231 310 241 303 Q262 272 275 291 L322 260 Q339 260 356 205 L384 183 V439 H0');
      shape('#587873','M0 332 Q37 311 86 420 Q117 421 159 491 Q227 486 253 519 H0');
      shape(grey,'M0 613 Q167 602 209 535 Q247 518 272 450 Q336 384 352 414 L384 380 V631 H0');
      shape('#79908a','M0 629 L280 648 Q92 669 149 697 L354 749 L66 722 L0 737');
      shape('#465951','M0 664 Q105 814 384 776 V896 H0');
      for(const [x,y,h] of [[66,758,192],[99,766,114],[303,483,84],[321,452,130],[344,443,89],[25,509,105]]){
        c.save(); c.translate(x,y); c.scale(h/175,h/175);
        shape('#293938','M0 0 L-5 -94 L9 -155 L1 -94 L9 -2');
        for(const [i,j] of [[5,-160],[34,-132],[-26,-120],[0,-105],[23,-91]])dot('#374a42',i,j,32,12);
        c.restore();
      }
      shape('#283633','M198 678 Q230 687 298 675 L280 690 H216ZM227 676 L234 650 L244 678');
    }else{
      dot('#edd3aa',154,341,128);
      shape(grey,'M384 118 Q303 211 143 217 Q289 169 384 80 M324 166 Q309 234 213 283 L309 182');
      for(const [x,y] of [[275,223],[251,255],[319,144],[178,205],[236,176],[268,164],[333,105],[306,229]]){
        for(let i=0;i<5;i++)dot('#ce7457',x+Math.cos(i*1.257)*12,y+Math.sin(i*1.257)*12,9);
        dot('#f3d595',x,y,5);
      }
      shape('#485f5a','M155 464 Q138 496 125 623 L66 789 Q155 819 348 801 Q252 721 230 537 L212 464');
      shape('#729283','M162 486 Q139 720 86 794 L120 801 L190 501');
      shape(red,'M136 368 C175 338 219 353 237 392 Q262 515 318 622 Q316 670 246 662 L214 484 L139 488 L97 629 Q51 580 92 462');
      shape('#e7b875','M163 333 L210 326 L197 371 L165 433 L140 385');
      dot('#222e2e',189,292,57,65);
      dot('#2e3736',219,228,42,34);
      dot('#212a2d',255,266,28,49);
      shape('#f8e6c9','M136 285 L115 320 L129 323 Q128 374 173 354 L211 321 L206 285 L174 272');
      shape(grey,'M133 300 Q147 305 162 296 Q151 310 133 300');
      shape(red,'M129 337 L147 334 L131 342');
      shape('#d6953a','M182 236 L295 253 L290 262 L180 242');
      shape(silk,'M103 412 L150 504 L222 356 L203 357 L150 471 L116 396');
      shape('#782f25','M137 484 L224 478 L229 505 L134 513');
      shape('#f5e0c4','M116 455 L79 480 L70 445 L90 432');
      shape(grey,'M70 369 L117 517 L110 517 L59 381');
      dot('#a39b7c',69,366,57);
      dot('#fff5dd',69,366,52);
      shape('#9dad96','M28 377 L53 354 L69 365 L92 332 L114 381');
    }
    c.fillStyle=red;
    c.fillRect(41,68,24,34);
    c.strokeStyle=silk;
    c.lineWidth=1.5;
    c.strokeRect(45,73,16,24);
  });
}

function dial() {
  return panel(512,512,c=>{
    c.translate(256,256);
    c.fillStyle='#ffeecd';
    c.beginPath(); c.arc(0,0,256,0,Math.PI*2); c.fill();
    c.strokeStyle=c.fillStyle='#2e2d27';
    c.textAlign='center';
    c.textBaseline='middle';
    c.font='bold 56px Georgia,serif';
    const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    for(let i=0;i<60;i++){
      c.fillRect(-2,-249,4,i%5===0?25:12);
      if(i%5===0)c.fillText(numerals[i/5],0,-183);
      c.rotate(Math.PI/30);
    }
    c.lineCap='round'; c.lineWidth=17;
    c.beginPath(); c.moveTo(-91,-57); c.lineTo(0,0); c.lineTo(133,-82); c.stroke();
    c.beginPath(); c.arc(0,0,20,0,Math.PI*2); c.fill();
  });
}

export function buildParlour() {
  const root=new T.Scene();
  const {at,slab,rod,beam,oval,print,place,finish}=workshop(root);
  const v=(...xyz)=>new T.Vector3(...xyz);
  const wood=0x914829, ink=0x252726, dark=0x532d21, walnut=0x693720;
  const gold=0xe4af59, red=0x9c3525, blue=0x214b61, celadon=0x6c9f96, paper=0xf7ebcd;
  const sides=[-1,1], pi=Math.PI;
  root.add(new T.HemisphereLight(0xfff8ed,0xe4dacf,1.78));
  const sun=new T.DirectionalLight(0xffe6bd,2.65);
  sun.position.set(-6,5.8,4.2);
  sun.target.position.set(.3,.55,-.1);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-4,top:4,near:.5,far:17});
  sun.shadow.bias=-.00025;
  sun.shadow.normalBias=.007;
  root.add(sun,sun.target);

  // Masonry, woodwork and two side windows with open latticework.
  slab(dark,0,-.148,.88,8.48,.25,4.66);
  const floor=[0x98938a,0x918e89,0xaaa399,0x95938f,0x9b978f];
  for(let i=0;i<12;i++)for(let j=0;j<7;j++){
    slab(floor[(13*i+7*j+i*j)%5],i*.7-3.85,-.036,-1.1+j*.66,.692,.07,.652);
  }
  slab(0xede1c7,0,2.22,-1.34,8.23,4.44,.18);
  slab(walnut,0,.38,-1.21,8.23,.76,.1);
  for(const y of [.14,.77,3.98,4.33])slab(dark,0,y,-1.16,8.28,.11,.15);
  for(const x of [-4,-2.22,2.22,4]){
    rod(walnut,x,2.2,-1.08,.119,4.4);
    rod(0x797974,x,.125,-1.08,.151,.25);
    for(const y of [.28,3.91,4.22])rod(gold,x,y,-1.08,.128,.045);
  }
  for(const sign of sides){
    const x=4.065*sign;
    for(const z of [.74,3.06])rod(walnut,x,2.21,z,.1,4.42);
    slab(walnut,x,.47,.9,.14,.94,4.44);
    for(const y of [.12,.9,3.78,4.19])slab(dark,x,y,.9,.205,.144,4.52);
    for(const z of [-.16,1.89]){
      for(let i=-4;i<=4;i++)slab(wood,x,2.36,z+i*.224,.06,2.85,.036);
      for(let j=0;j<=8;j++)slab(wood,x,1+j*.345,z,.06,.036,2.02);
      for(const side of sides)for(let j=0;j<4;j++){
        const a=1.345+j*.69,b=z+.66*side;
        for(const u of sides)for(const w of sides)
          beam(walnut,v(x,a+.23*u,b),v(x,a,b+.225*w),.023);
      }
    }
  }
  // Matting, silk borders, hanging cords and roller ends.
  for(const sign of sides){
    const x=sign*.83;
    slab(sign<0?0x747555:0x466960,x,2.59,-1.19,1.16,2.48,.037);
    slab(0xcabc8a,x,2.59,-1.162,.965,2.165,.018);
    print(scroll(sign>0),x,2.59,-1.148,.9,2.1);
    for(const y of [1.345,3.835]){
      beam(dark,v(x-.69,y,-1.17),v(x+.69,y,-1.17),.035);
      for(const side of sides)oval(gold,x+.675*side,y,-1.17,.055,.046,.046);
    }
    for(const side of sides)beam(walnut,v(x+.47*side,3.84,-1.18),v(x,4.12,-1.18),.008);
  }
  // Raised long table, square legs and a lower stretcher.
  function table(x,z,y,w,d,shade) {
    at(x,z);
    slab(shade,0,y-.045,0,w,.09,d);
    slab(dark,0,y-.1,0,w-.06,.035,d-.06);
    slab(shade,0,y-.19,0,w-.24,.17,d-.24);
    for(const i of sides)for(const j of sides){
      const a=(w/2-.174)*i,b=(d/2-.174)*j;
      slab(shade,a,(y-.08)/2,b,.108,y-.08,.108);
      slab(dark,a,.055,b,.127,.11,.127);
      slab(gold,a,y-.264,b,.112,.025,.112);
      beam(shade,v(a,y-.39,b),v(a-i*.215,y-.208,b),.034);
      if(j===1)slab(shade,a,.27,0,.07,.065,d-.34);
    }
    at(0,0);
  }
  table(0,-.685,1.13,6.06,.83,walnut);
  for(const sign of sides)slab(wood,sign*3.015,1.145,-.685,.105,.148,.83);
  table(.02,.805,.896,1.65,1.54,wood);
  // The chairs are turned inward a little to face the guest.
  for(const sign of sides){
    at(sign*1.42,.816,-sign*.18);
    slab(walnut,0,.434,0,.738,.082,.72);
    slab(0xb7884e,0,.48,0,.619,.014,.587);
    for(const u of sides){
      rod(wood,u*.285,.225,.282,.045,.45);
      rod(wood,u*.285,.588,-.28,.046,1.176);
      beam(walnut,v(u*.285,.17,.28),v(u*.285,.17,-.28),.027);
      beam(walnut,v(.285*u,.45,.215),v(.285*u,.736,.23),.031);
      beam(wood,v(.29*u,.81,-.28),v(.325*u,.752,.35),.041);
      beam(wood,v(.285*u,1.157,-.28),v(.403*u,1.213,-.242),.048);
    }
    slab(wood,0,.823,-.291,.238,.657,.06);
    slab(dark,0,.857,-.258,.164,.45,.022);
    oval(0xbd9152,0,.939,-.238,.066,.075,.015);
    beam(wood,v(-.3,1.16,-.28),v(.3,1.16,-.28),.053);
    at(0,0);
  }
  // Paper, inkstone and inkstick, brush and rack, thread-bound booklets.
  for(let i=0;i<4;i++){
    const x=-.485,z=.515+i*.023;
    slab(i%2?blue:0x305f7a,x,.938+i*.068,z,.453,.068,.58,-.09);
    slab(paper,x,.94+i*.068,z,.452,.044,.583,-.09);
    slab(0xe5d79f,x-.138,.973+i*.068,z+.018,.011,.004,.59,-.09);
  }
  slab(paper,-.394,1.179,.474,.082,.006,.245,-.09);
  slab(paper,-.1,.909,1.087,.854,.024,.618,-.085);
  for(let i=0;i<4;i++)for(let j=0;j<9;j++){
    if(i===3&&j>3)continue;
    slab(ink,.188-.084*i,.922,.91+j*.045,.042,.003,.017,j*.65);
  }
  oval(ink,.56,.922,1.018,.158,.054,.243);
  oval(0x111311,.56,.966,1.018,.106,.015,.16);
  slab(ink,.523,.94,1.353,.21,.084,.065,.32);
  slab(gold,.523,.986,1.353,.124,.009,.018,.32);
  const brush=(x,y,z,dx,dy,dz)=>{
    const point=t=>v(x+dx*t,y+dy*t,z+dz*t);
    beam(0xba7d35,point(0),point(.78),.017);
    beam(ink,point(.78),point(.858),.02);
    beam(0xe3d1ab,point(.858),point(.965),.016);
    beam(ink,point(.965),point(1),.009);
  };
  brush(-.699,.954,1.338,.49,0,-.37);
  for(const sign of sides)rod(dark,.36+sign*.295,1.269,.305,.025,.75);
  slab(walnut,.36,1.608,.305,.725,.06,.085);
  for(let i=0;i<4;i++)brush(.163+i*.128,1.589,.326,0,-.588+i*.045,0);


  const vessel=new T.LatheGeometry([[0,0],[.13,0],[.13,.046],[.225,.22],[.239,.34],[.21,.413],
    [.105,.51],[.094,.69],[.14,.783],[.105,.783],[.081,.69],[.081,.62],[0,.61]]
    .map(([r,h])=>new T.Vector2(r,h)),28);
  for(const sign of sides){
    const x=sign*1.885;
    place(vessel,sign>0?red:celadon,x,1.13,-.65,1,1,1);
    for(const [y,r] of [[1.157,.138],[1.815,.102],[1.92,.147]])rod(gold,x,y,-.65,r,.03);
  }
  for(const x of [-.85,.85]){
    oval(paper,x,1.282,-.595,.137,.121,.137);
    rod(blue,x,1.329,-.595,.146,.029);
    rod(paper,x,1.35,-.595,.153,.016);
    rod(blue,x,1.413,-.595,.043,.04);
    rod(paper,x,1.153,-.595,.184,.034);
  }
  const face=dial();
  face.alphaTest=.5;
  function clock(x,y,z,r){
    oval(dark,x,y,z,r*1.22,r*1.22,.154);
    oval(gold,x,y,z+.077,r*1.108,r*1.108,.088);
    print(face,x,y,z+.167,r*2,r*2);
  }
  // Mantel clock on the long table and pendulum clock on the rear wall.
  slab(dark,-2.702,1.205,-.665,.725,.15,.446);
  slab(gold,-2.702,1.291,-.665,.662,.029,.402);
  slab(walnut,-2.702,1.531,-.665,.525,.49,.29);
  for(const sign of sides)rod(gold,-2.702+.234*sign,1.497,-.5,.038,.4);
  clock(-2.702,1.696,-.599,.242);
  slab(dark,3.04,2.41,-1.035,.79,1.294,.277);
  slab(0x34291c,3.04,2.288,-.878,.657,.938,.04);
  for(const sign of sides)rod(wood,3.04+sign*.36,2.393,-.852,.047,1.157);
  slab(walnut,3.04,1.817,-.991,.859,.147,.397);
  rod(gold,3.04,2.461,-.832,.019,.749);
  oval(gold,3.04,2.156,-.822,.175,.175,.033);
  clock(3.04,3.048,-.875,.46);
  finish();
  return root;
}
