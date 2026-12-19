import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
const lib='node_modules/three/examples/jsm/libs/ammo.wasm.js';
await build({entryPoints:['sandbox.js'],bundle:true,minify:true,legalComments:'inline',outfile:'../web/yard.js',loader:{'.html':'text','.wasm':'binary'},external:['fs','path'],banner:{js:'/*! Includes ammo.js (Bullet Physics, zlib license), bundled from Three.js. */'},plugins:[{name:'bullet',setup(b){b.onLoad({filter:/ammo\.wasm\.js$/},()=>({contents:readFileSync(lib,'utf8').replace('this.Ammo=b;','')+'\nexport default Ammo;'}))}}]});
// Normalize trailing whitespace in embedded upstream shader sources.
const {writeFileSync}=await import('node:fs');
writeFileSync('../web/yard.js',readFileSync('../web/yard.js','utf8').replace(/[ \t]+$/gm,''));
