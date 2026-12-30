import * as T from './lib/three.module.min.js';

// All positions are in a stage coordinate system. +Z faces the street, +X is east.
// The dialogue supplies names and counts. Footprints and heights are illustrative.
const red = 0x913b29, wood = 0x703224, dark = 0x492d23, ochre = 0xd3a358;
const stone = 0xb5ab99, pale = 0xe1d5ba, grey = 0x96928a, teal = 0x32605a;
const ridge = 0x647076, slate = 0x394853, charcoal = 0x303c42;
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
const sides = [-1, 1];
let state = 27;
function random() {
  state = Math.imul(1664525, state) + 1013904223 >>> 0;
  return state / 4294967296;
}
export function panel(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: .87 });
}
function inscription(words) {
  return panel(1536, 1024, ctx => {
    ctx.fillStyle = '#21604b';
    ctx.fillRect(0, 0, 1536, 1024);
    {
      for (let i = 0; i < 2300; i++) {
        ctx.fillStyle = random() > .35 ? '#d7ae58' : '#fce4a0';
        ctx.fillRect(random()*1536, random()*1024, 1+random()*4, 2+random()*4);
      }
    }
    // Each side reads right to left when facing the gate.
    [...words].reverse().forEach((ch, i) => {
      ctx.save();
      ctx.translate(384*i + 192, 512);
      ctx.strokeStyle = '#133c30';
      ctx.lineWidth = 15;
      ctx.strokeRect(-186,-510,372,1020);
      ctx.strokeStyle = '#d7af64';
      ctx.lineWidth = 3;
      ctx.strokeRect(-169,-485,338,970);
      {
        for (const y of [-376,376]) {
          ctx.fillStyle = '#174536';
          ctx.fillRect(-168,y-78,336,156);
          ctx.strokeRect(-168,y-78,336,156);
          ctx.strokeRect(-147,y-58,294,116);
        }
        ctx.save();
        ctx.rotate(PI/4);
        ctx.fillStyle = '#b03824';
        ctx.fillRect(-116,-116,232,232);
        ctx.strokeRect(-114,-114,228,228);
        ctx.restore();
      }
      ctx.fillStyle = '#ffe3a0';
      ctx.font = 'bold 163px "Kaiti SC","STKaiti","Songti SC","Noto Serif CJK SC",serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch,0,10);
      ctx.restore();
    });
  });
}
function windowPattern() {
  return panel(384,384,c=>{
    c.fillStyle = '#603020';
    c.fillRect(0,0,384,384);
    const g = c.createLinearGradient(0,0,0,384);
    g.addColorStop(0,'#634839');
    g.addColorStop(.35,'#c69b66');
    g.addColorStop(1,'#e6c891');
    c.fillStyle = g;
    c.fillRect(6,6,372,372);
    for(let i=0; i<4; i++) {
      for(let j=0; j<4; j++) {
        c.strokeStyle = '#713823';
        c.lineWidth = 7;
        c.strokeRect(i*96,j*96,96,96);
        c.strokeRect(i*96+24,j*96+24,48,48);
        c.beginPath();
        c.moveTo(i*96+48,j*96-24); c.lineTo(i*96+48,j*96+24);
        c.moveTo(i*96-24,j*96+48); c.lineTo(i*96+24,j*96+48);
        c.stroke();
      }
    }
  });
}
function brickPattern() {
  return panel(512,512,c=>{
    c.fillStyle='#827f78';
    c.fillRect(0,0,512,512);
    for(let j=0; j<16; j++) for(let i=-1; i<4; i++){
      const k = 145+Math.floor(19*random());
      c.fillStyle='rgb('+k+','+(k+4)+','+(k+3)+')';
      c.fillRect(i*128 + j%2*64, j*32, 126,30);
    }
  });
}

