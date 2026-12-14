import {escapeHtml as e,formatMoney,productUrl,canOrder} from '../public/product-card.js';
const svg=d=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const heart=svg('M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z');
const cart=svg('M1 3h3l3 13h13l2-10H5M9 20a1 1 0 1 0 .1 0M18 20a1 1 0 1 0 .1 0');
const search=svg('M17 17l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0');
const house=svg('M1 11 12 2l11 9M4 9v12h6v-7h4v7h6V9');
function tile(p){
 const s=p.specs||{},facts=[s.inverter===true?'Инвертор':s.inverter===false?'On/Off':'',s.areaM2?'До '+s.areaM2+' м²':''].filter(Boolean).join(' · ');
 return `<article class="sky-item"><div><strong>${e(p.brand)}</strong><button data-like="${e(p.id)}" aria-pressed="false" aria-label="В избранное — ${e(p.model)}">${heart}</button></div>
 <a href="${e(productUrl(p))}"><img src="${e(p.photoPath)}" alt="${e(p.brand+' '+p.model)}"><b>${e(p.model)}</b></a>
 <small>${e(facts||p.productType)}</small><div><b>${formatMoney(p.price)}</b><button class="sky-blue" data-add="${e(p.id)}">${cart} В корзину</button></div></article>`;
}
export function blueHome(html,products){
 const pool=products.filter(p=>p.productType==='Настенные'&&p.photoPath?.startsWith('/model-photos/')&&p.availability==='in_stock'&&canOrder(p)).sort((a,b)=>Number(!!b.specs?.areaM2)-Number(!!a.specs?.areaM2)||a.price-b.price);
 const picks=[];
 for(const brand of ['Ballu','Royal Clima','Midea','Haier',...new Set(pool.map(p=>p.brand))]){
   const p=pool.find(p=>p.brand.toLowerCase()===brand.toLowerCase());
   if(p&&!picks.includes(p))picks.push(p);
   if(picks.length===4)break;
 }
 const header=`<header class="sky sky-head"><div class="sky-row"><a href="/" class="sky-logo"><span>❄</span>Айсик Бел</a>
 <nav><a href="/brands/">Бренды</a><a href="#selection">Монтаж</a><a href="#service">Сервис</a><a href="/contacts/">Контакты</a></nav>
 <button data-open-cart aria-label="Корзина">${cart}<sup id="cart-count">0</sup></button></div>
 <div class="sky-tools"><a href="/catalog/#catalog" class="sky-blue" aria-label="Каталог">${svg('M2 5h20M2 12h20M2 19h20')}Каталог</a>
 <div role="search">${search}<input type="search" id="sky-q" placeholder="Найти модель или бренд" aria-label="Найти модель или бренд"><button id="sky-find" class="sky-blue" aria-label="Искать">${search}</button></div>
 <button id="sky-fav" aria-label="Избранное" aria-pressed="false">${heart}</button><button data-open-cart aria-label="Открыть корзину">${svg('M4 7h16l2 15H2ZM8 10V6a4 4 0 0 1 8 0v4')}</button></div></header>`;
 const body=`<div class="sky"><section class="sky-ad"><img src="/sky.webp" alt="" fetchpriority="high"><h1>Кондиционеры<br>в Минске</h1><a class="sky-blue" href="#catalog">Смотреть каталог ${svg('M9 5l7 7-7 7')}</a></section>
 <div class="sky-area"><b>Площадь помещения:</b>${[20,25,35,50].map(n=>`<button data-room-area="${n}" aria-pressed="false">${house}${n===20?'До ':''}${n} м²</button>`).join('')}
 <a href="#catalog">${svg('M2 6h4m6 0h10M2 18h10m6 0h4M12 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M18 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0')}Все фильтры</a></div>
 <section id="sky-picks"><h2>Популярные модели</h2><div class="sky-grid">${picks.map(tile).join('')}</div>
 <p hidden id="sky-empty">Нажмите на сердечко в карточке, чтобы сохранить модель.</p><button hidden id="sky-back" class="btn outline">К популярным моделям</button></section></div>`;
 if(!html.includes('<section class="hero wrap">'))throw Error('Homepage template changed');
 const extract=(start,end)=>{
   const i=html.indexOf(start),j=html.indexOf(end,i);
   if(i<0||j<0)throw Error('Missing storefront fragment: '+start);
   return html.slice(i,j);
 };
 const filters=extract('<label class="field">Категория','<p class="filter-help">');
 const results=extract('<div id="area-selection"','<p class="price-note">');
 const questions=extract('<details>','</div></section>');
 const brands=['Ballu','Midea','Electrolux','Royal Clima','Hisense','Daikin','Tosot'].filter(b=>products.some(p=>p.brand===b&&p.productType==='Настенные'));
 const catalog=`<section class="shop-section" id="catalog">
 <div class="shop-title"><h2>Настенные кондиционеры</h2><a href="/catalog/#catalog">Весь каталог ↗</a></div>
 <div class="shop-brands" aria-label="Быстрый выбор бренда"><button data-make="" aria-pressed="true">Все бренды</button>${brands.map(b=>`<button data-make="${e(b)}" aria-pressed="false">${e(b)}</button>`).join('')}</div>
 <div class="shop-filters">${filters}</div>
 <div>${results}<p class="shop-fine">Цены в BYN за оборудование. Перед покупкой уточним наличие по прайсу, стоимость доставки и монтажа.</p></div>
 </section>`;
 const truck=svg('M2 5h12v13H9m-4 0H2ZM14 9h4l4 5v4h-2m-6 0h2M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0');
 const card=svg('M2 5h20v14H2ZM2 10h20M6 15h4');
 const check=svg('M12 2 3 6v5q1 7 9 11 8-4 9-11V6ZM8 12l3 3 5-6');
 const info=`<section class="shop-install shop-section" id="selection">
 <div id="offers"><span class="shop-tag">Бесплатный подбор</span><h2>Сколько стоит кондиционер с установкой?</h2>
 <p>Укажите площадь комнаты, район и бюджет. Предложим три варианта и отдельно посчитаем оборудование, материалы и монтаж.</p>
 <a class="shop-action" href="https://minsk-air-studio.kukresh.chatgpt.site/contacts#selection">Получить расчёт ↗</a></div>
 <img src="/living.webp" loading="lazy" alt="Иллюстрация настенного кондиционера в гостиной" width="1100" height="550"></section>
 <section class="shop-section" id="service"><h2>Доставка, оплата и сервис</h2><div class="shop-three">
 <article>${truck}<h3>Доставка</h3><p>Доставляем по Минску и Минскому району. Стоимость и удобную дату согласуем при подтверждении заказа.</p></article>
 <article>${card}<h3>Оплата</h3><p>На сайте вы оставляете заявку без оплаты. Менеджер подтвердит сумму и уточнит, доступна ли рассрочка.</p></article>
 <article>${check}<h3>Гарантия</h3><p>Срок зависит от модели. До покупки расскажем об условиях гарантии и о том, куда обратиться за обслуживанием.</p></article></div></section>
 <section class="shop-section shop-split"><div><h2>Наши работы</h2><p>Более 13 лет на рынке климатической техники. Устанавливаем кондиционеры по договору силами своей команды.</p></div>
 <div class="shop-projects"><article>${house}<div><h3>Cooper&amp;Hunter</h3><p>Установили бытовую сплит-систему, проложили коммуникации и проверили работу.</p></div></article>
 <article>${svg('M4 22V2h12v20M16 9h5v13M2 22h21M8 6h1m3 0h1M8 10h1m3 0h1M8 14h1m3 0h1M9 22v-4h2v4')}<div><h3>Electrolux</h3><p>В административном здании смонтировали четыре кондиционера с наружными блоками и провели пусконаладку.</p></div></article></div></section>
 <section id="faq" class="shop-section shop-split"><div><h2>Частые вопросы</h2><p>Ответим по телефону ежедневно с 9:00 до 19:00.</p><a href="tel:+375291933373">+375 (29) 193-33-73</a></div><div>${questions}</div></section>`;
 const footer=`<footer class="shop-footer"><div class="shop-width">
 <div class="shop-cols"><div><a class="shop-name" href="/">❄ Айсик Бел</a><p>Ежедневно с 9:00 до 19:00</p><a href="tel:+375291933373">+375 (29) 193-33-73</a><a href="mailto:info@icebel.by">info@icebel.by</a></div>
 <nav><h3>Покупателям</h3><a href="/catalog/">Каталог</a><a href="/brands">Бренды</a><a href="#selection">Монтаж</a><a href="#faq">Вопросы и ответы</a></nav>
 <div><h3>Адреса</h3><p>Минск, ул. Тимирязева, 65</p><p>Гродно, ул. Коммунальная, 32А, каб. 16</p><a href="/contacts/">Все контакты ↗</a></div></div>
 <div class="shop-legal"><span>© 2026 ООО «АйсикБел» · УНП 591049321</span><a href="/privacy/">Конфиденциальность</a><a href="/offer/">Условия заказа</a><a href="#top">Наверх ↑</a></div></div></footer>`;
 return html.replace('</head>','<link rel="stylesheet" href="/blue.css"><script type="module" src="/blue.js"></script></head>')
 .replace(/<div class="topbar">[\s\S]*?<\/footer>/,()=>header.replace('<header ','<header id="top" ')+
 '<main id="main">'+body.replace('class="sky-area"','class="sky-area" id="choose"')+
 '<div class="shop-width">'+catalog+info+'</div></main>'+footer);
}
