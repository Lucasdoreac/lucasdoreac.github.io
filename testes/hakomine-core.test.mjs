import test from 'node:test';import assert from 'node:assert/strict';
import {analyzePacks,LIMITS,crc32} from '../kits/hakomine/core/pack-core.mjs';
import {manifest,zip,file,entry,RP} from './hakomine-fixtures.mjs';
const one=async(entries)=>analyzePacks([file(entries)]);
const has=(r,c)=>assert.ok(r.issues.some(x=>x.code===c),JSON.stringify(r.issues));
test('stored RP and CRC known vector',async()=>{assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);const r=await one([entry()]);assert.equal(r.status,'STATIC_OK');assert.equal(r.packs[0].name,'Synthetic RP');assert.equal(r.packs[0].uuid,RP);assert.equal(r.runtimeVerified,false);assert.equal(r.officialValidatorExecuted,false)});
test('actual raw deflate and data descriptor + Blob input',async()=>{const blob=new Blob([zip([entry(manifest(),{method:8,flags:0x808})])]);const r=await analyzePacks([{name:'test.mcpack',bytes:blob}]);assert.equal(r.status,'STATIC_OK');assert.equal(r.counts.packs,1)});
test('BP RP graph exact versions + nested mcaddon',async()=>{const bp=manifest('BP',{dependencies:[{uuid:RP,version:[1,0,0]}]});const r=await analyzePacks([file([{name:'bp.mcpack',data:zip([entry(bp)])},{name:'rp.mcpack',data:zip([entry()])}],'addon.mcaddon')]);assert.equal(r.status,'STATIC_OK');assert.equal(r.counts.packs,2);assert.equal(r.counts.entries,4);assert.ok(r.counts.decoded>0)});
test('folder mcaddon graph',async()=>{const bp=manifest('BP',{dependencies:[{uuid:RP,version:'1.0.0'}]});const r=await analyzePacks([file([entry(bp,{name:'BP/manifest.json'}),entry(manifest(),{name:'RP/manifest.json'})],'addon.mcaddon')]);assert.equal(r.status,'STATIC_OK')});
test('separate inputs missing/mismatch/duplicates',async()=>{let bp=manifest('BP',{dependencies:[{uuid:RP,version:[2,0,0]}]});let r=await analyzePacks([file([entry(bp)],'bp.mcpack')]);has(r,'DEPENDENCY_MISSING');r=await analyzePacks([file([entry(bp)],'bp.mcpack'),file([entry()],'rp.mcpack')]);has(r,'DEPENDENCY_VERSION_MISMATCH');r=await analyzePacks([file([entry()],'a.mcpack'),file([entry()],'b.mcpack')]);has(r,'UUID_DUPLICATE');assert.equal(r.status,'REVIEW')});
test('valid script entry stable 2.12.0',async()=>{const bp=manifest('BP');bp.modules.push({type:'script',uuid:'55555555-5555-4555-8555-555555555555',version:[1,0,0],language:'javascript',entry:'scripts/main.js'});bp.dependencies=[{module_name:'@minecraft/server',version:'2.12.0'}];const r=await one([entry(bp),{name:'scripts/main.js',data:'// inert fixture; NEVER executed'}]);assert.equal(r.status,'STATIC_OK');bp.dependencies[0].version='2.13.0-beta';const q=await one([entry(bp)]);has(q,'API_UNVERIFIED');has(q,'SCRIPT_ENTRY')});
test('old commands review only and no changes',async()=>{const m=manifest('BP');m.header.min_engine_version=[1,19,0];const r=await one([entry(m),{name:'functions/a.mcfunction',data:'# inert'}]);has(r,'ENGINE_OLD');assert.equal(r.packs[0].containsFunctions,true);assert.equal(r.repairApplied,false)});
test('UTF8 BOM suggested, no repair',async()=>{const r=await one([entry(manifest(),{data:'\ufeff'+JSON.stringify(manifest())})]);assert.equal(r.status,'REPAIRABLE');has(r,'UTF8_BOM');assert.equal(r.repairApplied,false)});
for(const [name,code] of [['../bad','PATH'],['/a','PATH'],['C:/a','PATH'],['a\\b','PATH'],['a\u0001b','PATH'],['a/../b','PATH'],['a/./b','PATH'],['a//b','PATH'],['CON.txt','PATH'],['foo.','PATH'],['e\u0301.txt','PATH_NFC']])test('path '+JSON.stringify(name),async()=>has(await one([entry(),{name,data:'x'}]),code));
test('case file and parent collisions / prefix',async()=>{for(const names of [['Foo','foo'],['Foo/bar','foo/baz'],['foo','foo/x']])has(await one([entry(),...names.map(name=>({name,data:'x'}))]),'PATH_COLLISION')});
test('symlink / special',async()=>has(await one([entry(),{name:'link',data:'outside',external:0xa1ff0000}]),'ZIP_LINK'));
test('encrypted, unsupported, local mismatch, CRC, truncate',async()=>{for(const [e,code] of [[{flags:0x801},'ZIP_ENCRYPTED'],[{method:99},'ZIP_UNSUPPORTED'],[{localMethod:8},'ZIP_LOCAL_MISMATCH'],[{localName:'Manifest.json'},'ZIP_LOCAL_MISMATCH'],[{crc:0},'ZIP_CRC_SIZE']])has(await one([entry(manifest(),e)]),code);const f=file([entry()]);f.bytes=f.bytes.subarray(0,-1);has(await analyzePacks([f]),'ZIP_EOCD')});
test('overlap/extra raw compressed output / invalid compressed data',async()=>{has(await one([entry(),{name:'x',data:'b',offset:0}]),'ZIP_LOCAL_MISMATCH');has(await one([entry(),{name:'raw',data:'a',method:8,packed:Buffer.from([255,255])}]),'DEFLATE_INVALID');const raw=Buffer.from('abcdefghij');has(await one([entry(),{name:'too-big',data:raw,method:8,size:1}]),'DECODED_LIMIT')});
test('ratio limit / size cap / entries cap / batch cap',async()=>{has(await one([entry(),{name:'boom',data:Buffer.alloc(10000),method:8}]),'ZIP_RATIO');has(await analyzePacks([{name:'big.mcpack',bytes:new Blob([new Uint8Array(LIMITS.file+1)])}]),'FILE_LIMIT');has(await one([entry(),...Array.from({length:LIMITS.entries},(_,i)=>({name:'f'+i,data:''}))]),'ENTRY_LIMIT');has(await analyzePacks(Array(65).fill(file([entry()]))),'BATCH_INPUT');const large={name:'s.mcpack',bytes:new Blob([new Uint8Array(LIMITS.file)])};has(await analyzePacks([large,large,large]),'FILE_LIMIT')});
test('depth and malformed docs',async()=>{has(await analyzePacks([file([{name:'bp.mcpack',data:zip([{name:'child.mcpack',data:zip([entry()])}])}],'a.mcaddon')]),'ZIP_UNSUPPORTED');has(await one([entry(manifest(),{data:'{"x":1,"x":2}'})]),'INVALID_JSON');has(await one([entry(manifest(),{data:'{oops'})]),'INVALID_JSON');has(await one([{name:'x',data:'a'}]),'MANIFEST_MISSING')});
test('cancel pre-start prevents results',async()=>{const c=new AbortController();c.abort();const r=await analyzePacks([file([entry()])],{signal:c.signal});has(r,'CANCELLED');assert.equal(r.complete,false);assert.equal(r.packs.length,0)});
test('cancel during actual decompress',async()=>{const c=new AbortController();const f=file([entry(manifest(),{method:8})]);const promise=analyzePacks([f],{signal:c.signal});c.abort();const r=await promise;has(r,'CANCELLED');assert.equal(r.complete,false)});

