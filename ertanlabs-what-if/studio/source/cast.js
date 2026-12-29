// ErtanLabs Cast Studio. Character space is centered on the hips. Y points down.
export const defaultCast={
  "lead": {
    "style": "round",
    "cut": "sweep",
    "coat": "#ffb326",
    "hair": "#463056",
    "skin": "#fffbff"
  },
  "partner": {
    "style": "round",
    "cut": "crop",
    "coat": "#6950ef",
    "hair": "#804434",
    "skin": "#fffbff"
  },
  "visitor": {
    "style": "round",
    "cut": "curl",
    "coat": "#0bb4ac",
    "hair": "#cb5337",
    "skin": "#fffbff"
  }
};
const {sin,cos,PI,sqrt,hypot,atan2}=Math;
const ink='#211834',navy='#30305b',gold='#ffbd24',white='#fffdf3';
const clamp=x=>Math.min(1,Math.max(0,x));
function tone(hex,d){
 const mix=n=>Math.max(0,Math.min(255,Math.round(d>0?n+(255-n)*d:n*(1+d))));
 return 'rgb('+[1,3,5].map(i=>mix(parseInt(hex.slice(i,i+2),16))).join(',')+')';
}
export function pens(g){
 function paint(p,f,s=ink,w=4){if(f){g.fillStyle=f;g.fill(p)}if(s&&w){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}}
 function path(cmd,...args){paint(new Path2D(cmd),...args)}
 function oval(x,y,a,b,...args){const p=new Path2D();p.ellipse(x,y,a,b,0,0,PI*2);paint(p,...args)}
 function box(x,y,w,h,r,...args){const p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,...args)}
 function line(cmd,s=ink,w=4){path(cmd,null,s,w)}
 function move(x,y,a=0,s=1,h=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,h)}
 function pop(){g.restore()}
 function grad(x,y,x1,y1,...colors){const p=g.createLinearGradient(x,y,x1,y1);colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p}
 function gleam(x,y,r,color='#fff9ac'){
  move(x,y,0,r);path('M0 -1 Q.06 -.12 .74 0 Q.06 .08 0 1 Q-.07 .12 -.74 0 Q-.1 -.15 0 -1',color,null);pop()
 }
 return {path,oval,box,line,move,pop,grad,gleam};
}

