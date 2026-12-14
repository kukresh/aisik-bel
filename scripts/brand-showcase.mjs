import {head,picker,icons,heart,close} from './detail.mjs';
import {escapeHtml as e,productImage,productUrl,canOrder,formatMoney,stockLabels} from '../public/product-card.js';
import {specificationTable} from '../public/product-specs.js';
import {highlights} from '../public/detail-facts.js';
const slug=b=>b.toLowerCase().replace(/[^a-zа-яё0-9]+/gi,'-').replace(/^-|-$/g,'');
const real=p=>productImage(p).startsWith('/model-photos/');
function choose(pool){
 const rank=p=>(p.productType==='Настенные'?100:0)+(canOrder(p)?20:0)+(real(p)?14:0)+(p.availability==='in_stock'?10:0)+highlights(p).filter(([,v])=>v!=='Уточняется').length;
 return pool.map(p=>[p,rank(p)]).sort((a,b)=>b[1]-a[1]||a[0].price-b[0].price)[0][0];
}
export function brandShowcase(html,path,products){
 const index=path==='/brands'||path==='/brands/', brands=[...new Set(products.map(p=>p.brand))].sort((a,b)=>a.localeCompare(b,'ru'));
 const b=index?'Дайконд':brands.find(x=>slug(x)===decodeURIComponent(path.split('/')[2]));
 const items=products.filter(p=>p.brand===b),p=items.find(p=>p.id==='ac-e5e606ebd77c')||choose(items);
 const room=p.productType==='Настенные', name=e([b,p.series?.length<=30&&!p.model.toLowerCase().includes(p.series.toLowerCase())?p.series:'',p.model].filter(Boolean).join(' '));
 const url=productUrl(p)+'/', photo=productImage(p), stock=e(stockLabels[p.availability]||'Уточнить наличие');
 const metrics=highlights(p);
 const glyph=d=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
 const values=[0,2,3,4,1,5].filter(n=>!['Уточняется','Не применяется'].includes(metrics[n][1])).map(n=>[...metrics[n],icons[n]]);
 values.push(['Позиций бренда',items.length,glyph('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')],
 ['В наличии по прайсу',items.filter(x=>x.availability==='in_stock').length,glyph('M3 6h18v15H3ZM3 6l3-4h12l3 4M8 13l3 3 6-6')],
 ['Типов оборудования',new Set(items.map(x=>x.productType)).size,glyph('M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5')],
 ['Дата прайса',p.priceDate.split('-').reverse().join('.'),glyph('M3 5h18v16H3ZM3 10h18M8 2v6m8-6v6')]);
 const facts=values.slice(0,4).map(([label,value,icon])=>`<div>${icon}<span><b>${e(value)}</b>${e(label)}</span></div>`).join('');
 const title=index?'Бренды кондиционеров':'Кондиционеры '+e(b);
 const hero=`<section class="pd br-wrap" data-model="${e(p.id)}"><nav class="crumbs"><a href="/">Главная</a> / ${index?'Бренды':'<a href="/brands/">Бренды</a> / '+e(b)} <a class="br-jump" href="#${index?'brands':'catalog'}">${index?'Все бренды':'Все модели '+e(b)} ↓</a></nav>
 <div class="br-stage${room?'':' br-kit'}"><div id="br-media">
 ${room?'<img class="br-room" src="/brand-room.webp" alt="Пример размещения настенного кондиционера в интерьере">':''}
 <img class="br-photo" src="${e(photo)}" alt="${real(p)?name:'Условная иллюстрация'}">
 <small class="br-note">${room?'Пример размещения':real(p)?'Фото модели':'Условная иллюстрация'}</small>
 <div class="br-tabs">${room?`<button aria-pressed="true" data-view="room">В интерьере</button><button aria-pressed="false" data-view="kit">${real(p)?'Комплект':'Иллюстрация'}</button>`:''}
 <button id="br-open" aria-label="Увеличить изображение"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></div></div>
 <aside class="br-box"><div class="br-category">${room?'Настенная сплит-система':e(p.productType)}<button id="pd-like" aria-pressed="false">${heart}<span class="pd-sr">В избранное</span></button></div>
 <h2><a href="${url}">${name}</a></h2>
 <p class="br-stock ${e(p.availability)}">${stock}</p><strong>${formatMoney(p.price)}</strong><p>Без монтажа</p>
 ${canOrder(p)?`<button data-add="${e(p.id)}" class="pd-primary">В корзину</button><a class="br-link" href="${url}#installation">Рассчитать с монтажом</a>`:`<a class="pd-primary" href="${url}">Уточнить цену и наличие</a>`}</aside></div>
 <div class="br-facts">${facts}</div>
 <details class="br-spec"><summary>Все характеристики</summary>${specificationTable(p)}<a href="${url}">Открыть карточку товара →</a></details>
 <dialog id="br-view">${close}<img alt=""><p></p></dialog>${picker}</section>`;
 const grid=index?`<section class="br-wrap br-list" id="brands"><div><h1>${title}</h1><input type="search" placeholder="Найти бренд" aria-label="Найти бренд" id="br-filter"></div>
 <div class="br-logos">${brands.map(brand=>{
 const list=products.filter(x=>x.brand===brand),example=choose(list);
 return `<a href="/brands/${slug(brand)}/" data-name="${e(brand)}"><span><b>${e(brand)}</b>Позиций в каталоге · ${list.length}</span>${real(example)?'<img loading="lazy" src="'+e(productImage(example))+'" alt="">':''}</a>`;
 }).join('')}</div><p hidden id="br-none">Бренд не найден. Попробуйте другое название.</p></section>`:'';
 let out=html.replace('</head>','<link rel="stylesheet" href="/detail.css"><link rel="stylesheet" href="/brand.css"><script type="module" src="/detail.js"></script><script type="module" src="/brand.js"></script></head>')
 .replace(/<div class="topbar">[\s\S]*?<\/header>/,()=>head);
 if(index)return out.replace(/<main id="main">[\s\S]*?<\/main>/,()=>'<main id="main">'+hero+grid+'</main>');
 return out.replace(/<main id="main">[\s\S]*?<section class="section wrap" id="catalog">/,()=>'<main id="main">'+hero+'<section class="section wrap" id="catalog">')
 .replace(/<p class="brand-intro">.*?<\/p>/,'').replace(/<label class="field">Бренд<select id="brand">[\s\S]*?<\/select><\/label>/,()=>'<input type="hidden" id="brand" value="'+e(b)+'">')
 .replace(/<section class="section wrap" id="selection">[\s\S]*?<\/section>/,'');
}
