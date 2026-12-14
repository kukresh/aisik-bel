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
 <nav><a href="#selection">Монтаж</a><a href="#service">Сервис</a><a href="/contacts/">Контакты</a></nav>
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
 return html.replace('</head>','<link rel="stylesheet" href="/blue.css"><script type="module" src="/blue.js"></script></head>')
 .replace(/<div class="topbar">[\s\S]*?<\/header>/,()=>header)
 .replace(/<section class="hero wrap">[\s\S]*?<\/section>/,()=>body);
}
