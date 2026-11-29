import { createRequire } from 'node:module';
const sharp=createRequire(import.meta.url)(process.env.VROOM_SHARP_PATH||'sharp');
import { mkdir,copyFile } from 'node:fs/promises';
import { TRACKS } from '../web/src/content.js';
const source=process.argv[2];
if(!source)throw new Error('Pass the directory containing the generated source atlases.');
const sources={road:'fbff137c-a59c-44b2-85ca-9ad6bdcf852e',terrain:'11923a98-bff3-492b-97ce-a7e73b084833',architecture:'65b73b0d-e9d6-4354-a54e-32abe78ebf3a',prop:'f4c1b866-7bb2-40fb-8acd-0e339ea5da24'};
await mkdir('web/public/art/materials',{recursive:true});await mkdir('docs/art-direction/materials',{recursive:true});
for(const [kind,id] of Object.entries(sources)){const path=`${source}/exec-${id}.png`,m=await sharp(path).metadata(),cols=kind==='prop'?4:5,rows=4;await copyFile(path,`docs/art-direction/materials/${kind}-atlas.png`);
 for(let i=0;i<cols*rows;i++){const x=Math.round(i%cols*m.width/cols),y=Math.round(Math.floor(i/cols)*m.height/rows),r=Math.round((i%cols+1)*m.width/cols),bottom=Math.round((Math.floor(i/cols)+1)*m.height/rows);await sharp(path).extract({left:x+2,top:y+2,width:r-x-4,height:bottom-y-4}).resize(256,256).webp({quality:88}).toFile(`web/public/art/materials/${kind==='prop'?`prop-${i}`:`${TRACKS[i].id}-${kind}`}.webp`);}
}
console.log('Prepared 76 painted material maps, 256 × 256 each.');
