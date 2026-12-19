import {applyInstallationCopy} from '../lib/installation-copy.mjs';
import {brandShowcase} from './brand-showcase.mjs';
import {detail} from './detail.mjs';
import {shopHome} from './shop-home.mjs';
import {shopShell} from './shop-shell.mjs';
import {blueHome} from "./blue-home.mjs";
import {readFileSync,writeFileSync,mkdirSync,rmSync,copyFileSync,cpSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';
const base=process.env.PAGES_BASE??'/aisik-bel', live='https://minsk-air-studio.kukresh.chatgpt.site';
await import('./apply-pinned-product-photos.mjs');
let source=stripTypeScriptTypes(readFileSync('lib/seo-pages.ts','utf8')).replace("from '../public/store-products.json'","from '../public/store-products.json' with { type: 'json' }");
writeFileSync('lib/.pages-seo.mjs',source);
const {productPage,brandPage}=await import('../lib/.pages-seo.mjs');
const out='pages-dist';rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const heroBytes=Buffer.from(readFileSync('assets/hero-banner-complete.b64','utf8').trim(),'base64');
if(createHash('sha256').update(heroBytes).digest('hex')!=='16bd1e8ad919a3046586201704a043b3721021f428fd589ffef3d9168bee17a2')throw Error('Approved banner checksum mismatch');
writeFileSync(out+'/hero-banner.png',heroBytes);console.log('Approved hero banner saved: '+heroBytes.length+' bytes');
const urls=[...readFileSync('public/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const template=readFileSync('site-content/catalog/index.html','utf8');
const {productCard,homeCard}=await import('../public/product-card.js');
const photoCatalog=JSON.parse(readFileSync('public/store-products.json','utf8')).products;
const byId=new Map(photoCatalog.map(p=>[p.id,p]));let rendered=0;
const homeTemplate=readFileSync('site-content/index.html','utf8');
function rewrite(s){return s.replace(/(href|src|action)="\/(?!\/)([^"]*)"/g,(_,a,p)=>`${a}="${base}/${p}"`);}
for(const path of urls){
 let html;
 if(path.startsWith('/catalog/product/'))html=productPage(template,path.split('/').at(-1));
 else if(/^\/brands\/.+/.test(path)){const m=path.match(/^\/brands\/([^/]+)(?:\/page\/(\d+))?$/);html=brandPage(template,decodeURIComponent(m[1]),Number(m[2]||1));}
 else{const file='site-content/'+(path==='/'?'':path.replace(/^\/|\/$/g,'')+'/')+'index.html';if(existsSync(file))html=readFileSync(file,'utf8');}
 if(!html)throw Error('Missing page '+path);
 if(path.startsWith('/catalog/product/')){
   html=detail(html,byId.get(path.split('/').at(-1)));
   if(!html.includes('id="pd-compare"')||!html.includes('class="pd-head pd-wrap"')||!html.includes('id="cart-dialog"'))throw Error('Missing product UI '+path);
   rendered++;
 }
 if(path==='/brands'||path.startsWith('/brands/')){
   html=brandShowcase(html,path,photoCatalog);
   if(!html.includes('id="br-media"')||!html.includes('id="cart-dialog"'))throw Error('Missing brand layout '+path);
 }
 const modern=path==='/'||/^\/catalog(?:\/page\/\d+)?$/.test(path);
 if(path==='/')html=shopHome(blueHome(html,photoCatalog),photoCatalog);
 if(modern)html=shopShell(html,photoCatalog,path);
 html=html.replace('</head>','<link rel="stylesheet" href="/climate.css"></head>');
 const climateFilters=`<div class="cl-filters" aria-label="Характеристики кондиционеров">
 <label class="field">Площадь от, м²<input type="number" id="cl-filter-area" min="5" max="150" placeholder="Любая" inputmode="numeric"></label>
 <label class="field">Компрессор<select id="cl-filter-drive"><option value="">Любой</option><option value="inv">Инвертор</option><option value="off">On/Off</option></select></label>
 <label class="field">Wi-Fi<select id="cl-filter-wifi"><option value="">Любой</option><option value="built">Встроен</option><option value="module">Отдельный модуль</option></select></label>
 <label class="field">Мин. шум внутри, дБ<select id="cl-filter-noise"><option value="">Любой</option><option value="22">До 22</option><option value="26">До 26</option><option value="30">До 30</option></select></label></div>`;
 if(!modern)html=html.includes('<div id="area-selection"') ? html.replace('<div id="area-selection"',climateFilters+'<div id="area-selection"') : html.replace('<p class="filter-help"',climateFilters+'<p class="filter-help"');

 html=html.replace(/<nav class="mobile-conversion"[\s\S]*?<\/nav>/g,'');
 if(!html.includes('class="sticky-contact"'))html=html.replace('</body>',"<nav class=\"sticky-contact\" aria-label=\"Быстрая связь\"><div class=\"wrap sticky-contact-inner\"><div class=\"sticky-contact-info\"><a href=\"tel:+375291933373\" class=\"sticky-contact-number\">+375 (29) 193-33-73</a><span>Ежедневно 9:00–19:00</span></div><a class=\"btn sticky-call\" href=\"tel:+375291933373\" aria-label=\"Позвонить в Айсик Бел\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" width=\"19\" height=\"19\"><path d=\"M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 3a2 2 0 0 1-.6 2l-1.3 1.3a16 16 0 0 0 6.1 6.1l1.3-1.3a2 2 0 0 1 2-.6l3 .7a2 2 0 0 1 1.7 2z\"/></svg>Позвонить</a></div><a class=\"sticky-callback\" href=\"https://minsk-air-studio.kukresh.chatgpt.site/contacts#selection\">Заказать звонок</a></nav>"+'</body>');
 if(path.startsWith('/catalog/product/')){
   const model=byId.get(path.split('/').at(-1));
   const target=live+'/contacts#selection?model='+encodeURIComponent(model.brand+' '+model.model);
   html=html.replace(/(class="sticky-callback" href=")[^"]+/, (_,a)=>a+target);
 }
 if(modern)html=html.replace('</head>','<link rel="stylesheet" href="/shop.css"></head>');

 // Collect personal information only on the server-backed site.
 html=html.replace(/<form\b[\s\S]*?<\/form>/g,form=>form.includes('id="checkout-form"')?`<div class="cart-checkout"><p>Для подбора и отправки заявки перейдите к оформлению.</p><a class="btn" href="${live}/contacts">Оставить заявку</a></div>`:`<div class="pages-order"><a class="btn" href="${live}/contacts#selection">Заказать звонок</a></div>`);
 html=html.replace('type="module" src="/store.js"','type="module" src="/store.js"');
 const dir=out+(path==='/'?'':path.startsWith('/brands/')?decodeURIComponent(path):path);mkdirSync(dir,{recursive:true});writeFileSync(dir+'/index.html',rewrite(applyInstallationCopy(html)));
}
if(rendered!==photoCatalog.length)throw Error('Product count mismatch '+rendered);
console.log('Verified product pages: '+rendered);
for(const name of ['brand-room.webp','brand.css','brand.js','detail.js','detail.css','detail-facts.js','living.webp','blue.js','blue.css','climate.css','shop.css','shop-home.css','shop-ui.js','shop-card.js','sky.webp','cart.js','product-card.js','product-specs.js','store.css','store-products.json','conditioner.svg','mobile-ac.svg','equipment.svg','favicon.svg','split-system-illustration.svg'])copyFileSync('public/'+name,out+'/'+name);
if(existsSync('public/model-photos'))cpSync('public/model-photos',out+'/model-photos',{recursive:true});
if(existsSync('public/photo-sync-report.json'))copyFileSync('public/photo-sync-report.json',out+'/photo-sync-report.json');
let js=readFileSync('public/store.js','utf8');
js="import {shopLead} from './shop-ui.js';\n"+js;
js=js.replace("const catalogPool=()=>homeWallOnly&&!isShopFavorites()?", "const fixedBrand=document.querySelector('meta[name=catalog-brand]')?.content;const catalogPool=()=>fixedBrand?products.filter(p=>p.brand===fixedBrand):homeWallOnly&&!isShopFavorites()?").replace("$('#sort').value='default';","if(fixedBrand)$('#brand').value=fixedBrand;$('#sort').value='default';");
js=js.replace('void prepareProtection().catch(()=>{});','');
js=js.replace("$('#checkout-form').addEventListener", "$('#checkout-form')?.addEventListener");
js=js.replace("$('#cart-summary').hidden=!cart.length;", "$('#cart-summary').hidden=!cart.length;");
js=js.replace("if(target.hasAttribute('data-lead')){",`if(target.hasAttribute('data-lead')){ location.href='${live}/contacts#selection'+(shopActive?shopLead(target):location.pathname.includes('/catalog/product/')&&target.dataset.lead?'?model='+encodeURIComponent(target.dataset.lead.replace(/^Подбор /,'')):''); return;`);
js=js.replace('function renderCart() {',`function renderCart() { const checkout=$('.cart-checkout'); if(checkout) checkout.innerHTML='<a class="btn" id="pages-checkout" href="#">Перейти к оформлению</a><p class="small">Заявку примет основной сайт.</p>';`);
js=js.replace("if(target.hasAttribute('data-catalog-page'))",`if(target.id==='pages-checkout'){event.preventDefault();location.href='${live}/#cart='+encodeURIComponent(JSON.stringify(cart));return;} if(target.hasAttribute('data-catalog-page'))`);
js=js.replaceAll("fetch('/store-products.json'",`fetch('${base}/store-products.json'`);
js=js.replace("const prefix=activeBrand",`const prefix=activeBrand`);
js=js.replace("href=\"\${page===1?prefix:prefix+'/page/'+page}\"",`href="${base}\${page===1?prefix:prefix+'/page/'+page}"`);
writeFileSync(out+'/store.js',js);
let cards=readFileSync('public/product-card.js','utf8').replace("=>'/catalog/product/'","=>'"+base+"/catalog/product/'");cards=cards.replaceAll("'/mobile-ac.svg'","'"+base+"/mobile-ac.svg'").replaceAll("'/equipment.svg'","'"+base+"/equipment.svg'").replaceAll("'/conditioner.svg'","'"+base+"/conditioner.svg'");cards=cards.replace('p.photoPath:undefined','"'+base+'"+p.photoPath:undefined');cards=cards.replaceAll("'/split-system-illustration.svg'","'"+base+"/split-system-illustration.svg'");writeFileSync(out+'/product-card.js',cards);
writeFileSync(out+'/.nojekyll','');
writeFileSync(out+'/404.html',`<!doctype html><html lang="ru"><meta charset="utf-8"><title>Страница не найдена</title><h1>Страница не найдена</h1><a href="${base}/">На главную</a></html>`);
rmSync('lib/.pages-seo.mjs');console.log(`GitHub Pages: ${urls.length} pages exported.`);

// Version assets so returning visitors receive the current card renderer.
const assetVersion=process.env.GITHUB_SHA||'cards-20261211';
function versionAssets(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=dir+'/'+entry.name;if(entry.isDirectory()){versionAssets(file);continue;}if(file.endsWith('.html'))writeFileSync(file,readFileSync(file,'utf8').replace(/((?:src|href)="[^"?]+\.(?:js|css))"/g,'$1?v='+assetVersion+'"'));else if(file.endsWith('.js'))writeFileSync(file,readFileSync(file,'utf8').replace(/(from\s+['"]\.\/[^'"?]+\.js)(['"])/g,'$1?v='+assetVersion+'$2'));}}
versionAssets(out);
