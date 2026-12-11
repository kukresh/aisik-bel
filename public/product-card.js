export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const formatMoney=value=>value===null?'Цена по запросу':new Intl.NumberFormat('ru-BY',{maximumFractionDigits:2}).format(value)+' BYN';
export const stockLabels={in_stock:'В наличии по прайсу',on_order:'Под заказ / ожидается',unknown:'Наличие уточняется',out_of_stock:'Нет в наличии'};
export const canOrder=p=>Number.isFinite(p.price)&&p.price>0&&p.availability!=='out_of_stock';
export const productUrl=p=>'/catalog/product/'+p.id;
export function productImage(p){return p.productType==='Мобильные'?'/mobile-ac.svg':/блок|кассет|каналь|потолоч|колон|полупром|оконн/i.test(p.productType||'')?'/equipment.svg':'/conditioner.svg';}
export function cardFacts(p){
 const s=p.specs||{};
 const inverter=typeof s.inverter==='boolean'?s.inverter:null;
 const wifi=s.wifi===true||s.wifi==='Встроен'?'Встроенный':s.wifi===false||s.wifi==='Нет'?'Нет':s.wifi==='Опция'?(s.wifiModule?'Модуль '+s.wifiModule+' отдельно':'Модуль отдельно'):s.wifi||'Уточняется';
 const alice=s.alice===true?'Поддерживается':s.alice===false?'Не поддерживается':typeof s.alice==='string'&&s.alice.trim()?s.alice:'Уточняется';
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
 return {inverter,wifi,alice,description,benefit:benefits.slice(0,3).join(' · ')||(separate||accessory?'Подбор совместимого оборудования':'Подбор под помещение и бюджет'),rows:[['Компрессор',accessory||/Внутренние блоки/i.test(type)?'Не применяется':inverter===true?'Инверторный':inverter===false?'Обычный · On/Off':'Уточняется'],['Площадь',accessory?'Не применяется':s.areaM2?'до '+String(s.areaM2).replace('.',',')+' м²':'Уточняется'],['Wi-Fi',wifi],['Алиса',alice],...(s.coolingKw?[['Охлаждение',s.coolingKw+' кВт']]:[]),...(s.heatingKw?[['Обогрев',s.heatingKw+' кВт']]:[]),...(s.noiseDb?[['Шум внутри',s.noiseDb+' дБ(А)']]:[]),...(s.refrigerant?[['Хладагент',s.refrigerant]]:[])]};
}
export function productCard(p){const e=escapeHtml,f=cardFacts(p);return `<article class="product" id="${e(p.id)}"><div class="product-image"><span class="product-brand">${e(p.brand)}</span><img src="${productImage(p)}" width="620" height="300" alt="Условная иллюстрация: ${e(p.productType)}" loading="lazy"></div><div class="product-info"><span class="eyebrow">${e(p.productType||p.category)}</span><h3><a href="${productUrl(p)}">${e(p.brand)} ${e(p.model)}</a></h3><p class="card-description">${e(f.description)}</p><dl class="card-facts">${f.rows.map(([name,value])=>`<div><dt>${e(name)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl><p class="card-benefit">✓ ${e(f.benefit)}</p><a class="card-details" href="${productUrl(p)}">Описание и характеристики</a><p class="product-note"><span class="stock-label ${e(p.availability)}">${stockLabels[p.availability]||stockLabels.unknown}</span><br>Оборудование без монтажа</p><div class="product-price ${p.price===null?'on-request':''}">${formatMoney(p.price)}</div><div class="product-buttons">${canOrder(p)?`<button class="btn" data-add="${e(p.id)}">В корзину</button>`:`<button class="btn outline" data-lead="${e('Запрос модели '+p.brand+' '+p.model)}">Запросить</button>`}<button class="quick-btn" data-quick="${e(p.id)}" aria-label="Быстрый просмотр ${e(p.brand+' '+p.model)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div></article>`;}
