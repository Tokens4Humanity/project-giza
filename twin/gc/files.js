import {mkdirSync,writeFileSync} from 'node:fs';
import {cases,inputs} from './mechanics.js';
import {binary} from './export.js';
globalThis.FileReader=class {
 async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
};
const dir=new URL('../../.local/work/gc/Models/',import.meta.url);
mkdirSync(dir,{recursive:true});
for(const id of Object.keys(cases)){
 const data=await binary(id,inputs(id));
 const view=new DataView(data),length=view.getUint32(12,true);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length)));
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==data.byteLength||!doc.animations?.[0]?.channels.length)throw Error(id);
 writeFileSync(new URL('GC-'+id+'.glb',dir),Buffer.from(data));
 console.log(id,doc.nodes.length,doc.animations[0].channels.length,data.byteLength);
}
