// Original Cast Studio props. The origin is the grip or visual center.
const ink='#211834',milk='#fffdf4',sun='#ffc431',teal='#21d5cd',cherry='#ff473f',
      shade='#32144842',glaze='#ffffffa0',berry='#673fc0',apricot='#ff9344';
const {sin,cos,PI}=Math;
function star(n,outer,inner,phase=0){
 let d='';
 for(let i=0;i<n*2;i++){
  const a=i*PI/n+phase,r=i%2?inner:outer;
  d+=(i?'L':'M')+(r*sin(a))+' '+(-r*cos(a));
 }
 return d+'Z'
}
export function drawItem(pen,prop,t=0){
 const {path:P,oval:O,line:L,box:B,gleam:S,move:M,pop:R,grad:G}=pen;
 const c=prop.color,glint=8+3*sin(t*5),a=t*2*PI;
 const coat=(base)=>G(-22,-40,18,44,milk,c||base,c||base);
 const cream=G(-15,-19,14,34,milk,'#ffeda6','#f2ae70');
 switch(prop.kind){
 case 'ball':
  O(0,0,47,47,coat('#ff652d'));
  P('M-44 8 Q-10 44 28 6 Q40 -5 36 -28 A46 46 0 0 1 -44 8',shade,null);
  L('M-44 -14 Q-16 -4 45 9 M-1 -47 Q-23 -13 -8 46 M-31 -34 Q-2 8 -37 29 M34 -31 Q-4 -16 22 41',ink,3.1);
  L('M-29 -23 Q-23 -33 -9 -36',glaze,6);O(-34,-13,3,3,milk,null);break;
 case 'apple':
  P('M-2 -24 Q-7 -49 14 -53 L18 -47 Q3 -44 4 -24Z','#844635',ink,3);
  P('M4 -37 Q10 -61 40 -52 Q32 -26 4 -37Z','#79e45d',ink,3);
  L('M7 -38 L27 -47','#188266',2.7);
  P('M0 -29 C-44 -52 -63 -8 -34 34 Q-21 51 0 43 Q22 53 36 30 C63 -20 35 -47 0 -29Z',coat('#f52a4b'));
  P('M-35 28 Q29 55 41 -11 Q48 14 32 33 Q20 48 0 40 Q-20 48 -35 28',shade,null);
  L('M-32 1 Q-32 -13 -21 -19',glaze,8);O(-30,12,3,3,milk,null);
  L('M-8 -24 Q0 -19 9 -24',ink,3);break;
 case 'star':
  P(star(5,49,25),coat(sun));
  P('M0 0 L0 -44 L13 -20 Z M0 0 L42 -13 L22 7 Z M0 0 L26 35 L0 24 Z M0 0 L-26 35 L-22 7 Z M0 0 L-42 -13 L-13 -20Z',shade,null);
  S(-15,-12,glint+3,milk);break;
 case 'kite':
  L('M0 47 C-3 78 -50 63 -39 96 Q-36 106 -43 112',ink,3.3);
  for(let i=0;i<3;i++){
   M([-9,-31,-39][i],[61,74,97][i],.6-i*.46+.2*sin(t*6+i));
   P('M-10 -6 L-9 6 L9 -5 L10 7Z',i===1?teal:sun,ink,2.3);
   O(0,0,2.4,3,cherry,ink,1.4);R()
  }
  P('M0 -45 L47 -9 L0 51 L-47 -9Z',c||cherry);
  P('M0 -45 L0 -9 L-47 -9Z M0 -9 L47 -9 L0 51Z',sun,ink,3);
  P('M-39 -12 L0 -39 L34 -12 L0 -19Z',glaze,null);
  O(0,-9,6,6,teal,ink,2.5);break;
 case 'book':
  P('M-46 -39 L-17 -53 L46 -35 V28 L19 50 L-46 31Z',c||berry);
  P('M-39 -37 V24 L19 40 L39 27 V-31 L-18 -46Z',milk,ink,3);
  P('M-46 -38 L18 -20 L46 -35 L-18 -53Z',milk,ink,3);
  P('M-46 -38 L18 -20 V49 L-46 31Z',coat(berry));
  L('M-35 -32 V31 M23 -12 L40 -22 M24 27 L40 15',shade,3);
  P('M29 -27 L40 -32 V-7 L34 -10 L29 -3Z',cherry,ink,2.4);
  M(-9,1,.23);P(star(5,15,7),sun,ink,2.3);R();break;
 case 'pencil':
  M(0,0,-.55);
  B(-52,-10,22,20,7,'#ff748f',ink,3.5);
  P('M-36 -10 H34 L55 0 L34 10 H-36Z',cream,ink,3.5);
  P('M-32 -10 H34 L28 -4 L34 0 L28 4 L34 10 H-32Z',c||sun,ink,2.8);
  P('M-30 4 H28 L33 9 H-30Z',shade,null);
  L('M-24 -5 H25',glaze,3);B(-39,-11,11,22,2,'#a8cede',ink,3);
  P('M44 -5 L54 0 L44 5Z',ink,ink,2);R();break;
 case 'clock':
  for(const i of [-1,1]){
   M(i*31,-32,i*.7);
   P('M-18 1 V-3 C-17 -23 17 -23 18 -3 V1Z',c||cherry,ink,3.5);
   L('M-11 -8 Q-6 -14 3 -13',glaze,3);R();
   L('M'+i*20+' 31 L'+i*29+' 44',ink,8);
  }
  O(0,0,42,42,c||cherry);O(0,0,34,34,milk,ink,3);
  for(let i=0;i<12;i++){
   M(0,0,i*PI/6);L(i%3?'M0 -27 V-29':'M0 -23 V-29',ink,i%3?2:4);R()
  }
  L('M-12 -10 L0 0 L8 -21',ink,4);
  M(0,0,a/60+2.3);L('M0 6 V-22',cherry,2.6);R();O(0,0,4,4,sun,ink,2.2);break;
 case 'cloud':
  P('M-29 24 C-51 24 -55 -7 -31 -11 C-29 -42 14 -42 21 -15 Q36 -21 38 -3 C56 3 49 25 31 24Z',coat('#c5efff'));
  P('M-43 8 Q-31 21 -15 12 Q-3 20 12 11 Q38 20 44 6 Q47 22 29 22 H-28 Q-41 22 -43 8Z',shade,null);
  L('M-23 -11 Q-20 -23 -7 -24',milk,4);break;
 case 'paperplane':
  P('M-48 -9 L48 -33 L-19 33 L-21 6Z',c||milk,ink,3.5);
  P('M-20 6 L47 -32 L-7 14 L-19 33Z','#76bdec',ink,3);
  P('M-10 11 L48 -33 L19 27Z',c||milk,ink,3.5);
  P('M-4 10 L32 -17 L5 14Z',shade,null);break;
 case 'phone':
  B(-43,-71,91,145,14,'#5d4b87',ink,5);B(-46,-74,90,145,14,ink,ink,4);
  B(-39,-67,76,131,10,G(-31,-61,32,59,'#b4fcfa',c||'#438ef9',berry),null);
  P('M-39 7 L17 -67 H34 L-39 34Z M-39 45 L37 -55 V-44 L-39 55Z','#ffffff30',null);
  B(-16,-69,30,8,4,ink,null);B(-13,55,26,3,1.5,milk,null);
  M(0,0,-.12);P('M-24 -16 H24 V12 H1 L-9 20 V12 H-24Z',milk,ink,3.8);
  for(const x of [-12,0,12])O(x,-2,3,3,ink,null);R();break;
 case 'gift':
  for(const i of [-1,1]){
   M(0,-24,0,i,1);P('M0 0 C-3 -30 25 -38 29 -22 Q35 -4 0 0Z',sun);
   L('M3 -6 Q9 -18 20 -19','#c47128',3);R()
  }
  B(-41,-15,82,57,4,c||cherry);
  B(-39,-7,78,11,0,shade,null);B(-47,-25,94,19,4,coat(cherry));
  B(-8,-25,16,67,1,sun,ink,3);L('M-3 -18 V34','#ffed94',3);
  O(0,-27,11,8,sun,ink,3);S(-27,16,glint,milk);break;
 case 'donut':
  // The inner arc has opposite winding, leaving the center transparent.
  P('M-47 0 A47 44 0 1 1 47 0 A47 44 0 1 1 -47 0Z M-16 0 A16 15 0 1 0 16 0 A16 15 0 1 0 -16 0Z',cream);
  P('M-45 -1 C-40 -61 40 -57 45 -3 Q40 15 30 12 Q24 37 13 22 Q7 41 -8 25 Q-23 36 -30 15 Q-43 20 -45 -1Z M-16 0 A16 15 0 1 0 16 0 A16 15 0 1 0 -16 0Z',c||'#ff79a3',ink,2.7);
  for(let j=0;j<12;j++){M(29*cos(j*.52),25*sin(j*.52)-6,j*1.8);L('M-3 0 H3',[milk,sun,teal,berry][j%4],4);R()}
  break;
 case 'bubble':
  O(0,0,46,46,G(-20,-40,16,44,'#ffffff8c','#66e3ff31','#ff8ddd62'),c||'#62e4fc',3);
  L('M-37 0 Q-32 -30 -8 -36 M17 33 Q27 30 32 21',milk,5);
  O(-29,-20,5,5,milk,null);S(28,-26,glint+4,milk);break;
 case 'lightning':
  P('M-3 -56 H40 L12 -10 H45 L-33 61 L-12 11 H-45Z',c||sun);
  P('M1 -49 H20 L-17 4 H-34Z',glaze,null);
  P('M-24 47 L12 2 H28Z','#f47921',null);break;
 case 'icecream':
  P('M-33 -6 H33 L2 73Z',cream);
  L('M-23 13 L10 37 M-15 32 L5 47 M21 15 L-9 39 M13 34 L-3 48','#c57732',3);
  P('M-38 -23 Q-38 -59 0 -62 Q36 -62 39 -24 C57 -11 40 7 26 -1 Q21 21 9 0 Q0 9 -10 1 Q-27 27 -29 -2 Q-57 1 -38 -23Z',coat('#fc81af'));
  L('M-28 -30 Q-23 -47 -10 -48',milk,5);O(8,-58,10,10,cherry,ink,3);
  L('M8 -66 Q10 -76 17 -75',ink,3);break;
 case 'key':
  M(0,0,-.48);
  P('M-9 -8 H51 V10 H40 V3 H32 V13 H22 V4 H-9Z',c||sun,ink,3.5);
  O(-26,0,24,24,c||sun);O(-30,-2,9,9,ink,null);L('M-10 -3 H41',glaze,3);
  L('M-43 -7 Q-38 -18 -27 -18',glaze,4);R();break;
 case 'cup':
  L('M24 -13 C54 -24 51 19 20 16',ink,14);L('M24 -13 C54 -24 51 19 20 16',c||teal,7);
  P('M-45 -25 H26 L22 22 Q19 38 -10 38 Q-39 38 -41 23Z',coat(teal));
  O(-9,-25,36,10,milk,ink,3.5);O(-9,-23,29,6,'#7b4333',null);
  L('M-35 -8 L-33 15',glaze,5);M(-8,9);P(star(5,14,7),sun,ink,2.3);R();break;
 case 'spark':
  S(0,0,50,c||sun);S(0,0,28,milk);S(35,-21,glint+4,c||milk);S(-38,19,glint+8,c||sun);break;
 case 'burst':
  P(star(11,48,28,.14),c||sun,ink,3.1);P(star(11,33,18,.14),milk,null);break;
 case 'puff':
  P('M-27 31 Q-51 32 -40 8 Q-58 -9 -33 -15 Q-31 -38 -7 -27 Q15 -47 25 -20 Q51 -23 41 1 Q58 23 29 25 Q21 43 2 31 Q-18 48 -27 31Z',c||milk,ink,3);
  L('M-19 -2 Q-16 -17 -2 -12 M9 21 Q21 23 23 10',shade,4);break;
 case 'speed':
  P('M-49 -12 L35 -19 L40 -13Z M-38 1 L48 -7 L46 2Z M-46 15 L27 9 L32 15Z',c||milk,ink,1.8);break;
 case 'custom':P(prop.path,c||apricot,ink,3.5);break;
 default:throw Error('Unsupported prop ' + prop.kind);
 }
}
