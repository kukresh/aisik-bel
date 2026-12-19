import {icon,shopCard} from '../public/shop-card.js';
import {escapeHtml as e} from '../public/product-card.js';

const options=(items,first='Любой')=>`<option value="">${first}</option>`+items.map(([v,n])=>`<option value="${e(v)}">${e(n)}</option>`).join('');
const select=(id,label,items,first)=>`<label>${label}<select id="${id}">${options(items,first)}</select></label>`;
const number=(id,label,placeholder,min)=>`<label>${label}<input id="${id}" type="number" inputmode="numeric" min="${min}" step="1" placeholder="${placeholder}"></label>`;
const header=(home)=>`<header id="top" class="shop-header"><div class="shop-wrap shop-header-inner">
 <a class="shop-logo" href="/"><span aria-hidden="true">❄</span> Айсик Бел</a>
 <div class="shop-location"><span>Минск</span><a href="tel:+375291933373">+375 (29) 193-33-73</a></div>
 <nav aria-label="Основное меню"><a href="/catalog/">Каталог</a><a href="/#selection">Монтаж</a><a href="/#service">Сервис</a><a href="/contacts/">Контакты</a></nav>
 <div class="shop-head-actions"><button type="button" class="shop-icon" data-shop-favs aria-label="Избранное" aria-pressed="false">${icon('heart')}<sup id="shop-fav-count">0</sup></button><button type="button" class="shop-icon" data-shop-open-compare aria-label="Сравнение">${icon('compare')}<sup id="shop-compare-count">0</sup></button><button type="button" class="shop-icon" data-open-cart aria-label="Корзина">${icon('cart')}<sup id="cart-count">0</sup></button></div>
 <button type="button" class="shop-button shop-primary shop-callback" data-lead="Обратный звонок">${icon('phone')}<span>Заказать звонок</span></button>
 </div></header>`;

