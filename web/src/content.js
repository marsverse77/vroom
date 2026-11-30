import { TOUR_EXPANSION } from './tour-expansion.js';

export const CARS = [
  {id:'zip',name:'Zip',tag:'Your sunny sidekick',kind:'sport',color:'#ef3948',trait:'A little spark. A lot of heart.',speed:1,handling:1},
  {id:'pip',name:'Pip',tag:'Small car. Big zoom.',kind:'formula',color:'#27d2b0',trait:'The bend-loving track explorer.',speed:1.04,handling:1.1},
  {id:'nova',name:'Nova',tag:'Made for starlight',kind:'hyper',color:'#8970ed',trait:'Swoopy, smooth, and super curious.',speed:1.05,handling:.96},
  {id:'bo',name:'Bo',tag:'Big wheels. Bigger hugs.',kind:'monster',color:'#ffb82d',trait:'Every little jump is a big adventure.',speed:.97,handling:1.05},
  {id:'tug',name:'Tug',tag:'Always here to help',kind:'tow',color:'#31aee2',trait:'The friend who brings everyone home.',speed:.98,handling:1.08},
  {id:'milo',name:'Milo',tag:'Happy little road tripper',kind:'van',color:'#ff8257',trait:'Packed with smiles and good vibes.',speed:.98,handling:1.02},
  {id:'dash',name:'Dash',tag:'Oval-track superstar',kind:'stock',color:'#ed5750',trait:'Number 28 is ready to celebrate.',speed:1.04,handling:1},
  {id:'ion',name:'Ion',tag:'Tomorrow starts here',kind:'scifi',color:'#61dce9',trait:'A future racer with a bright blue glow.',speed:1.05,handling:.98},
  {id:'zuzu',name:'Zuzu',tag:'Greetings, Earth buddies!',kind:'alien',color:'#acdf5d',trait:'A saucer-shaped friend from far away.',speed:1,handling:1.1},
  {id:'roam',name:'Roam',tag:'Home is where we race',kind:'camper',color:'#e5b57f',trait:'The coziest camper in the whole convoy.',speed:.97,handling:1.06},
  {id:'dune',name:'Dune',tag:'Sand between the tyres',kind:'buggy',color:'#fdc44e',trait:'Open wheels and a wide-open smile.',speed:1.01,handling:1.1},
  {id:'rory',name:'Rory',tag:'Ready for the rough stuff',kind:'rally',color:'#4d9ceb',trait:'A roof rack full of adventure.',speed:1.02,handling:1.08},
  {id:'bean',name:'Bean',tag:'A tiny bundle of joy',kind:'beetle',color:'#ef99c4',trait:'Round roof. Round lights. Big personality.',speed:.98,handling:1.1},
  {id:'sparky',name:'Sparky',tag:'Old-school cool',kind:'hotrod',color:'#d571ed',trait:'An enormous engine and a gentle heart.',speed:1.04,handling:.98},
  {id:'ember',name:'Ember',tag:'Here comes the helper',kind:'firetruck',color:'#e95155',trait:'Ladder up! Adventure ahead!',speed:.97,handling:1.05},
  {id:'scout',name:'Scout',tag:'Keeping buddies together',kind:'police',color:'#7395d3',trait:'A cheerful cruiser with twinkling lights.',speed:1.02,handling:1.07},
  {id:'sprout',name:'Sprout',tag:'Farm-fresh fun',kind:'tractor',color:'#72bd62',trait:'Little front wheels, giant back wheels.',speed:.96,handling:1.1},
  {id:'sunny',name:'Sunny',tag:'Everyone aboard!',kind:'bus',color:'#f6c047',trait:'There is always room for another friend.',speed:.97,handling:1.04},
  {id:'patch',name:'Patch',tag:'Your trusty trail buddy',kind:'pickup',color:'#63c5bd',trait:'A big open bed for little adventures.',speed:1,handling:1.05},
  {id:'scoops',name:'Scoops',tag:'A very sweet ride',kind:'icecream',color:'#f6bdd4',trait:'Serving smiles, sprinkles, and speedy fun.',speed:.98,handling:1.06},
];
export const PAINTS = [{name:'Cherry pop',color:'#ef3948'},{name:'Sunshine',color:'#ffc636'},{name:'Minty fresh',color:'#38d8ac'},{name:'Ocean blue',color:'#31b7f2'},{name:'Cosmic purple',color:'#9774ed'},{name:'Candy pink',color:'#f374bd'},{name:'Tangerine',color:'#ff8544'},{name:'Cloud white',color:'#eaf4fa'}];
// Each circuit has its own polar control polygon, elevation profile and environment.
const layouts = [
 [1,.9,1.25,.8,1.1,1,.76,1.1,.92,1.2,.85,1],
 [1.2,.76,.8,1.3,.92,.66,1.2,1.35,.8,.95,1.2,.75],
 [1.3,1.25,.72,.8,1.25,1.2,.75,.85,1.25,1.18,.7,.8],
 [.75,1.4,1.25,.8,1.3,.85,.7,1.35,1.2,.72,1.25,.9],
 [1.1,.7,1.2,.7,1.3,1.1,.75,1.2,.85,1.25,.8,1.3],
 [1.25,1.2,1.1,.9,.8,1.25,1.4,1.3,1,.85,.9,1.15],
 [.85,1.3,.9,1.2,.74,1.4,1.1,.85,1.25,.8,1.1,1.4],
 [1.2,1.25,1.3,.95,.85,1.1,1.25,.8,.72,1.2,1.3,.92],
 [.8,1.3,.85,1.3,.8,1.25,.8,1.25,.8,1.3,.85,1.3],
 [1.4,1.2,.9,.9,1.3,1.1,.85,.75,1.15,1.4,1.3,.9],
 [1.15,.9,.85,1.3,1.1,.85,1.35,1.1,.85,1.2,.95,.9],
 [1.4,1.15,.8,.9,1.4,1.1,.75,.9,1.3,1.1,.8,1],
 [1.2,.9,1.2,1.1,.75,.8,1.3,1.3,.8,.85,1.25,1.1],
 [1.35,1.3,.9,.7,1.1,1.3,.95,.85,1.25,1.15,.9,1.2],
 [.85,1.1,1.35,1.1,.75,1.1,1.3,.8,.8,1.3,1,.75],
 [1.15,1.3,1.15,.8,1.2,1.3,1.2,.8,1.15,1.25,1.15,.8],
 [1.4,1.3,1.2,.75,.8,.9,1.4,1.3,1.15,.8,.75,.9],
 [.8,1.3,1.1,.7,1.2,1.4,.9,1.15,.85,1.3,1.2,.8],
 [1.3,1.15,.9,1.25,1.2,.8,1.15,1.4,1.1,.8,1.2,.9],
 [1.35,.85,1.25,.85,1.35,1,.8,1.3,.8,1.25,.9,1.35],
];
const rows = [
 ['meadow','Meadow Dash','Rolling hills & windmill wishes','Easy breezy','#9edbff','#8cbd61','#f9cb60',['tree','windmill','house'],9,1],
 ['canyon','Canyon Cruise','Golden arches & cactus corners','Twisty','#f7cf9f','#d69459','#ffb649',['cactus','mesa','arch'],19,1],
 ['station','Orbit Express','One giant leap for little racers','Low gravity','#111b45','#263350','#46e1ff',['satellite','dome','planet'],11,.5],
 ['city','Neon Nights','Bright lights. Big little city.','Night ride','#252054','#384067','#ff72dd',['building','neon','tree'],13,1],
 ['snow','Snowcap Sprint','Snowy switchbacks & cozy cabins','Snow day','#b9e3ef','#dceef4','#82dbed',['pine','house','snowman'],26,1],
 ['beach','Seaside Splash','Ocean air & sunshine everywhere','Easy breezy','#a6e3ff','#e6ce8e','#37d5e7',['palm','umbrella','lighthouse'],7,1],
 ['jungle','Jungle Jamboree','A wild ride through green ruins','Explorer','#92d9d1','#569a68','#b8f56e',['palm','ruin','tree'],19,1],
 ['volcano','Lava Loop','Hot colors. Cool little racers.','Glowing','#efb298','#473c4c','#ff8852',['volcano','rock','arch'],23,1],
 ['candy','Sugar Rush','Lollipop turns & candy clouds','Sweet ride','#f9c9e5','#eaa6cd','#faed76',['lollipop','gumdrop','cake'],14,1],
 ['moon','Moonbeam Motorway','Bounce past the lunar base','Moon hops','#0b173c','#a0acbf','#9fecff',['dome','rock','satellite'],14,.42],
 ['autumn','Acorn Avenue','Crunchy colors & golden bends','Cozy','#e9d7b8','#b89258','#ffc956',['autumn','house','pumpkin'],13,1],
 ['rainbow','Rainbow Skyway','The happiest road above the clouds','Sky high','#a4d9fb','#bad3ed','#ff7db8',['cloud','rainbow','balloon'],28,.8],
 ['ice','Polar Glide','Ice-blue arches & frosty friends','Slippery','#a0d5ed','#c3e9ef','#69e7f9',['iceberg','pine','snowman'],8,1],
 ['pirate','Pirate Playway','Treasure around every corner','Ahoy!','#9bdbe2','#d3bc82','#ffc86a',['palm','ship','barrel'],12,1],
 ['dino','Dino Discovery','Big friends from a long time ago','Roarsome','#b6dfb6','#85ad64','#ffe398',['dino','tree','egg'],21,1],
 ['toy','Toybox Turnpike','A whole world of play','Playtime','#a7def6','#e6ce91','#fb707a',['blocks','pencil','ball'],10,1],
 ['sunset','Sunset Boulevard','A golden-hour road trip','Golden hour','#ecb3a6','#be8b68','#ffce73',['cactus','diner','mesa'],11,1],
 ['crystal','Crystal Caverns','Follow the sparkle underground','Sparkly','#30264f','#5e547e','#d5a3ff',['crystal','arch','mushroom'],22,1],
 ['reef','Bubble Reef','A bright blue undersea adventure','Under the sea','#3daccb','#5ebbbf','#9ef5d5',['coral','kelp','fish'],16,.7],
 ['galaxy','Galaxy Grand Prix','To the stars and back together','Starstruck','#151238','#363052','#c690ff',['planet','crystal','satellite'],25,.55],
];
const classics = rows.map((r,i)=>({id:r[0],assetFamily:r[0],index:i,name:r[1],description:r[2],badge:r[3],sky:r[4],ground:r[5],accent:r[6],props:r[7],hills:r[8],gravity:r[9],layout:layouts[i],length:Math.round((2600+i*85)*1.55),width:15+(i%3),road:['#657284','#705e59','#353d66','#4b426c','#6a8194','#657b8a'][i%6],night:[2,3,9,17,19].includes(i),water:[5,13,18].includes(i),grip:i===12?.76:1}));

export const TRACKS = classics.concat(TOUR_EXPANSION.map((course,i)=>{
  const {id,name,description,badge,sky,ground,accent,layout,length,assetFamily} = course;
  return {id,name,description,badge,sky,ground,accent,layout,length,assetFamily,
    index:classics.length+i,width:15+i%3,props:course.zones[0][4],hills:Math.max(...course.heights),
    road:classics.find(world=>world.id===assetFamily).road,night:!!course.night,water:!!course.water,
    gravity:course.gravity??1,grip:course.grip??1};
}));