test('aggregate declared expanded size, control format characters and non-UTF8 path',async()=>{
 has(await one([entry(),{name:'huge',data:'x',method:8,size:105*1024*1024,packed:Buffer.alloc(2*1024*1024)}]),'DECODED_LIMIT');
 has(await one([entry(),{name:'right\u202e.txt',data:'x'}]),'PATH');
 has(await one([entry(),{name:Buffer.from([0xff]),data:'x',flags:0}]),'ZIP_UNSUPPORTED');
});
test('cancel STORE on cooperative slice',async()=>{
 const c=new AbortController(),f=file([entry(),{name:'large',data:Buffer.alloc(3*1024*1024)}]),pending=analyzePacks([f],{signal:c.signal});setTimeout(()=>c.abort(),0);const r=await pending;has(r,'CANCELLED');assert.equal(r.complete,false);
});
test('script traversal, invalid header and opposite format scope',async()=>{const bp=manifest('BP');bp.modules.push({type:'script',uuid:'55555555-5555-4555-8555-555555555555',version:[1,0,0],language:'javascript',entry:'../outside.js'});has(await one([entry(bp)]),'SCRIPT_PATH');let m=manifest();m.header.uuid='bad';has(await one([entry(m)]),'HEADER_UUID');m=manifest();m.format_version=3;assert.equal((await one([entry(m)])).status,'REVIEW');m.format_version='bad';assert.equal((await one([entry(m)])).status,'REJECTED')});

