import * as T from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { buildHouse, buildAwning } from './architecture.js?v=3';
import { buildParlour } from './parlour.js?v=1';
import { addGarden } from './garden.js?v=2';

export function createViewer(stage,names,embedded,failed,jump) {
  const renderer = new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  const canvas=renderer.domElement;
  const english = document.documentElement.lang === 'en';
  const namesEn = {
    '正房':'Main house', '正房五间':'Five bays', '大门':'Gate 1', '街门':'Gate 1', '二门':'Gate 2',
    '八字影壁':'Screen wall', '懒凳':'Bench', '拴马桩':'Hitching post', '石榴树':'Pomegranate',
    '养鱼缸':'Fish tank', '西厢房':'West wing', '东厢房':'East wing', '茅房':'Privy', '厨房':'Kitchen',
    '倒座书房':'Study', '夹竹桃':'Oleander', '笔墨纸砚':'Writing tools', '座钟':'Table clock',
    '挂钟':'Wall clock', '美人图':'Beauty', '山水':'Landscape', '吉星高照':'A lucky star shines above'
  };
  canvas.setAttribute('aria-label', english ? 'Drag to turn the house. Change views with the left and right arrow keys.' : '可拖动旋转的宅院模型。用左右方向键切换视角。');
  canvas.tabIndex=0;
  stage.prepend(canvas);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(45,1,.06,220);
  scene.add(new T.HemisphereLight(0xfff8ec,0xffe7c9,1.93));
  const sun=new T.DirectionalLight(0xfff2dd,2.14);
  sun.position.set(-22,39,30);
  sun.target.position.set(0,0,5);
  sun.castShadow=true;
  const s=sun.shadow;
  s.mapSize.set(2048,2048);
  Object.assign(s.camera,{left:-34,right:34,bottom:-33,top:33,near:1,far:110});
  s.bias=-.0002;
  s.normalBias=.033;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  scene.add(sun,sun.target);
  const ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.16}));
  ground.position.y=-.92;
  ground.rotation.x=-Math.PI/2;
  ground.receiveShadow=true;
  scene.add(ground);
  buildHouse(scene);
  addGarden(T,scene);
  const canopy=new T.Group();
  buildAwning(canopy);
  scene.add(canopy);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.rotateSpeed=.62;
  controls.maxPolarAngle=Math.PI*.495;
  controls.maxDistance=125;
  controls.minDistance=1.25;
  // The article keeps its normal wheel scrolling when the pointer crosses the model.
  controls.enableZoom=!embedded;
  if(embedded) {
    canvas.style.touchAction='pan-y';
    canvas.addEventListener('touchstart',()=>{controls.enableZoom=true;},{passive:true});
    canvas.addEventListener('touchend',()=>{controls.enableZoom=false;},{passive:true});
  }
  let room, active=scene, view, pins=[], frame=0, lost=false;
  function paint() {
    frame=0;
    if (!view || lost) return;
    renderer.render(active,camera);
    const used=[];
    for(const [point,tag] of pins){
      const q=point.clone().project(camera);
      const x=(1+q.x)*stage.clientWidth/2,y=(1-q.y)*stage.clientHeight/2;
      const half=tag.textContent.length*(stage.clientWidth<621?(english?3.4:6):(english?4.2:7))+(stage.clientWidth<621?7:11);
      tag.hidden= Math.abs(q.z)>1 || x<half || x>stage.clientWidth-half || y<40 ||
        y>stage.clientHeight-46 || used.some(([a,b,w])=>Math.abs(a-x)<half+w && Math.abs(b-y)<(stage.clientWidth<621?25:34));
      if(tag.hidden) continue;
      used.push([x,y,half]);
      tag.style.left=x+'px'; tag.style.top=y+'px';
    }
  }
  function schedule() {
    if(!frame && !lost) frame=requestAnimationFrame(paint);
  }
  controls.addEventListener('change',schedule);
  function size(){
    if(!view || lost) return;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w || !h) return;
    const rad=Math.PI/180;
    camera.aspect=w/h;
    const horizontal=view[6];
    camera.fov=Math.max(view[5], 2*Math.atan(Math.tan(horizontal*rad/2)/camera.aspect)/rad);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.25),2,Math.sqrt(2600000/(w*h))));
    if (canvas.width!==Math.floor(w*renderer.getPixelRatio()) || canvas.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    schedule();
  }
  const observer=new ResizeObserver(size);
  observer.observe(stage);
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true;
    observer.disconnect();
    controls.dispose();
    failed();
  });
  function show(next,awning,labels,indoors){
    view=next;
    if(indoors && !room) room=buildParlour();
    const world=indoors?room:scene;
    controls.minAzimuthAngle=indoors?-.69:-Infinity;
    controls.maxAzimuthAngle=indoors ? .69 : Infinity;
    controls.minPolarAngle=indoors ? .66 : 0;
    controls.maxDistance=indoors?11:125;
    if(active!==world || canopy.visible!==awning || !s.map){
      active=world;
      canopy.visible=awning;
      renderer.shadowMap.needsUpdate=true;
    }
    names.replaceChildren();
    names.hidden=!labels;
    pins=view[7].map(([label,...coords])=>{
      const text = english ? namesEn[label] : label;
      const tag=document.createElement(jump[label]?'button':'span');
      if(jump[label]){
        tag.onclick=jump[label];
        tag.setAttribute( 'aria-label',(english?'See ':'去看')+text);
      }
      tag.textContent=text;
      names.append(tag);
      return [new T.Vector3(...coords),tag];
    });
    camera.position.set(...view[3]);
    controls.target.set(...view[4]);
    controls.update();
    size();
  }
  function zoom(factor){
    camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
    controls.update();
  }
  return {show,zoom};
}
