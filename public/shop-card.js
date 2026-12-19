import {escapeHtml as e, formatMoney, productUrl, productImage, canOrder} from './product-card.js';

const icons = {
  heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  compare:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
  cart:'M2 3h3l3 13h12l2-10H6m3 14h.01m10 0h.01',
  grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01',
  filter:'M3 6h18M6 12h12m-9 6h6',
  phone:'M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2Z'
};
export const icon = key => `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
export const modelName = p => [p.brand,p.model].filter(Boolean).join(' ');
const numeric = v => typeof v === 'number' || typeof v==='string' && /^\s*\d+(?:[.,]\d+)?\s*$/.test(v) ? Number(String(v).replace(',','.')) : NaN;
const pretty = v => String(v).replace('.',',');
export function minNoise(p){
 const v=p.specs?.noiseDb??p.specs?.indoorNoiseDb;
 const a=String(v??'').match(/\d+(?:[.,]\d+)?/g)?.map(n=>numeric(n)).filter(n=>n>=10&&n<=100);
 return a?.length?Math.min(...a):null;
}
export function specs(p){
 const s=p.specs||{}, a=numeric(s.areaM2), n=minNoise(p), c=numeric(s.coolingKw), h=numeric(s.heatingKw);
 const drive=s.inverter===true?'Инвертор':s.inverter===false?'On/Off':'';
 const area=a>0?`до ${pretty(a)} м²`:'', noise=n==null?'':`от ${pretty(n)} дБ`;
 const power=[c>0?[pretty(c),'кВт'].join(' '):'',h>0?[pretty(h),'кВт'].join(' '):''];
 const wifi=s.wifi===true||s.wifi==='Встроен'?'Встроен':s.wifi==='Опция'?'Опция':s.wifi===false||s.wifi==='Нет'?'Нет':'';
 return {area,noise,drive,cooling:power[0],heating:power[1],wifi};
}
export function displayStock(p){
 if(p.availability==='in_stock')return p.stockVerified===true?['ok','В наличии']:['price','В наличии по прайсу'];
 if(p.availability==='on_order')return ['order',p.deliveryDays==='3–7'?'Под заказ · 3–7 дней':'Под заказ · срок уточним'];
 if(p.availability==='out_of_stock')return ['muted','Нет в наличии'];
 return ['muted','Уточнить наличие'];
}
export function shopCard(p,{liked=false,compared=false,inCart=false}={}){
 const f=specs(p), name=modelName(p), id=e(p.id), title=e(name), link=e(productUrl(p)), serie=String(p.series??'').trim().replace(/^Серия\s+/i,'');
 const label=s=>s&& !/(уточн|не указано|неизвестно)/i.test(s);
 const heading=[p.brand,label(serie)?serie:''].filter(Boolean).join(' ')||p.model;
 const badge=f.drive==='Инвертор'?f.drive:minNoise(p)!=null && minNoise(p)<=22?`Тихий · ${f.noise}`:'';
 const [state,stock]=displayStock(p), hasPhoto=typeof p.photoPath==='string'&&p.photoPath.startsWith('/model-photos/');
 const rows=[['Площадь',f.area],['Шум внутри',f.noise],[f.cooling&&f.heating?'Охлаждение / обогрев':f.heating?'Обогрев':'Охлаждение',[f.cooling,f.heating].filter(Boolean).join(' / ')],['Wi-Fi',f.wifi]].filter(([,v])=>v);
 const fallback=productImage({...p,photoPath:null});
 const buy=canOrder(p)?`<button class="shop-button shop-primary" type="button" ${inCart?'data-open-cart':'data-add="'+id+'"'}>${inCart?'В корзине ✓':'В корзину'}</button>`:`<button class="shop-button shop-primary" type="button" ${p.availability==='out_of_stock'?'data-shop-analog="'+id+'"':'data-lead="Уточнить цену" data-shop-model="'+title+'"'}>${p.availability==='out_of_stock'?'Подобрать аналог':'Уточнить цену'}</button>`;
 return `<article class="shop-card" id="${id}">
 <div class="shop-card-top">${badge?`<span class="shop-badge">${e(badge)}</span>`:'<span></span>'}<span class="shop-card-actions"><button type="button" class="shop-icon" data-like="${id}" aria-label="Избранное: ${title}" aria-pressed="${liked}">${icon('heart')}</button><button type="button" class="shop-icon" data-shop-compare="${id}" aria-label="Сравнение: ${title}" aria-pressed="${compared}">${icon('compare')}</button></span></div>
 <a class="shop-card-photo" href="${link}" aria-label="${title}"><img width="480" height="230" loading="lazy" decoding="async" src="${e(productImage(p))}" alt="${hasPhoto?title:'Условное изображение оборудования'}" onerror="this.onerror=null;this.alt='Условное изображение оборудования';this.src='${e(fallback)}'"></a>
 <div class="shop-card-body"><h3><a href="${link}">${e(heading)}</a></h3><p class="shop-sku">${e(p.model)}</p>
 ${f.area||f.drive?`<p class="shop-task">${e([f.area,f.drive].filter(Boolean).join(' · '))}</p>`:''}
 ${rows.length?`<dl class="shop-specs">${rows.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`:''}
 <p class="shop-stock shop-stock-${state}">${e(stock)}</p><p class="shop-cost"><strong>${formatMoney(p.price??null)}</strong>${p.price!=null?' <small>за оборудование</small>':''}</p>
 <p class="shop-install-note">+ расчёт монтажа под ваш объект</p>
 <div class="shop-ctas">${buy}<button class="shop-button" type="button" data-lead="Расчёт с монтажом" data-shop-model="${title}">Расчёт с монтажом</button></div>
 <p class="shop-options-note">Опции (Wi-Fi, Алиса) зависят от партии — уточним при подборе</p></div></article>`;
}