test('NFC REVIEW never claims full analysis on inner or top-level abort',async()=>{
 const a=await one([entry(),{name:'e\u0301.txt',data:'x'}]);has(a,'PATH_NFC');assert.equal(a.complete,false);assert.equal(a.packs.length,0);assert.equal(a.counts.completedInputs,0);assert.equal(a.counts.attemptedInputs,1);
 const b=await analyzePacks([file([entry()],'e\u0301.mcpack')]);has(b,'PATH_NFC');assert.equal(b.complete,false);assert.equal(b.counts.skippedInputs,1);assert.equal(b.counts.attemptedInputs,0);
});
test('mixed batch partial state is truthful and retains valid reports',async()=>{
 const r=await analyzePacks([file([entry()],'a.mcpack'),file([entry(),{name:'e\u0301.txt',data:'x'}],'b.mcpack'),file([entry(manifest('BP'))],'c.mcpack')]);
 assert.equal(r.status,'REVIEW');assert.equal(r.complete,false);assert.deepEqual(r.packs.map(p=>p.name),['Synthetic RP','Synthetic BP']);assert.equal(r.counts.inputCount,3);assert.equal(r.counts.attemptedInputs,3);assert.equal(r.counts.completedInputs,2);assert.equal(r.counts.skippedInputs,0);
 const limit=await analyzePacks([file([entry()],'a.mcpack'),file([entry(),{name:'huge',data:'x',method:8,size:105*1024*1024,packed:Buffer.alloc(2*1024*1024)}],'b.mcpack'),file([entry(manifest('BP'))],'c.mcpack')]);assert.equal(limit.complete,false);assert.equal(limit.counts.completedInputs,1);assert.equal(limit.counts.skippedInputs,1);assert.equal(limit.packs.length,1);
});
test('skipped unsupported manifest and skipped case never complete, ordinary REVIEW can complete',async()=>{
 for(const entries of [[entry({...manifest(),format_version:3})],[entry(manifest(),{name:'Manifest.json'})],[entry(manifest(),{data:'{"x":1,"x":2}'})]]){
  const r=await one(entries);assert.equal(r.complete,false);assert.equal(r.counts.completedInputs,0);
 }
 const r=await one([entry({...manifest(),dependencies:[{uuid:'22222222-2222-4222-8222-222222222222',version:[1,0,0]}]})]);assert.equal(r.status,'REVIEW');assert.equal(r.complete,true);assert.equal(r.counts.completedInputs,1);
});
test('Windows device aliases via canonical stem, normal names retained',async()=>{
 for(const name of ['COM¹.txt','LPT².dat','CON .txt','AUX .png','CONIN$.txt','foo/COM³.js','com1 .abc','NUL.txt']){
  const r=await one([entry(),{name,data:'x'}]);has(r,'PATH');assert.equal(r.complete,false);
 }
 const r=await one([entry(),...['COM10.txt','LPT0.dat','CONTACT.txt','console.txt','name¹.txt'].map(name=>({name,data:'x'}))]);assert.equal(r.status,'STATIC_OK');assert.equal(r.complete,true);
});

test('path depth bounded before prefix work',async()=>{
 const name=Array.from({length:LIMITS.pathDepth+1},()=> 'a').join('/');
 const r=await one([entry(),{name,data:'x'}]);has(r,'PATH_DEPTH_LIMIT');assert.equal(r.complete,false);assert.equal(r.counts.completedInputs,0);
});
test('deep-many distinct prefixes exhausted via aggregate segment cap',async()=>{
 const depth=24,n=Math.ceil(LIMITS.pathSegments/depth)+1;
 const r=await one([entry(),...Array.from({length:n},(_,i)=>({name:['p'+i,...Array(depth-1).fill('x')].join('/'),data:''}))]);
 has(r,'PATH_SEGMENT_LIMIT');assert.equal(r.complete,false);assert.ok(r.counts.pathSegments<=LIMITS.pathSegments);assert.ok(r.counts.entries<=LIMITS.entries);
});
test('long paths exhausted by cumulative char budget',async()=>{
 const name=i=>['p'+i,...Array(4).fill('x'.repeat(220))].join('/');
 const r=await one([entry(),...Array.from({length:620},(_,i)=>({name:name(i),data:''}))]);
 has(r,'PATH_CHAR_LIMIT');assert.equal(r.complete,false);assert.ok(r.counts.pathChars<=LIMITS.pathChars);
});
test('trie normal explicit and implicit dirs, prefix conflict in reverse order, case alias dir',async()=>{
 const r=await one([entry(),{name:'textures/item/a.png',data:'x'},{name:'textures/',data:''},{name:'textures/item/',data:''},...Array.from({length:200},(_,i)=>({name:'textures/item/p'+i+'.png',data:''}))]);
 assert.equal(r.status,'STATIC_OK');assert.equal(r.complete,true);
 for(const names of [['foo/bar','foo'],['Foo/','foo/bar'],['Foo/bar','foo/'],['a/b','a/b/']]){const q=await one([entry(),...names.map(name=>({name,data:''}))]);has(q,'PATH_COLLISION');assert.equal(q.complete,false);}
});
test('aggregate budget across packs and cancellation during central parse',async()=>{
 const entries=[entry(),...Array.from({length:400},(_,i)=>({name:['p'+i,...Array(23).fill('x')].join('/'),data:''}))];
 const r=await analyzePacks([file(entries,'a.mcpack'),file(entries,'b.mcpack')]);has(r,'PATH_SEGMENT_LIMIT');assert.equal(r.complete,false);assert.equal(r.counts.completedInputs,1);assert.equal(r.packs.length,1);
 const c=new AbortController(),pending=one([entry()]);await pending;
 const run=analyzePacks([file(entries)],{signal:c.signal});setTimeout(()=>c.abort(),0);const q=await run;has(q,'CANCELLED');assert.equal(q.complete,false);assert.equal(q.counts.decoded,0);
});
