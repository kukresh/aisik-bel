import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file='public/store-products.json',catalog=JSON.parse(readFileSync(file,'utf8'));
const dir='public/model-photos';mkdirSync(dir,{recursive:true});
const normalize=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s+/g,'');
const headers={'User-Agent':'AisikBelCatalog/1.0','Accept':'application/json, image/*;q=0.9, */*;q=0.1'};
const request=async u=>{const r=await fetch(u,{headers,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r;};
let source=[],errors=[];
for(let page=1;page<=5;page++){try{const r=await request('https://icebel.by/wp-json/wc/store/v1/products?per_page=100&page='+page);const a=await r.json();if(!Array.isArray(a))throw Error('Invalid product response');source.push(...a);if(a.length<100)break;}catch(e){errors.push('Source page '+page+': '+e.message);break;}}

 // Import only explicitly identified product records from public catalogue endpoints.
 const extraCatalogues=['https://climat-profit.by','https://breeze.by','https://electrolux.com.by'];
 const extraStats=[];
 for(const origin of extraCatalogues){
   let count=0;
   for(let page=1;page<=15;page++){
     try{
       const r=await request(origin+'/wp-json/wc/store/v1/products?per_page=100&page='+page);
       const a=await r.json();if(!Array.isArray(a))break;
       source.push(...a.filter(x=>x.name&&x.images?.[0]?.src).map(x=>({...x,photoOrigin:origin})));
       count+=a.length;if(a.length<100)break;
     }catch(e){errors.push(origin+' page '+page+': '+e.message);break;}
   }
   extraStats.push({origin,count});
 }
 console.log('Additional catalogues: '+JSON.stringify(extraStats));

const renderer=readFileSync('public/product-card.js','utf8');
const previous=JSON.parse(renderer.match(/const modelPhotos=(\{[^\n]+\});/)?.[1]||'{}');
const matches=new Map(),ambiguous=[];
const canonical=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/[‐‑‒–—−]/g,'-').replace(/\s*([/_-])\s*/g,'$1').replace(/\s+/g,' ').trim();
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const sourceMatches=(p,x)=>{
 const model=canonical(p.model),name=canonical(x.name),sku=canonical(x.sku),brand=canonical(p.brand);
 if(!x.images?.[0]?.src||model.length<5)return false;
 const aliases=brand==='ДАЙКОНД'?['ДАЙКОНД','DAICOND']:[brand];
 const hasBrand=aliases.some(b=>name.includes(b));
 const pattern=new RegExp('(?:^|[^A-ZА-ЯЁ0-9/_-])'+escapeRegex(model).replace(/ /g,'\\s*')+'(?:$|[^A-ZА-ЯЁ0-9/_-])','u');
 return hasBrand&&(canonical(sku)===model||pattern.test(name));
};
for(const p of catalog.products){
 const candidates=source.filter(x=>sourceMatches(p,x));
 const official=candidates.filter(x=>!x.photoOrigin);const preferred=official.length?official:candidates;const images=[...new Set(preferred.map(x=>x.images[0].src))];
 if(images.length===1)matches.set(p.id,{url:images[0],source:preferred[0].photoOrigin||'icebel.by'});
 else if(images.length>1)ambiguous.push(p.id);
 else if(previous[p.brand+'|'+p.model])matches.set(p.id,{url:previous[p.brand+'|'+p.model],source:'previous catalogue mapping'});
}
// Additional public catalogue pages, restricted to exact model titles.
const pageSources={
 'ATLAS|ATI-ZS09B':'https://coldcontrol.ru/catalog/detail/konditsioner-atlas-ati-zs09b/',
 'ATLAS|ATI-ZS12B':'https://coldcontrol.ru/catalog/detail/konditsioner-atlas-ati-zs12b/',
 'Ballu|BSO-07HN8_22Y':'https://ballu.group/product/ballu-bso-07hn8_22y/',
 'Ballu|BSTI-07HN8':'https://ballu.group/product/ballu-bsti-07hn8/',
 'Breeon|BRC-07TPI':'https://www.technopark.ru/konditsioner-breeon-brc-07tpi-inbrc-07tpi-out/',
};
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
async function getPagePhoto(url,p){
 const r=await request(url),html=await r.text();
 const title=decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'');
 if(!canonical(title).includes(canonical(p.model))||!canonical(title).includes(canonical(p.brand)))throw Error('Model or brand not confirmed in title');
 for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){
  if(!/(?:property|name)\s*=\s*["']og:image["']/i.test(tag))continue;
  const value=tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
  if(value){const u=new URL(decode(value),url);if(u.protocol==='https:')return u.href;}
 }
 throw Error('No product image metadata');
}
const extra=catalog.products.filter(p=>!matches.has(p.id)&&pageSources[p.brand+'|'+p.model]);
await Promise.all(extra.map(async p=>{const page=pageSources[p.brand+'|'+p.model];try{const url=await getPagePhoto(page,p);matches.set(p.id,{url,source:page});}catch(e){errors.push(p.id+' extra source: '+e.message);}}));
const downloaded=new Map();let done=0;
async function download(url){if(downloaded.has(url))return downloaded.get(url);const promise=(async()=>{const r=await request(url);const mime=(r.headers.get('content-type')||'').split(';')[0];const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'})[mime];if(!ext)throw Error('Unsupported image');const b=Buffer.from(await r.arrayBuffer());if(b.length<500||b.length>8e6)throw Error('Invalid image size');const name=createHash('sha256').update(b).digest('hex').slice(0,24)+'.'+ext;writeFileSync(dir+'/'+name,b);return '/model-photos/'+name;})();downloaded.set(url,promise);return promise;}
const queue=catalog.products.filter(p=>matches.has(p.id));let cursor=0;await Promise.all(Array.from({length:5},async()=>{while(cursor<queue.length){const p=queue[cursor++],m=matches.get(p.id);try{p.photoPath=await download(m.url);p.photoSource=m.source;done++;}catch(e){errors.push(p.id+': '+e.message);}}}));
for(const p of catalog.products)if(p.photoPath&&!existsSync('public'+p.photoPath))delete p.photoPath;
writeFileSync(file,JSON.stringify(catalog,null,2)+'\n');
writeFileSync('public/photo-sync-report.json',JSON.stringify({sourceProducts:source.length,extraStats,catalogProducts:catalog.products.length,matched:queue.length,downloaded:done,withLocalPhoto:catalog.products.filter(p=>p.photoPath).length,ambiguous:ambiguous.length,wallPhotos:catalog.products.filter(p=>p.productType==='Настенные'&&p.photoPath).length,missingWallModels:catalog.products.filter(p=>p.productType==='Настенные'&&!p.photoPath).map(p=>({brand:p.brand,model:p.model,id:p.id})),byBrand:Object.fromEntries([...new Set(catalog.products.map(p=>p.brand))].map(b=>[b,catalog.products.filter(p=>p.brand===b&&p.photoPath).length])),errors},null,2)+'\n');
console.log('Photo sync: '+done+' / '+catalog.products.length+'; '+errors.length+' errors');
console.log('Wall split photos: '+catalog.products.filter(p=>p.productType==='Настенные'&&p.photoPath).length);
console.log('Additional page sources: '+extra.length);