export function makeCast(g){
 const {path:P,oval:O,box:B,line:L,move:M,pop:R,grad:G,gleam}=pens(g);
// The pupils, lids, expression and hair can all be animated independently.
function isPet(c){return c.style==='cat'||c.style==='fox'}
 function petHead(c,p) {
  const {style,hair,skin}=c,fox=style==='fox',deep='#291d4b';
  const {yaw=0,mood='smile',look=0,up=0,wind=0,blink=0,back=false}=p;
  const a=Math.max(-1,Math.min(1,yaw)),action=Math.sin(p.time||0);
  const fur=G(-45,-53,30,66,tone(hair,.19),hair,hair,tone(hair,-.2));
  const pale=G(0,8,7,70,tone(skin,.45),skin,tone(skin,-.09));
  const nervous=mood==='worry'||mood==='shock',wide=mood==='shock'||mood==='gasp';
  const joy=mood==='laugh'||mood==='yay',bored=mood==='flat',tense=mood==='focus'||mood==='squint';
  M(0,0,0,p.role==='visitor'?1.008:.958);
  for(let i of [-1,1]){
   M(i*44,-34,i*(.05+wind*.12+action*.034+(nervous?.45:joy?.15:-.025)),i,1);
   if(fox){
    P('M-31 -19 Q-10 -58 16 -66 Q25 -69 28 -56 Q37 -14 24 24Z',fur,deep,4.6);
    P('M-9 -46 Q4 -63 17 -64 Q27 -66 29 -38 Q10 -31 -9 -46Z',tone(hair,-.51),null);
    if(!back)P('M-21 -15 Q1 -45 17 -49 Q26 -15 12 8Z','#ffc3a0',deep,3);
   }else{
    P('M-33 -21 Q-13 -48 17 -56 Q27 -58 27 -46 Q33 -18 25 15Z',fur,deep,4.6);
    if(!back)P('M-20 -20 Q-3 -38 15 -42 Q20 -25 14 1Z','#ffa9af',deep,3);
   }
   R()
  }
  const form=fox?'M-69 -8 Q-67 -68 -6 -67 Q59 -73 68 -16 Q69 -4 83 1 L71 6 L87 20 Q67 32 57 34 L62 40 Q30 68 0 69 Q-28 68 -61 40 L-56 34 Q-76 27 -87 20 L-71 6 L-83 1 Q-69 -3 -69 -8Z':
   'M-74 3 C-72 -36 -53 -65 0 -65 C52 -65 74 -35 74 3 Q84 67 0 69 Q-84 67 -74 3Z';
  P(form,fur,deep,4.7);
  if(!fox){
   M(13*a,0);
   for(let i of [-1,0,1]){M(i*17,-59,i*.12);P('M-6 0 Q0 -5 6 0 Q5 18 0 21 Q-6 17 -6 0',tone(hair,-.37),null);R()}
   R();
  }
  if(back){R();return}
  const d=a*17;
  if(fox){
   P('M-77 19 Q-65 14 -66 9 Q-42 10 '+d+' 28 Q45 10 66 9 L62 14 L77 19 Q58 28 49 30 L53 37 Q7 77 -34 53 L-54 38 L-49 32Z',pale,null);
  }else{
   for(const i of [-1,1]){M(i*60,16,i*.12,i,1);L('M-1 0 L24 -5 M1 8 L19 11',deep,3.7);R()}
  }
  M(d,up*6,0,1-.115*Math.abs(a),1);
  if(!fox)O(0,33,40,28,pale,null);
  else O(0,32,34,23,pale,null);
  for(let i of [-1,1]){
   M(i*30,-4,0,i,1);
   O(12,23,12,6,'#ff706782',null);
   M(0,-23+(wide?-4:0),nervous?.48:tense?-.45:.08);
   L('M-11 2 Q-2 -4 9 1',deep,5.2);R();
   M(0,0,0,1,blink>.44?1:Math.max(.6,1-blink));
   if(joy||mood==='squint'||blink>.44)L(mood==='squint'||blink>.44?'M11 -6 L-8 2 L10 8':'M-11 4 Q0 -13 12 4',deep,5.8);
   else{
    if(wide)O(0,0,16,18,'white',deep,3);
    M(look*i*6,up*6);B(-8.5,-13,17,28,8.5,deep,null);
    O(-2*i,-7,3.1,3.5,'white',null);R();
    if(bored){B(-14,-17,28,17,1,hair,null);L('M-13 0 H14',deep,4)}
   }
   R();R();
  }
  if(joy||mood==='grin'){
   P('M-14 30 Q0 34 14 30 Q12 50 0 49 Q-13 49 -14 30Z','#632349',deep,4);
   O(0,43,7,4,'#f77987',null);
  }else if(wide)O(0,38,8,9,'#69324a',deep,3.5);
  else L(nervous?'M-9 37 Q0 30 9 37':bored?'M-9 33 H10':'M-15 26 Q-7 35 0 25 Q7 35 15 26',deep,3.8);
  P('M-9 15 Q0 11 9 15 Q11 19 0 24 Q-11 19 -9 15Z',fox?deep:'#ff8886',deep,3);
  if(fox)O(-2,16,3,1.4,'#e1dfff',null);
  R();R();
 }
 function petTail(c,p) {
  const fox=c.style==='fox',i=(p.role==='lead'?-1:1)*(p.back?-1:1);
  const fur=G(20,30,110,-55,tone(c.hair,-.27),c.hair,tone(c.hair,.14));
  const wave=(p.wind||0)*.16+Math.sin((p.time||0)*4.1)*.15;
  M(i*25,25,i*wave,i,1);
  if(fox){
   P('M0 1 C82 -8 34 -65 108 -89 Q95 -69 104 -51 L110 -54 Q123 30 14 27Z',fur,'#291d4b',4.6);
   P('M66 -51 Q74 -69 103 -84 Q92 -67 103 -47 L107 -50 L107 -31 L90 -42 L89 -31 L78 -48 L74 -39Z',c.skin,null);
  }else{
   const path='M0 13 C43 42 91 5 84 -39 Q81 -61 68 -49 Q63 -44 67 -38';
   L(path,'#291d4b',25);L(path,c.hair,16.5);L('M83 -39 Q81 -61 68 -49 Q63 -44 67 -38',c.skin,16.6);
  }
  R();
 }
 function paw(c,kind,angle,side){
  M(0,0,angle,side,1);
  const deep='#291d4b',f=G(3,-20,6,10,tone(c.skin,.39),c.skin,tone(c.skin,-.14));
  if(kind==='cup'||kind==='palm'){
   P('M-12 -6 Q-16 -21 -10 -22 Q-5 -24 -2 -14 Q17 -8 24 -20 Q32 -22 31 -12 Q39 -7 25 3 Q10 17 -9 11Z',f,deep,3.7);
   L('M30 -11 Q25 -5 20 -5 M27 0 L22 1',deep,2.5);
  }else if(kind==='fist'){
   B(-15,-16,30,30,12,f,deep,3.8);L('M-5 4 V11 M5 4 V11',deep,2.4);
  }else{
   P('M-15 5 Q-29 -12 -17 -16 Q-16 -31 -7 -26 Q-2 -37 7 -27 Q18 -30 18 -16 Q27 -11 16 6 Q0 23 -15 5Z',f,deep,3.9);
   O(0,-2,9,7,'#fe878d',null);
   for(let i of [-1,0,1])O(i*10,i===0?-21:-16,3.3,4,'#fe878d',null);
  }
  R()
 }

 function roundHead(c,p) {
  if(isPet(c))return petHead(c,p);
  const {cut,hair,skin,coat}=c;
  const {role='lead',mood='smile',yaw=0,look=0,up=0,blink=0,back=false,wind=0}=p;
  const adult=role==='partner', child=role==='visitor', bald=cut==='smooth';
  const a=Math.max(-1,Math.min(1,yaw)), deep='#291d4b', cheek='#f35971';
  const shade=G(-25,-57,22,72,tone(skin,.75),skin,skin,tone(skin,-.07));
  const h=G(-25,-78,26,-13,tone(hair,.13),hair,tone(hair,-.18)),shine=tone(hair,.28);
  const w=adult?.915:child?1.075:.995;
  M(0,0,0,w,w);
  if(cut==='bob'){
   P('M-70 -12 Q-72 42 -85 52 Q-68 69 -44 61 Q-27 81 25 68 Q59 75 80 56 Q70 31 73 1Z',h,deep,5);
  }
  O(0,0,74,74,back&&!bald?h:shade,deep,4.8);
  if(back){
   if(!bald){L('M-44 -41 Q-28 -56 -8 -54 M8 -55 Q19 -56 29 -49',shine,5)}
   R();return;
  }
  g.save();g.beginPath();g.arc(0,0,72,0,PI*2);g.clip();
  P('M-75 5 Q-38 103 58 38 L87 85 L-76 87Z','#5633870a',null);
  const laugh=mood==='laugh'||mood==='yay',surprise=mood==='gasp'||mood==='shock';
  const squint=mood==='squint',flat=mood==='flat',focus=mood==='focus',worry=mood==='worry';
  M(22*a,3+up*5,0,1-.10*Math.abs(a),1);
  for(const i of [-1,1]){
   M(i*29,4,0,i*(1-i*.12*a),1);
   const rouge=g.createRadialGradient(12,20,1,12,20,18);
   rouge.addColorStop(0,cheek+'65');rouge.addColorStop(.47,cheek+'3c');rouge.addColorStop(1,cheek+'00');
   O(12,20,18,16,rouge,null);
   M(0,surprise?-34:flat?-18:-26,worry?.44:focus?-.39:flat?-.11:0);
   L(flat?'M-12 0 H11':focus?'M-14 1 Q-3 0 12 -2':'M-13 1 Q-3 -7 12 0',deep,6.7);R();
   M(0,0,0,1,blink>.52?1:Math.max(.49,1-blink));
   if(blink>.52&&!laugh&&!squint){ L('M-12 0 Q0 5 12 0',deep,5.1); }else if(laugh||squint){
    L(squint?'M11 -6 L-9 1 L11 7':'M-12 2 Q1 -17 12 2',deep,6);
   }else if(surprise){
    O(0,0,15,19,'#ffffff',deep,3.8);
    O((look*i)*7,up*7,5.5,9,deep,null);
    O((look*i)*7-i*1.6,up*7-4,1.75,1.85,'white',null);
   }else{
    M(look*i*7,up*7);
    B(-8.8,-15,17.6,30,8.8,deep,null);
    O(-2.6*i,-8,3.05,3.55,'white',null);
    if(flat){B(-13,-18,26,19,1,skin,null);L('M-13 0 H14',deep,4)}
    R();
   }
   R();R();
  }
  if(laugh||mood==='grin'){
   P('M-18 25 Q-1 29 18 25 Q17 46 0 46 Q-17 46 -18 25Z','#612045',deep,4);
   P('M-11 39 Q-4 31 11 39 Q1 49 -11 39','#ff7c82',null);
  }else if(mood==='gasp'){
   O(0,34,9.3,11.2,'#5c214b',deep,3.7);O(0,38,5,3,'#ff8197',null);
  }else if(mood==='shock'||squint){
   B(-14,27,28,13,5,'white',deep,3.5);L('M-4 29 V37 M5 29 V37',deep,2);
  }else L(worry?'M-12 37 Q0 26 13 37':flat?'M-11 31 H7':focus?'M-10 32 Q2 37 15 27':'M-14 28 Q0 39 14 28',deep,4.7);
  R();g.restore();
  if(!bald){
   M(a*3,0,wind*.025);
   if(cut==='crop'){
    P('M-72 -9 Q-72 -66 -15 -75 Q25 -84 54 -55 Q75 -36 72 -7 L59 -27 Q40 -27 24 -38 Q-6 -28 -52 -35 Q-64 -32 -72 -9Z',h,deep,4.6);
    L('M-41 -51 Q-29 -61 -16 -59 M-3 -61 Q8 -63 17 -59',shine,5.3);
   }else if(cut==='sweep'){
    P('M-72 -8 Q-85 -46 -54 -60 L-64 -68 Q-41 -77 -28 -73 Q6 -95 27 -76 Q49 -83 62 -77 L53 -66 Q78 -54 77 -30 L69 -14 L56 -32 Q35 -33 21 -45 Q-5 -30 -29 -30 L-19 -39 Q-39 -31 -58 -33Z',h,deep,4.6);
    L('M-41 -55 Q-21 -69 -1 -65 M12 -64 L25 -68',shine,6);
   }else if(cut==='curl'){
    P('M-72 -11 Q-86 -32 -68 -46 Q-74 -70 -46 -69 Q-34 -91 -11 -81 Q12 -101 35 -78 Q56 -84 61 -60 Q88 -50 71 -12 Q56 -17 48 -32 Q32 -26 17 -40 Q-2 -27 -20 -39 Q-38 -26 -50 -34 Q-58 -16 -72 -11Z',h,deep,4.8);
    L('M-49 -51 Q-44 -62 -34 -58 M-20 -59 Q-14 -71 -3 -65 M16 -65 Q28 -69 32 -58',shine,5.2);
   }else{
    P('M-74 15 Q-94 -61 -22 -76 Q24 -87 58 -54 Q86 -29 73 14 L57 -32 L25 -31 L17 -43 L14 -32 L-20 -31 L-31 -42 L-30 -31 L-59 -32Z',h,deep,4.6);
    L('M-46 -51 Q-26 -65 -8 -62 M8 -62 L19 -59',shine,5.2);
   }
   R();
  }else{
   L('M-47 -40 Q-36 -53 -22 -55','#ffffffbc',4.6);
  }
  if(child&&!bald){
   M(51,-42,.55);B(-13,-4,26,9,4,'#ffee7f',deep,2.5);R();
  }
  if(worry||mood==='shock'){
   M(a<0?57:-57,-15+wind*4);
   P('M0 -15 Q-18 12 0 12 Q17 12 0 -15','#73dafe',deep,2.7);
   O(-3,4,2.3,4,'white',null);R();
  }
  R();
 }

// Rounded fabric follows the elbow, with no visible joint between sleeve pieces.
 function roundBody(c,p) {
  if(isPet(c))petTail(c,p);
  const {role='lead',back=false,lean=0,headTilt=0,drop=0,yaw=0,
   left=[-67,2],right=[67,2],footL=[-28,96,0],footR=[28,96,0]}=p;
  const {coat}=c,adult=role==='partner',child=role==='visitor',lead=role==='lead';
  const deep='#291d4b',base=tone(coat,-.28),lit=tone(coat,.33),accent=adult?'#ffbc50':child?'#ffde8b':'#ffffe6';
  const pants=adult?'#4a467b':'#3a3964';
  const width=adult?49:child?43:46,hem=adult?29:child?47:35;
  function tube(x,y,a,b,u,v,w,col) {
   const path='M'+x+' '+y+' L'+(x*.27+a*.73)+' '+(y*.27+b*.73)+' Q'+a+' '+b+' '+(u*.27+a*.73)+' '+(v*.27+b*.73)+' L'+u+' '+v;
   L(path,deep,w+8);L(path,col,w);
   M(-4,-3);L(path,'#ffffff33',w*.22);R();
  }
  function limb(i,wr) {
   const [u,v,kind,angle=0]=wr,x=(width-8)*i+lean*.65,y=-56+drop;
   const dx=(u-x)*i,dy=v-y,down=clamp((dy-10)/37),reach=clamp((dx+10)/25);
   const bend=2*reach*(1-down)-1;
   let [a,b]=joint(x,y,u,v,40,41,bend*i);
   if(dx>0&&dy<42){
    const slack=sqrt(Math.max(0,40*40-(dx*dx+dy*dy)*.25));
    a+=(1-Math.abs(bend))*slack*i*.58;b+=(1-Math.abs(bend))*slack*.87;
   }
   if(dx<0&&dy<0){a=x+17*i;b=y+28}
   tube(x,y,a,b,u,v,child?25:27,coat);
   M(u,v,atan2(v-b,u-a));
   B(-23,-15,16,30,4,base,deep,3.6);B(-17,-13,4,26,1,accent,null);R();
   M(u,v,0,kind==='cup'?1:.95);glove(c,p,kind,angle,i);R();
  }
  for(const i of [-1,1]){
   const [u,v,angle=0]=i<0?footL:footR;
   const [a,b]=joint(i*21,13,u,v,42,42,yaw<-.22?1:yaw>.22?-1:-i);
   tube(i*21,14,a,b,u,v-8,30,pants);
   M(u,v,angle,Math.abs(yaw)>.58?Math.sign(yaw):i,1);
   P('M-19 -12 Q-14 -20 -2 -18 Q24 -20 32 0 L32 9 L-18 9 Z',tone(coat,-.15),deep,4.5);
   B(-19,5,52,11,4,'#fff9ef',deep,4);
   L('M9 -10 L4 -5 M16 -7 L11 -2',accent,3);R();
  }
  const behindL=back||p.behindL,behindR=back||p.behindR;
  if(behindL)limb(-1,left);
  if(behindR)limb(1,right);
  if(adult) {
   M(lean,-88+drop);
   B(-18,-28,36,40,11,c.skin,deep,4);
   P('M-31 13 Q-42 -8 -19 -12 Q0 -6 19 -12 Q42 -10 31 13Z',base,deep,4);R();
  }
  M(0,0,lean/94,width/47,1-drop/136);
  const surface=G(-44,-55,52,5,lit,coat,coat,base);
  P('M-46 '+hem+' Q-49 -32 -44 -66 Q-40 -90 -10 -92 L16 -92 Q41 -90 45 -60 Q50 -12 46 '+hem+' Q0 '+(hem+9)+' -46 '+hem+'Z',surface,deep,4.7);
  L('M-43 '+(hem-6)+' Q0 '+(hem+2)+' 43 '+(hem-6),base,6.8);
  L('M-41 '+(hem-8)+' Q0 '+hem+' 41 '+(hem-8),accent,2.5);
  if(!back){
   M(7*yaw,0);
   if(adult){
    P('M-15 -79 L0 -31 L17 -79','#fff2ce',deep,3.4);
    L('M-27 -63 L-15 -50 L-22 -42 L0 -18 V24 M25 -61 L17 -50 L23 -43 L0 -18',deep,3.1);
    for(let y=-6;y<=13;y+=17)O(7,y,3.5,3.5,accent,deep,2.2);
    B(-33,-23,20,20,3,base,deep,2.7);L('M-29 -18 H-17',lit,3);
    M(-21,-29,-.10);B(-3,-9,6,15,2,accent,deep,2.1);R();
   }else if(child){
    B(-34,-47,68,63,14,tone(coat,-.12),deep,3);
    for(let j of [-1,1]){M(j*23,-56,j*.05);B(-5,-24,10,45,4,base,deep,3);O(0,13,4,4,accent,deep,2);R()}
    B(-18,-22,36,24,7,coat,deep,2.6);
    L('M-8 -12 H8',accent,3.5);
   }else{
    P('M-36 -75 Q-60 -101 -36 -105 Q0 -88 36 -105 Q60 -101 36 -75 Q18 -57 0 -57 Q-23 -61 -36 -75Z',base,deep,3.8);
    for(let j of [-1,1]){M(0,0,0,j,1);L('M10 -62 L14 -36',deep,5.2);L('M10 -62 L14 -36',accent,2.8);O(14,-35,3.4,4.3,accent,deep,2);R()}
    P('M-17 -14 H17 L29 3 V12 Q0 15 -29 12 V3 Z',tone(coat,-.055),base,3.1);
    if(!p.hidePin)badge(29,-40,.57,p.glint||0);
   }
   R();
  }else{
   P('M-40 -78 Q0 -105 40 -78 L35 -43 Q0 -5 -35 -43Z',base,deep,4);
   L('M0 -75 V-35',lit,3);
  }
  R();
  M(lean,(adult?-161:child?-134:-152)+drop,headTilt);roundHead(c,p);R();
  if(!behindL)limb(-1,left);
  if(!behindR)limb(1,right);
 }

 function head(c,p){
  if(c.style==='round'||isPet(c))return roundHead(c,p);
  const {skin,hair,coat,cut}=c, {yaw=0,mood='smile',role='lead',look=0,up=0,blink=0,back=false,wind=0}=p;
  const light=G(-46,-92,10,54,tone(hair,.17),hair,tone(hair,-.28));
  const edge=tone(hair,-.33),shine=tone(hair,.33),warm=G(-27,-66,40,78,'#fffdf8',skin,skin,tone(skin,-.11));
  const curl=cut==='curl',bob=cut==='bob';
  if(curl){
   M(-57-yaw*9,-59,wind*.2);
   B(-21,-11,42,27,10,gold);
   P('M-27 7 C-70 5 -75 -37 -46 -51 Q-44 -89 -4 -77 C24 -91 45 -57 36 -39 Q58 -5 26 14 Z',light);
   L('M-52 -26 Q-54 -53 -33 -44 Q-30 -70 -7 -66',shine,7);
   L('M-28 -11 Q-24 -26 -13 -30 M-11 -6 Q-9 -20 2 -23',edge,3);R();
  }
  if(bob)P('M-84 -8 Q-88 31 -101 47 Q-73 67 -42 50 L52 56 Q75 65 100 45 Q88 26 84 -9Z',edge);
  if(cut!=='smooth')O(0,-13,85,78,light);
  for(const i of [-1,1]){
   M(i*79,11,0,i,1);
   O(0,0,14,19,skin);L('M0 5 Q8 -8 11 1', '#c76558',3);
   if(role==='partner')O(5,17,6,7,gold,ink,2.6);R();
  }
  const face='M-80 -16 C-82 -74 -35 -80 3 -81 C53 -83 82 -53 81 -5 L80 18 C79 61 42 76 0 76 C-46 76 -81 56 -81 15 Z';
  P(face,back&&cut!=='smooth'?light:warm,ink,4.8);
  if(!back){
   if(cut!=='smooth')P('M-78 -17 Q-74 7 -62 -9 L-48 -37 Q-7 -16 40 -42 Q43 -26 58 -20 L71 -2 L78 -4 Q74 -76 4 -73 Q-75 -65 -78 -17','#b048542c',null);
   M(20*yaw,up*4,0,1-.06*Math.abs(yaw),1);
   const happy=mood==='laugh'||mood==='yay',shock=mood==='shock'||mood==='gasp',
         dread=mood==='worry'||mood==='shock', flat=mood==='flat', squeeze=mood==='squint', focused=mood==='focus';
   for(const i of [-1,1]){
    M(i*35,6,0,i*(1-i*yaw*.1),1);
    O(16,23,14,7,'#f96f6875',null);
    for(let j=0;j<3;j++)L('M'+(8+6*j)+' 25 l3 -5','#e8696b',1.7);
    const eY=shock?-7:0;
    M(0,eY,dread?.32:focused?-.34:flat?-.08:.06);
    P('M-17 -25 Q-16 -33 0 -32 Q12 -32 17 -25 Q7 -27 -12 -23 Q-17 -22 -17 -25',ink,ink,1.8);R();
    if(happy||squeeze||blink>.93)L(squeeze?'M10 -9 L-10 1 L11 9':happy?'M-12 6 Q-3 -15 12 5':'M-12 4 Q-1 9 12 4',ink,6);
    else{
     const tall=1-blink;
     M(0,0,0,1,tall);
     if(shock||dread||flat)O(0,0,shock?20:17,shock?23:19,white,ink,3.6);
     M(look*i*(shock?8:dread||flat?4:6),up*(shock?7:dread||flat?2:6));
     O(0,0,shock?7:10,shock?11:17,ink,null);
     O(-3*i,-7,3.7,4.2,'white',null);
     if(!shock)O(3*i,8,2.2,2.4,'#9e98f0',null);
     R();
     if(flat){B(-19,-23,38,18,2,skin,null);L('M-18 -5 L19 -5',ink,4.5)}
     R()
    }
    if(role==='partner'){
     B(-29,-21,58,49,19,'#beeffc2b',ink,4);L('M29 -4 L40 -9',ink,4);
     L('M-20 -10 L-16 -14 M-14 -8 L-9 -13','#ffffffce',3);
    }
    R()
   }
   if(role==='partner')L('M-6 5 Q0 1 6 5',ink,3.8);
   M(0,role==='partner'?7:0);if(happy||mood==='grin'){
    P('M-21 29 Q1 35 21 28 C19 62 -18 63 -21 29Z','#571c39',ink,4);
    P('M-13 45 Q-3 38 13 45 Q1 59 -13 45','#ff6271',null);
    P('M-18 31 Q0 35 18 31 L15 36 Q2 40 -16 36Z',white,null);
   }else if(mood==='shock'||squeeze){
    M(1,39,squeeze?.09:-.06);
    B(-21,-10,42,20,8,white,ink,3.5);L('M-20 0 H20 M-8 -4 V6 M7 -5 V6',ink,1.7);R()
   }else if(mood==='gasp'){O(0,38,12,15,'#642241',ink,4);O(1,45,7.5,5,'#ff7780',null)}
   else L(dread?'M-15 42 Q-2 30 13 43':flat?'M-13 37 H7':focused?'M-12 36 Q4 42 19 30':'M-16 32 Q0 47 16 31',ink,4.5);
   R();if((shock||dread)&&!squeeze){
    M(yaw>0?-61:61,-12+wind*6);
    P('M0 -12 Q17 10 0 12 Q-14 10 0 -12','#60d9fa',ink,2.5);O(-2,4,2,4,'white',null);R();
   }
   R();
  }
  if(cut==='smooth')return;
  M(yaw*9,-2,wind*.038);
  if(back){
   P('M-79 7 Q-92 -84 -13 -92 Q72 -101 82 -29 L80 15 Q79 65 48 66 L52 55 Q1 86 -53 59 L-50 69 Q-82 52 -79 7Z',light);
   L('M-58 -39 Q-29 -77 19 -67',shine,7)
  }else if(curl){
   P('M-75 1 Q-102 -26 -78 -52 Q-82 -87 -47 -86 Q-30 -111 -4 -94 Q28 -112 45 -91 Q84 -90 80 -60 Q98 -38 79 -5 L69 -21 Q45 -19 41 -41 Q14 -28 -2 -47 Q-35 -27 -49 -43 Q-49 -16 -66 -19 Z',light,ink,4.5);
   L('M-69 -57 Q-69 -75 -50 -75 M-35 -79 Q-25 -93 -10 -84 M10 -83 Q32 -94 37 -78',shine,7);
   M(-58,-34,-.32);B(-15,-6,32,10,5,gold,ink,2.6);R()
  }else if(bob){
   P('M-78 23 C-109 -28 -77 -97 -9 -98 Q79 -105 86 -29 L79 25 L64 -31 L41 -35 L38 -56 L28 -34 L-12 -32 L-21 -51 L-27 -32 L-61 -30Z',light);
   L('M-56 -65 Q-29 -89 15 -83 M30 -80 L40 -75',shine,8);
  }else if(cut==='sweep'){
   P('M-78 15 Q-91 -2 -89 -29 L-105 -27 Q-103 -50 -78 -62 L-97 -69 Q-85 -85 -57 -86 Q-60 -101 -43 -109 Q-36 -93 -9 -99 C29 -111 49 -110 67 -97 L54 -90 Q74 -89 88 -93 Q91 -74 71 -64 Q94 -41 79 4 L65 -18 L53 -50 Q24 -23 -15 -24 L-1 -40 Q-29 -21 -62 -24 L-68 6Z',light,ink,4.5);
   P('M-83 -58 Q-53 -84 7 -90 L-16 -79 Q30 -89 52 -84 Q35 -69 7 -67 L17 -72 Q-38 -72 -83 -58',shine,null);
   L('M-46 -40 Q-16 -44 8 -62 M35 -53 Q60 -65 65 -80',edge,3);
   M(-53,-35,-.27);B(-19,-6,32,10,5,gold,ink,2.8);gleam(10,-1,13,gold);R()
  }else{
   P('M-75 4 Q-98 -41 -67 -70 L-76 -75 Q-53 -100 -16 -89 L-9 -103 L9 -91 Q47 -99 69 -69 Q92 -45 77 -3 L63 -39 Q34 -34 19 -51 Q6 -35 -23 -40 L-18 -51 Q-41 -37 -67 -37Z',light);
   L('M-50 -70 Q-29 -82 0 -74',shine,7)
  }
  R();
  if(role==='visitor'){
   L('M-85 -2 C-102 -147 107 -136 85 1',ink,15);L('M-85 -2 C-102 -147 107 -136 85 1',gold,8);
   for(let i of [-1,1]){B(i*82-14,-23,28,46,12,coat);B(i*90-6,-15,13,31,6,gold,ink,2.5)}
  }
 }
function badge(x,y,size=1,shine=0){
  M(x,y,0,size);
  O(0,0,19,20,G(-13,-17,15,13,'#ffe476','#ffa311','#ffe986','#ab4308'),ink,3.5);
  O(0,0,14,15,G(6,-15,-8,11,'#276095','#6acff2','#f0ffff','#87acf4'),'#914421',1.8);
  gleam(-5,-6,6,'white');if(shine>0)gleam(12,-13,32*shine,'#fffde9');
  R()
 }
 // Two-bone solver. Wrists and ankles can stay planted as the hips move.
 function joint(x,y,u,v,a,b,side){
  const dx=u-x,dy=v-y,r=hypot(dx,dy)||1,h=clamp((r*r+a*a-b*b)/(2*r*r)),
        k=sqrt(Math.max(0,a*a-r*r*h*h))/r*side;
  return [x+h*dx-k*dy,y+h*dy+k*dx]
 }
 function span(x,y,u,v,w,col,trim=true){
  const d=hypot(u-x,v-y);M(x,y,atan2(v-y,u-x));
  B(-w*.44,-w/2,d+.85*w,w,w*.48,col,trim?ink:null,4);
  L('M-2 '+(-w*.31)+' h'+d,'#ffffff36',3);
  R()
 }
 function shoe(c,x,y,ang,side){
  M(x,y,ang,side,1);
  P('M-15 -16 L9 -15 L15 -8 Q34 -7 34 7 Q34 15 17 15 L-13 15 Q-21 14 -17 -5Z',c.coat);
  P('M-18 5 Q-3 7 33 4 Q36 16 22 17 L-15 17 Q-19 15 -18 5Z',white,ink,3);
  L('M8 -10 L3 -4 M15 -7 L10 -2',white,3.5);O(-8,-5,4.5,4.5,gold,ink,1.8);R()
 }
 function glove(c,p,kind='fist',ang=0,side=1){
  if(isPet(c))return paw(c,kind,ang,side);
  M(0,0,ang,side,1);
  const col=c.style==='round'?tone(c.skin,.11):p.role==='partner'?'#ffcc47':white;
  if(kind==='cup'){
   // Palm turns up to support the bottom of a round object.
   P('M-13 -7 Q-17 -15 -15 -21 Q-13 -25 -9 -22 L-4 -13 Q4 -9 15 -14 L24 -22 Q29 -26 31 -20 Q33 -17 29 -12 Q34 -11 30 -5 Q27 2 19 6 Q12 14 -1 12 L-12 9 Z',col,ink,3.3);
   L('M29 -12 Q24 -5 17 -5 M24 2 Q21 4 15 4',ink,2.1);
   P('M-12 -5 Q-6 -15 0 -11 L7 -6 Q9 -1 4 0 L-1 -1',col,ink,2.9);
  }else if(kind==='palm'){
   P('M-7 12 Q-17 -5 -10 -10 L-9 -27 Q-8 -35 -3 -29 L-2 -34 Q4 -39 6 -31 L8 -10 L9 6 Q4 15 -7 12Z',col,ink,3);
   L('M-9 -8 Q-19 -16 -16 -1 L-9 6',ink,3)
  }else if(kind==='wave'||kind==='reach'){
   P('M-11 11 C-16 1 -29 -3 -24 -11 Q-19 -16 -11 -7 L-15 -24 Q-14 -31 -8 -28 L-4 -16 L-4 -33 Q0 -41 5 -33 L5 -16 L9 -30 Q17 -35 17 -25 L14 -12 Q23 -23 25 -16 L21 -2 Q18 9 10 13Z',col,ink,3.8);
   L('M-12 -6 Q0 -6 2 2','#be8973',2)
  }else{
   B(-16,-15,32,31,11,col,ink,4);L('M-6 13 v-7 M3 14 v-8',ink,2);
   P('M-14 -4 Q-20 -18 -4 -16 L7 -15 Q12 -8 4 -6 L-3 -6',col,ink,3);
  }
  R()
 }
 function figure(c,p={}){
  if(c.style==='round'||isPet(c))return roundBody(c,p);
  const {role='lead',back=false,turn=0,lean=0,headTilt=0,drop=0,yaw=0,wind=0,
         left=[-67,2],right=[67,2],footL=[-28,96,0],footR=[28,96,0]}=p;
  const {coat}=c,pants=role==='partner'?'#46477c':navy,base=tone(coat,-.33),lit=tone(coat,.38);
  const body=G(-45,-60,43,-20,lit,coat,coat,base);
  const arm=(i,wr)=>{
   const [u,v,kind,angle=0]=wr,x=36*i+lean*.65,y=-62+drop;
   let [a,b]=joint(x,y,u,v,39,41,kind==='palm'?i:-i);
   if(p.directed){
    // In a raised reach the elbow should hang below the shoulder.
    // Blend into the outward rest position while lowering the wrist.
    const dx=(u-x)*i, dy=v-y;
    const down=clamp((dy-12)/37), reach=clamp((dx+6)/22);
    const bend=2*reach*(1-down)-1;
    [a,b]=joint(x,y,u,v,39,41,bend*i);
    if(dx>0 && dy<42){
     const slack=sqrt(Math.max(0,40*40-(dx*dx+dy*dy)*.25));
     a+=(1-Math.abs(bend))*slack*i*.65;
     b+=(1-Math.abs(bend))*slack*.84;
    }
   }
   span(x,y,a,b,31,coat);span(a,b,u,v,27,coat);
   M(u,v,atan2(v-b,u-a));B(-19,-15,18,30,4,base,ink,3);B(-15,-14,5,28,1,gold,null);R();
   M(u,v);glove(c,p,kind,angle,i);R();
  };
  function leg(i,f){
   const [u,v,a=0]=f,[j,k]=joint(i*21,7,u,v,45,46,(yaw<-.2?1:yaw>.2?-1:-i));
   span(i*21,4,j,k,34,pants);span(j,k,u,v-4,31,pants);
   L('M'+(j-6)+' '+(k+6)+' l12 -5',ink,2.6);
   M(u,v-16,a);B(-16,-6,32,13,4,base,ink,3);R();
   shoe(c,u,v,a,Math.abs(yaw)>.48?Math.sign(yaw):i)
  }
  leg(-1,footL);leg(1,footR);
  if(back||p.behindL)arm(-1,left);
  if(back||p.behindR)arm(1,right);
  M(0,0,lean/85,1,1-drop/115);
  P('M-24 -90 Q-44 -86 -46 -55 L-43 -12 Q-49 -4 -40 8 Q0 16 40 8 Q48 -3 43 -10 L45 -52 Q43 -85 25 -90Z',body);
  P('M-42 -61 Q-8 -45 43 -62 L43 -49 Q7 -33 -43 -49Z','#321a4a24',null);
  B(-42,0,84,13,5,base,ink,3.5);L('M-38 5 H38',gold,3);
  if(!back){
   M(yaw*10,0);
   if(role==='partner'){
    for(let i of [-1,1]){M(i*26,-53,i*.1);B(-6,-25,12,51,4,navy,ink,3);R()}
    B(-36,-43,72,51,8,pants,ink,3);B(-18,-27,36,23,6,navy,ink,2.6);
    for(let i of [-1,1])O(i*26,-37,4.2,4.2,gold,ink,1.9)
   }else{
    L('M0 -66 V11',ink,4);L('M3 -53 V-2',lit,2);
    for(let i of [-1,1]){M(0,0,0,i,1);L('M20 -10 L34 -22',ink,4);R()}
    if(role==='lead'){
     P('M-28 -79 L-3 -52 L-16 -44 L-34 -70Z M26 -79 L4 -52 L14 -44 L32 -70Z',gold,ink,3);
     if(!p.hidePin)badge(22,-38,.84,p.glint||0)
    }else{
     for(const i of [-1,1])L('M'+13*i+' -66 v34',white,3);
     B(-23,-24,46,16,6,base,ink,2.4)
    }
   }
   R()
  }else{
   M(0,-36,-.34);
   O(0,0,16,16,gold,ink,3);O(0,0,31,7,null,ink,5);O(0,0,31,7,null,white,2.5);R()
  }
  if(role==='visitor' && (back||Math.abs(yaw)>.35)){
    M(back?0:-59*yaw,-34);B(-24,-31,48,69,12,'#ffbb24');B(-20,1,40,26,6,'#ff8420',ink,3);R()
  }
  R();
  M(lean,-157+drop,headTilt);
  head(c,p);R();
  if(!(back||p.behindL))arm(-1,left);
  if(!(back||p.behindR))arm(1,right)
 }
 return {figure,head,badge,glove,shoe};
}
