import * as T from 'three';
import { builder } from './models.js';
export function propGeometry(type,lod=false){
 const b=builder(),{ball,cyl,tube}=b;
 const box=(c,x,y,z,w,h,d)=>b.add(new T.BoxGeometry(w,h,d),c,x,y,z);
 const cone=(c,x,y,z,r,h)=>cyl(c,x,y,z,0,r,h,0,0,lod?5:8);
 const leaf=(c,x,y,z,s=1)=>ball(c,x,y,z,s,s*.55,s);
 const trunk=()=>cyl('#9b7051',0,2,0,.27,.43,4);
 if(lod){
   const tall=['building','crystal','iceberg','mesa','volcano','pencil','lighthouse'].includes(type);
   const col={building:'#859ad5',crystal:'#c380ef',iceberg:'#c4efff',mesa:'#ca7e51',volcano:'#625060',pine:'#5b8e8c',autumn:'#e7a145',lollipop:'#f78ac5',gumdrop:'#ef95c2',cloud:'#effaff',planet:'#9889cf',cactus:'#71a55e',rock:'#8f9aab'}[type]||'#74ab83';
   if(tall)cone(col,0,5,0,3.3,10);else {cyl('#a08470',0,1.7,0,.22,.35,3.4);ball(col,0,4,0,2.5,2.7,2.5);}return b.geometry();
 }
 switch(type){
 case 'tree':case 'autumn':trunk();leaf(type==='autumn'?'#f2a43b':'#66a751',0,4.6,0,2.4);leaf(type==='autumn'?'#df6946':'#8bc66c',1.2,5.2,.5,1.7);leaf(type==='autumn'?'#ffd668':'#a2d17d',-1,5,.4,1.8);break;
 case 'pine':cyl('#937c6b',0,1.7,0,.2,.35,3.4);for(let i=0;i<3;i++){cone('#4d827d',0,2+i*1.2,0,2.2-i*.45,3);cone('#e3f6f8',0,2.5+i*1.2,0,1.8-i*.4,2.2);}break;
 case 'palm':cyl('#b59064',0,3,0,.22,.4,6);for(let i=0;i<6;i++){const a=i*Math.PI/3;b.add(new T.SphereGeometry(1,8,5),'#70bb59',Math.sin(a)*1.4,6,Math.cos(a)*1.4,.7,.2,2.6,0,a,.25);}ball('#a88248',.3,5.7,0,.35);break;
 case 'cactus':cyl('#68a76a',0,2.6,0,.52,.65,5.2);ball('#8dbf76',0,5.2,0,.52);box('#68a76a',1.1,2.2,0,1.8,.6,.6);cyl('#7db86c',1.9,3,0,.35,.35,1.7);box('#68a76a',-.9,3,0,1.5,.55,.6);cyl('#7db86c',-1.6,3.5,0,.3,.3,1.4);break;
 case 'house':case 'diner':box('#f2c694',0,2,0,4,4,4);cone('#d67953',0,4.6,0,3.4,2);box('#417d89',0,1.6,2.05,.9,2.7,.1);for(const x of [-1.3,1.3])box('#c3edf1',x,2.6,2.06,.8,1,.1);if(type==='diner'){box('#ffdb8c',0,5.6,0,5,1,.3);box('#e97d70',0,3,2.4,4.8,.35,1);}break;
 case 'windmill':cyl('#f6e7c4',0,3,0,1.4,2,6);cone('#d3844b',0,6.5,0,1.8,1.6);for(let i=0;i<4;i++){const a=i*Math.PI/2;b.add(new T.BoxGeometry(.65,3.8,.18),'#eac79a',Math.sin(a)*1.6,5+Math.cos(a)*1.6,1.5,1,1,1,0,0,-a);}break;
 case 'mesa':cyl('#ae6651',0,3.8,0,3.5,5.3,7.6,0,0,7);cyl('#d7905e',0,6,0,3.8,4,1.2,0,0,7);cyl('#edaf73',0,7,0,3.4,3.5,1,0,0,7);break;
 case 'arch':box('#ac8695',-3.5,3.5,0,2,7,3);box('#ac8695',3.5,3.5,0,2,7,3);box('#d2a69b',0,7,0,9,2,3);break;
 case 'rock':b.add(new T.IcosahedronGeometry(2.3,0),'#9a9bab',0,1.5,0,1.3,.9,1);break;
 case 'volcano':cone('#655062',0,6,0,8,12);cyl('#ff9e4d',0,10.6,0,1.4,2.4,1.5);for(let i=0;i<4;i++)ball('#df9e8f',Math.sin(i)*2,13+i*1.1,0,2+i*.25);break;
 case 'building':box('#6d78b4',0,6,0,4,12,4);box('#b088dd',0,12,0,4.5,.45,4.5);for(let y=2;y<12;y+=2)for(const x of [-1,1])box(y%4?'#e9b9ef':'#92e9e5',x,y,2.02,.6,.85,.05);break;
 case 'neon':cyl('#4e6585',0,4,0,.18,.25,8);box('#ed8de9',0,7,0,4,1.6,.35);box('#69e8ef',0,7,0,3.6,.8,.4);break;
 case 'dome':ball('#a6dce5',0,0,0,4,3.4,4);cyl('#657eaa',0,.2,0,4.2,4.2,.4);box('#f8ca7c',0,1,3.6,1.2,1.6,.4);break;
 case 'satellite':cyl('#b9c5db',0,4,0,.7,.7,2);box('#6b8ddd',-2.6,4,0,3,.15,2);box('#6b8ddd',2.6,4,0,3,.15,2);cyl('#b9c5db',0,1.8,0,.2,.3,3.6);ball('#ffe0a0',0,5.4,0,.45);break;
 case 'planet':ball('#a9a0e7',0,7,0,4.5);b.add(new T.TorusGeometry(6.7,.25,5,28),'#f9cf96',0,7,0,1,1,1,.8,.2);break;
 case 'umbrella':cyl('#c79b6b',0,2,0,.1,.13,4);cone('#f57c85',0,4,0,2.5,1.2);break;
 case 'lighthouse':cyl('#f8e7c9',0,4,0,1.4,2.2,8);cyl('#ec7774',0,4,0,1.8,1.9,1.5);cyl('#edbd73',0,8.5,0,1.4,1.4,1.2);cone('#ec7774',0,9.7,0,1.8,1.2);break;
 case 'ruin':box('#a9af79',0,2,0,5,4,4);box('#c1bb86',0,4.5,0,6,1,5);box('#7a926a',0,5.5,0,3.5,1,3);box('#5b7665',0,1.8,2.03,1.5,2.6,.1);break;
 case 'lollipop':cyl('#fff2d8',0,2.5,0,.15,.15,5);ball('#f58bc3',0,5.3,0,1.8,1.8,.6);b.add(new T.TorusGeometry(1.15,.2,6,20),'#ffe5ed',0,5.3,.6);break;
 case 'gumdrop':ball('#e69ed5',0,.6,0,2,2.1,2);ball('#fff4d0',.4,2.4,.6,.2);break;
 case 'cake':cyl('#eabcdb',0,1.3,0,3,3,2.6);cyl('#fff2d7',0,2.6,0,3.1,3.1,.35);cyl('#eabcdb',0,3.5,0,2,2,1.6);ball('#ef698a',0,4.7,0,.55);break;
 case 'snowman':ball('#f0fbff',0,1.2,0,1.25);ball('#f0fbff',0,2.7,0,.85);cyl('#4e6e8b',0,3.6,0,.7,.7,.65);cyl('#4e6e8b',0,3.32,0,1,1,.12);ball('#efac68',0,2.7,.85,.15,.12,.35);for(const x of [-.3,.3])ball('#294660',x,2.95,.75,.08);break;
 case 'iceberg':b.add(new T.ConeGeometry(3.5,9,5),'#bbe9f7',0,4,0,1,1,1,0,.4);break;
 case 'pumpkin':ball('#e8a148',0,.7,0,1.2,.9,1.2);cyl('#829061',0,1.6,0,.1,.17,.5);break;
 case 'cloud':for(let i=-1;i<2;i++)ball('#eff8ff',i*2,4+i*.3,0,2.5,1.5,1.8);break;
 case 'rainbow':for(let i=0;i<4;i++)b.add(new T.TorusGeometry(5-i*.45,.3,5,24,Math.PI),['#f58a9b','#ffda7f','#8ddab9','#91b9e7'][i],0,1,0);break;
 case 'balloon':ball('#f4a0b2',0,7,0,2.7,3.1,2.7);box('#d6ad83',0,2.9,0,1.1,.8,1.1);tube('#a9b0a0',[[-.5,3.3,0],[-.8,4.7,0]],.04);tube('#a9b0a0',[[.5,3.3,0],[.8,4.7,0]],.04);break;
 case 'ship':box('#ae7d5a',0,1.6,0,3,2,7);cyl('#e8d0a6',0,4.6,0,.15,.25,8);box('#f3ecdb',0,5.4,0,.1,4,4);box('#e77e7a',0,5.4,0,.14,4,1);break;
 case 'barrel':cyl('#ae8c62',0,1,0,.8,.8,2);cyl('#586b78',0,.45,0,.85,.85,.15);cyl('#586b78',0,1.5,0,.85,.85,.15);break;
 case 'dino':ball('#9ec584',0,2.8,0,2.6,1.8,3.5);cyl('#a9ce8f',0,5.2,2.1,.7,1,5);ball('#afd193',0,7.8,2.5,1,1,1.4);for(const x of [-1.2,1.2])for(const z of [-1.8,1.5])cyl('#86ae73',x,1,z,.45,.6,2);for(const x of [-.75,.75])ball('#233e4a',x,8.1,3.2,.16);break;
 case 'egg':ball('#e3d9ad',0,1.4,0,1,1.5,1);break;
 case 'blocks':for(let i=0;i<3;i++){box(['#ea777a','#68b7d0','#f1cc72'][i],i-1,1+i,0,3,2,3);for(const x of [-.6,.6])cyl('#f4dfb0',x+i-1,2.1+i,0,.3,.3,.25);}break;
 case 'pencil':cyl('#eabf69',0,4,0,.65,.65,8,0,0,6);cone('#d4ab89',0,8.8,0,.65,1.6);cone('#536579',0,9.4,0,.2,.5);break;
 case 'ball':ball('#eda88a',0,1.6,0,1.6);break;
 case 'crystal':for(let i=0;i<3;i++)b.add(new T.OctahedronGeometry(1,0),['#b197e8','#d4a8ef','#8acbe3'][i],(i-1)*1.7,2.5+i*.6,0,1.2,3+i,1.2,0,.3,i*.15);break;
 case 'mushroom':cyl('#b7a0cc',0,1.7,0,.35,.5,3.4);ball('#9fbee9',0,3.4,0,2,.65,2);break;
 case 'coral':for(let i=0;i<5;i++){const x=(i-2)*.6;cyl(['#f697bc','#eeb081','#bba2e5'][i%3],x,1.4+Math.sin(i)*.5,0,.2,.3,2.8+Math.sin(i));ball('#ffd1ce',x,2.8+Math.sin(i),0,.32);}break;
 case 'kelp':for(let i=0;i<4;i++)leaf('#6acbb0',Math.sin(i)*.4,1+i*1.2,0,.8);break;
 case 'fish':ball('#f8d98b',0,4,0,1.5,.7,.6);b.add(new T.ConeGeometry(.8,1.2,3),'#e6af84',-1.6,4,0,1,1,1,0,0,Math.PI/2);ball('#365e70',.9,4.2,.48,.12);break;
 }
 return b.geometry();
}
