import * as T from 'three';

// Meridian Hall. Measurements in metres; Y points up, the double door faces +Z.
const PI = Math.PI, TAU = 2*PI, {cos,sin} = Math;
function surface(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx = canvas.getContext('2d');
  draw(ctx,w,h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function ramp(c,y0,y1,colors) {
  const g=c.createLinearGradient(0,y0,0,y1);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function dusk(c,w,h) {
  let seed = 107;
  const pick=()=>((seed=seed*16807%2147483647)/2147483647);
  c.fillStyle=ramp(c,0,h*.78,['#312c80','#5148b1','#6573d5','#878be6','#c699ef','#fc9fc7','#ffb08c','#ffe498','#ffd391']);
  c.fillRect(0,0,w,h);
  for(let i=0;i<160;i++) {
    c.fillStyle='#fff8debd';
    c.beginPath(); c.arc(pick()*w,pick()*370,1.4*pick(),0,TAU); c.fill();
  }
  // Long cloud banks with a warm reflected underside.
  for(let i=0;i<35;i++) {
    const x=pick()*w,y=274+pick()*440,s=.2+pick();
    c.save();c.translate(x,y);c.scale(s,s);
    c.fillStyle=ramp(c,-50,5,['#ffccd6e6','#ffd1e6b0','#ffefd8ab']);
    c.beginPath();c.moveTo(-178,0);c.quadraticCurveTo(-151,-6,-84,-9);
    c.bezierCurveTo(-78,-35,-35,-38,-18,-32);
    c.bezierCurveTo(-9,-75,58,-53,54,-24);
    c.quadraticCurveTo(94,-35,112,-9);c.lineTo(190,0);
    c.quadraticCurveTo(0,9,-178,0);c.fill();c.restore();
  }
  const x=.548*w, y=.656*h;
  const halo=c.createRadialGradient(x,y,26,x,y,280);
  halo.addColorStop(0,'#fffac3f0');halo.addColorStop(.3,'#ffe38388');halo.addColorStop(1,'#ffbb7700');
  c.fillStyle=halo;c.fillRect(0,0,w,h);
  c.fillStyle='#fffdd7';c.beginPath();c.arc(x,y,42,0,TAU);c.fill();
  for(let j=0;j<3;j++){
    const base=788+69*j, col=['#d783a2','#995f9a','#504f8e'][j];
    for(let u=-12;u<w;){
      const a=13+pick()*(25+j*5),b=base-76*pick()-(pick()>.9?76:0);
      c.fillStyle=col;c.fillRect(u,b,a,h-b);
      if(pick()>.45){c.fillRect(u+.19*a,b-13,.62*a,16);c.fillRect(u+.5*a,b-32,2,24)}
      c.fillStyle='#ffd08ba0'; c.fillRect(u,b,2,52);
      for(let n=5;n<a-3;n+=8)for(let m=8;m<86;m+=11)
        if(pick()<.33)c.fillRect(u+n,b+m,3,5);
      u+=a-2;
    }
  }
}
function floorMap(c,w) {
  c.translate(w/2,w/2); c.scale(w/18,w/18);
  for(let i=-7;i<=6;i++)for(let j=-7;j<=6;j++){
    c.fillStyle=(i+j)%2?'#fff1db':'#e0eeec';
    c.fillRect(i*1.5,j*1.5,1.5,1.5);
    c.strokeStyle='#79a7ad99'; c.lineWidth=.016;c.strokeRect(i*1.5,j*1.5,1.5,1.5);
  }
  const ring=(r,col,l)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()};
  function blade(length,width,col,mid) {
    c.fillStyle=col;c.beginPath();c.moveTo(0,-length);c.lineTo(width,-mid);
    c.lineTo(0,0);c.lineTo(-width,-mid);c.closePath();c.fill();
  }
  c.fillStyle='#f6f5de';c.beginPath();c.arc(0,0,3.04,0,TAU);c.fill();
  ring(3.15,'#cd9654',.032);ring(2.98,'#417c87',.16);ring(2.87,'#e8b659',.06);
  ring(2.55,'#dfb269',.024); ring(1.44,'#8cb9b0',.052);
  for(let i=0;i<64;i++) {
    c.rotate(TAU/64);c.fillStyle='#fbd995';c.fillRect(-.014,2.925,.028,.083);
  }
  for(let i=0;i<8;i++) {
    c.rotate(PI/4);blade(i%2?1.96:2.67,.43,'#daa564',.96);
    blade(i%2?1.86:2.54,.365,'#abcec6',.96);
    c.fillStyle='#74a6a2'; c.beginPath();c.moveTo(0,-(i%2?1.86:2.54));c.lineTo(.365,-.96);c.lineTo(0,0);c.fill();
  }
  ring(.54,'#ffdf8a',.12);
  for(let s of [-1,1]) {
    c.fillStyle='#437783';c.fillRect(s*5.3,-6,.3,15);
    c.fillStyle='#efb855';c.fillRect(s*5.3-.07,-6,.04,15);c.fillRect(s*5.3+.33,-6,.04,15);
  }
  // Long pools of sunset light and the shadows of the window mullions.
  c.save();c.transform(1,0,-.55,1,0,0);
  for(let i=-2;i<=2;i++) {
    const x=i*3.92-3.26;
    c.fillStyle=ramp(c,-6,7,['#5059a049','#6169bf30','#8980c512']);
    c.fillRect(x+1.42,-6,1.08,14);
    c.fillStyle=ramp(c,-6,6,['#ffcf5785','#fff5bc3b','#fff9d500']);
    c.fillRect(x-1.42,-6,2.84,14);
    c.fillStyle='#7764ad1a';c.fillRect(x,-6,.075,12);
  }
  c.restore();
  c.fillStyle=ramp(c,-6,-4.7,['#19285098','#31465d20','#293c7600']);
  c.fillRect(-9,-6,18,1.3);
  function shadow(x,z,s,a) {
    c.save(); c.translate(x,z); c.scale(1,.67);
    const g=c.createRadialGradient(0,0,0,0,0,s);
    g.addColorStop(0,a);g.addColorStop(1,'#18274900');
    c.fillStyle=g;c.fillRect(-s,-s,2*s,2*s);c.restore();
  }
  shadow(3.5,-3,1.96,'#192946c0');shadow(-3.7,-2.9,2.5,'#63437850');
}

// Bake rigid pieces by finish. No per-frame material creation or shadow maps.
function batch(scene,material) {
  let geometry=new T.BufferGeometry();
  const pos=[],norm=[],rgb=[];
  const v=new T.Vector3(),m=new T.Matrix4(),n=new T.Matrix3(),tint=new T.Color();
  const root = new T.Group();
  scene.add(root);
  let anchor = new T.Matrix4();
  function place(x,y,z,rotation=0) {
    anchor.makeRotationY(rotation); anchor.setPosition(x,y,z);
  }
  function shape(g,col,x,y,z,ax=0,ay=0,az=0){
    m.makeRotationFromEuler(new T.Euler(ax,ay,az));m.setPosition(x,y,z);m.premultiply(anchor);
    n.getNormalMatrix(m);tint.set(col);
    const a=g.attributes;
    for(let i=0;i<(g.index?.count||a.position.count);i++) {
      const j=g.index?g.index.getX(i):i;
      v.fromBufferAttribute(a.position,j).applyMatrix4(m);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,j).applyMatrix3(n);norm.push(v.x,v.y,v.z);
      rgb.push(tint.r,tint.g,tint.b);
    }
    g.dispose();
  }
  const box=(x,y,z,w,h,d,col,a=0)=>shape(new T.BoxGeometry(w,h,d),col,x,y,z,0,0,a);
  const drum=(x,y,z,u,v,h,col,ax=0)=>shape(new T.CylinderGeometry(u,v,h,40),col,x,y,z,ax);
  const globe=(x,y,z,r,col)=>shape(new T.SphereGeometry(r,24,12),col,x,y,z);
  function hoop(x,y,z,r,b,col,len=TAU,arc=0) {
    shape(new T.TorusGeometry(r,b,7,len===TAU?48:28,len),col,x,y,z,0,0,arc);
  }
  function finish() {
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    root.add(new T.Mesh(geometry,material));
    return root;
  }
  return {place,shape,box,drum,globe,hoop,finish};
}
export function gallery(scene) {
  const ivory='#fff0cf', butter='#ffdd93', brass='#e8a24b', shadow='#af6844',
        deep='#125268', jade='#1f8581', sea='#47b9ad', ink='#202d54', red='#f05336';
  const matte = new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.04});
  const glazing = new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
  const glass=batch(scene,glazing);
  const wall=batch(scene,matte), {place,shape,box,globe,hoop,drum}=wall;
  const luminous=batch(scene,new T.MeshBasicMaterial({vertexColors:true}));
  function mesh(g,m,x,y,z){
    const o=new T.Mesh(g,m);scene.add(o);o.position.set(x,y,z);return o;
  }
  scene.background=new T.Color('#ffb9bc');
  const room=new T.HemisphereLight('#fff5ff','#ffcbbc',1.97);
  const main=new T.DirectionalLight('#ffe3a4',2.19);main.position.set(5,6,-4);
  const fill=new T.DirectionalLight('#dce7ff',1.55);fill.position.set(-4,5,7);
  scene.add(room,main,fill);
  const sky=mesh(new T.CylinderGeometry(27,27,42,84,1,true),
    new T.MeshBasicMaterial({map:surface(4096,1024,dusk),side:T.BackSide}),0,10.95,0);
  sky.rotation.y=-.68;
  const floor=mesh(new T.PlaneGeometry(18.05,18.05),
    new T.MeshBasicMaterial({map:surface(3072,3072,floorMap)}),0,0,0);
  floor.rotation.x=-PI/2;
  // Three bays on each wall, and two slender service bays by the corners.
  function pier(x,w) {
    box(x,4.2,-.16,w,8.4,.38,ivory);
    const a=w*.68;
    box(x,3.69,.069,a,5.95,.1,'#ffdbac');
    box(x,3.68,.133,a-.16,5.46,.06,'#ffedce');
    box(x,1.025,.179,a-.12,1.16,.088,deep);
    box(x,1.045,.23,a-.25,.87,.04,jade);
    for(const s of [-1,1]){
      box(x+s*a*.45,3.8,.18,.039,5,.06,brass);
      box(x+s*a*.54,3.7,.113,.067,5.96,.08,butter);
    }
    for(const [y,b,h,d,col] of [
      [.11,w,.22,.55,deep],[.255,w-.03,.08,.53,brass],[.375,w-.1,.16,.48,sea],
      [1.61,w-.22,.075,.50,brass],[1.705,w-.29,.1,.445,ivory],[1.773,w-.32,.04,.46,shadow],
      [6.45,w-.15,.15,.55,brass],[6.61,w-.04,.16,.61,deep],[6.77,w,.16,.66,sea]
    ])box(x,y,.05,b,h,d,col);
    if(w>.93) {
      box(x,3.76,.228,.26,1.42,.18,deep);
      box(x,3.44,.348,.09,.73,.15,brass);
      drum(x,3.18,.35,.093,.023,.29,brass);
      drum(x,3.68,.358,.24,.094,.175,brass);
      luminous.drum(x,4.08,.358,.155,.20,.63,'#fff8bd');
      drum(x,4.41,.358,.13,.227,.096,brass);
      globe(x,4.51,.358,.065,butter);
    }
  }
  function arch(center,r,y,door=false) {
    // Rounded reveal preserves depth from low, oblique angles.
    const spandrel=new T.Shape();
    spandrel.moveTo(-r,8.4);spandrel.lineTo(-r,y);
    spandrel.absarc(0,y,r,PI,0,true);
    spandrel.lineTo(r,8.4);spandrel.closePath();
    shape(new T.ExtrudeGeometry(spandrel,{depth:.39,bevelEnabled:false,curveSegments:22}),
      door?jade:ivory,center,0,-.37);
    for(const [rr,z,w,col] of [[r+.15,.061,.103,door?deep:jade],[r+.061,.113,.045,brass],[r-.046,.052,.054,deep],[r+.276,.057,.026,brass]]) {
      hoop(center,y,z,rr,w,col,PI);
      for(const s of [-1,1]) box(center+s*rr,y/2,z,2*w,y,2*w,col);
    }
    const barY=door?3.6:.84;
    if(!door) {
      glass.box(center,(barY+y)/2,-.08,2*r,y-barY,.007,'#ffbdc7');
      box(center,barY/2,-.12,2*r,barY,.32,deep);
      box(center,barY*.48,.046,2*r-.16,barY-.21,.03,jade);
      box(center,.094,.08,2*r,.17,.23,deep);
      box(center,.185,.08,2*r,.039,.2,brass);
      box(center,.813,.052,2*r+.08,.166,.385,butter);
      box(center,.736,.05,2*r+.02,.056,.30,brass);
      for(const offset of [-.56,.56]) {
        box(center+offset*r,(y+barY)/2,0,.051,y-barY,.084,deep);
        box(center+offset*r,(y+barY)/2,.056,.02,y-barY,.021,butter);
      }
      box(center,y-.405,0,2*r,.034,.078,deep);
    }
    box(center,y,.012,2*r,.145,.196,deep);
    box(center,y+.048,.127,2*r,.042,.073,brass);
    const count=door?12:7;
    for(let i=1;i<count;i++) {
      const a=PI*i/count;
      box(center+cos(a)*r*.5,y+sin(a)*r*.5,0,r,.048,.061,door?butter:brass,a);
    }
    hoop(center,y,.07,r*.36,.042,deep,PI);
    hoop(center,y,.09,r*.30,.034,brass,PI);
    box(center,y+r+.134,.164,.27,.27,.16,brass,PI/4);
    box(center,y+r+.134,.266,.15,.15,.075,deep,PI/4);
  }
  function facade(door,x,yaw){
    const p=[x,0,door?-6:3,yaw];
    place(...p);glass.place(...p);luminous.place(...p);
    if(door) {
      arch(0,1.64,3.63,true);
      box(0,3.6,.124,3.48,.155,.27,brass);
      box(0,3.502,.107,3.35,.06,.125,shadow);
      for(const s of [-1,1]) {
        pier(2.46*s,1.64);
        box(s*1.721,1.816,.154,.137,3.628,.27,deep);
        box(s*1.67,1.816,.293,.039,3.628,.048,brass);
      }
    } else {
      arch(0,1.64,4.94);
      for(const s of [-1,1])pier(2.22*s,1.16);
    }
    for(const s of [-1,1]) {
      if(door) arch(4.56*s,1.28,4.82);
      else arch(4.32*s,1.52,4.82);
      pier(6.32*s,.96);
      arch(7.68*s,.88,4.38);
      pier(s*8.8,.56);
    }
    for(const [y,h,d,col] of [[6.985,.08,.30,brass],[7.127,.22,.48,jade],[7.292,.104,.59,butter],[7.89,1.11,.62,deep]])box(0,y,.11,18,h,d,col);
    for(let i=-8;i<=8;i++)box(i,7.86,.441,.25,.25,.059,brass,PI/4);
  }
  facade(true,0,0);facade(false,-9,PI/2);facade(false,9,-PI/2);
  place(0,0,0);
  box(0,8.4,3,18,.08,18,ink);
  // Recessed redwood double doors. Each panel vanishes into its pocket.
  const leaves=[-1,1].map(s=>{
    const door=batch(scene,matte), pane=batch(scene,glazing);
    const wood='#90442f',lightWood='#c8773e',darkWood='#572d2a';
    door.box(0,.51,0,1.61,1.02,.136,wood);
    door.box(0,.518,.094,1.18,.737,.069,lightWood);
    door.box(0,.52,.134,1.054,.603,.028,darkWood);
    door.box(0,.523,.158,.977,.537,.039,wood);
    door.box(0,.12,.08,1.587,.133,.096,brass);
    door.box(0,3.467,0,1.616,.235,.179,wood);
    for(const k of [-1,1]){
      door.box(k*.726,1.78,0,.176,3.56,.154,wood);
      door.box(k*.666,2.191,.087,.038,2.395,.043,brass);
      door.box(k*.792,1.78,.091,.034,3.56,.057,lightWood);
      door.box(0,2.185+k*1.16,.08,1.4,.071,.052,brass);
      door.drum(s*-.701,1.543+k*.178,.19,.058,.058,.199,brass,PI/2);
    }
    door.drum(s*-.701,1.543,.295,.037,.037,.47,butter);
    door.box(0,2.962,.022,1.382,.042,.091,brass);
    door.box(0,3.154,.018,.05,.419,.064,brass);
    pane.box(0,2.194,0,1.32,2.347,.03,'#68f9f0');
    const component=door.finish();component.add(pane.finish());
    return component;
  });
  // A narrow landing outside the hall keeps the horizon below the sill.
  box(0,-.125,-7.65,18,.235,3.4,'#f69e68');
  box(0,.93,-9.31,18,.073,.14,brass);
  for(let i=-18;i<=18;i++)box(.49*i,.445,-9.31,.035,.9,.035,'#97474f');
  // Hanging orrery. Paint rotating atmospheric bands on the planet, not the rings.
  const bands=surface(1024,512,(c,w,h)=>{
    c.fillStyle='#ffa752';c.fillRect(0,0,w,h);
    const colors=['#ffca63','#fd9248','#feae51','#ffce75','#fff1b0','#ffa851','#fe8441',
      '#ffa85a','#fb784b','#fa9342','#ffdb7d','#ffefb8','#f8a748','#f4895f','#ea5853','#cb4e59'];
    for(let j=0;j<colors.length;j++){
      c.fillStyle=colors[j];c.beginPath();c.moveTo(0,h);
      for(let i=0;i<=w;i+=4){
        const angle=TAU*i/w;
        c.lineTo(i,j*32+8*sin(3*angle+j*.33)+3*sin(7*angle+j));
      }
      c.lineTo(w,h);c.closePath();c.fill();
    }
  });
  const planet=mesh(new T.SphereGeometry(.972,56,36),
    new T.MeshStandardMaterial({map:bands,roughness:.69}),0,0,0);
  const orbit=new T.Group();scene.add(orbit);orbit.position.set(-4,3.98,-3);
  orbit.add(planet);orbit.rotation.order='ZXY';orbit.rotation.z=.34;orbit.rotation.x=-.18;
  for(const [lo,hi,col] of [[1.16,1.26,'#ee6f50'],[1.28,1.5,'#fff29b'],[1.5,1.59,'#f5b451'],[1.64,1.71,'#f17c4e'],[1.71,1.84,'#ffe8a3'],[1.90,1.92,'#fff6c0']]){
    const ring=new T.Mesh(new T.RingGeometry(lo,hi,80),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));
    ring.rotation.x=PI/2;orbit.add(ring);
  }
  drum(-3.5,6.3,-3,.011,.011,4.2,shadow);
  drum(-3.5,4.47,-3,.042,.145,.17,brass);
  globe(-3.5,4.615,-3,.069,butter);
  // A brass-footed scale model, enamel fins, domed viewport.
  place(3.5,0,-3,-.38);
  for(const [top,bottom,height,y,col] of [
    [1.02,1.07,.12,.06,deep],[.987,1.016,.065,.1525,brass],
    [.88,.949,.109,.235,sea],[.78,.818,.567,.55,deep],
    [.803,.82,.082,.351,brass],[.861,.793,.12,.844,jade],
    [.90,.87,.08,.938,brass],[.948,.94,.095,1.015,ivory],
    [.38,.41,.046,1.093,deep],[.085,.089,.607,1.385,brass],
    [.162,.292,.264,1.552,ink],[.324,.322,.084,1.41,brass],
    [.36,.226,.172,1.739,red],[.368,.348,.085,1.866,brass]
  ]) drum(0,y,0,top,bottom,height,col);
  box(0,.61,.809,.786,.316,.069,brass);
  box(0,.61,.853,.695,.236,.033,deep);
  for(let s=-1;s<=1;s++)box(s*.17,.61,.88,s===0?.123:.056,s===0?.123:.056,.028,butter,PI/4);
  const hull=(points,col)=>shape(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),44),col,0,0,0);
  hull([[.31,1.878],[.46,2.061],[.558,2.326],[.617,2.625],[.634,2.936],[.592,3.225],[.539,3.427]],ivory);
  hull([[.538,3.414],[.436,3.682],[.305,3.92],[.183,4.09],[.027,4.257],[0,4.279]],red);
  drum(0,3.424,0,.555,.576,.066,brass);
  drum(0,2.17,0,.529,.503,.051,jade);
  drum(0,2.062,0,.482,.454,.094,red);
  drum(0,2.89,.62,.302,.322,.162,ink,PI/2);
  hoop(0,2.89,.704,.292,.048,brass);
  drum(0,2.89,.724,.243,.243,.026,deep,PI/2);
  hoop(0,2.89,.747,.174,.02,sea,1.86,.88);
  globe(.113,3.002,.747,.039,ivory);
  for(let i=0;i<8;i++)globe(.298*cos(i*PI/4),2.89+.298*sin(i*PI/4),.753,.017,butter);
  globe(0,4.289,0,.069,brass);
  const fin=new T.Shape();fin.moveTo(.386,1.979);
  fin.bezierCurveTo(.66,1.96,.851,1.63,.965,1.28);
  fin.lineTo(1.075,1.28);fin.bezierCurveTo(1.145,2.12,1.006,2.551,.543,2.731);
  fin.closePath();
  for(let i=0;i<4;i++){
    place(3.5,0,-3,i*PI/2-.38);
    shape(new T.ExtrudeGeometry(fin,{depth:.063,bevelSegments:3,bevelThickness:.043,bevelSize:.033,curveSegments:10}),red,0,0,-.0315);
    globe(1.014,1.247,0,.1,brass);
  }
  wall.finish();glass.finish();luminous.finish();
  // Soft, asymmetric slant of evening light. Keep the acting plane clear.
  const shafts=surface(256,256,(c,w,h)=>{
    function fan(x,y,alpha) {
      c.fillStyle=ramp(c,0,h,['rgba(255,239,160,'+alpha+')','rgba(255,215,133,0)']);
      c.fillRect(x,0,y,h);
    }
    fan(4,16,.096);fan(26,62,.166);fan(102,7,.2);fan(116,43,.089);fan(159,65,.185);fan(229,23,.12);
  });
  const sheet=new T.PlaneGeometry(3.2,5.9);
  const pos=sheet.attributes.position;
  for(let j=0;j<4;j++)pos.setXYZ(j,pos.getX(j)+pos.getY(j)*.71,pos.getY(j),-.58*pos.getY(j));
  mesh(sheet,new T.MeshBasicMaterial({map:shafts,transparent:true,depthWrite:false,side:T.DoubleSide}),2.2,3.07,-4.11);
  const glow=surface(128,128,c=>{
    const g=c.createRadialGradient(64,64,3,64,64,63);
    g.addColorStop(0,'#ffdd7888');g.addColorStop(.42,'#ffcd5640');g.addColorStop(1,'#ffae5700');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const lit=new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(let x of [-6.32,-2.46,2.46,6.32]){
    const sprite=new T.Sprite(lit);sprite.position.set(x,4.064,-5.423);sprite.scale.set(1.8,1.8,1);scene.add(sprite);
  }
  function update(t=0,doorOpen=0) {
    const opening=T.MathUtils.clamp(doorOpen,0,1);
    planet.rotation.y=.185*t;
    const night=T.MathUtils.smoothstep(t,6,12.5);
    sky.material.color.setRGB(1-.75*night,1-.65*night,1-.12*night);
    room.intensity=1.72-.73*night;
    main.intensity=1.95-.9*night;
    fill.intensity=1.35-.10*night;
    floor.material.color.setRGB(.98-night*.5,.97-night*.4,1-night*.08);
    leaves.forEach((leaf,i)=>leaf.position.set((i?1:-1)*(.802+1.636*opening),0,-6.291));
  }
  update();
  return update;
}
