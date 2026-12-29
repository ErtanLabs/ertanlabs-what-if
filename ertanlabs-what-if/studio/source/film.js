// A fifteen-second acting study. All cuts and contacts are on a 30 fps timeline.
import * as T from 'three';
import {gallery} from './gallery.js';
import {defaultCast,makeCast,pens} from './cast.js';
export {defaultCast};
const {PI,sin,cos,min,max,abs}=Math;
const clamp=x=>min(1,max(0,x)),mix=(a,b,f)=>a+(b-a)*f;
function ease(x){x=clamp(x);return x*x*(3-2*x)}
export function createFilm(canvas){
 const g=canvas.getContext('2d',{alpha:false});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,16/9,.045,120);
 const web=new T.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true});
 web.setSize(canvas.width,canvas.height,false);
 const set=gallery(scene), {path:P,line:L,oval:O,box:B,move:M,pop:R,grad:G,gleam}=pens(g);
 const {figure,head,badge,glove}=makeCast(g);
 const dark='#211834',amber='#ffb722',snow='#fffef2',unit=.00535;
 const position=new T.Vector3();
 let t,f,cast;
 function ramp(a,b){return ease((t-a)/(b-a))}
 function hit(a,b,c){return ramp(a,b)*(1-ramp(b,c))}
 function lens(x,y,z,tx,ty,tz,fov,roll=0,doors=0){
  camera.position.set(x,y,z);camera.fov=fov;camera.updateProjectionMatrix();
  camera.lookAt(tx,ty,tz);camera.rotateZ(roll);camera.updateMatrixWorld();
  set(t,doors);web.render(scene,camera);g.drawImage(web.domElement,0,0,1920,1080);
  // Sunlit motes stay in world space as the camera tracks.
  for(let j=0;j<47;j++){
   const a=where(5.2*sin(9*j)+.1*sin(j+t),1.7+1.62*sin(j*3.72+t*.31),-1.25+sin(j*5.33));
   g.globalAlpha=.5+.31*sin(t*2+j);
   O(a.x,a.y,1+j%3,1+j%3,'#fffbd9',null);
  }
  g.globalAlpha=1;
  const vignette=g.createRadialGradient(960,450,430,960,460,1210);
  vignette.addColorStop(0,'#48296000');vignette.addColorStop(1,'#34155744');
  g.fillStyle=vignette;g.fillRect(0,0,1920,1080);
 }
 function where(x,y,z){
  position.set(x,y,z).project(camera);
  return {x:960+960*position.x,y:540-540*position.y,
    size:540*unit/(Math.tan(camera.fov*PI/360)*(-camera.matrixWorldInverse.elements[14]-
    camera.matrixWorldInverse.elements[2]*x-camera.matrixWorldInverse.elements[6]*y-camera.matrixWorldInverse.elements[10]*z))};
 }
 function ground(x,z,size=1,lift=0){
  const v=where(x,.005,z);
  M(v.x,v.y,-camera.rotation.z,v.size*size);
  g.globalAlpha=1/(1+lift);
  for(let [w,h,col] of [[99,17,'#49214714'],[85,14,'#4921471c'],[67,12,'#4921472d']])O(0,0,w,h,col,null);
  if(lift<.08)for(let i of [-1,1])O(i*31,0,32,7,'#32152854',null);
  R()
 }
 function actor(id,x,z,scale,lift,p,props,personal=cast[id]){
  const pos=where(x,lift+113*unit*scale,z);
  M(pos.x,pos.y,(p.spin||0)-camera.rotation.z,pos.size*scale*(p.stretchX||1),pos.size*scale*(p.stretchY||1));
  figure(personal,{role:id,...p});if(props)props(personal,p);R()
 }
 function impact(x,y,q){
  if(q<=0)return;M(x,y,0,q);
  for(let i=0;i<7;i++){
   M(0,0,i*PI*2/7+.12);P('M-5 -32 L-6 -62 L0 -52 L6 -89 L7 -34Z',i%2?snow:'#ffd12c',dark,3);R()
  }R()
 }
 function marks(x,y,q,d=1){
  if(q<=0)return;M(x,y,0,q*d,q);
  for(let i=-1;i<2;i++){M(0,0,i*.46+.8);P('M-2 -16 L-6 -48 Q0 -56 6 -48 L2 -16Z','#ffce31',dark,2.7);R()}R()
 }
 function dust(x,z,q){
  if(q===0||q>=1)return;
  const pos=where(x,0,z);
  M(pos.x,pos.y,-camera.rotation.z,pos.size);g.globalAlpha=1-q*q;
  for(let i of [-1,1])for(let j=0;j<4;j++){
    const k=(j+1)/4,a=q*(j+3)*39+33,b=(1-q)*k*23+1;
    O(i*a,-q*(15+j*4)*abs(sin(q*PI)),b*1.45,b,'#fff9df','#f4c783',1.3)
  }R()
 }
 function sweep(pose,w){
  const x=15+22*w;
  pose.right=[x+26,-52];pose.left=[x-43,-19];
  return ()=>{
   // The shaft goes through both palms. The bristles stay on the floor.
   const path='M'+(x+111)+' -93 L'+(x-204)+' 58';
   L(path,dark,16);L(path,'#c27640',9);L(path,'#f5b451',3);
   M(x-202,54);
   P('M-29 15 L30 15 L49 53 L19 53 L12 44 L12 53 H-39Z','#ffbe37',dark,4);
   for(let j=-2;j<=3;j++)L('M'+j*10+' 26 l'+j*2+' 19','#d58422',3);
   B(-37,-2,74,24,9,'#ee6442',dark,4);B(-12,-8,29,18,5,amber,dark,3);R();
   for(let a of [pose.right,pose.left]){M(...a);glove(cast.partner,{role:'partner'});R()}
  }
 }
 function testGravity(){
  const sweepPhase=cos(t*7.3), turn=ramp(1.45,1.605)-ramp(2.885,3.042),
    sw=mix(sweepPhase,-.48,ramp(1.31,1.5)-ramp(2.98,3.17)), fall=clamp((t-1.815)/(68/30-1.815)),
    jump=ramp(3.14,3.89),squash=hit(2.23,2.30,2.46),
    lift=(1-fall*fall)*(1.03+.11*sin(t*3.65))+jump*1.24+.116*hit(2.315,2.432,2.61),
    worry=ramp(1.73,1.94),recoil=hit(1.46,1.62,1.93),air=clamp(1-fall+2*jump);
  const close=f>=38&&f<53;
  if(close)lens(-.1,1.46,1.97-.22*ramp(1.25,1.76),-1.014,1.41,0,34,-.05*recoil);
  else if(f<38)lens(2.26-1.84*ramp(-.28,1.63),1.46,5.55-.79*ramp(-.28,1.7),0,1.55,0,39,-.042+.045*t);
  else lens(-1.83+1.54*ramp(1.54,4.03),1.05+.57*jump,4.8+.64*jump,.02,1.42+.29*jump-.075*squash,0,39,.024-.055*jump);
  const partner={yaw:-.44+1.29*turn,look:-.7+1.69*turn,up:.83-1.72*turn+1.29*fall*turn,
     lean:8*sw-10*recoil,headTilt:.07*sw-.20*turn+.11*fall,drop:3*sw,
     mood:turn>.4?(fall>.92?'flat':'gasp'):'smile',blink:max(hit(.61,.68,.76),hit(1.407,1.48,1.54),hit(2.88,2.94,3.01))};
  const props=sweep(partner,sw);
  ground(-1.014,0);ground(.93,0,1,lift);
  actor('partner',-1.014,0,1,0,partner,props);
  if(recoil>0){
   let pt=where(-.55,1.72,0);
   M(pt.x,pt.y,0,pt.size);marks(-4,5,recoil);R()
  }
  const flop=sin(t*10),wave=sin(t*12),start=.5+.5*flop;
  const pose={yaw:-.67,look:-1,up:air*.83-.21,headTilt:.13*air-.14*squash,lean:-7*air,
    spin:(.124+.055*flop)*air-.25*jump,stretchX:1+.17*squash,stretchY:1-.21*squash,
    drop:19*squash,wind:sin(t*11),mood:squash>.36?'squint':(fall>.9&&air<.15?'flat':worry>.34||jump>0?'shock':'gasp'),
    blink:hit(2.56,2.62,2.68),left:[-64-35*air,-7-air*(94+27*wave),air>.01?'wave':'fist',-.77],
    right:[64+29*air,-13-air*(83-29*wave),air>.01?'wave':'fist',.73],
    footL:[-27-43*air,96-air*(38+30*start),-.44*air],footR:[27+38*air,96-air*(68-32*start),.46*air]};
  actor('lead',.93,0,1,lift+.122*squash,pose,()=>{
   if(jump>.26)marks(73,-222,hit(3.21,3.36,3.82));
  });
  dust(.93,0,ramp(2.248,2.64))
 }
