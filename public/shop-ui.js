import {escapeHtml as e,productUrl,formatMoney} from './product-card.js';
import {shopCard,specs,modelName,minNoise} from './shop-card.js';

const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const root=$('[data-shop-catalog]');
const favoritesKey='aisik-favorites-v1', compareKey='aisik-compare-v1';
const selectors=['search','cl-filter-area','min-price','max-price','cl-filter-drive','cl-filter-noise','cl-filter-wifi','availability','brand','equipment-type','category','sort'];
const labels={search:'Поиск','cl-filter-area':'Площадь от','min-price':'Цена от','max-price':'Цена до','cl-filter-drive':'Компрессор','cl-filter-noise':'Шум','cl-filter-wifi':'Wi-Fi',availability:'Наличие',brand:'Бренд','equipment-type':'Тип',category:'Сегмент',sort:'Сортировка'};
const paramsFor={search:'q','cl-filter-area':'area','min-price':'min','max-price':'max','cl-filter-drive':'drive','cl-filter-noise':'noise','cl-filter-wifi':'wifi',availability:'stock',brand:'brand','equipment-type':'type',category:'tier',sort:'sort'};
const presets={inv:['cl-filter-drive','inv'],bed:['cl-filter-noise','22'],budget:['max-price','1200'],stock:['availability','in_stock'],popular:['sort','popular']};
const D=id=>document.getElementById(id);
const readList=key=>{try{const a=JSON.parse(localStorage.getItem(key)||'[]');return new Set(Array.isArray(a)?a.filter(x=>typeof x==='string'):[]);}catch{return new Set();}};
const save=(key,x)=>{try{localStorage.setItem(key,JSON.stringify([...x]));}catch{}};
let favorites=readList(favoritesKey), compare=new Set([...readList(compareKey)].slice(0,4));
let favoritesOnly=false, quote=null, presetBefore=null;
const historyOrder=[];
let api, filterDialog, lastFocus;

