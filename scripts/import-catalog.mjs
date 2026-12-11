import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const input=JSON.parse(readFileSync(process.argv[2]||'work/catalog-snapshots.json','utf8'));
const old=JSON.parse(readFileSync(existsSync('work/previous-products.json')?'work/previous-products.json':'public/store-products.json','utf8')).products;
const clean=v=>String(v??'').replace(/[\t\r\n]+/g,' ').replace(/\s+/g,' ').trim();
const number=v=>{const s=clean(v).replace(/[\s\u00a0]/g,'').replace(',','.');return /^\d+(\.\d+)?$/.test(s)&&Number(s)>0?Math.round(Number(s)*100)/100:null;};
const brandName=v=>{const s=clean(v);return ({FUNAI:'Funai',XIGMA:'Xigma',NEOCLIMA:'Neoclima',ENERGOLUX:'Energolux',EXPERTAIR:'Expertair','EXPERTAIR BY ZILON':'Expertair',ECOSTAR:'EcoStar',DAIKIN:'Daikin',MHI:'Mitsubishi Heavy',QUATTROCLIMA:'QuattroClima',TOSOT:'Tosot','АС ELECTRIC':'AC Electric','AC ELECTRIC':'AC Electric'})[s.toUpperCase()]||s;};
const modelClean=v=>clean(v).replace(/^сплит[ -]система\s*/i,'').replace(/[АВЕКМНОРСТХаеорсух]/g,c=>({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x'}[c])).replace(/^сплит[ -]система\s*/i,'').replace(/\s*\(R(?:32|410a?)\)/ig,'').replace(/\s+on[ -]?off\s*$/i,'').trim();
const key=(brand,model)=>brandName(brand).toUpperCase()+'|'+modelClean(model).toUpperCase().replace(/WI[ -]?FI/g,'WIFI').replace(/\s/g,'');
function status(value){const s=clean(value).toLowerCase();if(/^(0([.,]0+)?|нет\b)|нет в наличии|нет на складе|отсут/.test(s))return 'out_of_stock';if(/резерв|заказ|поставк|транзит|ожида/.test(s))return 'on_order';if(/уточ|запрос/.test(s)||!s)return 'unknown';if(/налич|склад/.test(s)||/^[<>]?\s*\d+/.test(s)&&Number(s.replace(/[^\d.]/g,''))>0)return 'in_stock';return 'unknown';}
function type(text){const s=clean(text).toLowerCase();if(/мульти|fmi|free match/.test(s)){if(/наруж|внешн|\/out\b/.test(s))return 'Наружные блоки мультисплит';if(/внутрен|настенн.*блок|\/in\b/.test(s))return 'Внутренние блоки мультисплит';return 'Блоки мультисплит';}if(/мобильн/.test(s))return 'Мобильные';if(/оконн/.test(s))return 'Оконные';if(/канальн/.test(s))return 'Канальные';if(/кассетн/.test(s))return 'Кассетные';if(/потолочн/.test(s))return 'Напольно-потолочные';if(/колонн/.test(s))return 'Колонные';if(/полупром/.test(s))return 'Полупромышленные';if(/наруж.*блок|внешн.*блок/.test(s))return 'Наружные блоки мультисплит';if(/внутр.*блок/.test(s))return 'Внутренние блоки мультисплит';return 'Настенные';}
function codeFromTitle(title){
 const tokens=clean(title).split(' ');
 const looks=t=>/^[A-Za-z0-9][A-Za-z0-9_.\/()+-]*$/.test(t)&&/[A-Za-z]/.test(t)&&(/[0-9]/.test(t)||/[-/]/.test(t));
 const skip=/^(?:R32|R410A?|ON-OFF|WI-FI|WIFI|INVERTER|DC|FULL|A[+]+)$/i;
 const start=tokens.findIndex((t,i)=>!skip.test(t)&&looks(t)&&(/\d/.test(t)&&t.length>=5||/[-/]/.test(t)&&/^\d/.test(tokens[i+1]||'')));
 if(start<0)return '';
 const parts=[tokens[start]];
 for(let i=start+1;i<tokens.length;i++){const t=tokens[i];if(t==='/'||looks(t)&&!skip.test(t)){parts.push(t);continue;}break;}
 if(start>0&&tokens[start-1]==='LAC')parts.unshift('LAC');
 return parts.join(' ').replace(/\s*\/\s*/g,'/');
}
const offers=[];const stats={};
function add(source,row,{brand,model,price,stock,description='',series='',kind=''}){
  brand=brandName(brand);model=modelClean(model);
  if(brand==='Toshiba'&&/RAS-/i.test(model))model=model.slice(model.search(/RAS-/i)).replace(/\s+комплект\s*$/i,'');
  if(/адаптер|экран|отражател|пульт|кронштейн|дренаж|кабел|модул/i.test(description))return;
  if(!brand||!model||!/[0-9]/.test(model)||model.length>160)return;
  const date=(input[source].modified_time||'2026-12-10').slice(0,10);
  const p={brand,model,price:number(price),availability:status(stock),series:clean(series),productType:type(kind+' '+description+' '+series+' '+model),description:clean(description).slice(0,500),priceDate:date,source:String(source),row:row+1};
  if(brand==='Toshiba'&&!model.includes('/')&&!/блок/i.test(p.productType)){p.productType='Отдельные блоки';p.description='Отдельный блок Toshiba. '+p.description;}
  offers.push(p);stats[source]=(stats[source]||0)+1;
}
for(const [source,data] of Object.entries(input)){
 let section='',currentBrand='';
 for(const [i,r] of data.values.entries()){
  if(source==='0'){
   if(!r[7]||!/(?:кондиционер|сплит|полупром.*систем)/i.test(r[8]||''))continue;
   if(/панел|пульт|аксессуар|модул|кабел|кронштейн/i.test([r[1],r[6]].join(' ')))continue;
   add(source,i,{brand:r[7],model:r[1],price:r[3],stock:r[2],series:r[6],description:clean(r[8])+'. '+clean(r[6]),kind:r[8]});
  }else if(source==='1'){
   if(!/кондиционер|мультисплит/i.test(r[7]||''))continue;
   add(source,i,{brand:r[8],model:r[1],price:r[3],stock:r[2],series:r[9],description:clean(r[7])+'. '+clean(r[0]),kind:r[7]});
  }else if(source==='2'){
   if(r[0]&&!r[1]){const b=clean(r[0]).match(/Lessar|QuattroClima|Tosot|Dahaci/i);if(b)currentBrand=b[0];}
   if(!/сплит|блок/i.test(r[0]||'')||!r[1])continue;
   const b=clean(r[0]).match(/Lessar|QuattroClima|Tosot|Dahaci/i)?.[0]||currentBrand;
   add(source,i,{brand:b,model:r[1],price:r[3],stock:r[5],description:r[0],kind:r[0]});
  }else if(source==='3'){
   if(!/^Кондиционер\s*$/.test(r[0]||''))continue;
   add(source,i,{brand:'Midea',model:r[1],price:r[3],stock:r[7],description:r[2],kind:r[2]});
  }else if(source==='4'){
   if(!/кондиционер|сплит[ -]систем/i.test(r[0]||'')||!r[6]||!r[7])continue;
   add(source,i,{brand:r[6],model:r[7],price:r[1],stock:r[3],description:r[0],kind:r[0]});
  }else if(source==='8'){
   if(r[0]&&!number(r[1]))section=clean(r[0]);
   if(!/кондиционер|сплит[ -]систем/i.test(r[0]||'')||!number(r[1]))continue;
   const b=clean(r[0]).match(/Royal Clima|Electrolux|Zanussi|NeoClima|Breeon|Loriot|Timberk|Ballu|Hyundai/i)?.[0];
   add(source,i,{brand:b,model:codeFromTitle(r[0]),price:r[1],stock:r[3],description:r[0],kind:section+' '+r[0]});
  }else if(source==='9'){
   if(!/^Кондиционер$/i.test(clean(r[0])))continue;
   add(source,i,{brand:r[1],model:r[2],price:number(r[5])||r[9],stock:r[6],description:r[3],series:r[4],kind:r[3]});
  }else if(source==='10'){
   const title=clean(r[3]);
   if(!/сплит|кондиционер|(?:внутрен|наруж|внешн).*блок|блок.*мульти/i.test(title)||!number(r[7]))continue;
   if(/панел|отражател|зимний комплект|дренаж|управлен|пульт|модул|фанкойл|чиллер|кабел/i.test(title))continue;
   const b=r[13]||title.match(/Mitsubishi Heavy|Royal Clima|Funai|Roland|Tosot|EcoStar|Xigma/i)?.[0];
   add(source,i,{brand:b,model:codeFromTitle(title),price:r[7],stock:r[8]||r[1],description:title,series:r[2],kind:title+' '+r[2]});
  }else if(source==='5pac-inv'||source==='5pac-off'||source==='5multi'){
   if(!/^(?:A[A-ZА-Я][A-ZА-Я0-9]-|AMW\d)/i.test(clean(r[0]))||!number(r[4]))continue;
   const multi=source==='5multi';
   const model=clean(r[0]).split(/\s+(?:труб|на \d)/i)[0];
   const kind=multi?(/^AMW/i.test(model)?'Наружный блок мультисплит-системы':'Внутренний блок мультисплит-системы'):'Полупромышленная сплит-система';
   add(source,i,{brand:'Hisense',model,price:r[4],stock:r[6],description:kind+' Hisense '+model,kind});
  }else if(source==='5inv'||source==='5off'){
   if(!/^(AS-|DA\d|SIB\d)/i.test(clean(r[0]))||!number(r[4]))continue;
   const brand=/^AS-/i.test(clean(r[0]))?'Hisense':'Daichi';
   add(source,i,{brand,model:clean(r[0]).split(/\s+труб/i)[0],price:r[4],stock:r[6],description:source==='5inv'?'Настенная инверторная сплит-система '+brand+'.':'Настенная сплит-система '+brand+' On/Off.',kind:'Настенная'});
  }
 }
}
// Prefer a priced, available offer, then an orderable offer; compare retail prices only within that status.
const rank={in_stock:0,on_order:1,unknown:2,out_of_stock:3};
const grouped=new Map();for(const p of offers){const k=key(p.brand,p.model);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(p);}
const oldIds=new Map(old.map(p=>[key(p.brand,p.model),p.id]));
const products=[...grouped].map(([k,list])=>{
 list.sort((a,b)=>(a.price?0:1)-(b.price?0:1)||rank[a.availability]-rank[b.availability]||(a.price??Infinity)-(b.price??Infinity)||b.priceDate.localeCompare(a.priceDate));
 const p=list[0];const {source,row,...safe}=p;
 return {...safe,id:oldIds.get(k)||'ac-'+createHash('sha256').update(k).digest('hex').slice(0,12),currency:'BYN',category:p.price===null?'По запросу':p.price<1500?'Доступные':p.price<=2500?'Комфорт':'Премиум',description:(p.description||p.productType+' '+p.brand+' '+p.model)+'. Комплектность и характеристики подтвердим при подборе. Монтаж рассчитывается отдельно.'};
}).sort((a,b)=>rank[a.availability]-rank[b.availability]||a.brand.localeCompare(b.brand,'ru')||(a.price??Infinity)-(b.price??Infinity)||a.model.localeCompare(b.model));
const data={currency:'BYN',priceDate:'2026-12-10',readAt:'2026-12-10',products};
writeFileSync('public/store-products.json',JSON.stringify(data,null,2)+'\n');
mkdirSync('data',{recursive:true});
writeFileSync('data/catalog-retail-provenance.json',JSON.stringify({readAt:data.readAt,stats,offers},null,2)+'\n');
const report={models:products.length,offers:offers.length,brands:[...new Set(products.map(p=>p.brand))],types:Object.fromEntries([...new Set(products.map(p=>p.productType))].map(t=>[t,products.filter(p=>p.productType===t).length])),availability:Object.fromEntries(Object.keys(rank).map(s=>[s,products.filter(p=>p.availability===s).length])),noPrice:products.filter(p=>p.price===null).length};
writeFileSync('data/catalog-import-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));

await import('./apply-model-specifications.mjs');
await import('./apply-ballu-specifications.mjs');
