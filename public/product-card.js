export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const formatMoney=value=>value===null?'Цена по запросу':new Intl.NumberFormat('ru-BY',{maximumFractionDigits:2}).format(value)+' BYN';
export const stockLabels={in_stock:'В наличии по прайсу',on_order:'Под заказ / ожидается',unknown:'Наличие уточняется',out_of_stock:'Нет в наличии'};
export const canOrder=p=>Number.isFinite(p.price)&&p.price>0&&p.availability!=='out_of_stock';
export const productUrl=p=>'/catalog/product/'+p.id;
const modelPhotos={"Дайконд|DN-OS07NW":"https://climora.ru/media/images/a9/a964d235ecb1a28f48062bfd3c4434dd4314a5b62c7db35882c4f704f94250ab/w480.webp","Дайконд|DN-OS09NW":"https://climora.ru/media/images/a9/a964d235ecb1a28f48062bfd3c4434dd4314a5b62c7db35882c4f704f94250ab/w480.webp","Дайконд|DN-OS12NW":"https://climora.ru/media/images/a9/a964d235ecb1a28f48062bfd3c4434dd4314a5b62c7db35882c4f704f94250ab/w480.webp","Дайконд|DNI-OS07NW":"https://climora.ru/media/images/b2/b2d64971d9088d7b07cc41e9150aa49fa158956acbbaea60a55aea5905b73966/w480.webp","Дайконд|DNI-OS09NW":"https://climora.ru/media/images/b2/b2d64971d9088d7b07cc41e9150aa49fa158956acbbaea60a55aea5905b73966/w480.webp","Дайконд|DNI-OS12NW":"https://climora.ru/media/images/b2/b2d64971d9088d7b07cc41e9150aa49fa158956acbbaea60a55aea5905b73966/w480.webp","Дайконд|DNI-OS24NW":"https://climora.ru/media/images/b2/b2d64971d9088d7b07cc41e9150aa49fa158956acbbaea60a55aea5905b73966/w480.webp","ATLAS|ATI-ZS07B":"https://coldcontrol.ru/upload/resize_cache/iblock/82c/160_120_140cd750bba9870f18aada2478b24840a/sjiyjg4u1a4w0m8chw1x8b4n11ttv309.webp","Ballu|BPAC-07 OR/N6":"https://lite-mobile.ru/image/cache/catalog/import_files/34/34b04bfc096511f0842400155db5ff28_71ddb2ff096811f0842400155db5ff28-640x640.jpeg","Ballu|BPAC-07 CP/N1_24Y":"https://image.stoking.ru/uploads/image/stoking-library/ballu/aura/ns-1594917/50dd827e8e3e8fb0b2805162f4d0eb30.jpg"};
const photoFor=p=>typeof p.photoPath==='string'&&p.photoPath.startsWith('/model-photos/')?p.photoPath:undefined;
export function productImage(p){return photoFor(p)||fallbackImage(p);}
function fallbackImage(p){return p.productType==='Настенные'?'/split-system-illustration.svg':p.productType==='Мобильные'?'/mobile-ac.svg':/блок|кассет|каналь|потолоч|колон|полупром|оконн/i.test(p.productType||'')?'/equipment.svg':'/conditioner.svg';}
export function cardFacts(p){
 const s=p.specs||{};
 const inverter=typeof s.inverter==='boolean'?s.inverter:null;
 const wifi=s.wifi===true||s.wifi==='Встроен'?'Встроенный':s.wifi===false||s.wifi==='Нет'?'Нет':s.wifi==='Опция'?(s.wifiModule?'Модуль '+s.wifiModule+' отдельно':'Модуль отдельно'):s.wifi||'Уточняется';
 const alice=s.alice===true?'Поддерживается':s.alice===false?'Не поддерживается':typeof s.alice==='string'&&s.alice.trim()?s.alice:'Уточняется';
 const isBallu=p.brand?.toLowerCase()==='ballu';
 const numberRu=value=>String(value).replace(/\./g,',');
 const type=p.productType||'', separate=/блок/i.test(type), accessory=/UniPort/i.test(p.model||'');
 const baseDescription=accessory?'Аксессуар для климатического оборудования. Совместимость уточняется.':separate?'Отдельный блок климатической системы. Для работы требуется совместимое оборудование.':({Настенные:'Настенный кондиционер для квартиры, дома или офиса.',Мобильные:'Мобильный кондиционер с отводом тёплого воздуха.',Кассетные:'Кассетный кондиционер для установки в подвесной потолок.',Канальные:'Канальный кондиционер для скрытого монтажа.',Колонные:'Колонный кондиционер для напольной установки.',Оконные:'Оконный кондиционер для установки в проём.','Напольно-потолочные':'Кондиционер напольно-потолочного типа.'}[type]||'Климатическое оборудование. Комплектация уточняется.');
 const description=baseDescription+(!accessory&&s.areaM2?' Для помещения до '+String(s.areaM2).replace('.',',')+' м².':'')+(!separate&&!accessory&&s.inverter===true?' Плавно поддерживает заданную температуру.':'');
 const benefits=[];
 if(!separate&&!accessory&&inverter===true)benefits.push('Плавная регулировка мощности');
 if(!separate&&!accessory&&inverter===false)benefits.push('Компрессор On/Off');
 if(s.sleepMode===true)benefits.push('Ночной режим');
 if(s.dehumidification===true)benefits.push('Осушение воздуха');
 if(s.ionizer===true)benefits.push('Ионизация');
 if(s.uv===true)benefits.push('УФ-очистка');
 if(wifi==='Встроенный')benefits.push('Управление по Wi-Fi');
 if(alice==='Поддерживается')benefits.push('Управление через Алису');
 return {inverter,wifi,alice,description,benefit:benefits.slice(0,3).join(' · ')||(separate||accessory?'Подбор совместимого оборудования':'Подбор под помещение и бюджет'),rows:[['Компрессор',accessory||/Внутренние блоки/i.test(type)?'Не применяется':inverter===true?'Инверторный':inverter===false?'Обычный · On/Off':'Уточняется'],['Площадь',accessory?'Не применяется':s.areaM2?'до '+String(s.areaM2).replace('.',',')+' м²':'Уточняется'],['Wi-Fi',wifi],['Алиса',alice],...(s.coolingKw?[['Охлаждение',numberRu(s.coolingKw)+' кВт']]:isBallu&&!accessory?[['Охлаждение','Уточняется']]:[]),...(s.heatingKw?[['Обогрев',numberRu(s.heatingKw)+' кВт']]:[]),...(s.noiseDb?[[(type==='Мобильные'||type==='Оконные')?'Шум':'Шум внутри',numberRu(s.noiseDb)+' дБ(А)']]:[]),...(isBallu&&s.energyClass?[['Энергокласс',s.energyClass]]:[]),...(s.refrigerant?[['Хладагент',s.refrigerant]]:[])]};
}
export function productCard(p){const e=escapeHtml,f=cardFacts(p);return `<article class="product" id="${e(p.id)}"><div class="product-image"><span class="product-brand">${e(p.brand)}</span><img src="${e(productImage(p))}" width="620" height="300" alt="${photoFor(p)?e(p.brand+' '+p.model):'Условная иллюстрация: '+e(p.productType)}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackImage(p)}'">${p.productType==='Настенные'&&!photoFor(p)?'<small style="position:absolute;bottom:4px;right:8px;background:#fff;color:#475569;padding:2px 5px;font-size:10px">Иллюстрация</small>':''}</div><div class="product-info"><span class="eyebrow">${e(p.productType||p.category)}</span><h3><a href="${productUrl(p)}">${e(p.brand)} ${e(p.model)}</a></h3><p class="card-description">${e(f.description)}</p><dl class="card-facts">${f.rows.map(([name,value])=>`<div><dt>${e(name)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl><p class="card-benefit">✓ ${e(f.benefit)}</p><a class="card-details" href="${productUrl(p)}">Описание и характеристики</a><p class="product-note"><span class="stock-label ${e(p.availability)}">${stockLabels[p.availability]||stockLabels.unknown}</span><br>Оборудование без монтажа</p><div class="product-price ${p.price===null?'on-request':''}">${formatMoney(p.price)}</div><div class="product-buttons">${canOrder(p)?`<button class="btn" data-add="${e(p.id)}">В корзину</button>`:`<button class="btn outline" data-lead="${e('Запрос модели '+p.brand+' '+p.model)}">Запросить</button>`}<button class="quick-btn" data-quick="${e(p.id)}" aria-label="Быстрый просмотр ${e(p.brand+' '+p.model)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div></article>`;}

// Shared by the homepage picks, saved models and filtered results.
export function homeCard(p, expanded=false){
 const e=escapeHtml, id=e(p.id), title=e(p.brand+' '+p.model), link=e(productUrl(p));
 const {rows,inverter}=cardFacts(p), orderable=canOrder(p);
 const series=String(p.series||'').trim().replace(/^Серия\s+/i,'');
 const area=Number(p.specs?.areaM2);
 const drive=inverter===true?'Инвертор':inverter===false?'On/Off':'';
 const summary=[Number.isFinite(area)&&area>0?'до '+String(area).replace('.',',')+' м²':'',
   /inverter|on[\\/-]off/i.test(series)?'':drive].filter(Boolean).join(' · ');
 const heading=[p.brand,series].filter(Boolean).join(' ');
 const icon=d=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
 const facts=items=>items.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('');
 const extra=new Map(rows.slice(4));
 const secondary=['Охлаждение','Обогрев',extra.has('Шум')?'Шум':'Шум внутри','Энергокласс','Хладагент'];
 return `<article class="unit-card"${expanded?' id="'+id+'"':''}>
 <div class="unit-head"><strong style="min-width:0;padding:6px 0;line-height:1.2">${e(heading)}${summary?`<span style="display:block;margin-top:4px;color:#114bc2;font-size:clamp(12px,6.6cqw,15px);font-weight:600;letter-spacing:normal">${e(summary)}</span>`:''}</strong><button type="button" aria-label="В избранное — ${title}" data-like="${id}" aria-pressed="false">${icon('M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z')}</button></div>
 <a class="unit-photo" href="${link}"><img width="480" height="240" loading="lazy" src="${e(productImage(p))}" alt="${title}" onerror="this.onerror=null;this.src='${fallbackImage(p)}';this.nextElementSibling.hidden=false"><small${photoFor(p)?' hidden':''}>Иллюстрация</small></a>
 <h3><a href="${link}">${e(p.model)}</a></h3>
 <dl class="unit-core">${facts(rows.slice(0,4))}</dl>
 ${extra.size?`<details${expanded?' open':''}><summary>Характеристики</summary><dl>${secondary.map((k,i)=>extra.has(k)?'<div style="grid-row:'+(i+1)+'"><dt>'+e(k)+'</dt><dd>'+e(extra.get(k))+'</dd></div>':'').join('')}</dl></details>`:'<a class="unit-more" href="'+link+'">Подробнее ↗</a>'}
 <div class="unit-stock ${e(p.availability)}">${stockLabels[p.availability]||stockLabels.unknown}</div>
 <div class="unit-cost"><small>Оборудование без монтажа</small><strong>${formatMoney(p.price)}</strong></div>
 <div class="unit-actions"><button type="button" ${orderable?'data-add="'+id+'"':'data-lead="Запрос модели '+title+'"'}>${orderable?icon('M2 3h3l3 13h12l2-10H6M10 20h.1M19 20h.1')+'В корзину':'Запросить'}</button>
 <button type="button" data-quick="${id}" aria-label="Быстрый просмотр ${title}">${icon('M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0')}</button></div></article>`;
}