export const shopActive=!!root;
export const isShopHome=root?.dataset.home==='true';
export const isShopFavorites=()=>favoritesOnly;
export const includedFavorite=p=>favorites.has(p.id);
export const shopCardHtml=(p,cart)=>shopCard(p,{liked:favorites.has(p.id),compared:compare.has(p.id),inCart:cart.some(x=>x.id===p.id)});
export const shopBudgetFits=(p)=>!root||D('min-price').value===''||(p.price!=null&&p.price>=Number(D('min-price').value));
export const rankRecommended=(a,b)=>{
 const score=p=>(p.availability==='in_stock'?8:0)+(p.specs?.areaM2?2:0)+(p.photoPath?1:0);
 return score(b)-score(a)||(a.price??Infinity)-(b.price??Infinity);
};
function record(id){
 const i=historyOrder.indexOf(id);if(i>=0)historyOrder.splice(i,1);
 if(isSet(id))historyOrder.push(id);
}
function isSet(id){
 const field=D(id);
 return !!field?.value && !(id==='sort'&&field.value==='default');
}
function set(id,value,recordChange=true){
 const f=D(id);if(!f)return;
 f.value=String(value??'');
 if(id==='sort'&&!f.value)f.value='default';
 if(recordChange)record(id);
}
function chosen(){
 const ids=new Set(selectors.filter(isSet));
 return [...historyOrder.filter(x=>ids.delete(x)),...ids];
}
function queryURL(path){
 const q=new URLSearchParams();
 for(const k of selectors)if(isSet(k))q.set(paramsFor[k],D(k).value);
 if(favoritesOnly){q.set('saved','1');q.set('type','');}
 else if(!isShopHome&&!isSet('equipment-type'))q.set('type','');
 if(quote){q.set('roomArea',String(quote.area));q.set('sun',quote.sun?'1':'0');q.set('roomBudget',String(quote.budget));}
 return path+(q.size?'?'+q:'');
}
function pageURL(page){
 const base=new URL('store.js',import.meta.url);
 return queryURL(new URL(page===1?'catalog/':'catalog/page/'+page+'/',base).pathname);
}
export function initialShopFilters(products){
 if(!root)return;
 const q=new URL(location.href).searchParams;
 for(const k of selectors){
  const x=q.get(paramsFor[k]);
  if(x!==null && (!D(k)?.matches('input[type=number]')||/^\d{1,8}$/.test(x)))set(k,x);
  else if(isSet(k))record(k);
 }
 if(q.has('saved')){favoritesOnly=q.get('saved')==='1';if(favoritesOnly&&!q.has('type'))set('equipment-type','');}
 const originalArea=Number(q.get('roomArea'));
 if(originalArea>0&&originalArea<=200)quote={area:originalArea,sun:q.get('sun')==='1',budget:Number(q.get('roomBudget'))||0};
 const ids=new Set(products.map(p=>p.id));
 compare=new Set([...compare].filter(id=>ids.has(id)));
 save(compareKey,compare);
}
function updateControls(){
 const ids=chosen();
 D('shop-active').innerHTML=ids.map(k=>{
  const field=D(k), value=field.tagName==='SELECT'?field.selectedOptions[0]?.textContent:field.value;
  const suffix=k==='cl-filter-area'?' м²':/price/.test(k)?' BYN':'';
  const name=labels[k]+': '+(value??'')+suffix;
  return `<button type="button" class="shop-chip" data-shop-remove="${k}" aria-label="Убрать фильтр: ${e(name)}">${e(name)} <span aria-hidden="true">×</span></button>`;
 }).join('')+(favoritesOnly?'<button type="button" class="shop-chip" data-shop-favs>Избранное <span aria-hidden="true">×</span></button>':'')+
 (ids.length||favoritesOnly?'<button type="button" class="shop-reset-link" data-shop-reset>Сбросить всё</button>':'');
 D('shop-filter-count').textContent=ids.length?String(ids.length):'';
 all('[data-shop-preset]').forEach(b=>{const [id,value]=presets[b.dataset.shopPreset];b.setAttribute('aria-pressed',String(D(id).value===value));});
 all('[data-shop-favs]').forEach(b=>b.setAttribute('aria-pressed',String(favoritesOnly)));
 if(D('shop-full'))D('shop-full').href=pageURL(1);
 const undo=$('[data-shop-undo]');if(undo)undo.disabled=!ids.length&&!favoritesOnly;
}
export function drawShop({shown,pool,currentPage,pages,start,pageSize,budgetAlternative,max}){
 if(!root)return;
 D('empty-products').hidden=shown.length>0;
 const next=D('shop-quote-next'), alternative=D('shop-budget-alternative');
 next.hidden=!quote||!shown.length;
 if(quote)D('shop-quote-context').textContent=[quote.area+' м²',quote.sun?'солнечная сторона':'несолнечная сторона',quote.budget>0?'бюджет на технику '+formatMoney(quote.budget):''].filter(Boolean).join(' · ');
 alternative.hidden=!budgetAlternative;
 alternative.innerHTML=budgetAlternative?`<h4>Ближайшая модель по вашим параметрам</h4><p><a href="${e(productUrl(budgetAlternative))}">${e(modelName(budgetAlternative))}</a> · <strong>${formatMoney(budgetAlternative.price)}</strong> за оборудование. Это на <strong>${formatMoney(Math.round((budgetAlternative.price-max)*100)/100)}</strong> выше бюджета. Наличие по прайсу.</p><button type="button" class="shop-button" data-shop-raise-budget="${budgetAlternative.price}">Показать варианты до ${formatMoney(budgetAlternative.price)}</button>`:'';

 D('catalog-status').textContent=shown.length?(isShopHome?'Показано '+Math.min(pageSize,shown.length)+' из '+shown.length:'Модели '+(start+1)+'–'+Math.min(start+pageSize,shown.length)+' из '+shown.length):'Найдено моделей: 0';
 if(D('shop-total'))D('shop-total').textContent=String(D('equipment-type').value?pool.filter(p=>p.productType===D('equipment-type').value).length:pool.length);
 const link=(i,label)=>`<a href="${e(pageURL(i))}" class="shop-button" data-catalog-page="${i}">${label}</a>`;
 D('catalog-pagination').innerHTML=!isShopHome&&pages>1&&shown.length?
   (currentPage>1?link(currentPage-1,'← Назад'):'')+`<span>Страница ${currentPage} из ${pages}</span>`+(currentPage<pages?link(currentPage+1,'Далее →'):''):'';
 updateControls(); syncSelections();
}
function syncSelections(){
 if(!root)return;
 D('shop-fav-count').textContent=favorites.size;
 D('shop-compare-count').textContent=compare.size;
 for(const btn of all('.shop-card [data-like]'))btn.setAttribute('aria-pressed',String(favorites.has(btn.dataset.like)));
 for(const btn of all('.shop-card [data-shop-compare]'))btn.setAttribute('aria-pressed',String(compare.has(btn.dataset.shopCompare)));
 const ps=api?.products().filter(p=>compare.has(p.id))||[];
 const bar=D('shop-compare-bar');
 bar.hidden=ps.length<2;
 document.body.classList.toggle('shop-has-compare',!bar.hidden);
 D('shop-compare-models').innerHTML=ps.map(p=>`<button class="shop-chip" type="button" data-shop-compare="${e(p.id)}" aria-label="Убрать из сравнения: ${e(modelName(p))}">${e(p.model)} ×</button>`).join('');
 if(D('shop-compare-dialog').open)paintComparison();
}
function paintComparison(){
 const dest=D('shop-compare-content'), ps=[...compare].map(id=>api.products().find(p=>p.id===id)).filter(Boolean);
 if(ps.length<2){dest.innerHTML='<p>Добавьте хотя бы две модели через ⇄ на карточках.</p>';return;}
 const descriptors=[['Площадь',p=>specs(p).area],['Шум внутри',p=>specs(p).noise],['Охлаждение',p=>specs(p).cooling],['Обогрев',p=>specs(p).heating],['Компрессор',p=>specs(p).drive],['Wi-Fi',p=>specs(p).wifi],['Цена оборудования',p=>formatMoney(p.price??null)]];
 dest.innerHTML=`<div class="shop-table-scroll" tabindex="0" aria-label="Прокручиваемая таблица сравнения"><table><caption class="shop-sr">Характеристики выбранных моделей</caption><thead><tr><th scope="col">Характеристика</th>${ps.map(p=>`<th scope="col"><a href="${e(productUrl(p))}">${e(modelName(p))}</a></th>`).join('')}</tr></thead><tbody>${descriptors.map(([name,get])=>{
  const values=ps.map(get), varied=new Set(values.filter(Boolean)).size>1;
  return `<tr${varied?' class="shop-compare-diff"':''}><th scope="row">${e(name)}</th>${values.map(v=>`<td>${e(v||'—')}</td>`).join('')}</tr>`;
 }).join('')}</tbody></table></div><button class="shop-button" type="button" data-shop-clear-compare>Очистить сравнение</button>`;
}
function reset(){
 quote=null;presetBefore=null;
 selectors.forEach(k=>set(k,k==='sort'?'default':'',false));
 historyOrder.length=0;favoritesOnly=false;
}
function remove(id){
 if(id==='cl-filter-area')quote=null;
 set(id,id==='sort'?'default':'');
}
export function shopLead(target){
 const q=new URLSearchParams();
 if(target.dataset.shopModel)q.set('model',target.dataset.shopModel);
 if(quote){
  q.set('room','apartment');q.set('area',String(quote.area));q.set('sun',quote.sun?'2':'1');
  if(quote.budget>0)q.set('budget',String(quote.budget));
 }
 return q.size?'?'+q:'';
}
export function shopLeadContext(target){
 const context=[target.dataset.lead,target.dataset.shopModel].filter(Boolean);
 if(quote)context.push(quote.area+' м²',quote.sun?'солнечная сторона':'несолнечная сторона',quote.budget>0?'бюджет '+quote.budget+' BYN':'');
 return context.filter(Boolean).join(' · ');
}
export function refreshShopCart(cart){
 if(!root)return;
 for(const card of all('.shop-card')){
  const b=card.querySelector('button[data-add],button[data-open-cart]');
  if(!b)continue;
  const picked=cart.some(x=>x.id===card.id);
  b.textContent=picked?'В корзине ✓':'В корзину';
  if(picked){b.removeAttribute('data-add');b.setAttribute('data-open-cart','');}
  else {b.removeAttribute('data-open-cart');b.dataset.add=card.id;}
 }
}
export function connectShop(next){
 if(!root)return;
 api=next;
 const contact=$('.sticky-contact');
 if(contact){
  const sizeContact=()=>document.body.style.setProperty('--shop-contact-height',Math.ceil(contact.getBoundingClientRect().height)+'px');
  sizeContact();new ResizeObserver(sizeContact).observe(contact);
 }
 const filter=D('shop-filters'), finish=D('shop-filter-done'), toggle=D('shop-filter-toggle');
 filterDialog=document.createElement('dialog');
 filterDialog.className='shop-filter-dialog'; filterDialog.setAttribute('aria-labelledby','shop-filter-title');
 filter.after(filterDialog);
 const anchor=document.createComment('filter location'); filter.before(anchor);
 const mobile=matchMedia('(max-width: 850px)');
 const place=()=>{if(mobile.matches)filterDialog.append(filter);else {if(filterDialog.open)filterDialog.close();anchor.after(filter);}};
 place(); mobile.addEventListener('change',place);
 toggle.onclick=()=>{lastFocus=toggle;filterDialog.showModal();toggle.setAttribute('aria-expanded','true');};
 const close=()=>{if(filterDialog.open)filterDialog.close();toggle.setAttribute('aria-expanded','false');};
 D('shop-filter-x').onclick=finish.onclick=close;
 filterDialog.addEventListener('close',()=>{toggle.setAttribute('aria-expanded','false');if(mobile.matches)lastFocus?.focus();});
 document.addEventListener('input',ev=>{
  if(!selectors.includes(ev.target.id))return;
  if(ev.target.id==='cl-filter-area')quote=null;
  record(ev.target.id);api.render();
 });
 let view='grid';try{view=localStorage.getItem('aisik-layout')==='list'?'list':'grid';}catch{}
 const layout=(v)=>{D('products').classList.toggle('shop-list',v==='list'); all('[data-shop-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shopLayout===v)));};
 layout(view);
 document.addEventListener('shop:filter',ev=>{
  const d=ev.detail||{};
  const area=Number(d.area), budget=Number(d.budget)||0;
  if(!Number.isFinite(area)||area<=0)return;
  reset();quote={area,sun:!!d.sun,budget};
  set('cl-filter-area',Math.ceil(area*(d.sun?1.12:1)));set('max-price',budget>0?budget:'');
  set('cl-filter-drive',['inv','off'].includes(d.drive)?d.drive:'');set('cl-filter-noise',d.noise||'');
  set('sort','popular');api.render();
 });
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.matches('[data-like]')&&b.closest('.shop-card')){
   const id=b.dataset.like;
   const liked=!favorites.has(id);if(liked)favorites.add(id);else favorites.delete(id);
   save(favoritesKey,favorites);api.toast(liked?'Добавлено в избранное':'Убрано из избранного');
   if(favoritesOnly&&!liked){api.render();$('[data-shop-favs]')?.focus();}else syncSelections();
  }
  if(b.hasAttribute('data-shop-favs')){
   favoritesOnly=!favoritesOnly;
   if(favoritesOnly){reset(); favoritesOnly=true;set('equipment-type','',false);}
   else reset();
   api.render();root.scrollIntoView({block:'start'});return;
  }
  if(b.dataset.shopCompare){
   const id=b.dataset.shopCompare;
   if(compare.has(id))compare.delete(id);
   else if(compare.size>=4){api.toast('В сравнении может быть до четырёх моделей');return;}
   else {compare.add(id);api.toast('Добавлено к сравнению');}
   save(compareKey,compare);syncSelections();
   if(!document.contains(b)){const nextBtn=$('#shop-compare-models button')||D(id)?.querySelector('[data-shop-compare]');nextBtn?.focus();}
  }
  if(b.hasAttribute('data-shop-open-compare')){paintComparison();D('shop-compare-dialog').showModal();}
  if(b.hasAttribute('data-shop-clear-compare')){compare.clear();save(compareKey,compare);D('shop-compare-dialog').close();syncSelections();$('.shop-head-actions [data-shop-open-compare]')?.focus();}
  if(b.dataset.shopLayout){layout(b.dataset.shopLayout);try{localStorage.setItem('aisik-layout',b.dataset.shopLayout);}catch{}}
  if(b.hasAttribute('data-shop-reset')||b.id==='reset-filters'){reset();api.render();(b.id==='reset-filters'?b:D('search')).focus();}
  if(b.dataset.shopRemove){remove(b.dataset.shopRemove);api.render();($('[data-shop-remove]')||D('search')).focus();}
  if(b.hasAttribute('data-shop-undo')){
   const id=chosen().filter(k=>k!=='sort').at(-1);if(id)remove(id);else favoritesOnly=false;api.render();D('search').focus();
  }
  if(b.dataset.shopPreset){
   const [k,v]=presets[b.dataset.shopPreset];
   if(D(k).value===v){set(k,presetBefore?.id===k?presetBefore.value:'');presetBefore=null;}
   else {presetBefore={id:k,value:D(k).value};set(k,v);}
   api.render();
  }

  if(b.dataset.shopRaiseBudget){
   const max=Number(b.dataset.shopRaiseBudget);if(!Number.isFinite(max)||max<=0)return;
   set('max-price',max);if(quote)quote={...quote,budget:max};api.render();
   D('catalog-status').setAttribute('tabindex','-1');D('catalog-status').focus({preventScroll:true});return;
  }
  if(b.dataset.shopAnalog){
   const p=api.products().find(x=>x.id===b.dataset.shopAnalog);if(!p)return;
   reset();set('availability','in_stock');if(!isShopHome)set('equipment-type',p.productType);
   const m=Number(p.specs?.areaM2);if(m>0)set('cl-filter-area',m);
   set('sort','popular');api.render();root.scrollIntoView({block:'start'});D('search').focus({preventScroll:true});
   api.toast('Показаны доступные аналоги');
  }
 });
 window.addEventListener('pageshow',ev=>{if(ev.persisted){favorites=readList(favoritesKey);compare=new Set([...readList(compareKey)].slice(0,4));if(favoritesOnly)api.render();else syncSelections();}});
}
