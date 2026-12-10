import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import ts from 'typescript';
import vm from 'node:vm';
const require=createRequire(import.meta.url),wranglerRequire=createRequire(require.resolve('wrangler/package.json'));
const {Miniflare}=wranglerRequire('miniflare');
const allModules=readdirSync('dist/server',{recursive:true}).filter(p=>p.endsWith('.js')&&p!=='index.js').map(p=>({type:'ESModule',path:resolve('dist/server',p)}));
const mf=new Miniflare({modules:[{type:'ESModule',path:resolve('dist/server/index.js')},...allModules],modulesRoot:resolve('dist/server'),modulesRules:[{type:'ESModule',include:['**/*.js'],fallthrough:true}],compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:{DB:'security-test'},assets:{directory:resolve('dist/client'),binding:'ASSETS',routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:true}}});
const securityModule={exports:{}};
const securityJS=ts.transpileModule(readFileSync('lib/security.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
vm.runInNewContext(securityJS,{module:securityModule,exports:securityModule.exports,Response,URL,TextDecoder,TextEncoder,Uint8Array,setTimeout,clearTimeout});
await assert.rejects(()=>securityModule.exports.readJson(new Request('https://site.test/api/leads',{method:'POST',headers:{Origin:'https://site.test','Content-Type':'application/json','Content-Length':'1'},body:JSON.stringify({data:'x'.repeat(12000)})})),e=>e.status===413);
const base='https://site.test';
const send=(path,options={})=>mf.dispatchFetch(base+path,{redirect:'manual',...options});
const post=(path,body,cookie='',extra={})=>send(path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',Cookie:cookie,...extra},body:JSON.stringify(body)});
try{
 const db=await mf.getD1Database('DB');
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const sql of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
 // Public reads remain readable even for search agents; private records never do.
 for(const path of ['/api/leads','/api/telegram']){const response=await send(path);assert.equal(response.status,403,path+' '+await response.text());}
 const anon=await send('/admin');assert.match(await anon.text(),/Доступ к запросам есть только у владельца/);assert.match(anon.headers.get('x-robots-tag'),/noindex/);assert.match(anon.headers.get('cache-control'),/no-store/);
 assert.equal((await send('/api/leads',{method:'DELETE'})).status,405);
 assert.equal((await send('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403,'Missing Origin');
 assert.equal((await post('/api/leads',{},'',{Origin:'https://attacker.invalid'})).status,403,'Cross-site Origin');
 assert.equal((await post('/api/leads',[], '')).status,400,'Array JSON');
 assert.equal((await post('/api/leads',{wishes:'a'.repeat(12000)},'')).status,413,'Byte limit cannot be bypassed by a false Content-Length');
 const payload={requestKey:randomUUID(),name:'Security QA',phone:'+375290000000',consent:true,page:'/contacts',wishes:'<img src=x onerror=alert(1)>',context:'Локальная проверка защиты'};
 assert.equal((await post('/api/leads',payload)).status,403,'Tokenless bot');
 const tokenResponse=await send('/api/form-token');assert.equal(tokenResponse.status,200);
 const cookie=tokenResponse.headers.get('set-cookie').split(';')[0],challenge=await tokenResponse.json();
 assert.match(tokenResponse.headers.get('set-cookie'),/HttpOnly/);assert.match(tokenResponse.headers.get('set-cookie'),/SameSite=Strict/);assert.match(tokenResponse.headers.get('set-cookie'),/Secure/);
 payload.formToken=challenge.token;
 assert.equal((await post('/api/leads',{...payload,website:'spam'},cookie)).status,400,'Honeypot');
 assert.equal((await post('/api/leads',payload,cookie)).status,429,'Unnaturally fast submit');
 await db.prepare('UPDATE form_challenges SET created_at=?').bind(Date.now()-3000).run();
 const accepted=await post('/api/leads',payload,cookie);assert.equal(accepted.status,201,await accepted.text());
 assert.equal((await post('/api/leads',payload,cookie)).status,200,'Network retry is idempotent');
 assert.equal((await post('/api/leads',{...payload,phone:'+375290000001'},cookie)).status,409,'Request ID cannot overwrite an existing lead');
 assert.equal((await post('/api/leads',{...payload,requestKey:randomUUID()},cookie)).status,403,'Consumed token cannot create a new lead');
 const row=await db.prepare('SELECT wishes FROM leads WHERE id=?').bind(payload.requestKey).first();assert.equal(row.wishes,payload.wishes,'User text is stored as text; admin renders via textContent');
 assert.equal((await db.prepare('SELECT count(*) AS n FROM leads').first()).n,1,'Replay did not duplicate the lead');
 // Concurrent requests share an atomic D1 window, independent of Worker isolates.
 const start=await send('/api/form-token'),session=start.headers.get('set-cookie').split(';')[0],tokens=[(await start.json()).token];
 for(let i=1;i<8;i++)tokens.push((await (await send('/api/form-token',{headers:{Cookie:session}})).json()).token);
 await db.prepare('UPDATE form_challenges SET created_at=?').bind(Date.now()-3000).run();
 const bursts=await Promise.all(tokens.map((token,i)=>post('/api/leads',{...payload,requestKey:randomUUID(),formToken:token,phone:'+37529123456'+i},session)));
 assert.equal(bursts.filter(r=>r.status===201).length,6,'Only six concurrent requests accepted');assert.equal(bursts.filter(r=>r.status===429).length,2);assert.ok(bursts.filter(r=>r.status===429).every(r=>r.headers.has('retry-after')));
 const home=await send('/',{headers:{'User-Agent':'OAI-SearchBot/1.4'}});assert.equal(home.status,200);const html=await home.text();
 assert.match(home.headers.get('content-security-policy'),/script-src-attr 'none'/);assert.match(home.headers.get('content-security-policy'),/object-src 'none'/);assert.match(html,/<script[^>]*nonce=/);assert.equal(home.headers.get('x-content-type-options'),'nosniff');
 const catalog=JSON.parse(readFileSync('public/store-products.json','utf8'));
 for(const p of [catalog.products[0],catalog.products.find(p=>p.price===null),catalog.products.at(-1)]){
  const response=await send('/catalog/product/'+p.id);assert.equal(response.status,200);const page=await response.text();assert.match(page,/<h1>/);assert.ok(page.includes(p.model.replaceAll('&','&amp;')));assert.ok(page.includes('rel="canonical"'));assert.ok(!page.includes('onclick='));
  const data=JSON.parse(page.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);const product=data['@graph'].find(x=>x['@type']==='Product');assert.equal(product.sku,p.id);if(p.price===null)assert.ok(!product.offers);else assert.equal(product.offers.price,p.price);
 }
 for(const path of ['/brands/midea','/brands/midea/page/2','/faq','/kak-vybrat','/privacy'])assert.equal((await send(path)).status,200,path);
 const brandHtml=await (await send('/brands/midea')).text();assert.match(brandHtml,/<h1>Кондиционеры Midea<\/h1>/);assert.match(brandHtml,/catalog-brand/);
 assert.equal((await send('/brands/midea/page/999')).status,404);assert.equal((await send('/catalog/product/ac-missing')).status,404);
 assert.equal((await send('/catalog/gree-pular-12')).status,301,'Retired stale offer redirects to the current catalog');
 assert.equal((await send('/_next/image?url=http://localhost')).status,404);assert.equal((await send('/',{headers:{'next-action':'fake'}})).status,404);
 const sitemap=readFileSync('public/sitemap.xml','utf8');for(const p of catalog.products)assert.ok(sitemap.includes('/catalog/product/'+p.id));assert.ok(!sitemap.includes('/admin'));assert.ok(!sitemap.includes('/api/'));
 console.log('PASS security: private API, CSRF, JSON shape, byte limits, nonce/cookie binding, honeypot, submission delay, single-use tokens, idempotency, atomic concurrent rate limits, CSP, indexable product/brand pages, sitemap, retired prices, unused framework endpoints.');
}finally{await mf.dispose();}
