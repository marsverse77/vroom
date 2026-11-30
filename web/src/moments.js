import * as T from 'three';
import { TOUR_EXPANSION } from './tour-expansion.js';
import { isTourModel, tourModelGeometry } from './tour-models.js';
import { builder } from './models.js';
import { projectUV } from './environment.js';
import { erodedColumn,erodedArch,leafyTree,sailboat } from './scenic-mesh.js';
// Each location has a signature passage and a jump landmark. Fractions are tied
// to the authored route, so these structures are encountered on the drive itself.
export const MOMENTS={
 ...Object.fromEntries(TOUR_EXPANSION.map(course=>[course.id,[course.companion,[course.jumps[1],course.model,course.jumpName]]])),
 meadow:[[.14,'flowergate','Welcome to Windmill Valley'],[.53,'covered','Over the babbling brook']],
 canyon:[[.29,'rockarch','Through the sandstone arch'],[.48,'spires','Canyon-gap jump']],
 station:[[.3,'solar','Between the solar sails'],[.6,'orbital','Docking-ring transfer']],
 city:[[.28,'metro','Above the neon avenue'],[.65,'neongate','Skyline sky-hop']],
 snow:[[.28,'cable','Under the mountain cableway'],[.49,'icearch','Over the snowy saddle']],
 beach:[[.2,'harbor','Harbor boardwalk'],[.49,'spires','Tropical cliff leap']],
 jungle:[[.29,'temple','The lost temple gateway'],[.54,'waterfall','Behind the waterfall']],
 volcano:[[.32,'lava','Across the lava river'],[.58,'basalt','Crater-rim launch']],
 candy:[[.27,'candy','The candy-cane gateway'],[.48,'donut','Through the giant doughnut']],
 moon:[[.29,'crater','Down into the moon crater'],[.43,'orbital','Moon-base gravity hop']],
 autumn:[[.33,'leaves','Under the golden canopy'],[.59,'covered','The old timber crossing']],
 rainbow:[[.28,'rainbow','Follow the rainbow'],[.54,'clouds','Cloud-to-cloud leap']],
 ice:[[.29,'icearch','Inside the blue-ice passage'],[.57,'frozenfalls','Over the frozen falls']],
 pirate:[[.3,'sails','Past the pirate sails'],[.52,'rope','Treasure-cove bridge']],
 dino:[[.32,'ribs','Under the giant fossil'],[.54,'eggs','Dinosaur nesting valley']],
 toy:[[.27,'pencils','The pencil bridge'],[.49,'toycastle','Jump through the toy castle']],
 sunset:[[.29,'diner','The old roadside diner'],[.59,'railway','Over the sunset railway']],
 crystal:[[.3,'geode','Inside the amethyst arch'],[.57,'crystals','The glowing geode gap']],
 reef:[[.29,'coral','Through the coral tunnel'],[.53,'bubbles','A bubble-ring leap']],
 galaxy:[[.3,'planets','Between two little planets'],[.55,'saturn','Through Saturn’s rings']],
};

