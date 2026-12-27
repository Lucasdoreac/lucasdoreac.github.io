const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
const root=process.cwd(), out=process.env.PROVAS_DIR || '/tmp/cao-suporte-e2e';
await fs.mkdir(out,{recursive:true});
let calls=[], mode='ok';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/fixture-api'&&req.method==='POST'){
   let buf='';for await (const x of req)buf+=x;const d=JSON.parse(buf);calls.push(d);
   if(mode==='slow'){await new Promise(r=>setTimeout(r,600));}
   const code=mode==='rate'?429:200;
   const data=mode==='no_match'?{status:'no_match',answer:'Não encontrei documentação.',sources:[]}:mode==='rate'?{status:'rate_limited'}:{status:'generated',answer:'FIXTURE DE TESTE: resposta <img src=x onerror=alert(1)>',sources:[{title:'Guardião',url:'https://lucasdoreac.github.io/hako-team/'},{title:'inseguro',url:'javascript:alert(1)'},{title:'alheio',url:'https://example.org/'}]};
   res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data));return;
 }
 let file= u.pathname==='/'||u.pathname==='/fixture'||u.pathname==='/sem-endpoint'?path.join(root,'index.html'):path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
 let body=await fs.readFile(file);if(u.pathname==='/fixture')body=body.toString().replace(/data-endpoint="[^"]*"/,'data-endpoint="/fixture-api"');
 if(u.pathname==='/sem-endpoint')body=body.toString().replace(/data-endpoint="[^"]*"/,'data-endpoint=""');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(body);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let b;
try{
 b=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
 for(const width of [390,1280]) for(const colorScheme of ['light','dark']){
   calls=[];mode='ok';
   const ctx=await b.newContext({viewport:{width,height:900},colorScheme,deviceScaleFactor:1});
   const p=await ctx.newPage();
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(origin+'/fixture',{waitUntil:'domcontentloaded'});
   const bot=p.getByRole('button',{name:/Conversar com CAO/});
   await bot.waitFor();await bot.focus();await bot.press('Enter');
   const dlg=p.locator('#cao-suporte-painel');assert(await dlg.isVisible());
   assert.equal(await p.locator('textarea[data-entrada]').evaluate(e=>document.activeElement===e),true);
   const dimensions=await dlg.evaluate(e=>({x:e.getBoundingClientRect().x,right:e.getBoundingClientRect().right,width:e.scrollWidth,client:e.clientWidth,screen:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert(dimensions.x>=0&&dimensions.right<=width+1&&dimensions.width<=dimensions.client+1&&dimensions.scroll<=width+1,JSON.stringify(dimensions));
   await p.screenshot({path:out+'/ui-'+width+'-'+colorScheme+'.png'});
   await p.locator('[data-entrada]').fill('Como instalo o Guardião?');
   await p.locator('[data-enviar]').click();assert.equal(calls.length,0);
   await p.locator('[data-consentimento]').check();await p.locator('[data-enviar]').click();
   await p.getByText('FIXTURE DE TESTE: resposta <img src=x onerror=alert(1)>',{exact:false}).waitFor();
   assert.equal(calls.length,1);assert.equal(calls[0].consent,true);assert.equal(calls[0].messages.length,1);
   assert.equal(await p.locator('[data-consentimento]').isChecked(),false);
   assert.equal(await p.locator('[data-log] img').count(),0);
   assert.equal(await p.locator('[data-log] a').count(),1);
   await p.locator('[data-entrada]').fill('E no Bedrock?');await p.locator('[data-consentimento]').check();mode='rate';await p.locator('[data-enviar]').click();
   await p.getByText('Limite temporário do atendimento.',{exact:false}).waitFor();assert.equal(calls[1].messages.length,3);
   mode='ok';await p.locator('[data-consentimento]').check();await p.locator('[data-enviar]').click();
   await p.waitForFunction(()=>document.querySelector('[data-log]').children.length===4);
   assert.equal(calls[2].messages.length,3);
   await p.locator('[data-entrada]').fill('Cancelar teste');await p.locator('[data-consentimento]').check();mode='slow';await p.locator('[data-enviar]').click();await p.locator('[data-cancelar]').click();await p.getByText('Envio cancelado.').waitFor();
   assert.equal(await p.locator('[data-log] p').count(),4);
   await p.locator('[data-limpar]').click();assert.equal(await p.locator('[data-log] p').count(),0);
   await p.locator('[data-entrada]').focus();await p.keyboard.press('Escape');assert.equal(await dlg.isVisible(),false);
   assert.equal(await bot.evaluate(e=>document.activeElement===e),true);
   // WAV PCM 16 kHz mono, synthetic silence, not the user's microphone.
   await bot.click();
   const wav=Buffer.alloc(3244);
   wav.write('RIFF',0);wav.writeUInt32LE(3236,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(3200,40);
   await p.locator('[data-entrada]').fill('Verifique o áudio sintético.');
   await p.locator('[data-anexo]').setInputFiles({name:'teste.wav',mimeType:'audio/wav',buffer:wav});
   assert.equal(await p.locator('[data-consentimento]').isChecked(),false);
   await p.locator('[data-consentimento]').check();mode='ok';await p.locator('[data-enviar]').click();
   await p.waitForFunction(()=>document.querySelector('[data-log]').children.length===2);
   assert.equal(calls.at(-1).media.mime,'audio/wav');assert.deepEqual(Buffer.from(calls.at(-1).media.data,'base64'),wav);
   // Page may include unrelated charts, but component must not throw.
   assert.deepEqual(errors,[]);
   console.log('PASS',width,colorScheme,JSON.stringify(dimensions),calls.length);
   await ctx.close();
 }
 const p=await b.newPage({viewport:{width:390,height:900}});
 await p.goto(origin+'/sem-endpoint',{waitUntil:'domcontentloaded'});
 await p.getByRole('button',{name:/Conversar com CAO/}).click();
 await p.locator('[data-entrada]').fill('Teste sem endpoint');await p.locator('[data-consentimento]').check();await p.locator('[data-enviar]').click();
 await p.getByText('Atendimento ainda não conectado.',{exact:false}).waitFor();
 console.log('PASS indisponibilidade explícita sem endpoint real'); await p.close();
}finally{await b?.close();server.close();}
