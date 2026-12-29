import * as T from 'three';
import {makeCast,pens} from './cast.js';
import {buildSet} from './sets.js';
import {gallery} from './gallery.js';
import {drawItem} from './items.js';
const {sin,cos,PI,abs,max,min}=Math,rad=PI/180,U=.00535;
const smooth=x=>x*x*(3-2*x);
function blend(a,b,q){
 if(typeof a==='number'&&typeof b==='number')return a+q*(b-a);
 if(Array.isArray(a)&&Array.isArray(b))return a.map((v,i)=>blend(v,b[i],q));
 return q<1?a:b;
}
const poses={
 idle:[[-64,2],[64,2]],wave:[[-64,2],[96,-111,'wave',.35]],point:[[-54,-21],[117,-69,'reach',1.56]],
 hold:[[-52,-24],[89,-48,'palm',.94]],throw:[[-85,-31],[107,-105,'wave',1.10]],
 catch:[[-55,-14,'fist',.17],[106,-46,'cup',-.16]],reach:[[-78,-23,'wave',-1],[84,-115,'wave',.48]],
 cheer:[[-88,-119],[88,-119]],recoil:[[-93,-64,'wave',-.96],[93,-64,'wave',.96]],
 shrug:[[-91,-56,'wave',-1],[91,-56,'wave',1]],crouch:[[-70,24],[70,24]],
 jump:[[-87,-107,'wave',-.6],[85,-122,'wave',.5]],think:[[-51,-13],[25,-76]],fall:[[-109,-62],[107,-65]],
 walk:[[-66,-6],[66,-6]],run:[[-80,-31],[79,-31]]
};
const basic={x:0,z:0,angle:0,scale:1,opacity:1};
const human={...basic,pose:'idle',mood:'smile',lift:0,face:0,look:0,up:0,tilt:0,lean:0,back:false,blink:0};
const item={...basic,y:1,scale:.4,hold:'free'};
function track(o,base){
 let previous=base;
 const rows=o.keys.map(k=>previous={...previous,...k});
 return f=>{
  const i=rows.findIndex(k=>k.frame>f);
  const a=i===-1?rows.at(-1):rows[max(0,i-1)],b=i>0?rows[i]:a;
  const q=a===b?0:smooth((f-a.frame)/(b.frame-a.frame));
  const state={};for(let k of Object.keys(a))state[k]=blend(a[k],b[k],q);
  return {state,a,b,q};
 }
}
function gesture(p,t,side){
 const h=[...(poses[p.pose][side])],r=side===0?-1:1;
 if(p.pose==='wave'&&side){h[0]+=11*sin(12*t);h[3]+=.52*sin(t*12)}
 if(p.pose==='walk'||p.pose==='run'){
  const sw=sin(t*(p.pose==='walk'?8:13))*r;
  h[0]-=sw*32;h[1]-=18*abs(sw)+10*sw;
 }
 if(p.pose==='crouch')h[1]+=8;
 if(p.pose==='throw')h[1]+=5*sin(8*t);
 if(r<0&&p.left)[h[0],h[1]]=p.left;
 if(r>0&&p.right)[h[0],h[1]]=p.right;
 return [h[0],h[1],h[2]||'fist',h[3]||0];
}
export function createStory(canvas,data){
 const g=canvas.getContext('2d',{alpha:false}),pen=pens(g),{figure}=makeCast(g);
 const web=new T.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true});
 web.setSize(canvas.width,canvas.height,false);
 const camera=new T.PerspectiveCamera(36,16/9,.045,120),sets=new Map();
 for(const {set} of data.shots){
  if(sets.has(set))continue;
  const scene=new T.Scene();
  sets.set(set,{scene,anim:set==='museum'?gallery(scene):buildSet(scene,set)});
 }
 const shots=data.shots.map(s=>({...s,actors:s.actors.map(a=>({...a,at:track(a,human)})),props:s.props.map(p=>({...p,at:track(p,item)}))}));
 const project=(x,y,z)=>{
  const v=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
  const scale=540/Math.tan(camera.fov*rad/2)/max(.02,-v.z),depth=-v.z;
  v.applyMatrix4(camera.projectionMatrix);
  return {x:960+v.x*960,y:540-540*v.y,scale,depth};
 };
 function draw(frame){
  const s=shots.find(x=>x.start<=frame&&frame<x.end);
  if(!s)throw Error('Frame outside timeline');
  const {scene,anim}=sets.get(s.set),t=frame/data.fps;
  const cam=blend(s.camera,s.to,smooth((frame-s.start)/max(1,s.end-s.start-1)));
  const [cx,cy,cz,x,y,z,fov,roll]=cam;
  camera.position.set(cx,cy,cz);camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(x,y,z);
  camera.rotateZ(roll*rad);camera.updateMatrixWorld();
  anim(t,0);web.render(scene,camera);
  g.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0);g.lineCap='round';g.lineJoin='round';
  g.drawImage(web.domElement,0,0,1920,1080);
  const edge=g.createRadialGradient(960,460,490,960,480,1190);
  edge.addColorStop(0,'#38175800');edge.addColorStop(1,'#32145742');g.fillStyle=edge;g.fillRect(0,0,1920,1080);
  const hands={},layers=[];
  for(const actor of s.actors){
   const {a,b,q,state:v}=actor.at(frame),cast=data.cast[actor.id];
   const i=Object.keys(data.cast).indexOf(actor.id),u=t+i*1.53;
   const action=type=>blend(+(a.pose===type),+(b.pose===type),q);
   const fast=action('run'),walk=action('walk'),step=sin(t*13)*fast+sin(t*8)*walk,air=action('jump')+action('fall');
   const lift=v.lift+abs(step)*(.045*walk+.10*fast);
   const feet=project(v.x,0,v.z),root=project(v.x,113*U*v.scale+lift,v.z);
   if(root.depth<=.02)throw Error('Actor behind camera in frame '+frame);
   let mirror=v.face<-.05?-1:1;
   const catching=action('catch');
   const active=s.props.filter(p=>['apple','ball','donut'].includes(p.kind)).map(p=>p.at(frame));
   const destination=active.flatMap(o=>[o.a.hold,o.b.hold]).find(h=>h.startsWith(actor.id+'.'));
   if(catching>.5&&destination)mirror=destination.endsWith('.L')?-1:1;
   const impulse=active.reduce((peak,obj)=>{
    const settle=obj.a.frame;
    if(!obj.a.hold.startsWith(actor.id+'.')||!s.props.some(p=>p.keys.find(k=>k.frame===settle&&k.hold===obj.a.hold&&settle>s.start)))return peak;
    const dt=(frame-settle)/data.fps;
    return max(peak,dt<.27?sin(PI*dt/.27):0);
   },0)*catching;
   const angle=rad*(v.angle-roll),sc=root.scale*U*v.scale;
   let arms=[0,1].map(j=>{
     const side=mirror<0?1-j:j;
     const one=gesture(a,u,side),two=gesture(b,u,side);
     const blendArm=blend(one,two,q);
     if(q>=.5)blendArm[2]=two[2];
     blendArm[0]*=mirror;blendArm[3]*=mirror;
     const which=actor.id+(j?'.R':'.L');
     const grip=active.some(({a,b,q})=>a.hold===which&&(q<.12||b.hold===which)||b.hold===which&&q>.86);
     const nearHand=side===1;
     if(catching>0&&nearHand){
       blendArm[0]+=mirror*(2*sin(t*5)*catching-12*impulse);
       blendArm[1]+=catching*1.8*cos(t*5)+9*impulse;
     }
     if(grip){blendArm[2]='cup';blendArm[3]=-.11*(j?1:-1)}
     const hx=blendArm[0],hy=blendArm[1];
     hands[actor.id+(j?'.R':'.L')]={x:root.x+sc*(hx*cos(angle)-hy*sin(angle)),y:root.y+sc*(hx*sin(angle)+hy*cos(angle)),scale:root.scale,depth:root.depth};
     return blendArm;
   });
   const p={time:u,directed:true,role:actor.role||actor.id,back:v.back,yaw:v.face,look:v.look,up:v.up,mood:v.mood,
    left:arms[0],right:arms[1],lean:v.lean+8*mirror*fast+sin(3*u)*1.5+mirror*(7*catching-10*impulse),
    headTilt:rad*v.tilt+.025*sin(u*3.7)+action('think')*.16,wind:sin(7*u)*(.15+fast+air),
    drop:2.1*sin(4.5*u)+action('crouch')*30+action('shrug')*6,
    blink:max(v.blink,max(0,1-abs((u+.42)%3.9-3.28)/.076)),
    footL:[-27-35*step-30*air,96-31*max(0,step)-air*(39+14*sin(t*9)),.35*step-air*.5],
    footR:[27+35*step+30*air,96-31*max(0,-step)-air*(39-14*sin(t*9)),.35*step+air*.5]};
   pen.move(feet.x,feet.y,-roll*rad,feet.scale*U*v.scale);
   g.globalAlpha=v.opacity/(1+max(0,lift));
   for(let [w,h,c] of [[97,16,'#49214713'],[84,14,'#49214723'],[63,11,'#32152835']])pen.oval(0,0,w,h,c,null);
   pen.pop();
   layers.push({depth:root.depth,draw(){
    pen.move(root.x,root.y,angle,sc);g.globalAlpha=v.opacity;figure(cast,p);pen.pop();
   }});
  }
  for(const prop of s.props){
    const {a,b,q,state:v}=prop.at(frame);
    if(v.opacity<=0)continue;
    const pos=p=>{
      if(p.hold==='free')return project(p.x,p.y,p.z);
      const hand=hands[p.hold];
      const mounted=prop.kind==='custom' && s.props.some(part=>['ball','apple','donut'].includes(part.kind)&&part.keys.some(k=>k.hold===p.hold));
      if(!mounted&&!['ball','apple','donut'].includes(prop.kind))return hand;
      const shift=hand.scale*v.scale;
      return {...hand,x:hand.x+(p.hold.endsWith('R')?1:-1)*shift*.11,y:hand.y-shift*.55};
    };
    const start=pos(a),end=pos(b);
    const {x,y,scale,depth}=a.hold===b.hold?pos(v):Object.fromEntries(['x','y','scale','depth'].map(k=>[k,blend(start[k],end[k],q)]));
    if(depth<.02)throw Error('Prop behind camera in frame '+frame);
    layers.push({depth:depth-.015,draw(){
     pen.move(x,y,rad*(v.angle-roll),scale*v.scale/100);
     g.globalAlpha=v.opacity;drawItem(pen,prop,t);pen.pop();
    }});
  }
  layers.sort((a,b)=>b.depth-a.depth).forEach(l=>l.draw());
 }
 return {draw,dispose(){web.dispose();web.forceContextLoss()}};
}
