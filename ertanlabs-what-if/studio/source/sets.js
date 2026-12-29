import * as T from 'three';

// All set pieces are generated locally. The origin is the actors' floor mark.
// The static geometry shares vertex colors and two draw calls per location.
const {PI,sin,cos}=Math, TAU=PI*2;
const navy='#24325a', jade='#218f90', brass='#efa844', linen='#fff0cd', coral='#f85646';
function noise(seed) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function canvasMap(w,h,draw){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  draw(a.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(a);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function gradient(c,y0,y1,...colors){
  const g=c.createLinearGradient(0,y0,0,y1);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function oval(c,x,y,rx,ry,fill){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();
}
function glow(c,x,y,r,middle,edge){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,middle);g.addColorStop(1,edge);
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function panorama(evening){
  const r=noise(270);
  return canvasMap(4096,1024,(c,w,h)=>{
    c.fillStyle=evening?
      gradient(c,0,815,'#35317d','#734da8','#d475c1','#ff9999','#ffc46f','#fff1ad'):
      gradient(c,0,810,'#3166cd','#2b9be6','#5ac9fc','#91e2ff','#e3fffa');
    c.fillRect(0,0,w,h);
    const x=w*.496, y=evening?551:241;
    glow(c,x,y,280,'#fffed8de','#ffe7a000');
    oval(c,x,y,45,45,'#fffedd');
    for(let i=0;i<56;i++){
      const cx=r()*w,cy=135+r()*444,sz=.35+r()*.92;
      c.save();c.translate(cx,cy);c.scale(sz,sz);
      c.beginPath();c.moveTo(-136,0);c.quadraticCurveTo(-114,-13,-75,-14);
      c.bezierCurveTo(-65,-33,-35,-37,-26,-26);c.bezierCurveTo(-23,-91,50,-72,57,-32);
      c.quadraticCurveTo(93,-46,115,-15);c.quadraticCurveTo(162,-14,174,0);
      c.quadraticCurveTo(43,12,-136,0);
      c.fillStyle=evening?gradient(c,-70,2,'#b96aa675','#ffd2aca0'):gradient(c,-64,4,'#ffffffe6','#ffffff64');
      c.fill();c.restore();
    }
    const layers=evening?['#d47d96','#a55d91','#614e85']:['#96cef1','#78bbdf','#63a2cf'];
    for(let j=0;j<3;j++)for(let i=-8;i<w;){
      const ww=25+r()*54,yy=(evening?580:646)+j*86-r()*119;
      c.fillStyle=layers[j];c.fillRect(i,yy,ww,470);
      c.fillRect(i+ww*.24,yy-11,ww*.48,16);
      if(r()<.19){c.fillRect(i+ww*.39,yy-29,ww*.22,32);c.fillRect(i+ww*.5,yy-65,2,70)}
      c.fillStyle='#ffc98266';c.fillRect(i,yy,ww*.24,470);
      c.fillStyle=evening?'#ffdd9caa':'#ebfff770';
      for(let nx=i+7;nx<i+ww-4;nx+=10)for(let ny=yy+9;ny<yy+220;ny+=12)if(r()<.38)c.fillRect(nx,ny,5,6);
      i+=ww+r()*11;
    }
  });
}

function workshop(scene){
  const block=new T.BoxGeometry(),bead=new T.SphereGeometry(1,10,7),
        bud=new T.SphereGeometry(1,7,4), shapes=new Map(), staticBatches=[];
  const active=[];
  function part(geometry,material,x,y,z,root=scene){
    const obj=new T.Mesh(geometry,material);obj.position.set(x,y,z);root.add(obj);return obj;
  }
  function batch(parent=scene,flat=false){
    const pos=[],rgb=[],nrm=[],index=[], v=new T.Vector3(),col=new T.Color(),
          loc=new T.Matrix4(),mat=new T.Matrix4(),rot=new T.Matrix3(),up=new T.Vector3(0,1,0);
    const frame=(x=0,y=0,z=0,yaw=0)=>loc.makeRotationY(yaw).setPosition(x,y,z);
    function geometry(g,x,y,z,a,b,d,color,angles=[]){
      if(angles.isQuaternion)mat.makeRotationFromQuaternion(angles);
      else mat.makeRotationFromEuler(new T.Euler(...angles));
      mat.scale(v.set(a,b,d));mat.setPosition(x,y,z);mat.premultiply(loc);
      rot.getNormalMatrix(mat);col.set(color);
      const o=pos.length/3,p=g.attributes.position,n=g.attributes.normal;
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(mat);pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(rot);nrm.push(v.x,v.y,v.z);
        rgb.push(col.r,col.g,col.b);
      }
      if(g.index)for(let i=0;i<g.index.count;i++)index.push(o+g.index.getX(i));
      else for(let i=0;i<p.count;i++)index.push(o+i);
    }
    const box=(x,y,z,a,b,d,color,rx=0,ry=0,rz=0)=>geometry(block,x,y,z,a,b,d,color,[rx,ry,rz]);
    const ball=(x,y,z,a,b,d,color,tilt=0)=>geometry(Math.max(a,b,d)<.17?bud:bead,x,y,z,a,b,d,color,[0,0,tilt]);
    function round(x,y,z,top,bottom,h,color,rx=0,n=16){
      const r=Math.max(top,bottom), key=[top/r,bottom/r,n].join(':');
      if(!shapes.has(key))shapes.set(key,new T.CylinderGeometry(top/r,bottom/r,1,n));
      geometry(shapes.get(key),x,y,z,r,h,r,color,[rx,0,0]);
    }
    function rod(x,y,z,u,w,k,r,color){
      const dir=new T.Vector3(u-x,w-y,k-z),length=dir.length();
      if(!shapes.has('rod'))shapes.set('rod',new T.CylinderGeometry(1,1,1,8));
      geometry(shapes.get('rod'),(x+u)/2,(y+w)/2,(z+k)/2,r,length,r,color,
        new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
    }
    function hoop(x,y,z,r,w,color,rx=0,ry=0,rz=0){
      const arc=new T.TorusGeometry(r,w,5,44);
      geometry(arc,x,y,z,1,1,1,color,[rx,ry,rz]);arc.dispose();
    }
    function finish(){
      if(!pos.length)return;
      const g=new T.BufferGeometry();
      g.setIndex(index);
      for(const [key,array] of [['position',pos],['normal',nrm],['color',rgb]])
        g.setAttribute(key,new T.Float32BufferAttribute(array,3));
      const material=flat?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true});
      part(g,material,0,0,0,parent);
      pos.length=nrm.length=rgb.length=index.length=0;
    }
    staticBatches.push(finish);return {frame,box,ball,round,rod,hoop,geometry};
  }
  const solid=batch(),light=batch(scene,true);
  function at(x=0,y=0,z=0,yaw=0){solid.frame(x,y,z,yaw);light.frame(x,y,z,yaw)}
  function animate(x,y,z,f,flat=false){
    const pivot=new T.Group();scene.add(pivot);pivot.position.set(x,y,z);
    active.push(t=>f(pivot,t));return batch(pivot,flat);
  }
  function finish(){
    staticBatches.forEach(f=>f());
    shapes.forEach(g=>g.dispose());block.dispose();bead.dispose();bud.dispose();
    const step=t=>active.forEach(f=>f(t));
    step(0);return step;
  }
  return {...solid,light,part,at,animate,finish,scene};
}
function landscape(scene,W,kind){
  const r=noise(74),park=kind==='park',lab=kind==='classroom',night=kind==='street';
  scene.background=new T.Color(night?'#ffc499':'#b0eeff');
  scene.fog=new T.Fog(night?'#ffa184':'#cdf7ff',9,night?29:33);
  const key=new T.DirectionalLight(night?'#ffc489':'#ffedbc',night?1.88:1.72);
  key.position.set(-4,8,-2);
  const rim=new T.DirectionalLight(night?'#d4bcf8':'#d1e3ff',1.38);rim.position.set(5,5,6);
  scene.add(new T.HemisphereLight('#fff6ff',night?'#fa8586':'#f8c0af',1.87),key,rim);
  W.part(new T.CylinderGeometry(24,24,22,88,1,true),
    new T.MeshBasicMaterial({map:panorama(night),side:T.BackSide,fog:false}),0,6.8,0);
  // The canvas X and Y axes map to world X and Z. A shadow is baked under each prop.
  const side=lab?18:36;
  let c;
  const tex=canvasMap(2560,2560,(ctx,w)=>{
    c=ctx;c.translate(w/2,w/2);c.scale(w/side,w/side);
    c.fillStyle=park?'#a6dd62':night?'#ba7b84':'#d39259';c.fillRect(-18,-18,36,36);
    if(park){
      for(let i=0;i<5800;i++){
        const x=r()*30-15,z=r()*20-15;
        oval(c,x,z,r()*.16,.015+r()*.055,i%2?'#d6f178':'#77c35e');
      }
      for(const [w,col] of [[5.5,'#73b461'],[5.25,'#e7b578'],[5,'#ffe1a7']]){
        c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';
        c.beginPath();c.moveTo(-21,0);c.lineTo(20,0);c.stroke();
        c.lineWidth=w*.42;c.beginPath();c.moveTo(-.72,-1.7);
        c.bezierCurveTo(-2,-5,8,-6,3,-16);c.stroke();
      }
      for(let i=0;i<480;i++)oval(c,r()*26-13,r()*4.9-2.45,.02+r()*.052,.014,i%3?'#f2c893':'#fff1c1');
      for(let i=0;i<310;i++){
        const x=r()*24-12,z=r()*3.5-5.7;
        oval(c,x,z,.027+r()*.052,.023,['#fff9e8','#ff9653','#ffdd62'][i%3]);
      }
    }else if(night){
      for(let row=-46;row<46;row++)for(let col=-25;col<25;col++){
        const x=.8*col+(row%2)*.4,z=.4*row;
        c.fillStyle=['#da9591','#e4a79a','#e8ab9b','#dda394'][Math.floor(4*r())];
        c.fillRect(x+.007,z+.008,.786,.384);
        c.fillStyle='#ffe8b64d';c.fillRect(x+.007,z+.01,.786,.017);
      }
      c.fillStyle=gradient(c,-16,3,'#ffca887f','#ffe69561','#4d498232');c.fillRect(-18,-18,36,36);
      for(const s of [-1,1]){
        c.fillStyle='#5444784a';c.beginPath();c.moveTo(1.4*s,-15);c.lineTo(8*s,-15);
        c.lineTo(12*s,6);c.lineTo(.36*s,6);c.fill();
      }
    }else{
      for(let i=-27;i<27;i++)for(let j=-5;j<=5;j++){
        const x=j*2.25-.75*(i%3),z=i*.34;
        c.fillStyle=['#f2c486','#f9d296','#fad6a0','#f2bf83'][Math.floor(r()*4)];
        c.fillRect(x+.005,z+.004,2.24,.332);
        c.fillStyle='#dd86583a';c.fillRect(x+r()*.5,z+.04+r()*.26,1.4,.01);
      }
      c.save();c.transform(1,0,-.46,1,0,0);
      for(let i=-2;i<3;i++){
        c.fillStyle=gradient(c,-5,3,'#fff5b9a5','#fff2a969','#ffef9300');c.fillRect(i*3-.6,-5,1.94,8);
        c.fillStyle='#91516e24';c.fillRect(i*3+.42,-5,.09,7);
      }
      c.restore();
      c.fillStyle=gradient(c,-5,-4,'#46336399','#32295400');c.fillRect(-7,-5,14,1);
    }
  });
  const floor=W.part(new T.PlaneGeometry(side,side),new T.MeshBasicMaterial({map:tex}),0,0,0);
  floor.rotation.x=-PI/2;
  return function shadow(x,z,dx,dz,a=.43,rot=0){
    c.save();c.translate(x,z);c.rotate(rot);c.scale(dx,dz);
    glow(c,0,0,1,'rgba(48,24,86,'+a+')','#231b5700');c.restore();
  };
}
function potted(W,x,y,z,s=1,leaf='#33af7c'){
  const {round,ball}=W;
  round(x,y+.19*s,z,.24*s,.16*s,.38*s,'#ce5545');
  round(x,y+.32*s,z,.257*s,.259*s,.098*s,'#ff9361');
  round(x,y+.386*s,z,.213*s,.21*s,.016*s,'#512944');
  for(let i=-3;i<=3;i++)ball(x+i*.072*s,y+(.71-Math.abs(i)*.065)*s,z+.08*sin(i*2.9)*s,
    .104*s,(.41-.04*Math.abs(i))*s,.087*s,i%2?leaf:'#7bcb54',-.33*i);
}
function tree(W,x,z,s,shade,r,evening=false){
  const {rod,ball,round}=W;
  const leaves=evening?['#247877','#47a16f','#70af5a','#d3ba4a']:['#238d78','#2ea36d','#65c95b','#abdc51'];
  shade(x+.84*s,z+.66*s,2.94*s,1.34*s,.54,.42);
  shade(x,z,.60*s,.27*s,.69);
  W.at(x,0,z);
  round(0,1.37*s,0,.107*s,.245*s,2.74*s,'#955047');
  for(const sign of [-1,1])rod(0,1.36*s,0,.76*s*sign,2.4*s,.14*s,.104*s,'#8f5041');
  ball(0,2.87*s,0,1.54*s,1.11*s,1.06*s,leaves[0]);
  for(let i=0;i<14;i++){
    const a=i*2.4,h=i/13,rad=(1.22-h*.96)*s;
    ball(rad*cos(a),s*(2.46+h*1.48),rad*.74*sin(a),(.68+.19*r())*s,(.49+.21*r())*s,
      .62*s,leaves[1+Math.floor(h*2.9)],a*.14);
  }
  W.at();
}

function parkSet(W,shade){
  const {box,ball,rod,round,at,animate}=W,r=noise(344);
  for(let i=-5;i<=5;i++){
    const x=3.8*i+1.87,z=-11-r()*3;
    tree(W,x,z,(Math.abs(x)<2.7?.58:.85)+r()*.43,shade,r);
  }
  // Open the view behind the performers. Frame it with closer branches.
  for(const s of [-1,1]){
    tree(W,4.75*s,-3.79,1.14,shade,r);
    tree(W,7.56*s,-2.22,1.42,shade,r);
    tree(W,9.18*s,-6.7,1.21,shade,r);
    for(let j=0;j<13;j++){
      const x=s*(1.18+r()*8.7),z=-3.36-r()*1.08;
      shade(x,z,.96,.46,.48);
      ball(x,.18,z,.52+r()*.32,.28+r()*.25,.43,j%2?'#5ebb54':'#3ba66d');
    }
    for(let i=0;i<18;i++){
      const x=s*(1.54+r()*4.7),y=.1+r()*.17,z=-2.75-r()*.48;
      rod(x,0,z,x,y,z,.013,'#208358');
      ball(x,y,z,.082,.061,.072,['#ff7666','#fffbe1','#ffb139','#f59cd3'][i%4]);
      ball(x,y+.02,z+.05,.035,.035,.032,'#ffe045');
    }
  }
  for(let i=-17;i<=17;i++){
    box(i*.85,.42,-9.2,.073,.84,.083,'#469194');
    ball(i*.85,.87,-9.2,.08,.08,.08,'#fff5cb');
  }
  for(let j of [.28,.72])box(0,j,-9.2,30,.066,.062,'#fff4c4');
  // Soft patches of filtered sunlight on either side of the walking path.
  for(const s of [-1,1])for(let j=0;j<44;j++){
    shade((3.07+3.42*r())*s,r()*3.36-2.05,.17+r()*.53,.13+r()*.27,.045+.081*r(),.33);
  }
  // Slatted red park bench.
  at(-3.1,0,-2.03,.19);
  shade(-3.18,-2.06,1.72,.73,.65,-.19);
  for(let i=0;i<4;i++)box(0,.54,-.23+i*.15,2.27,.093,.125,'#fc903c');
  for(let i=0;i<3;i++)box(0,.76+i*.171,-.29-i*.024,2.27,.14,.089,'#d95638',-.14);
  for(const s of [-1,1]){
    for(let k of [-1,1])rod(.88*s,.02,.26*k,.88*s,.5,.2*k,.053,navy);
    box(.88*s,.48,0,.13,.08,.65,navy);
    rod(.88*s,.42,-.21,.88*s,1.13,-.434,.047,navy);
    rod(.88*s,.56,.16,.88*s,.8,.16,.045,navy);
    rod(.88*s,.8,.16,.88*s,.8,-.27,.042,navy);
  }
  at();
  // Slide with scalloped roof and rails.
  at(3.2,0,-5.53,-.31);
  shade(3.2,-5.6,2.79,1.21,.46);
  for(let i of [-1,1])for(let j of [-1,1])round(i*.52,1.28,j*.49,.06,.06,2.56,j===1?'#2388b1':'#126799');
  box(0,1.38,0,1.25,.17,1.2,'#ffb233');
  round(0,2.81,0,.015,1.05,.69,coral,0,8);
  ball(0,3.17,0,.088,.091,.088,'#ffd13e');
  for(let i=0;i<5;i++)box(.94-i*.082,.2+i*.249,0,.22,.14,.85,'#36b7ac');
  box(-1.53,.78,0,2.57,.116,.71,'#ffce3d',0,0,.551);
  box(-2.86,.148,0,.57,.115,.71,'#ffce3d');
  for(let i of [-1,1]){
    rod(-.43,1.59,i*.36,-2.59,.265,i*.36,.078,coral);
    rod(-2.59,.265,i*.36,-3.08,.265,i*.36,.078,coral);
    rod(-.48,1.89,i*.49,.48,1.89,i*.49,.057,'#ffb83d');
  }
  at();
  // A tethered diamond kite rocks above the distant tree line.
  const kite=animate(.15,4.03,-7.5,(g,t)=>{
    g.rotation.z=.22*sin(t*1.48)-.31;g.rotation.y=.13*cos(t*2.37);
    g.position.x=.85*sin(t*.71);g.position.y=4.01+.27*cos(t*1.42);
  },true);
  for(const s of [-1,1])for(const k of [-1,1]){
    const triangle=new T.BufferGeometry();
    let coords=[0,0,.04,s*.48,0,0,0,k*(k<0?.75:.47),0];
    if(s*k<0)coords=[...coords.slice(0,3),...coords.slice(6),...coords.slice(3,6)];
    triangle.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    triangle.computeVertexNormals();
    kite.geometry(triangle,0,0,0,1,1,1,s*k>0?'#ff4757':'#ffc739');triangle.dispose();
  }
  kite.rod(0,.47,.06,0,-.75,.06,.011,linen);
  kite.rod(-.48,0,.06,.48,0,.06,.011,linen);
  for(let i=0;i<6;i++){
    kite.rod(.12*sin(i),-.75-i*.21,0,.12*sin(i+1),-.96-i*.21,0,.013,'#d44848');
    if(i%2)kite.box(.12*sin(i),-.75-i*.21,0,.25,.087,.018,'#ff9234',0,0,i*.27);
  }
}
function chalkboard(c,w,h){
  const r=noise(307);
  c.fillStyle=gradient(c,0,h,'#285d6a','#246965','#174659');c.fillRect(0,0,w,h);
  for(let i=0;i<245;i++){
    c.fillStyle='#fffef508';c.fillRect(w*r(),h*r(),r()*145,1+r()*4);
  }
  c.lineCap='round';c.lineJoin='round';
  function mark(color,thickness,draw){
    c.strokeStyle=color;c.lineWidth=thickness;c.beginPath();draw();c.stroke();
  }
  const white='#f7f7c9',orange='#ffd275',blue='#88eedf';
  for(let i=0;i<3;i++){
    c.save();c.translate(273,220);c.rotate(i*PI/3);
    mark(i===2?blue:white,6,()=>c.ellipse(0,0,161,58,0,0,TAU));
    oval(c,161,0,11,11,orange);c.restore();
  }
  oval(c,280,215,25,25,'#fe9e93');oval(c,249,226,17,17,orange);
  for(let i=0;i<6;i++){
    const x=611+75*cos(PI*i/3),y=209+75*sin(PI*i/3);
    mark(white,6,()=>{c.moveTo(x,y);c.lineTo(611+75*cos(PI*(i+1)/3),209+75*sin(PI*(i+1)/3))});
    oval(c,x,y,14,14,blue);
  }
  mark(orange,5,()=>{c.moveTo(690,208);c.lineTo(792,209);c.lineTo(770,191);c.moveTo(792,209);c.lineTo(770,232)});
  mark(white,8,()=>{
    c.moveTo(886,97);c.lineTo(970,97);c.moveTo(904,101);c.lineTo(904,157);c.lineTo(815,315);
    c.quadraticCurveTo(810,330,832,330);c.lineTo(1021,330);c.quadraticCurveTo(1047,330,1036,311);
    c.lineTo(950,157);c.lineTo(950,101);
  });
  c.fillStyle=orange;c.beginPath();c.moveTo(871,248);c.quadraticCurveTo(925,218,983,246);c.lineTo(1018,311);c.lineTo(835,311);c.fill();
  for(let i=0;i<7;i++)oval(c,905+r()*44,140+r()*150,8,8,blue);
  for(let i=0;i<15;i++){
    const x=65+r()*(w-130),y=i%2?47:387;
    mark('#c9ffea80',4,()=>{c.moveTo(x-8,y);c.lineTo(x+8,y);c.moveTo(x,y-8);c.lineTo(x,y+8)});
  }
}
function classroomSet(W,shade){
  const {box,ball,rod,round,at,animate,part}=W;
  const wood='#aa5c43',cyan='#53bfbd',cream='#ffebbb',r=noise(809);
  box(0,5.16,0,16,.21,18,cream);
  for(let side of [-1,1]){
    at(7.13*side,0,0,-side*PI/2);
    box(0,2.5,-.16,18,5.2,.28,cream);
    box(0,.64,.03,18,1.28,.12,cyan);
    box(0,1.27,.12,18,.082,.12,'#407e82');box(0,.11,.12,18,.19,.15,'#245868');
    for(let n=-5;n<6;n++){
      const x=n*1.59;
      box(x,2.65,.04,1.33,1.86,.09,wood);
      box(x,2.65,.096,1.19,1.72,.04,linen);
      const design=(n+6)%3;
      if(design===0){
        ball(x,2.64,.13,.366,.36,.027,'#ff845a');
        const ellipse=new T.TorusGeometry(.47,.022,5,32);
        W.geometry(ellipse,x,2.64,.155,1,.35,1,navy,[0,0,.3]);ellipse.dispose();
        ball(x+.261,3.224,.13,.087,.087,.027,jade);
        ball(x-.25,2.065,.129,.071,.071,.027,brass);
      }else if(design===1){
        for(let k=0;k<5;k++){
          const u=x+cos(k*TAU/5)*.333,v=2.66+sin(k*TAU/5)*.36;
          rod(x,2.66,.126,u,v,.126,.021,navy);ball(u,v,.129,.113,.113,.031,[coral,jade,brass,navy,coral][k]);
        }
        ball(x,2.66,.145,.172,.172,.035,'#348ac0');
      }else{
        rod(x,2.07,.124,x,3.17,.124,.022,jade);
        for(let k=0;k<5;k++)ball(x+(k%2?-1:1)*.17,2.31+k*.18,.142,.21,.107,.025,k%2?jade:'#80c75a',k%2?-.52:.52);
      }
    }
  }
  at();
  box(0,2.56,-5.29,5.35,5.16,.36,cream);
  box(0,.65,-5.108,14.4,1.35,.24,cyan);
  for(let i=-17;i<=17;i++)box(.41*i,.68,-4.966,.027,1.16,.063,'#379699');
  box(0,.085,-4.97,14.45,.172,.21,'#245868');box(0,1.29,-4.94,14.45,.087,.24,wood);
  box(0,4.56,-5.12,14.45,1.23,.28,cream);
  for(const s of [-1,1]){
    for(let j=0;j<=4;j++){
      box(s*(2.59+j*1.09),2.6,-5.09,j===0||j===4?.21:.087,3.06,.24,linen);
    }
    box(s*4.82,3.44,-5.04,4.41,.076,.15,linen);
    box(s*4.82,3.82,-5.03,4.41,.23,.33,brass);
    box(s*4.82,1.38,-4.976,4.45,.14,.44,linen);
    for(let j=0;j<4;j++){
      box(s*(2.6+j*.09),2.6,-4.86,.094,2.38,.18,j%2?cyan:'#329ca8',0,0,-.024*s);
      ball(s*(2.61+j*.09),1.45,-4.86,.046,.12,.076,j%2?cyan:'#329ca8');
    }
    box(s*2.76,2.35,-4.732,.397,.132,.132,cream);
    tree(W,6.4*s,-9.6,1.08,shade,r);
  }
  // Framed chalk graphics with no font or image dependencies.
  box(0,2.52,-4.985,4.87,1.94,.21,wood);
  box(0,2.52,-4.85,4.75,1.83,.075,'#f4ad57');
  part(new T.PlaneGeometry(4.58,1.68),new T.MeshBasicMaterial({map:canvasMap(1152,425,chalkboard)}),0,2.52,-4.807);
  box(0,1.57,-4.81,4.93,.079,.36,'#f5a355');
  for(let i=0;i<3;i++)box(i*.21-1.72,1.63,-4.74,.152,.046,.045,[linen,'#ff9282','#7de8f4'][i]);
  box(1.04,1.66,-4.746,.33,.087,.14,navy);box(1.04,1.699,-4.746,.34,.056,.148,cream);
  round(0,4.06,-4.87,.438,.438,.19,navy,PI/2,42);
  round(0,4.06,-4.759,.377,.377,.041,linen,PI/2,42);
  for(let i=0;i<12;i++)box(.32*cos(i*PI/6),4.06+.32*sin(i*PI/6),-4.723,.065,.018,.014,navy,0,0,PI*i/6);
  rod(0,4.06,-4.7,-.135,4.19,-4.704,.024,navy);
  rod(0,4.06,-4.7,.236,4.15,-4.704,.018,navy);
  const hand=animate(0,4.06,-4.68,(g,t)=>g.rotation.z=-t*TAU/60);
  hand.box(0,.13,0,.018,.28,.013,coral);hand.ball(0,0,0,.04,.04,.04,coral);
  const colors=['#38568c','#ff7062',brass,'#158989','#ffefd7','#b8537b'];
  for(const s of [-1,1]){
    shade(3.37*s,-3.71,1.97,.93,.63);
    at(3.37*s,0,-3.75,-.11*s);
    box(0,.58,0,2.11,1.09,.68,wood);
    box(0,.58,.336,2.02,1.02,.03,'#602c3b');
    box(0,1.163,0,2.28,.12,.88,'#ffc77b');
    for(let j=0;j<2;j++){
      const h=.15+j*.49;
      box(0,h-.06,.36,2.09,.077,.13,'#f2a352');
      for(let i=0;i<15;i++){
        const y=.264+r()*.18;
        if(i===9||i===13)continue;
        box(i*.13-.92,h+y/2,.383,.111,y,.19,colors[(i+3*j)%6],0,0,i===8?-.29:0);
        box(i*.13-.92,h+.055,.48,.108,.026,.013,linen);
      }
    }
    potted(W,s*.72,1.225,0,.67);
    for(let j=0;j<3;j++){
      const x=s*(.32-j*.34),y=1.348+.063*j;
      ball(x,y,0,.159,.14+.056*j,.159,['#2cb1c5','#ea648f','#83c22c'][j]);
      round(x,y+.176+j*.058,0,.053,.074,.216,'#a3e5ff');
      round(x,y+.292+j*.058,0,.077,.077,.037,linen);
      ball(x-.061,y+.048,.143,.034,.061,.018,'#e8fff9',-.48);
    }
    at();
    round(2.14*s,4.516,-2.48,.023,.023,1.29,navy);
    round(2.14*s,3.914,-2.48,.12,.4,.32,s===1?coral:'#3babc4');
    W.light.round(2.14*s,3.747,-2.48,.39,.36,.034,'#fff5b4');
  }
  for(const s of [-1,1]){
    shade(5.93*s,-.96,1.87,.95,.68);
    at(5.93*s,0,-.96,-s*1.06);
    for(let a of [-1,1])for(let b of [-1,1])box(a*.95,.48,b*.33,.081,.96,.081,'#476d83');
    box(0,.688,-.33,1.99,.39,.079,cyan);
    box(0,.935,0,2.24,.092,.915,wood);box(0,1.014,0,2.32,.074,.984,'#ffd69b');
    for(let j=0;j<3;j++){
      box(-.42,1.107+j*.124,.038,.768,.116,.46,[jade,coral,navy][j],0,.138*j);
      box(-.42,1.107+j*.124,.046,.761,.078,.46,linen,0,.138*j);
    }
    round(.49,1.212,0,.136,.095,.315,coral);
    for(let i=0;i<6;i++)rod(.49,1.21,0,.49+.13*sin(i*3),1.614+.05*cos(i*2),.06*cos(i),.017,colors[i]);
    at();
  }
  shade(-4.92,-2.25,1.24,.74,.5);
  potted(W,-4.92,0,-2.25,1.63);
  const mobile=animate(2.28,2.97,-3.08,(p,t)=>p.rotation.y=.52*t);
  mobile.ball(0,0,0,.105,.105,.105,coral);
  for(let i=0;i<3;i++){
    mobile.hoop(0,0,0,.38,.014,brass,i*PI/3,PI*.18);
    mobile.ball(-.322,.20*sin(i*PI/3),.20*cos(i*PI/3),.053,.053,.053,cyan);
  }
  rod(2.28,3,-3.08,2.28,5,-3.08,.009,'#8c616c');
}

function streetSet(W,shade){
  const {at,part,box,round,ball,rod,hoop,light,animate}=W,r=noise(1951);
  const aubergine='#503462',cocoa='#743d4b',cream='#ffebbd';
  // Bake warm interiors in the display glass. Recessed trim and awning fabric
  // project outward in 3D so reflections, shelves and posts shift independently.
  const windowImage=canvasMap(768,512,(c,w,h)=>{
    c.fillStyle=gradient(c,0,h,'#62385b','#d56852','#ffbd58','#ffe6a8','#ff9b56');
    c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){
      const x=135+i*244,y=118+64*sin(i*2.41);
      c.fillStyle='#683254';c.fillRect(x-3,0,6,y);
      glow(c,x,y,97,'#fff29dec','#ffd38200');
      oval(c,x,y+6,19,24,'#fff2ac');
      c.beginPath();c.moveTo(x-49,y+1);c.lineTo(x-14,y-30);
      c.lineTo(x+14,y-30);c.lineTo(x+49,y+1);c.fillStyle='#743348';c.fill();
    }
    for(let j=0;j<2;j++){
      const y=327+j*121;
      c.fillStyle='#8c4751';c.fillRect(0,y,w,18);
      for(let i=0;i<9;i++){
        const x=29+78*i;
        c.fillStyle=i%2?'#8b4355':'#b05150';c.fillRect(x,y-42,56,42);
        c.fillRect(x-4,y-46,64,8);c.fillStyle='#fff2bc';c.fillRect(x+5,y-29,45,12);
        oval(c,x+26,y-63,26,17,i%3?'#fbd187':'#fff3cd');
        oval(c,x+27,y-74,20,12,i%3?'#f59e5e':'#ffd4a8');
      }
    }
    c.save();c.transform(1,0,-.5,1,0,0);c.fillStyle='#fff7d424';
    for(let i=0;i<2;i++){
      c.fillRect(i*535+251,0,116,h);c.fillRect(i*535+393,0,24,h)
    }
    c.restore();
  });
  const glass=new T.MeshBasicMaterial({map:windowImage});
  function shop(x,z,yaw,width,facade,awning){
    at(x,0,z,yaw);
    const a=width/2;
    box(0,3.43,-.86,width,6.89,1.64,facade);
    for(let j of [0,3.18,6.14]){
      box(0,j+.21,0,width+.08,.22,.37,cocoa);
      box(0,j+.34,.05,width+.06,.123,.41,cream);
    }
    box(0,1.38,0,width-.51,2.08,.18,aubergine);
    const pane=part(new T.PlaneGeometry(width-.66,1.87),glass,x+.108*sin(yaw),1.414,z+.108*cos(yaw));
    pane.rotation.y=yaw;
    for(let s of [-1,1]){
      box(s*(a-.18),1.45,.049,.192,2.49,.37,awning);
      box(s*(a-.18),1.43,.243,.078,2.38,.034,cream);
      box(s*a*.29,1.38,.14,.09,2.08,.14,cocoa);
      box(s*a*.51,4.96,0,a*.68,2.09,.156,cream);
      box(s*a*.51,4.97,.092,a*.56,1.88,.102,aubergine);
      light.box(s*a*.51,4.97,.15,a*.48,1.77,.017,s<0?'#ffb965':'#f38560');
      box(s*a*.51,4.98,.194,.046,1.8,.079,cocoa);
      box(s*a*.51,5.28,.194,a*.48,.058,.063,cocoa);
    }
    box(0,1.92,.171,width-.32,.066,.105,cocoa);
    box(0,.419,.239,width-.28,.082,.43,cream);
    box(0,4.04,.23,width-.28,.12,.633,cocoa);
    for(let j=-6;j<=6;j++)box(j*(width-.48)/12,4.36,.498,.037,.66,.064,navy);
    box(0,4.69,.491,width-.31,.064,.082,navy);
    // Candy-striped pitched canopy and small round valance.
    const strips=13;
    for(let i=0;i<strips;i++){
      const u=width/strips,tx=-a+u*(i+.5),color=i%2?linen:awning;
      box(tx,2.612,.561,u+.001,.092,1.274,color,.431);
      box(tx,2.313,1.135,u+.001,.218,.072,color);
      ball(tx,2.207,1.134,u*.495,.092,.038,color);
    }
    at();
  }
  for(const s of [-1,1]){
    shop(4.19*s,-5.38,-s*.124,4.85,s===1?'#ffcb83':'#faa078',s===1?jade:coral);
    shop(5.78*s,-10.39,-s*.418,4.86,'#be667a','#653c73');
    shop(7.47*s,-2.67,-s*1.23,4.71,'#e6906a','#ee993b');
    shop(7.88*s,2.01,-s*1.58,4.82,'#f1b888',s===1?'#e86e4b':'#139290');
    for(let j=0;j<6;j++){
      const x=(3.66+j*.71)*s,z=-12.8-j;
      box(x,2.61,z,2,6.2+r()*3,1.02,j%2?'#a4597c':'#613f72');
      for(let w=0;w<3;w++)light.box(x,1.4+1.67*w,z+.531,.73,.89,.051,'#ffc574');
    }
    for(const [x,z] of [[1.98,-7.28],[5.54,-2.9],[3.45,-12.4]])tree(W,x*s,z,1.07,shade,r,true);
    for(const x of [2.32,4.77]){
      shade(x*s,-3.73,1.24,.48,.74);
      potted(W,x*s,0,-3.73,.93);
    }
    const x=s*3.56,z=-2.606;
    shade(x,z,1.61,.68,.53);
    round(x,.45,z,.067,.08,.86,aubergine);
    round(x,.047,z,.25,.29,.094,aubergine);
    round(x,.858,z,.48,.45,.066,cream,0,32);
    round(x,.835,z,.46,.46,.058,brass,0,32);
    round(x,.983,z,.058,.106,.21,jade);
    for(let i=0;i<3;i++){
      rod(x,1.06,z,x+(i-1)*.095,1.261+.094*cos(i),z,.012,'#60b567');
      ball(x+(i-1)*.095,1.29+.094*cos(i),z,.069,.069,.069,i===1?coral:linen)
    }
    for(let k of [-1,1]){
      const u=x+k*.705;
      round(u,.452,z,.255,.257,.056,coral);
      for(let a of [-1,1])for(let b of [-1,1])rod(u+.185*a,0,z+.18*b,u+.144*a,.449,z+.13*b,.026,navy);
      for(let a of [-1,1])rod(u+.186*k,.43,z+.142*a,u+.261*k,.965,z+.142*a,.029,cocoa);
      box(u+.235*k,.88,z,.077,.21,.43,coral,0,0,-.12*k);
    }
  }
  const halo=canvasMap(128,128,(ctx)=>glow(ctx,64,64,64,'#ffe89695','#ffae4800'));
  const lum=new T.SpriteMaterial({map:halo,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
  for(const side of [-1,1]){
    const x=2.02*side,z=-3.41;
    round(x,1.4,z,.043,.069,2.8,navy);round(x,.13,z,.14,.18,.26,aubergine);
    round(x,2.47,z,.23,.11,.16,brass);light.round(x,2.76,z,.242,.202,.443,'#fffad3',0,6);
    round(x,3.029,z,.081,.301,.178,navy,0,8);ball(x,3.178,z,.073,.072,.071,brass);
    for(let i of [-1,1])rod(x+i*.153,2.556,z+.125,x+i*.186,2.966,z+.148,.017,navy);
    const pool=new T.Sprite(lum);pool.position.set(x,2.77,z+.292);pool.scale.set(1.68,1.66,1);W.scene.add(pool);
  }
  for(let j=0;j<4;j++){
    const x=-1.35+j*.9;
    round(x,.284,-10.24,.061,.083,.57,navy);round(x,.449,-10.24,.082,.082,.09,brass);
    ball(x,.597,-10.24,.086,.083,.085,navy);
    shade(x,-10.2,.36,.24,.61);
  }
  // Amber festoon bulbs span the gap between the shops.
  for(let j=0;j<2;j++){
    const depth=-5.86-j*3.9;
    function y(i){return 3.01+j*.57+.014*i*i}
    for(let i=-8;i<=8;i++){
      if(i<8)rod(i*.43,y(i),depth,(i+1)*.43,y(i+1),depth,.017,navy);
      round(i*.43,y(i)-.063,depth,.028,.041,.129,navy);
      light.ball(i*.43,y(i)-.165,depth,.074,.085,.074,i%3?'#fff39d':'#ffcb60');
    }
  }
  // Small rotating cafe medallion with a stylized cup, no lettering.
  rod(-2.76,3.66,-4.85,-2.76,3.66,-3.33,.048,navy);
  rod(-2.76,3.66,-3.35,-2.76,3.19,-3.35,.022,navy);
  const sign=animate(-2.76,3.25,-3.35,(g,t)=>{g.rotation.y=.27+.28*sin(.88*t);g.rotation.z=.034*sin(t*1.62)});
  sign.round(0,0,0,.48,.48,.094,'#20536a',PI/2,40);
  sign.hoop(0,0,.058,.439,.023,brass);
  sign.ball(-.031,-.068,.086,.217,.145,.043,cream);
  sign.box(-.033,.037,.089,.429,.079,.102,cream);
  sign.hoop(.185,-.014,.078,.098,.028,cream);
  sign.box(0,-.235,.068,.502,.034,.031,brass);
  for(let i=-1;i<=1;i++)sign.rod(i*.103,.142,.074,i*.103+.036,.253,.074,.017,cream);
}

export function buildSet(scene,kind){
  const create=({park:parkSet,classroom:classroomSet,street:streetSet})[kind];
  if(!['park','classroom','street'].includes(kind))throw new Error('Unknown location: '+kind);
  const W=workshop(scene),shade=landscape(scene,W,kind);
  create(W,shade);
  return W.finish();
}