function arrival(){
  const q=ramp(3.62,6.23),walk=ramp(3.86,5.29),wave=sin((t-3.91)*13.25),
    hi=ramp(5.24,5.5)-ramp(5.61,6.01),meet=hit(5.355,5.50,5.67),yay=hit(5.45,5.59,5.93);
  lens(-2.82*(1-q),2.98-1.91*q,7.68-4.17*q,0,1.32-.31*q,0,39,0,1);
  const childX=2.08-walk*1.486;
  for(let i=0;i<3;i++){
   const s=[.96,.72,.83][i],k=sin(13*t+i*1.78),sign=i<2?1:-1,
      x=sign*([.76,2.7,2.56][i]+[1.56,2.34,1.65][i]*walk),z=-1.16-(i%2)*1.12;
   const pal=[{style:'round',hair:'#46417f',skin:'#fffbff',coat:'#e76b98',cut:'bob'},
     {style:'round',hair:'#f39622',skin:'#fffbff',coat:'#476fea',cut:'crop'},
     {style:'round',hair:'#413446',skin:'#fffbff',coat:'#08a797',cut:'curl'},cast.visitor][i];
   ground(x,z,s);
   actor('extra',x,z,s,abs(k)*.06,{yaw:sign*.91,look:sign,headTilt:.04*k,back:i===1,behindL:true,
    mood:i===2?'grin':'smile',left:[-52+33*k,-8],right:[52-33*k,-8],footL:[-26+k*26,96-max(0,k)*32,0],footR:[26-k*26,96-max(0,-k)*32,0]},null,pal)
  }
  ground(-.54,0);ground(childX,0,.76);
  const highLeft=where(-.54,unit*113,0),highRight=where(childX,.76*unit*113,0),
    xTarget=highLeft.x+highLeft.size*(108-12*(1-meet)), yTarget=highLeft.y-highLeft.size*73,
    kidX=(xTarget-highRight.x)/(.76*highRight.size)+15,kidY=(yTarget-highRight.y)/(.76*highRight.size);
  actor('lead',-.54,0,1,0,{yaw:.69,look:.95,up:.57,headTilt:.09+.09*hi,lean:12*hi,drop:3*wave+9*hi,mood:yay>.15?'laugh':'smile',
   left:[-58,-2],right:[mix(67,108,hi),mix(4,-73,hi),hi>.32?'palm':'fist',.12*hi]});
  actor('visitor',childX,0,.76,.025*abs(wave)*(1-walk)+.06*yay,{
    yaw:-.77,look:-.87,up:-.82,lean:-7*hi,headTilt:-.11*hi,wind:yay,
    mood:hi>.84?'yay':'grin',left:[mix(-63,kidX,hi),mix(-21,kidY+6*yay,hi),hi>.32?'palm':'fist',-.12*hi],
    right:[67+18*hi,-1-52*hi,'wave',1.12],
    footL:[-31+19*wave*(1-walk),96-22*max(wave,0)*(1-walk),-.11*hi],
    footR:[31-19*wave*(1-walk),96+22*min(wave,0)*(1-walk),.25*hi]});
  M(xTarget+highLeft.size*8,yTarget-highLeft.size*19,0,highLeft.size*.69);
  impact(0,0,hit(5.4667,5.506,5.78));R()
 }
 function polish(){
  let rub=sin((t-6.52)*18.9)*(ramp(6.33,6.5)-ramp(7.03,7.17)),down=ramp(7.10,7.35),q=ramp(6.1,7.86),spark=hit(7.08,7.26,7.69);
  lens(.58-.5*q,1.61-.44*q,2.47-.95*q,0,1.14-.24*q,0,37,.044*q);
  const x=20+rub*17+down*56,y=-35+rub*8+down*44;
  actor('lead',0,0,1,0,{yaw:.19,look:.29,up:1,mood:down>.5?'worry':'focus',
    blink:hit(7.17,7.22,7.28),headTilt:.15+.035*rub-.08*down,lean:8,
    left:[-55,-9],right:[x+9,y+8]},()=>{
      M(x,y,-.27+.12*rub);
      P('M-25 -23 Q-4 -15 18 -23 L25 36 L9 29 L-19 37 Q-12 10 -25 -23Z','#81ebed',dark,3);
      L('M-18 -16 L-9 25 M-8 -9 L-3 22','#3c95c7',3);
      M(8,3,.23);glove(cast.lead,{});R();R();
      if(spark>0)gleam(28,-51,32*spark,snow)
  })
 }
 function mirror(){
  let q=ramp(7.6,9.8),look=ramp(7.91,7.99)-2*ramp(8.28,8.36)+ramp(8.68,8.75),
    shake=sin(t*66)*ramp(8.73,8.97),s=3.95+q*.89;
  M(960+shake*2,540+8*sin(t*6),-.095,s);
  B(-390,-190,780,380,0,cast.lead.coat,null);
  P('M-222 -200 L-168 -200 V200 H-222Z','#15122844',null);
  L('M-177 -200 V200 M-143 -200 V200',dark,5);
  for(let i=-13;i<14;i++)B(-176,i*16,21,10,2,amber,dark,2.5);
  P('M42 -182 L195 -160 L142 -80Z',amber,dark,5);
  P('M66 140 L185 51 L210 65 L83 169Z','#00000036',dark,4);
  O(4,7,104,104,'#391d4f55',null);
  O(0,0,104,104,G(-58,-82,60,86,'#fffbba','#ed832d','#fbd045','#fff6b7','#c05a1e'),dark,4.2);
  O(0,0,94,94,null,'#97401a',2.5);O(0,0,89,89,G(0,-80,0,85,'#2d3674','#87e6ff','#dcfffb'),dark,3);
  for(let i=0;i<8;i++){M(0,0,i*PI/4);O(0,98.7,2.3,2.3,'#ffed9e',dark,1);R()}
  g.save();g.beginPath();g.arc(0,0,87.5,0,2*PI);g.clip();
  M(3*shake,27+2*shake,-.07*look,-.895,.895);
  head(cast.lead,{mood:q<.59?'worry':'shock',blink:max(hit(8.5,8.58,8.65),hit(9.15,9.21,9.28)),look:look,up:.13,yaw:.22*look,wind:sin(t*5)});R();
  P('M-108 -24 L-30 -93 L-7 -93 L-105 -2Z M-99 15 L4 -93 L13 -93 L-99 26Z M7 99 L96 11 L98 40 L26 99Z','#ffffff60',null);
  O(0,0,88,88,'#4d98f317',null);g.restore();
  gleam(-72,-55,18+4*sin(t*6),snow);R()
 }
 function goodbye(){
  const q=ramp(9.67,11.98),w=sin(t*14),door=1-ramp(11.06,11.67),walk=ramp(10.27,11.25);
  lens(-.36+q*.32,1.65-.33*q,2.45-.71*q,.055,.98,-4.4,26,-.015,door);
  g.save();
  const edge1=where(-1.65*door,0,-6.23),edge2=where(1.65*door,0,-6.23);
  if(door<1){g.beginPath();g.rect(edge1.x,0,edge2.x-edge1.x,1080);g.clip()}
  const z=-4.21-2.6*walk;
  ground(.49,z,.89);
  actor('visitor',.49,z,.89,.04*abs(w),{
    yaw:-.28,look:-.6,up:-.32,headTilt:.09*w,lean:4*w,mood:walk<.65?'yay':'grin',
    left:[-95-10*w,-106-11*w,'wave',-.48+.63*w],right:[68,2],
    footL:[-26-9*w,96-max(0,w)*27,-.11],footR:[26+9*w,96-max(0,-w)*27,.11]});
  g.restore();
  actor('lead',-.91,0,1,0,{yaw:.64,back:true,headTilt:-.08-.04*w,
    right:[93+14*w,-105+10*w,'wave',.58-.5*w],left:[-70,-3]})
 }
 function missedStep(){
  const k=hit(11.87,12.29,12.64),d=ramp(12.28,12.62),rise=ramp(12.66,13.8),float=ramp(13.56,15.12),
   w=sin(t*11),s=hit(12.58,12.66,12.78),lift=-.024*k+.32*rise+1.31*float;
  let x=-.30+.28*d+.19*float;
  if(f<406)lens(-.58+.72*d,.23+.16*rise,1.92+.32*rise,x+.04-.155*d+.105*rise,.29+.13*rise,0,25,-.034);
  else lens(.35+2.75*float,1.19+1.64*float,4.25+1.56*float,.12,1.41+.80*float,0,39,-.048-.138*float);
  ground(x,0,1,lift);
  actor('lead',x,0,1,lift,{yaw:.48-.76*float,up:1,look:-.09-.8*float,
    spin:-.12*rise-.29*float,wind:w,headTilt:.09+.05*w,drop:10*s,lean:6*w,
    mood:float>.49?'shock':'gasp',left:[-73-26*float,2-rise*65+27*w*float,'wave',-1.1],
    right:[72+19*float,-20-rise*94+16*w*float,'wave',.92],
    footL:[-29-52*d+32*rise+18*float,96+4*k-9*d-25*rise-22*float*w,.02+.31*d],
    footR:[29+37*k+32*rise,96-49*k-21*rise+11*w*float,-.68*k+.41*rise]},
   ()=>{marks(-82,-229,hit(13.52,13.74,14.28),-1)});
 }
 function draw(time,colors=defaultCast){
  cast=colors;f=max(0,min(452,Math.round(time*30)));t=f/30;
  g.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0);g.lineJoin='round';g.lineCap='round';
  if(f<116)testGravity();
  else if(f<185)arrival();
  else if(f<232)polish();
  else if(f<292)mirror();
  else if(f<355)goodbye();
  else missedStep();
 }
 return {draw};
}