export function momentGeometry(kind,width=16,groundDrop=0,terrain){
 const b=builder(),half=width/2+3.5,box=(c,x,y,z,w,h,d,rz=0)=>b.add(new T.BoxGeometry(w,h,d),c,x,y,z,1,1,1,0,0,rz);
 const arch=(color,r=half+.7,y=0,z=0,thick=1)=>b.add(new T.TorusGeometry(r,thick,8,32,Math.PI),color,0,y,z);
 const pole=(x,z,h,color='#b99159',r=.45)=>b.cyl(color,x,h/2,z,r,r*1.2,h);
 const rings=(color)=>{for(let z=0;z<35;z+=17)b.add(new T.TorusGeometry(half+.5,.45,7,40),color,0,7,z,1,.75,1);};
 const rock=(x,z,h,color)=>b.add(erodedColumn(4.1,h+groundDrop,x*.1),color,x,-groundDrop,z);
 if(isTourModel(kind)){
   const model=tourModelGeometry(kind);model.computeBoundingBox();
   // Place the near face outside the rail, also for wide wings and derricks.
   model.scale(1.5,1.5,1.5);
   const air=['mantaray','airship','hotair','papercrane'].includes(kind),boat=kind==='gondola';
   const x=boat?-half-6-model.boundingBox.max.x:half+3-model.boundingBox.min.x;
   if(terrain==='bridge'&&!boat&&!air){
     const bounds=model.boundingBox,w=bounds.max.x-bounds.min.x+3,d=bounds.max.z-bounds.min.z+3;
     const center=x+(bounds.min.x+bounds.max.x)*.5;
     box('#a58a66',center,-.30,6,w,.60,d);
     const bottom=-Math.max(9,groundDrop+1);
     for(const sx of [-1,1])for(const sz of [-1,1]){
       b.cyl('#927454',center+sx*w*.41,bottom/2,6+sz*d*.40,.29,.39,-bottom,0,0,7);
     }
   }
   b.add(model,'#ffffff',x,boat?-groundDrop:air?2:0,6);
   return b.geometry();
 }
 switch(kind){
 case 'rockarch':case 'basalt':case 'icearch':case 'geode':{
  const c={rockarch:'#ffeacb',basalt:'#b1a2bd',icearch:'#c9f5ff',geode:'#d2b5f5'}[kind];for(const z of [0,24]){for(const s of [-1,1])rock(s*(half+3.6),z,s<0?14:19,c);b.add(erodedArch(half+3.6,2,1.8),c,0,0,z);}break;
 }
 case 'spires':case 'crystals':case 'lava':for(const s of [-1,1])for(let j=0;j<4;j++){const x=s*(half+2+j*.9),h=17+(j%2)*11;rock(x,j*9,h,kind==='crystals'?['#a886df','#6ac8d6'][j%2]:kind==='lava'?'#c4a4b9':'#fff5e4');}break;
 case 'covered':case 'rope':case 'railway':{
  const timber=kind==='railway'?'#9e7560':'#c4975f';for(let z=0;z<60;z+=10){for(const s of [-1,1]){pole(s*half,z,kind==='covered'?10:5,timber);if(kind==='covered')box('#e8c98c',s*half,7,z,.5,.5,9);}if(kind==='covered'){box('#b6774c',-half/2,12,z,half+2,.7,12,-.2);box('#b6774c',half/2,12,z,half+2,.7,12,.2);box('#d1af7c',0,9.8,z,half*2,.6,.6);}}for(const s of [-1,1]){b.tube('#cbb48b',[[s*half,4,0],[s*half,2.8,30],[s*half,4,60]],.13);if(kind==='railway')box('#b9c4bc',s*(half+3),-1,30,.4,.4,65);}break;
 }
 case 'solar':for(const s of [-1,1]){pole(s*(half+4),18,22,'#b6cdd6');box('#3e5c9e',s*(half+6),18,18,6,17,2);for(let y=11;y<=25;y+=3)box('#69e0e3',s*(half+6),y,19.1,5.5,.15,.05);}break;
 case 'orbital':case 'neongate':case 'bubbles':rings(kind==='orbital'?'#63e6ed':kind==='bubbles'?'#b8fff5':'#fb80d5');for(const s of [-1,1])pole(s*half,0,10,'#99c7d3');break;
 case 'metro':for(const s of [-1,1]){pole(s*(half+2),15,14,'#6782a3',1);box('#7397bb',s*(half+2),14,15,5,1,65);}box('#7de5dc',0,13,20,width+16,1.5,5);for(let i=0;i<6;i++){box('#e49bd6',-14+i*6,15,20,5,3,3);box('#77b6df',-14+i*6,15.3,21.6,3,1.5,.1);}break;
 case 'cable':for(const s of [-1,1])pole(s*(half+5),12,23,'#80a9bb',.8);b.tube('#697f8f',[[-half-5,22,12],[0,20,12],[half+5,22,12]],.07);for(const x of [-8,8]){b.cyl('#7f9196',x,19,12,.08,.08,3);box('#ef8f68',x,16.7,12,3.5,3,3);box('#a0e4e8',x,17.2,13.6,2.8,1.2,.08);}break;
 case 'harbor':case 'sails':{const boat=builder();sailboat(boat,false);const g=boat.geometry();for(const side of [-1,1])b.add(g.clone(),'#ffffff',side*(half+9),-groundDrop,18,2.6,2.6,2.6,0,side*.15);g.dispose();break;}
 case 'temple':for(const s of [-1,1]){box('#b8ba76',s*(half+1),7,10,3,14,5);box('#d0c480',s*(half+1),14,10,5,2,7);}box('#b4a76c',0,15,10,width+13,3,6);box('#dfd093',0,17,10,width+8,1,4);break;
 case 'waterfall':case 'frozenfalls':for(const s of [-1,1]){rock(s*(half+5),10,25,kind==='waterfall'?'#779f73':'#8acde5');box(kind==='waterfall'?'#a2f2ee':'#b7f5fb',s*(half+2),9,9,3,18,.4);for(let j=0;j<6;j++)b.ball('#deffff',s*(half+2)+(j%2)*.5,1+j*.08,8.8,1.5,.5,1.3);}arch(kind==='waterfall'?'#6f9167':'#c0f7ff',half+5,4,14,2);break;
 case 'candy':for(const s of [-1,1]){pole(s*half,0,15,'#ffe3c2',.8);for(let y=1;y<15;y+=2)b.cyl('#ee87b6',s*half,y,0,.86,.86,.75);}arch('#f6b7d6',half,3,0,.9);break;
 case 'donut':b.add(new T.TorusGeometry(half+1,2.5,12,48),'#d5a167',0,7,10,1,.8,1);b.add(new T.TorusGeometry(half+1,2.25,8,48),'#ef9ac8',0,7,8.7,1,.8,.4);break;
 case 'crater':for(const s of [-1,1])for(let z=-10;z<50;z+=10)rock(s*(half+7),z,13+(z%3)*2,'#a0a2b7');break;
 case 'leaves':case 'flowergate':{
  const tree=builder();leafyTree(tree,kind==='leaves',false);const foliage=tree.geometry();for(const z of [0,18,36]){for(const side of [-1,1])b.add(foliage.clone(),'#ffffff',side*(half+3),0,z,1.7,1.7,1.7);for(const side of [-1,1]){const pts=[];for(let i=0;i<=20;i++){const a=i/20*Math.PI;pts.push([Math.cos(a)*(half+1)+side*.18,2+Math.sin(a)*(half*.85),z]);}b.tube('#a58b59',pts,.16);}for(let i=0;i<17;i++){const a=i/16*Math.PI,x=Math.cos(a)*(half+1),y=2+Math.sin(a)*(half*.85);b.tube('#77a259',[[x,y,z],[x+.7,y+.25,z+.3]],.08);for(let petal=0;petal<5;petal++){const p=petal/5*Math.PI*2;b.ball(i%3?'#ffe4a0':'#f1a6bf',x+Math.sin(p)*.28,y+Math.cos(p)*.28,z-.13,.2,.24,.08);}b.ball('#d8a94d',x,y,z-.22,.12);}}foliage.dispose();break;
 }
 case 'rainbow':for(let i=0;i<6;i++)arch(['#f573ac','#ffa369','#ffe183','#7edcac','#79c9ed','#b196e6'][i],half+5-i*.65,2,12,.4);break;
 case 'clouds':for(const s of [-1,1])for(let i=0;i<5;i++)b.ball('#f0f9ff',s*(half+3+i%2*3),-2+i*.3,i*8,7,4,7);break;
 case 'ribs':for(let z=0;z<50;z+=8){arch('#ecdbac',half+1,1,z,.6);for(const s of [-1,1])pole(s*(half+1),z,3,'#eddeb7',.6);}break;
 case 'eggs':for(const s of [-1,1]){b.cyl('#bc9d5b',s*(half+9),.5,13,8,8,1);for(let i=0;i<4;i++)b.ball('#eadca7',s*(half+7)+(i%2)*4,3,8+Math.floor(i/2)*5,2,3,2);}break;
 case 'pencils':for(const s of [-1,1]){b.cyl(s<0?'#f4c345':'#ed7f70',s*half,8,10,1,1,16,0,0,6);b.cyl('#dab88f',s*half,17.5,10,0,1,3,0,0,6);}box('#f0cc70',0,13,10,width+10,1,5);break;
 case 'toycastle':for(const s of [-1,1])for(let i=0;i<3;i++)box(['#6ecbe8','#ed8f76','#f0ce61'][i],s*(half+1),3+i*5,10,4,5,5);box('#f4cc65',0,15,10,width+12,3,6);for(let x=-half;x<=half;x+=4)b.cyl('#fff1b5',x,17,10,1,1,1.1);break;
 case 'diner':for(const s of [-1,1])pole(s*half,10,12,'#67b7b5',.6);box('#f58b72',0,13,10,width+9,3,1);b.add(new T.TorusGeometry(3,.5,8,32),'#ffe9b3',0,16,10);break;
 case 'coral':for(const z of [0,15,30])arch(z===15?'#eda3aa':'#a5a1da',half+2,1,z,1.1);break;
 case 'planets':case 'saturn':for(const s of [-1,1]){const x=s*(half+18);b.ball(s<0?'#e9b48b':'#9ca0e0',x,17,18,15);b.add(new T.TorusGeometry(21,1.3,7,48),'#f4d69f',x,17,18,1,1,1,1.1,s*.35,.3);}if(kind==='saturn')rings('#b2ddeb');break;
 }
 const g=b.geometry();return ['planets','saturn','rockarch','spires','basalt','lava','crystals','icearch','geode'].includes(kind)?g:projectUV(g,14);
}
