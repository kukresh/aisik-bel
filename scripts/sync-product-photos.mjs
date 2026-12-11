import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file='public/store-products.json',catalog=JSON.parse(readFileSync(file,'utf8'));
const dir='public/model-photos';mkdirSync(dir,{recursive:true});
const normalize=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s+/g,'');
const headers={'User-Agent':'AisikBelCatalog/1.0','Accept':'application/json, image/*;q=0.9, */*;q=0.1'};
const request=async u=>{const r=await fetch(u,{headers,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r;};
let source=[],errors=[];
for(let page=1;page<=5;page++){try{const r=await request('https://icebel.by/wp-json/wc/store/v1/products?per_page=100&page='+page);const a=await r.json();if(!Array.isArray(a))throw Error('Invalid product response');source.push(...a);if(a.length<100)break;}catch(e){errors.push('Source page '+page+': '+e.message);break;}}
const renderer=readFileSync('public/product-card.js','utf8');
const previous=JSON.parse(renderer.match(/const modelPhotos=(\{[^\n]+\});/)?.[1]||'{}');
const matches=new Map(),ambiguous=[];
for(const p of catalog.products){const model=normalize(p.model);if(model.length<5)continue;const brand=normalize(p.brand);const candidates=source.filter(x=>{const name=normalize(x.name),sku=normalize(x.sku);return (sku===model||name.includes(brand)&&new RegExp('(?:^|[^A-Z0-9])'+model.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&')+'(?:$|[^A-Z0-9])').test(String(x.name||'').toUpperCase().replace(/\s+(?=[/-])/g,'')) )&&x.images?.[0]?.src;});if(candidates.length===1)matches.set(p.id,{url:candidates[0].images[0].src,source:'icebel.by'});else if(candidates.length>1)ambiguous.push(p.id);else if(previous[p.brand+'|'+p.model])matches.set(p.id,{url:previous[p.brand+'|'+p.model],source:'previous catalogue mapping'});}
const downloaded=new Map();let done=0;
async function download(url){if(downloaded.has(url))return downloaded.get(url);const promise=(async()=>{const r=await request(url);const mime=(r.headers.get('content-type')||'').split(';')[0];const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'})[mime];if(!ext)throw Error('Unsupported image');const b=Buffer.from(await r.arrayBuffer());if(b.length<500||b.length>8e6)throw Error('Invalid image size');const name=createHash('sha256').update(b).digest('hex').slice(0,24)+'.'+ext;writeFileSync(dir+'/'+name,b);return '/model-photos/'+name;})();downloaded.set(url,promise);return promise;}
const queue=catalog.products.filter(p=>matches.has(p.id));let cursor=0;await Promise.all(Array.from({length:5},async()=>{while(cursor<queue.length){const p=queue[cursor++],m=matches.get(p.id);try{p.photoPath=await download(m.url);done++;}catch(e){errors.push(p.id+': '+e.message);}}}));
for(const p of catalog.products)if(p.photoPath&&!existsSync('public'+p.photoPath))delete p.photoPath;
writeFileSync(file,JSON.stringify(catalog,null,2)+'\n');
writeFileSync('public/photo-sync-report.json',JSON.stringify({sourceProducts:source.length,catalogProducts:catalog.products.length,matched:queue.length,downloaded:done,withLocalPhoto:catalog.products.filter(p=>p.photoPath).length,ambiguous:ambiguous.length,errors},null,2)+'\n');
console.log('Photo sync: '+done+' / '+catalog.products.length+'; '+errors.length+' errors');
