import {escapeHtml as e,productImage,canOrder,formatMoney,stockLabels} from '../public/product-card.js';
import {highlights} from '../public/detail-facts.js';
import {specificationTable} from '../public/product-specs.js';
const svg=d=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const icons=['M2 11 12 2l10 9M4 10v11h6v-7h4v7h6V10','M5 6h14v14H5zM9 6V3h6v3M5 10H2v6h3m14-6h3v6h-3','M12 1v22M9 4l3 3 3-3M9 20l3-3 3 3M2 6l20 12M2 18 22 6M3 10l4-1-1-4M18 19l-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1','M5 22c7-8-6-12 0-20M12 22c7-8-6-12 0-20M19 22c7-8-6-12 0-20','M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14','M1 8Q12-1 23 8M5 12q7-6 14 0M8 16q4-3 8 0M12 20h.1'].map(svg);
const heart=svg('M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z');
const bag=svg('M1 3h3l3 13h13l2-10H5M9 20a1 1 0 1 0 .1 0M18 20a1 1 0 1 0 .1 0');
const magnifier=svg('M17 17l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0');
const close='<button type="button" class="pd-close" aria-label="Закрыть" data-close>×</button>';
 const head=`<header class="pd-head pd-wrap"><a class="pd-logo" href="/"><span>❄</span> Айсик Бел</a><a class="pd-primary" href="/catalog/#catalog">${svg('M2 5h20M2 12h20M2 19h20')}Каталог</a>
 <div role="search"><input id="pd-query" type="search" aria-label="Найти модель или бренд" placeholder="Найти модель или бренд"><button id="pd-go" aria-label="Искать">${magnifier}</button></div>
 <button id="pd-saved" aria-label="Избранное">${heart}</button><button data-open-cart aria-label="Корзина">${bag}<sup id="cart-count">0</sup></button></header>`;
const picker=` <dialog id="pd-picker">${close}<h2></h2><input type="search" aria-label="Поиск в списке" placeholder="Введите бренд или модель"><div class="pd-options"></div></dialog>`;
export {head,picker,icons,heart,close};
export function detail(html,p){
 const brand=e(p.brand),model=e(p.model),id=e(p.id),photo=productImage(p),real=photo.startsWith('/model-photos/'),series=p.series&&p.series.length<=30&&!p.model.toLowerCase().includes(p.series.toLowerCase())?e(p.series)+' ':'';
 const name=brand+' '+series+model, type=e(p.productType), order=canOrder(p);
 const crumbs=html.match(/<nav class="crumbs"[^>]*>.*?<\/nav>/s)?.[0].replace('>Каталог<','>Кондиционеры<')||'';
 const image=`<img src="${e(photo)}" alt="${real?name:'Условная иллюстрация оборудования'}">`;
 const content=`<main id="main" class="pd" data-model="${id}"><div class="pd-wrap">${crumbs}
 <div class="pd-title"><h1>${name}</h1><button id="pd-like" aria-pressed="false">${heart}<span>В избранное</span></button></div>
 <p class="pd-type">${type==='Настенные'?'Настенная сплит-система':type}</p>
 <div class="pd-grid"><section class="pd-gallery" aria-label="Фотографии"><button id="pd-zoom" aria-label="Увеличить изображение">${image}${svg('M14 4h6v6m0-6-7 7M4 14v6h6m-6 0 7-7')}</button>
 ${real?'<button class="pd-thumb" aria-label="Открыть фото">'+image+'</button>':'<p>Условная иллюстрация. Фото этой модели уточняется.</p>'}</section>
 <section class="pd-facts"><h2>Характеристики</h2><dl>${highlights(p).map(([k,v],i)=>`<div><dt>${icons[i]}${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl><a href="#specifications">Все характеристики ↓</a></section>
 <aside class="pd-order"><h2>Ваш заказ</h2><strong>${formatMoney(p.price)}</strong><p>Цена оборудования</p>
 <small>${e(stockLabels[p.availability]||'Наличие уточняется')} · ${e(p.priceDate.split('-').reverse().join('.'))}</small>
 ${order&&!/UniPort/i.test(p.model)?`<fieldset><legend class="pd-sr">Монтаж</legend><label><input type="radio" name="mount" value="no" checked>Без монтажа</label><label><input type="radio" name="mount" value="yes"><span>С монтажом<small>Стоимость по расчёту</small></span></label></fieldset>`:''}
 ${order?`<button class="pd-primary" data-add="${id}">В корзину</button>`:`<a class="pd-primary" href="https://minsk-air-studio.kukresh.chatgpt.site/contacts#selection?model=${encodeURIComponent(p.brand+' '+p.model)}">Уточнить цену и наличие</a>`}
 <button id="pd-ask">Задать вопрос</button></aside></div></div>
 <div class="pd-stripe"><div class="pd-wrap"><h2>Сравнить модели</h2><div>${image}<b>${name}</b></div><button id="pd-compare">＋ Добавить модель</button></div></div>
 <div class="pd-wrap"><section id="pd-result" hidden></section><section id="specifications"><div><h2>О модели</h2><p>${e(p.description)}</p><p>Уточним наличие, состав комплекта, доставку и стоимость установки до оплаты.</p>${/блок/i.test(type)?'<p>Это отдельный блок. Для работы требуется совместимое оборудование.</p>':''}<a href="/contacts/">Связаться с нами ↗</a></div>${specificationTable(p)}</section></div>
 <dialog id="pd-view">${close}${image}</dialog>
${picker}
 <dialog id="pd-contact">${close}<h2>Задать вопрос</h2><p>${name}</p><a href="tel:+375291933373">+375 (29) 193-33-73</a><a href="mailto:info@icebel.by?subject=${encodeURIComponent(p.brand+' '+p.model)}">Написать на почту</a><a href="https://minsk-air-studio.kukresh.chatgpt.site/contacts#selection?model=${encodeURIComponent(p.brand+' '+p.model)}">Заказать звонок</a></dialog></main>`;
 if(!html.includes('<main id="main">')||!html.includes('</header>'))throw Error('Missing product template');
 return html.replace('</head>','<link rel="stylesheet" href="/detail.css"><script type="module" src="/detail.js"></script></head>')
 .replace(/<div class="topbar">[\s\S]*?<\/header>/,()=>head)
 .replace(/<main id="main">[\s\S]*?<\/main>/,()=>content);
}
