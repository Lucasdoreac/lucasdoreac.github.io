import {deflateRawSync} from 'node:zlib';
import {crc32} from '../kits/hakomine/core/pack-core.mjs';
const b=x=>Buffer.isBuffer(x)?x:Buffer.from(x);
export const RP='11111111-1111-4111-8111-111111111111',BP='22222222-2222-4222-8222-222222222222';
export function manifest(kind='RP',changes={}){
 const rp=kind==='RP';return {format_version:2,header:{name:rp?'Synthetic RP':'Synthetic BP',description:'Synthetic only',uuid:rp?RP:BP,version:[1,0,0],min_engine_version:[1,26,70]},modules:[{type:rp?'resources':'data',uuid:rp?'33333333-3333-4333-8333-333333333333':'44444444-4444-4444-8444-444444444444',version:[1,0,0]}],...changes};
}
export function zip(entries){
 let p=0;const locals=[],central=[];
 for(const e of entries){const name=b(e.name),raw=b(e.data??''),method=e.method??0,packed=e.packed??(method===8?deflateRawSync(raw):raw),flags=e.flags??0x800,crc=e.crc??crc32(raw),size=e.size??raw.length,comp=packed.length;
 const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(e.localFlags??flags,6);h.writeUInt16LE(e.localMethod??method,8);if(!(flags&8)){h.writeUInt32LE(e.localCrc??crc,14);h.writeUInt32LE(comp,18);h.writeUInt32LE(size,22)}h.writeUInt16LE(name.length,26);
 const descriptor=flags&8?Buffer.alloc(16):Buffer.alloc(0);if(descriptor.length){descriptor.writeUInt32LE(0x08074b50,0);descriptor.writeUInt32LE(crc,4);descriptor.writeUInt32LE(comp,8);descriptor.writeUInt32LE(size,12)}
 const l=Buffer.concat([h,e.localName?b(e.localName):name,packed,descriptor]);locals.push(l);
 const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(0x314,4);c.writeUInt16LE(20,6);c.writeUInt16LE(flags,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(comp,20);c.writeUInt32LE(size,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(e.external??0,38);c.writeUInt32LE(e.offset??p,42);central.push(Buffer.concat([c,name]));p+=l.length;
 }
 const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(p,16);return Buffer.concat([...locals,cd,end]);
}
export const file=(entries,name='fixture.mcpack')=>({name,bytes:zip(entries)});
export const entry=(m=manifest(),opts={})=>({name:'manifest.json',data:JSON.stringify(m),...opts});