// Share geometry and material across the whole compound, including tiled roofs.
export function workshop(parent) {
  const cube = new T.BoxGeometry(), post = new T.CylinderGeometry(1,1,1,10);
  const sphere = new T.SphereGeometry(1,14,9), flat = new T.PlaneGeometry();
  const solid = new T.MeshStandardMaterial({roughness: .91});
  const batches = new Map(), frame = new T.Matrix4(), item = new T.Object3D();
  const up = V(0,1,0);
  function place(geo, color, x,y,z, w,h,d, turn=0, mat=solid) {
    if (!batches.has(mat)) batches.set(mat,new Map());
    const list = batches.get(mat);
    if (!list.has(geo)) list.set(geo,[]);
    item.position.set(x,y,z);
    item.scale.set(w,h,d);
    if (typeof turn === 'number') item.rotation.set(0,turn,0);
    else item.quaternion.copy(turn);
    item.updateMatrix();
    list.get(geo).push([new T.Matrix4().multiplyMatrices(frame, item.matrix),new T.Color(color)]);
  }
  function at(x,z,a=0) {
    frame.makeRotationY(a).setPosition(x,0,z);
  }
  function slab(c,x,y,z,w,h,d,a=0) {place(cube,c,x,y,z,w,h,d,a);}
  function rod(c,x,y,z,r,h) {place(post,c,x,y,z,r,h,r);}
  function oval(c,x,y,z,w,h,d) {place(sphere,c,x,y,z,w,h,d);}
  function beam(c,a,b,r) {
    const m = a.clone().lerp(b,.5), t=b.clone().sub(a);
    const q = new T.Quaternion().setFromUnitVectors(up, t.clone().normalize());
    place(post,c,m.x,m.y,m.z,r,t.length(),r,q);
  }
  function print(mat,x,y,z,w,h,angle=0) {
    place(flat,0xffffff,x,y,z,w,h,1,angle,mat);
  }
  function finish() {
    for (const [mat,geos] of batches) for (const [geo,instances] of geos) {
      const mesh = new T.InstancedMesh(geo, mat, instances.length);
      instances.forEach(([m,c],i)=>{ mesh.setMatrixAt(i,m); mesh.setColorAt(i,c); });
      mesh.castShadow = geo!==flat;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
  return {at, slab, rod, beam, oval, print, place, finish};
}

export function buildHouse(root) {
  state = 27;
  const {at,slab,rod,beam,oval,print,place,finish} = workshop(root);
  const windows = windowPattern(), bricks = brickPattern();
  const roofs=new Map();
  // A swept section per pitch, alternating tile pans and raised roll tiles.
  function roof(x,y,z,w,d,rise,small=false) {
    const key = [w,d,rise,small].join('/');
    const half=w/2, depth=d/2;
    const scale = small ? .48 : 1;
    const ribs = Math.ceil(w/(small?.19:.235));
    const height = (u,v) => rise*(1-v)**1.58 + scale*.2*Math.abs(u/half)**9*(.3+.7*v);
    if(!roofs.has(key)){
      const pos=[], colors=[], idx=[];
      const steps=small?3:6;
      for(const s of sides){
        for(let i=0; i<=ribs*4; i++) {
          const u=-half+w*i/(ribs*4);
          const color = new T.Color([0x738188,slate,0x42515c,slate][i%4]);
          color.multiplyScalar( .89 + random()*.2 );
          for(let j=0;j<=steps;j++){
            const v=j/steps;
            pos.push(u,height(u,v)+(i%4===0 ? .066*scale:0),s*depth*v);
            colors.push(color.r,color.g,color.b);
            if(!i || !j) continue;
            const a=pos.length/3-1, b=a-steps-1;
            if (s>0) idx.push(b-1,b,a, a,a-1,b-1);
            else idx.push(b-1,a,b, a,b-1,a-1);
          }
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      roofs.set(key,geo);
    }
    place(roofs.get(key),0xffffff,x,y,z,1,1,1,0,roofMat);
    slab(charcoal,x,y-.085*scale,z,w,.16*scale,d);
    slab(slate,x,y+rise+.1*scale,z,w,.28*scale,.28*scale);
    slab(ridge,x,y+rise+.25*scale,z,w+.22*scale,.09*scale,.36*scale);
    for(const s of sides){
      slab(wood,x,y-.17*scale,z+s*(depth-.08),w-.09,.16*scale,.12*scale);
      if(!small){
        for(let i=0;i<=ribs;i++){
          const u=w*(i/ribs-.5);
          const a=V(x+u,y+height(u,1)-.022,z+s*(depth-.15));
          const b=V(a.x,a.y,a.z+s*.18);
          beam(ridge,a,b,.069);
        }
        const end=x+s*(half-.14);
        slab(charcoal,end,y+rise+.31,z,.28,.21,.34);
        beam(ridge,V(end-s*.25,y+rise+.32,z),V(end+s*.23,y+rise+.64,z),.12);
        oval(ridge,end+s*.24,y+rise+.66,z,.135,.12,.14);
      }
      // Stepped masonry gables sit under the curve.
      for(let j=0;j<12;j++){
        const v=(j+.5)/12;
        const h=height(half,v);
        for(const f of sides) slab(slate,x+s*(half-.11),y+h*.5-.03,z+f*v*depth,.18,h+.1,depth/12+.002);
      }
    }
  }
  const roofMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
  function pillar(x,z,h,r=.115) {
    rod(stone,x,.26,z,r*1.55,.52);
    rod(pale,x,.55,z,r*1.38,.1);
    rod(red,x,(h+.58)/2,z,r,h-.58);
    rod(ochre,x,h-.52,z,r*1.06,.058);
    slab(wood,x,h-.22,z,r*3.5,.24,r*3.5);
    slab(teal,x,h-.13,z,r*5,.15,r*4.4);
  }
  function header(x,y,z,w) {
    slab(wood,x,y,z,w,.42,.27);
    slab(teal,x,y+.01,z,w+.04,.25,.285);
    for (const s of sides) {
      slab(ochre,x,y+s*.132,z,w,.023,.301);
      for(let j=1; j<=3; j++) slab(ochre,x+s*(w/2-j*.19),y,z,.063,.16,.31);
      slab(red,x+s*(w/2-.21),y-.27,z,.41,.19,.235);
    }
    oval(ochre,x,y,z,.125,.085,.175);
  }
  function steps(z,w,n=3) {
    for (let i=0; i<n; i++) {
      const h=.45*(n-i)/n;
      slab(stone,0,h*.5,z+.15+i*.31,w,h,.315);
      slab(pale,0,h-.022,z+.15+i*.31,w+.05,.055,.35);
    }
  }
  function hall(x,z,angle,bays,bay,d,eave,major=false) {
    at(x,z,angle);
    const w=bays*bay, porch=major?1.15:.8;
    const f=d/2-porch, top=eave-.73;
    slab(grey,0,.18,0,w+.52,.36,d+.44);
    slab(stone,0,.4,0,w+.58,.1,d+.5);
    slab(0xcac2b1,0,(eave+.45)/2,-porch/2,w,eave-.45,d-porch);
    slab(grey,0,.76,-porch/2,w+.05,.63,d-porch+.05);
    steps(d/2+.23,bay+.1);
    for(let i=0;i<=bays;i++) {
      const u=-w/2+i*bay;
      pillar(u,d/2,eave-.19,major?.132:.098);
      slab(wood,u,(eave+.41)/2,f+.06,.17,eave-.4,.19);
      if(i===bays) continue;
      const m=u+bay/2, door = i===(bays-1)/2;
      header(m,eave-.44,d/2,bay);
      slab(red,m,(top+.47)/2,f+.014,bay-.24,top-.47,.09);
      for(let j=0;j<4;j++){
        const a=m+(j-1.5)*(bay-.4)/4, width=(bay-.4)/4-.038;
        slab(wood,a,.89,f+.073,width,.79,.06);
        slab(red,a,.89,f+.112,width-.112,.625,.035);
        for(let k=0;k<2;k++) print(windows,a,1.32+(k+.5)*(top-1.32)/2,f+.088,width,(top-1.32)/2);
      }
      if(door){
        for(const s of sides) oval(ochre,m+.12*s,1.28,f+.155,.058,.064,.046);
      }else slab(stone,m,.81,f+.105,bay-.23,.73,.135);
      slab(wood,m,1.21,f+.17,bay-.21,.077,.09);
    }
    if(major) {
      for(let i=0;i<=bays;i++) pillar(-w/2+i*bay,-d/2-.66,eave-.19);
    }
    roof(0,eave,major?-.32:0,w+.82,d+(major?1.95:1.08),major?1.64:1.14);
  }
  function wall(x,z,w,angle=0,h=2.32) {
    at(x,z,angle);
    slab(0xcbc6b9,0,h/2,0,w,h,.37);
    slab(grey,0,.24,0,w+.03,.51,.48);
    slab(stone,0,.54,0,w+.03,.09,.49);
    slab(slate,0,h,0,w+.05,.15,.58);
    slab(ridge,0,h+.1,0,w+.08,.1,.39);
    for (let j=0;j<=Math.ceil(w/4);j++) {
      const u=w*(j/Math.ceil(w/4)-.5);
      slab(0xb1aba0,u,h/2,0,.36,h,.45);
      slab(ridge,u,h+.13,0,.51,.12,.5);
    }
  }

  // Square paving, narrow brick borders and a south street.
  slab(0x958975,0,-.52,2,46,.77,37);
  slab(0xccc3ad,0,-.16,2,46,.18,37);
  slab(0xb5a996,0,-.48,24.72,46,.71,8.53);
  for(let j=0;j<45;j++) {
    slab(stone,j-22,-.073,20.38,.984,.109,.21);
    slab(grey,j-22,-.13,20.59,.984,.048,.22);
  }
  slab(0x827d73,0,-.065,2,45.38,.08,36.66);
  for(let i=-30;i<30;i++) for(let j=-22;j<27;j++) {
    const c=new T.Color(i===-3||i===2 ? 0xa39d91 : 0xc3bdae);
    slab(c.multiplyScalar(.92+.1*random()),(i+.5)*.75,-.031,(j+.5)*.75,.739,.062,.739);
  }
  for (const s of sides) {
    wall(22.45*s,1,34,PI/2);
    wall(s*12.66,18,19.58);
    wall(s*8.36,9,11.22);
    wall(s*19.35,9,6.27);
    at(s*15.08,9);
    for(const t of sides) {
      slab(grey,t*1.13,1.32,0,.33,2.64,.55);
      slab(red,t*.942,1.25,0,.114,2.5,.16);
    }
    slab(wood,0,2.52,0,2.35,.31,.39);
    roof(0,2.73,0,2.84,1.28,.53,true);
    wall(s*14.6,-4.58,21.32,PI/2);
    wall(s*14.6,14.62,6.65,PI/2);
    hall(s*11.27,-.95,-s*PI/2,3,3.74,4.08,3.5);
    hall(s*11.36,-12.11,0,1,4.8,4.15,3.18);
    hall(s*19.69,-2.94,-s*PI/2,3,3.16,4.1,3.12);
    hall(s*18.24,-12.53,0,3,2.22,3.75,3.04);
    hall(s*6.56,8.79,PI,3,2.18,2.92,3.09);
  }
  wall(0,-16,44.9);
  hall(0,-12.34,0,5,3.26,4.49,4.18,true);
  hall(-10.24,16.26,PI,5,2.52,3.21,3.4);
  hall(10.24,16.26,PI,3,3.92,3.21,3.36);

  function lantern(x,y,z) {
    rod(dark,x,y+.53,z,.021,.64);
    oval(0xd34b25,x,y,z,.256,.317,.256);
    for(let i=0;i<8;i++) {
      const a=i*PI/4;
      oval(0xa63617,x+.134*Math.cos(a),y,z+.134*Math.sin(a),.125,.286,.125);
    }
    for(const s of sides) rod(ochre,x,y+.296*s,z,.116,.076);
    rod(red,x,y-.477,z,.053,.31);
    rod(ochre,x,y-.63,z,.058,.037);
  }
  function portal(z,w,d,h) {
    at(0,z);
    slab(stone,0,.106,0,w+.38,.24,d+.32);
    for(const s of sides) {
      slab(grey,s*w/2,h*.5,0,.37,h,d);
      for(const t of sides) {
        pillar(s*(w/2-.24),t*d/2,h-.18,.157);
        header(0,h-.48,t*d/2,w-.08);
        for(let j=0;j<3;j++)
          beam(wood,V(s*(w/2-.24),h-.43+j*.1,t*(d/2-.18)),V(s*(w/2-.24),h-.43+j*.1,t*(d/2+.15+j*.13)),.081);
      }
    }
    roof(0,h,0,w+1,d+1.28,1.22);
  }
  // The street gate and benches inside the passage.
  portal(18.02,5.86,4.1,4.36);
  for (const s of sides) {
    for(const t of sides) {
      for(let j=0;j<3;j++) {
        const x=s*(2.58-j*.16);
        slab(teal,x,3.51+j*.12,t*2.095,.53,.103,.43);
        slab(ochre,x,3.51+j*.12,t*2.095,.29,.041,.46);
      }
    }
    slab(wood,s*2.51,1.87,-.65,.76,3.6,.26);
    slab(red,s*2.08,1.87,-.65,.17,3.6,.31);
    slab(red,s*1.994,1.84,-1.27,.16,3.32,1.37);
    slab(wood,s*2.09,.69,.86,.65,.14,2.14);
    for(const u of [.05,1.69]) slab(dark,s*2.09,.44,u,.35,.49,.19);
    slab(grey,s*2.6,.22,2.44,.72,.14,.9);
    slab(grey,s*2.6,.7,2.44,.67,.12,.85);
    beam(stone,V(s*2.26,1.06,2.44),V(s*2.94,1.06,2.44),.293);
    beam(pale,V(s*2.24,1.06,2.44),V(s*2.96,1.06,2.44),.212);
    slab(stone,s*2.6,.38,2.44,.63,.77,.82);
    beam(pale,V(s*2.28,1.06,2.44),V(s*2.92,1.06,2.44),.421);
    rod(dark,s*1.86,3.52,2.17,.032,.58);
    rod(ochre,s*1.86,3.25,2.17,.163,.098);
    oval(0xffefc5,s*1.86,3.073,2.17,.207,.213,.207);
    slab(stone,s*4.72,.166,3.56,1.13,.53,.89);
    slab(stone,s*4.94,.54,3.56,.69,.29,.89);
    rod(grey,s*5.89,.664,3.37,.133,1.61);
    rod(stone,s*5.89,1.51,3.37,.171,.184);
    oval(pale,s*5.89,1.67,3.37,.138,.183,.138);
  }
  for(let j=0;j<2;j++) slab(stone,0,.1-j*.11,2.42+j*.39,4.31,.2,.4);
  slab(wood,0,3.63,-.65,5.8,.39,.43);
  for(let i=0;i<4;i++) beam(red,V((i-1.5)*.8,3.65,-.9),V((i-1.5)*.8,3.65,-.22),.116);

  // The outer screen wall has two oblique wings opening towards the gate.
  function spiritWall(x,z,a,w) {
    at(x,z,a);
    slab(grey,0,1.53,0,w,3.1,.41);
    slab(stone,0,.21,0,w+.07,.67,.7);
    slab(slate,0,.57,0,w+.08,.09,.64);
    for(const s of sides) {
      slab(stone,s*(w/2-.1),1.78,0,.24,2.5,.48);
      print(bricks,0,1.78,s*.211,w-.39,2.1,s<0?PI:0);
      for(const t of sides) slab(pale,0,1.78+t*1.035,s*.23,w-.37,.074,.041);
    }
    if(w>4) {
      const q=new T.Quaternion().setFromAxisAngle(V(0,0,1),PI/4);
      slab(slate,0,1.81,-.236,1.29,1.29,.11,q);
      slab(stone,0,1.81,-.253,1.207,1.207,.12,q);
      slab(ridge,0,1.81,-.29,1.12,1.12,.118,q);
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        beam(stone,V(.13*Math.cos(a),1.81+.13*Math.sin(a),-.353),V(.484*Math.cos(a),1.81+.484*Math.sin(a),-.353),.058);
        oval(stone,.44*Math.cos(a),1.81+.44*Math.sin(a),-.353,.105,.105,.052);
      }
      oval(pale,0,1.81,-.349,.17,.17,.081);
    }
    roof(0,3.14,0,w+.13,.94,.35,true);
  }
  spiritWall(0,27,0,7.8);
  for(const s of sides) spiritWall(s*5.42,26.21,s*.48,3.45);

  portal(9,5.51,2.51,3.93);
  slab(dark,0,1.84,0,5.38,3.33,.19);
  for(const s of sides) {
    slab(red,0,1.86+s*1.525,0,5.3,.18,.41);
    slab(red,s*2.32,1.83,0,.24,3.13,.34);
    print(inscription(s>0?'斋庄中正':'严肃整齐'),0,1.85,s*.101,4.43,2.9,s<0?PI:0);
    lantern(s*2.012,2.799,1.368);
  }
  at(0,0);
  // Clusters of flower pots beneath the galleries and in the outer court.
  function flowers(x,z,c) {
    rod(0x925237,x,.22,z,.243,.44);
    rod(0xb76740,x,.426,z,.272,.083);
    rod(dark,x,.47,z,.218,.02);
    for(let i=0;i<8;i++){
      const a=i*PI*.76;
      const p=V(x+.26*Math.cos(a),.676+random()*.33,z+.26*Math.sin(a));
      beam(0x496031,V(x,.414,z),p,.034);
      oval(i%2?0x587746:0x77843b,p.x,p.y-.06,p.z,.146,.14,.124);
      if(i%3!==0) oval(c,p.x,p.y+.067,p.z,.085,.087,.087);
    }
  }
  for(const s of sides){
    for(let i=0;i<3;i++) {
      flowers(s*(2.75+.68*i),-8.72,[0xb93727,0xf99879,0xf5c65e][i]);
      flowers(s*7.68,2.05+.7*i,[0xf9dca0,0xbf3a24,0xd35148][i]);
    }
    flowers(s*3.25,10.94,0xf5c65e);
    flowers(s*3.92,10.94,0xb53524);
  }
  lantern(-1.376,3.11,-9.79);
  lantern(1.376,3.11,-9.79);
  finish();
}

export function buildAwning(root) {
  const {slab,rod,print,finish}=workshop(root);
  const pole=0xab8751;
  for(const side of sides) for(const x of [-6.7,6.7]){
    rod(pole,x,4.52,side*5.75-.75,.072,9.04);
    rod(pole,x,4.52,-.75,.072,9.04);
  }
  for(let i=-4;i<=4;i++){
    slab(pole,0,8.85,i*1.44-.75,13.82,.09,.144);
    slab(i%2===0?0xddd3b0:0xf5e7c8,i*1.5,9,-.75,1.499,.083,11.68);
  }
  for(const s of sides) {
    slab(pole,s*6.7,8.8,-.75,.126,.15,11.94);
    slab(pale,0,8.54,s*5.827-.75,13.5,.89,.09);
    const sign=panel(1024,256,c=>{
      c.fillStyle='#953423'; c.fillRect(0,0,1024,256);
      c.fillStyle='#ffecb2'; c.strokeStyle=c.fillStyle; c.lineWidth=6;
      c.font='bold 164px "Kaiti SC","Songti SC",serif'; c.textAlign='center';
      [...'照高星吉'].forEach((ch,i)=>{ c.strokeRect(i*256+12,12,232,232); c.fillText(ch,i*256+128,185); });
    });
    print(sign,0,8.54,s*5.88-.75,3.6,.87,s<0?PI:0);
  }
  finish();
}
