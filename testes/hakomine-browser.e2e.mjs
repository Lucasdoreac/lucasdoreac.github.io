// Native browser integration source. Use pre-existing Playwright and Chrome only.
// PLAYWRIGHT_MODULE=... CHROME_EXECUTABLE=... node tests/browser.e2e.mjs
import assert from 'node:assert/strict';import {createServer} from 'node:http';import {readFile,stat} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {pathToFileURL} from 'node:url';
import {zip,entry,manifest,RP} from './hakomine-fixtures.mjs';
const mod=process.env.PLAYWRIGHT_MODULE?await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href):await import('playwright');
const root=resolve('kits/hakomine'),mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
const server=createServer(async(q,r)=>{try{const p=resolve(root,'.'+new URL(q.url,'http://local').pathname);assert.ok(p===root||p.startsWith(root+'/'));const f=(await stat(p)).isDirectory()?resolve(p,'index.html'):p;r.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{r.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const engine=process.env.BROWSER_ENGINE||'chromium';assert.ok(['chromium','webkit'].includes(engine),'Engine nativo não reconhecido');
let browser;try{browser=await mod[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
for(const [width,height,theme] of [[390,844,'light'],[390,844,'dark'],[1280,800,'light'],[1280,800,'dark']]){
 const context=await browser.newContext({viewport:{width,height},colorScheme:theme,hasTouch:width===390,isMobile:width===390,serviceWorkers:'block',acceptDownloads:false});const urls=[],errors=[];let hold=false;
 await context.route('**/*',async route=>{const u=route.request().url();if(u.startsWith(base+'/'))return route.continue();urls.push(u);if(u==='https://raw.githubusercontent.com/owner/repo/main/test.mcpack'){if(hold){await new Promise(r=>setTimeout(r,1500));return route.abort().catch(()=>{})}return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/octet-stream'},body:zip([entry()])})}return route.abort()});
 const page=await context.newPage();let workers=0;page.on('worker',()=>workers++);page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/');await page.locator('#analyze:enabled').waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.ok(await page.locator('h1').isVisible());
 // Real Tab traversal, visible outline and contrast of computed colors.
 for(let i=0;i<10;i++){await page.keyboard.press('Tab');if(await page.locator('#url').evaluate(e=>e===document.activeElement))break}
 assert.equal(await page.locator('#url').evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')),true);
 const visual=await page.evaluate(()=>{
  const rgb=c=>c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
  const lum=c=>rgb(c).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const e=document.querySelector('#url'),s=getComputedStyle(e),bg=getComputedStyle(document.querySelector('.drop')).backgroundColor;
  return {outline:parseFloat(s.outlineWidth),outlineStyle:s.outlineStyle,focusContrast:ratio(s.outlineColor,bg),textContrast:ratio(s.color,s.backgroundColor),targets:[...document.querySelectorAll('.bar button,.actions button,.bar input')].map(e=>e.getBoundingClientRect().height)};
 });assert.ok(visual.outline>=2&&visual.outlineStyle!=='none'&&visual.focusContrast>=3);assert.ok(visual.textContrast>=4.5);assert.ok(visual.targets.every(h=>h>=44));
 const m=manifest();m.header.name='<img src=x onerror=alert(1)>';
 await page.locator('#files').setInputFiles({name:'fixture.mcpack',mimeType:'application/zip',buffer:zip([entry(m)])});await page.locator('#analyze').click();await page.locator('#verdict').waitFor({state:'visible'});assert.match(await page.locator('#verdict').textContent(),/STATIC_OK/);assert.equal(await page.locator('#packs img').count(),0);assert.match(await page.locator('#packs').textContent(),/<img src=x onerror=alert\(1\)>/);assert.equal(urls.length,0);assert.ok(workers>=1);
 // Edit immediately hides old success; invalid submit cannot restore it.
 await page.locator('#url').fill('https://localhost/a.mcpack');assert.equal(await page.locator('#result').isVisible(),false);assert.equal(await page.locator('#verdict').textContent(),'');
 await page.locator('#url').press('Enter');assert.equal(await page.locator('#result').isVisible(),false);assert.match(await page.locator('#status').textContent(),/Origem não permitida/);
 // Successful append invalidates the prior report synchronously.
 await page.locator('#url').fill('');await page.locator('#analyze').click();await page.locator('#verdict').waitFor({state:'visible'});
 await page.locator('#files').setInputFiles({name:'append.mcpack',mimeType:'application/zip',buffer:zip([entry(manifest('BP'))])});
 assert.equal(await page.locator('#result').isVisible(),false);assert.equal(await page.locator('#queue li').count(),2);assert.equal(await page.locator('#verdict').textContent(),'');
 await page.locator('#analyze').click();await page.locator('#verdict').waitFor({state:'visible'});assert.match(await page.locator('#metrics').textContent(),/2 pack/);
 // Invalid append cannot leave a previous report visible.
 await page.locator('#files').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});assert.equal(await page.locator('#result').isVisible(),false);assert.equal(await page.locator('#queue li').count(),2);
 await page.locator('#clear').click();
 const bp=manifest('BP',{dependencies:[{uuid:RP,version:[1,0,0]}]});
 const files=[{name:'bp.mcpack',bytes:[...zip([entry(bp)])]},{name:'rp.mcpack',bytes:[...zip([entry()])]}];
 await page.locator('#drop').evaluate((zone,files)=>{const dataTransfer=new DataTransfer();for(const f of files)dataTransfer.items.add(new File([Uint8Array.from(f.bytes)],f.name,{type:'application/zip'}));zone.dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true,cancelable:true}))},files);
 assert.equal(await page.locator('#queue li').count(),2);await page.locator('#analyze').click();await page.locator('#verdict').waitFor({state:'visible'});assert.match(await page.locator('#verdict').textContent(),/STATIC_OK/);assert.match(await page.locator('#metrics').textContent(),/2 pack/);assert.equal(urls.length,0);
 await page.locator('#clear').click();await page.locator('#url').fill('https://localhost/a.mcpack');await page.locator('#url').press('Enter');assert.match(await page.locator('#status').textContent(),/Origem não permitida/);assert.equal(urls.length,0);
 await page.locator('#url').fill('https://raw.githubusercontent.com/owner/repo/main/test.mcpack');await page.locator('#url').press('Enter');await page.locator('#verdict').waitFor({state:'visible'});assert.match(await page.locator('#verdict').textContent(),/STATIC_OK/);assert.deepEqual(urls,['https://raw.githubusercontent.com/owner/repo/main/test.mcpack']);
 await page.locator('#clear').click();hold=true;await page.locator('#url').fill('https://raw.githubusercontent.com/owner/repo/main/test.mcpack');const seen=context.waitForEvent('request',{predicate:r=>r.url()==='https://raw.githubusercontent.com/owner/repo/main/test.mcpack',timeout:10000});await page.locator('#url').press('Enter');await seen;await page.locator('#cancel:enabled').waitFor();await page.locator('#cancel').click();assert.match(await page.locator('#status').textContent(),/cancelada/);assert.equal(await page.locator('#result').isVisible(),false);await page.waitForTimeout(1700);assert.equal(await page.locator('#result').isVisible(),false);assert.deepEqual(errors,[]);await context.close();
 const nojs=await browser.newContext({viewport:{width,height},colorScheme:theme,javaScriptEnabled:false,serviceWorkers:'block'});await nojs.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());const plain=await nojs.newPage();await plain.goto(base+'/');assert.equal(await plain.locator('noscript p').isVisible(),true);assert.equal(await plain.locator('#analyze').isDisabled(),true);assert.equal(await plain.locator('#result').isVisible(),false);await nojs.close();console.log('PASS',engine,width,height,theme,'workers',workers);
}
}finally{await browser?.close();server.close()}