export function shopShell(html, products, path){
 const home=path==='/', walls=products.filter(p=>p.productType==='Настенные');
 const page=Number(path.match(/\/page\/(\d+)/)?.[1]||1), initial=page===1?walls:products, size=home?6:24;
 const pair=items=>[...new Set(items.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru')).map(x=>[x,x]);
 const typeSelect=home?`<select id="equipment-type" hidden>${options(pair(products.map(p=>p.productType)))}</select>`:select('equipment-type','Тип оборудования',pair(products.map(p=>p.productType)),'Весь ассортимент').replace('<option value="Настенные">','<option value="Настенные"'+(page===1?' selected':'')+'>');
 const chunk=initial.slice((page-1)*size,page*size);
 const heading=home?`<h2>Умный каталог кондиционеров</h2><p>Подберите настенную модель по площади, бюджету и характеристикам.</p>`:`<nav class="shop-crumb" aria-label="Хлебные крошки"><a href="/">Главная</a> <span aria-hidden="true">/</span> <span aria-current="page">Каталог</span></nav><h1>Каталог кондиционеров: <span id="shop-total">${initial.length}</span> моделей в Минске</h1><p>Настенные сплит-системы, мобильные и коммерческие кондиционеры. Цены в BYN.</p>`;
 const root=`<section class="shop-wrap shop-catalog" id="catalog" data-shop-catalog data-home="${home}" data-path="${e(path)}">
 <div class="shop-catalog-head"><span class="shop-kicker">ПОДБОР ОБОРУДОВАНИЯ</span>${heading}</div>
 <div class="shop-presets" aria-label="Готовые подборки">${[['inv','Инверторные'],['bed','Для спальни'],['budget','До 1 200 BYN'],['stock','В наличии'],['popular','Популярные']].map(([v,n])=>`<button type="button" data-shop-preset="${v}" aria-pressed="false">${n}</button>`).join('')}</div>
 <div class="shop-toolbar"><label class="shop-search"><span aria-hidden="true">⌕</span><input type="search" id="search" aria-label="Поиск по бренду, серии или артикулу" placeholder="Бренд, серия или артикул"></label>
 <select id="sort" aria-label="Сортировать"><option value="default">Порядок по прайсу</option><option value="popular">Сначала рекомендуемые</option><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option><option value="brand">По бренду</option></select>
 <span class="shop-layout-switch"><button type="button" class="shop-icon" data-shop-layout="grid" aria-label="Сетка" aria-pressed="true">${icon('grid')}</button><button type="button" class="shop-icon" data-shop-layout="list" aria-label="Список" aria-pressed="false">${icon('list')}</button></span>
 <button type="button" id="shop-filter-toggle" class="shop-button" aria-controls="shop-filters" aria-expanded="false">${icon('filter')}<span>Фильтры</span><span id="shop-filter-count"></span></button></div>
 <div class="shop-active" id="shop-active" aria-label="Применённые фильтры"></div>
 <div class="shop-columns"><aside id="shop-filters" class="shop-filters" aria-labelledby="shop-filter-title"><div class="shop-filter-head"><h2 id="shop-filter-title">Фильтры</h2><button type="button" class="shop-icon" id="shop-filter-x" aria-label="Закрыть фильтры">×</button></div>
 ${number('cl-filter-area','Площадь, м²','От 15',1)}
 <div class="shop-budget">${number('min-price','Цена от, BYN','0',0)}${number('max-price','Цена до, BYN','Любая',0)}</div>
 ${select('cl-filter-drive','Компрессор',[['inv','Инвертор'],['off','On/Off']])}
 ${select('cl-filter-noise','Шум внутри',[['20','До 20 дБ'],['22','До 22 дБ'],['26','До 26 дБ'],['30','До 30 дБ']])}
 ${select('cl-filter-wifi','Wi-Fi',[['built','Встроенный'],['module','Отдельный модуль']])}
 ${select('availability','Наличие',[['in_stock','В наличии по прайсу'],['on_order','Под заказ'],['unknown','Уточнить наличие'],['out_of_stock','Нет в наличии']],'Любое')}
 ${select('brand','Бренд',pair(products.map(p=>p.brand)))}${typeSelect}${select('category','Ценовой сегмент',pair(products.map(p=>p.category)),'Любой')}
 <button type="button" class="shop-button" id="reset-filters">Сбросить всё</button><button type="button" class="shop-button shop-primary" id="shop-filter-done">Показать модели</button></aside>
 <div class="shop-result"><aside class="shop-quote-next" id="shop-quote-next" hidden><div><strong>Нужна цена с установкой?</strong><p id="shop-quote-context"></p></div><button type="button" class="shop-button shop-primary" data-lead="Смета оборудования и монтажа">Получить смету с монтажом</button></aside><p id="catalog-status" role="status">${initial.length} моделей в подборке</p>
 <div class="shop-products" id="products">${chunk.map(p=>shopCard(p)).join('')}</div>
 <div class="shop-empty" id="empty-products" hidden><h3>Нет моделей с такими параметрами</h3><p>Уберите последнее ограничение или попросите нас подобрать вариант.</p><aside id="shop-budget-alternative" hidden></aside><div><button type="button" class="shop-button" data-shop-undo>Сбросить последний фильтр</button><button type="button" class="shop-button shop-primary" data-lead="Подбор кондиционера по фильтрам">Запросить подбор</button></div></div>
 <nav class="shop-pagination" id="catalog-pagination" aria-label="Страницы каталога"></nav>
 ${home?'<a class="shop-button shop-full" id="shop-full" href="/catalog/">Смотреть весь каталог →</a>':''}
 </div></div></section>`;
 const dialogs=`<div id="shop-compare-bar" class="shop-wrap shop-compare-bar" hidden aria-label="Выбранные для сравнения"><strong>Сравнение</strong><div id="shop-compare-models"></div><button type="button" class="shop-button shop-primary" data-shop-open-compare>Сравнить</button><button type="button" class="shop-button" data-shop-clear-compare>Очистить</button></div>
 <dialog class="shop-modal" id="shop-compare-dialog" aria-labelledby="shop-compare-heading"><div class="shop-modal-title"><h2 id="shop-compare-heading">Сравнение моделей</h2><button type="button" class="shop-icon" data-close aria-label="Закрыть сравнение">×</button></div><div id="shop-compare-content"></div></dialog>`;
 return html.replace('<body','<body data-shop-page')
 .replace(/<div class="topbar">[\s\S]*?<\/div><\/div>(?=<header)/,'')
 .replace(/<header\b[\s\S]*?<\/header>/,()=>header(home))
 .replace(/<section\b[^>]*\bid="catalog"[\s\S]*?<\/section>/,()=>root)
 .replace('</body>',dialogs+'</body>');
}
