import {connectShop,initialShopFilters,shopActive,isShopHome,shopBudgetFits,isShopFavorites,includedFavorite,rankRecommended,shopCardHtml,drawShop,shopLeadContext,refreshShopCart} from './shop-ui.js';
import {specificationTable} from './product-specs.js';
import {normalizeCart, changeQuantity, totalCents, MAX_QUANTITY} from './cart.js';
import {homeCard,productCard, productImage, stockLabels, canOrder, formatMoney} from './product-card.js';
const $ = (s, root=document) => root.querySelector(s);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = formatMoney;
let products = [], cart = [], toastTimer;
let currentPage=Number(location.pathname.match(/\/(?:catalog|brands\/[^/]+)\/page\/(\d+)/)?.[1]||1);
const pageSize=isShopHome?6:24;
let selectedRoomArea=0;
const homeWallOnly=document.querySelector('meta[name="catalog-scope"]')?.content==='home-wall-splits';
const catalogPool=()=>homeWallOnly&&!isShopFavorites()?products.filter(p=>p.productType==='Настенные'):products;
const climateFilterIds=['#cl-filter-area','#cl-filter-drive','#cl-filter-wifi','#cl-filter-noise'];
function readClimateFilters() {
  return climateFilterIds.map(id=>$(id)?.value||'');
}
function passesClimateFilters(p,[area,drive,wifi,noise]) {
  const s=p.specs||{};
  const inside=s.noiseDb??s.indoorNoiseDb;
  const noiseValues=String(inside??'').match(/\d+(?:[.,]\d+)?/g)?.map(v=>Number(v.replace(',','.')))??[];
  return (!area||Number(s.areaM2)>=Number(area)) &&
    (!drive||s.inverter===(drive==='inv')) &&
    (!wifi||(wifi==='built'?(s.wifi===true||s.wifi==='Встроен'):s.wifi==='Опция')) &&
    (!noise||(noiseValues.length>0&&Math.min(...noiseValues)<=Number(noise)));
}
const keys = new WeakMap();
let protection=null,protectionPromise=null;
async function prepareProtection(){
  if(protection&&protection.expiresAt>Date.now()+5000)return protection;
  if(!protectionPromise)protectionPromise=fetch('/api/form-token',{cache:'no-store',credentials:'same-origin'}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||'Не удалось подготовить форму. Попробуйте позже.');protection={...data,readyAt:Date.now()+data.readyAfterMs};return protection;}).finally(()=>protectionPromise=null);
  return protectionPromise;
}
void prepareProtection().catch(()=>{});
function toast(message) {const el=$('#toast');el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);}
function persist(render=true) {try{localStorage.setItem('aisik-cart-v1',JSON.stringify(cart));}catch{toast('Корзина работает до закрытия страницы: браузер запретил сохранение.');}if(render)renderCart();}
function openDialog(id) {const dialog=$(id);if(!dialog.open)dialog.showModal();}
function add(id) {
  if(!products.length){toast('Каталог ещё загружается. Попробуйте снова.');return;}
  const item=cart.find(item=>item.id===id);
  const product=products.find(p=>p.id===id);
  if(!product||!canOrder(product)){toast('Цена или поставка этой модели уточняется через подбор.');return;}
  if(!item&&cart.length>=12){toast('В одном заказе до 12 разных моделей. Отправьте текущий заказ, чтобы продолжить.');return;}
  if(item?.quantity===MAX_QUANTITY){toast('До 20 единиц одной модели в заказе.');return;}
  cart=changeQuantity(cart,id,(item?.quantity||0)+1,products);
  const mount=document.querySelector('.pd-order input[name="mount"]:checked');
  if(mount)cart.find(x=>x.id===id).installation=mount.value==='yes';
  persist();toast('Добавлено в корзину');
}
function updateOrderRecap() {
  const form=$('#checkout-form')||$('#cart-dialog .cart-checkout');
  if(!form)return;
  let box=$('.order-recap',form);
  if(!box){box=document.createElement('aside');box.className='order-recap';box.setAttribute('aria-label','Состав запроса на заказ');form.prepend(box);}
  box.hidden=!cart.length;
  if(!cart.length){box.replaceChildren();return;}
  const lines=cart.map(item=>{
    const p=products.find(p=>p.id===item.id);
    if(!p)return '';
    return `<li><div><strong>${esc(p.brand)} ${esc(p.model)}</strong><span>${item.quantity} шт. · ${item.installation?'Нужен расчёт монтажа':'Без запроса на монтаж'}</span></div><b>${money(Math.round(p.price*100)*item.quantity/100)}</b></li>`;
  }).join('');
  box.innerHTML=`<h3>Состав запроса</h3><ul>${lines}</ul><div class="order-recap-total"><span>Итого за оборудование</span><strong>${money(totalCents(cart,products)/100)}</strong></div><p>Монтаж и доставка не входят в эту сумму. Менеджер подтвердит наличие и итоговую стоимость.</p>`;
}
function renderCart() {
  updateOrderRecap();
  refreshShopCart(cart);
  $('#cart-count').textContent=cart.reduce((n,item)=>n+item.quantity,0);
  $('#cart-total').textContent=money(totalCents(cart,products)/100);
  $('#cart-summary').hidden=!cart.length;
  if(!cart.length){$('#cart-items').innerHTML='<div class="empty"><h3>Здесь будет ваш комфорт</h3><p>Добавьте кондиционер из каталога.</p><button class="btn" data-close>Продолжить выбор</button></div>';return;}
  $('#cart-items').innerHTML=cart.map(item=>{const p=products.find(p=>p.id===item.id);return `<article class="cart-item"><img src="${productImage(p)}" width="75" height="50" alt="Иллюстрация оборудования"><div><h3>${esc(p.brand)} ${esc(p.model)}</h3><p>${money(p.price*item.quantity)}</p>${(item.installation||/^(Настенные|Кассетные|Канальные|Напольно-потолочные|Колонные|Полупромышленные)$/.test(p.productType))?`<label class="cart-mount"><input type="checkbox" data-cart-mount="${esc(p.id)}" ${item.installation?'checked':''}> Нужен монтаж</label>`:''}<div class="qty-row"><button data-qty="${p.id}" data-delta="-1" aria-label="Уменьшить количество ${esc(p.model)}">−</button><span aria-label="Количество">${item.quantity}</span><button data-qty="${p.id}" data-delta="1" ${item.quantity>=MAX_QUANTITY?'disabled':''} aria-label="Увеличить количество ${esc(p.model)}">+</button><button class="remove" data-remove="${p.id}" aria-label="Удалить ${esc(p.model)}">Удалить</button></div></div></article>`;}).join('');
}
function renderProducts() {
  if(!$('#products'))return;
  const search=$('#search').value.trim().toLocaleLowerCase('ru');
  const brand=$('#brand').value, category=$('#category').value, raw=$('#max-price').value;
  const max=raw===''?Infinity:Math.max(0,Number(raw));
  const equipment=$('#equipment-type').value, availability=$('#availability').value;
  const pool=catalogPool();
  const climate=readClimateFilters();
  const matches=(p,ignoreCeiling=false)=>(!isShopFavorites()||includedFavorite(p))&&shopBudgetFits(p)&&passesClimateFilters(p,climate)&&(!selectedRoomArea||(Number(p.specs?.areaM2)>=selectedRoomArea&&Number(p.specs?.areaM2)<=selectedRoomArea*1.5))&&(!brand||p.brand===brand)&&(!category||p.category===category)&&(!equipment||p.productType===equipment)&&(!availability||p.availability===availability)&&(ignoreCeiling||raw===''||p.price!==null&&p.price<=max)&&search.split(/\s+/).every(term=>`${p.brand} ${p.model} ${p.series} ${p.productType}`.toLocaleLowerCase('ru').includes(term));
  const shown=pool.filter(p=>matches(p));
  const budgetAlternative=shopActive&&shown.length===0&&raw!==''?pool.filter(p=>p.availability==='in_stock'&&Number.isFinite(p.price)&&p.price>max&&matches(p,true))
    .sort((a,b)=>a.price-b.price)[0]:undefined;

  const areaLabel=$('#area-selection');if(areaLabel){areaLabel.hidden=!selectedRoomArea;areaLabel.innerHTML=selectedRoomArea?`<span>Подбор для ${selectedRoomArea} м² · ориентир по площади</span><button type="button" class="btn outline" data-clear-area>Сбросить</button>`:'';}
  const sort=$('#sort').value;
  if(sort==='popular')shown.sort(rankRecommended);
  if(sort==='asc')shown.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
  if(sort==='desc')shown.sort((a,b)=>(b.price??-Infinity)-(a.price??-Infinity));
  if(sort==='brand')shown.sort((a,b)=>(a.brand+' '+a.model).localeCompare(b.brand+' '+b.model,'ru'));
  const pages=Math.max(1,Math.ceil(shown.length/pageSize));currentPage=Math.max(1,Math.min(currentPage,pages));
  const start=(currentPage-1)*pageSize;
  $('#products').innerHTML=shown.slice(start,start+pageSize).map(shopActive?p=>shopCardHtml(p,cart):document.querySelector('#sky-picks')?p=>homeCard(p,true):productCard).join('');
  if(shopActive){drawShop({shown,pool,currentPage,pages,start,pageSize,budgetAlternative,max});return;}
  $('#empty-products').hidden=shown.length>0;
  $('#catalog-status').textContent=shown.length?`Модели ${start+1}–${Math.min(start+pageSize,shown.length)} из ${shown.length}. Всего в каталоге: ${pool.length}`:`Найдено моделей: 0 из ${pool.length}`;
  const activeBrand=document.querySelector('meta[name="catalog-brand"]')?.content;
  const prefix=homeWallOnly?'':activeBrand&&$('#brand').value===activeBrand?'/brands/'+activeBrand.toLowerCase().replace(/[^a-zа-яё0-9]+/gi,'-').replace(/^-|-$/g,''):'/catalog';
  const pageLink=(page,label)=>`<a class="btn outline" data-catalog-page="${page}" href="${homeWallOnly?'#catalog':page===1?prefix:prefix+'/page/'+page}">${label}</a>`;
  $('#catalog-pagination').innerHTML=shown.length?(currentPage>1?pageLink(currentPage-1,'Предыдущая'):'')+`<span>Страница ${currentPage} из ${pages}</span>`+(currentPage<pages?pageLink(currentPage+1,'Следующая'):''):'';
}
function quick(id) {
  const p=products.find(p=>p.id===id);if(!p)return;
  const hasPhoto=typeof p.photoPath==='string' && p.photoPath.startsWith('/model-photos/');
  $('#quick-content').innerHTML=`<p class="eyebrow">${esc(p.brand)} · ${esc(p.productType)}</p><h2 id="quick-title">${esc(p.model)}</h2><div class="quick-image"><img src="${productImage(p)}" width="620" height="300" alt="${hasPhoto?esc(p.brand+' '+p.model):'Условная иллюстрация оборудования'}"></div><p class="quick-description">${esc(p.description.replaceAll('Монтаж рассчитывается отдельно.','Стоимость монтажа уточняйте у менеджера.'))}</p><p class="small">${stockLabels[p.availability]}. Дата исходного прайса: ${esc(p.priceDate.split('-').reverse().join('.'))}. Наличие и характеристики подтвердим при подборе.${hasPhoto?'':' Изображение условное.'}</p>${specificationTable(p)}<div class="quick-price">${money(p.price)}</div>${canOrder(p)?`<button class="btn" data-add="${p.id}">В корзину</button>`:''} <button class="btn outline" data-lead="${esc('Подбор модели '+p.brand+' '+p.model)}">${p.price===null?'Уточнить цену':'Помогите с выбором'}</button>`;
  openDialog('#quick-dialog');
}
async function submitForm(form, order=false) {
  const status=$('.form-status',form), button=$('button[type="submit"]',form);
  if(!form.reportValidity())return;
  const fd=new FormData(form), phone=String(fd.get('phone')||'').trim();
  if(!/^[+\d\s()\-]+$/.test(phone)||phone.replace(/\D/g,'').length<9||phone.replace(/\D/g,'').length>15){status.textContent='Укажите номер телефона с кодом страны.';status.className='form-status error';return;}
  if(order&&!cart.length){status.textContent='Сначала добавьте модель в корзину.';return;}
  const payload=Object.fromEntries(fd);payload.consent=fd.get('consent')==='on';payload.page=location.pathname;
  if(order){payload.items=cart.map(item=>({...item}));payload.expectedTotalCents=totalCents(cart,products);}
  const fingerprint=JSON.stringify(payload), previous=keys.get(form);
  const requestKey=previous?.fingerprint===fingerprint?previous.key:crypto.randomUUID();keys.set(form,{fingerprint,key:requestKey});payload.requestKey=requestKey;
  status.textContent='Сохраняем запрос…';status.className='form-status';button.disabled=true;
  try {
    const challenge=await prepareProtection();
    const pause=Math.max(0,challenge.readyAt-Date.now());if(pause)await new Promise(resolve=>setTimeout(resolve,pause));
    payload.formToken=challenge.token;
    const response=await fetch(order?'/api/orders':'/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(22000)});
    const result=await response.json();
    if(!response.ok){
      protection=null;
      if(response.status===409){try{const latest=await fetch('/store-products.json',{cache:'no-store'});if(latest.ok){products=(await latest.json()).products;cart=normalizeCart(cart,products);persist();renderProducts();}}catch{}}
      throw new Error(result.error||'Не удалось отправить запрос. Попробуйте ещё раз.');
    }
    form.reset();keys.delete(form);
    protection=null;void prepareProtection().catch(()=>{});
    if(order){
      for(const ordered of payload.items){const current=cart.find(item=>item.id===ordered.id);if(current)cart=changeQuantity(cart,current.id,Math.max(0,current.quantity-ordered.quantity),products);}
      persist();
      const confirmation=`Заказ № ${esc(result.id.slice(0,8).toUpperCase())} сохранён. Свяжемся по указанному телефону для подтверждения наличия и условий покупки.`;
      if(!cart.length)$('#cart-items').innerHTML=`<div class="empty"><h3>Заказ сохранён</h3><p>${confirmation}</p><button class="btn" data-close>Продолжить просмотр</button></div>`;
      else{status.textContent=confirmation;status.className='form-status success';}
    }
    else {status.textContent=`Запрос № ${result.id.slice(0,8).toUpperCase()} сохранён. Свяжемся с вами по указанному телефону.`;status.className='form-status success';}
  }catch(error){status.textContent=error.name==='TimeoutError'?'Ответ не получен. Повторите отправку: повторный запрос с теми же данными не создаст дубль.':error.message||'Проверьте соединение и повторите отправку.';status.className='form-status error';}
  finally{button.disabled=false;}
}
document.addEventListener('click',event=>{
  const target=event.target.closest('button,a');if(!target)return;
  if(target.hasAttribute('data-catalog-page')){event.preventDefault();currentPage=Number(target.dataset.catalogPage);renderProducts();$('#catalog').scrollIntoView({block:'start'});}
  if(target.hasAttribute('data-room-area')){for(const id of climateFilterIds){const field=$(id);if(field)field.value='';}selectedRoomArea=Number(target.dataset.roomArea);currentPage=1;for(const id of ['#search','#brand','#category','#max-price','#availability'])$(id).value='';renderProducts();$('#catalog').scrollIntoView({block:'start'});}
  if(target.hasAttribute('data-clear-area')){selectedRoomArea=0;currentPage=1;renderProducts();}
  if(target.hasAttribute('data-add')){add(target.dataset.add);return;}
  if(target.hasAttribute('data-quick'))quick(target.dataset.quick);
  if(target.hasAttribute('data-open-cart')){renderCart();openDialog('#cart-dialog');}
  if(target.hasAttribute('data-close'))target.closest('dialog')?.close();
  if(target.hasAttribute('data-remove')){cart=changeQuantity(cart,target.dataset.remove,0,products);persist();}
  if(target.hasAttribute('data-qty')){const item=cart.find(item=>item.id===target.dataset.qty);if(item){cart=changeQuantity(cart,item.id,item.quantity+Number(target.dataset.delta),products);persist();}}
  if(target.hasAttribute('data-lead')){
    $('#quick-dialog').close();$('#lead-dialog input[name="context"]').value=shopActive?shopLeadContext(target):target.dataset.lead;
    openDialog('#lead-dialog');
  }
  if(target.id==='menu-toggle'){const expanded=target.getAttribute('aria-expanded')==='true';target.setAttribute('aria-expanded',String(!expanded));$('#nav').classList.toggle('is-open',!expanded);}
  if(target.closest('#nav')&&target.tagName==='A'){$('#nav').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false');}
  if(!shopActive&&target.id==='reset-filters'){selectedRoomArea=0;for(const id of ['#search','#brand','#category','#max-price','#equipment-type','#availability',...climateFilterIds]){const field=$(id);if(field)field.value='';}$('#sort').value='default';currentPage=1;renderProducts();}
});
document.addEventListener('change',event=>{
 const input=event.target;
 if(!input.matches?.('[data-cart-mount]'))return;
 const item=cart.find(x=>x.id===input.dataset.cartMount);
 if(!item)return;
 if(input.checked)item.installation=true;else delete item.installation;
 persist(false);
 updateOrderRecap();
});
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}}));
document.querySelectorAll('[data-lead-form]').forEach(form=>form.addEventListener('submit',event=>{event.preventDefault();submitForm(form);}));
$('#checkout-form').addEventListener('submit',event=>{event.preventDefault();submitForm(event.currentTarget,true);});
if(!shopActive)for(const id of ['#search','#brand','#category','#max-price','#sort','#equipment-type','#availability',...climateFilterIds])$(id)?.addEventListener('input',()=>{currentPage=1;renderProducts();});
connectShop({products:()=>products,render:()=>{currentPage=1;renderProducts();},toast});
try {
  const response=await fetch('/store-products.json');if(!response.ok)throw Error();
  products=(await response.json()).products;
  initialShopFilters(products);
  try{cart=normalizeCart(JSON.parse(localStorage.getItem('aisik-cart-v1')||'[]'),products);}catch{cart=[];}
  const initialBrand=document.querySelector('meta[name="catalog-brand"]')?.content;if(initialBrand&&$('#brand'))$('#brand').value=initialBrand;
  const hash=location.hash.slice(1),hashIndex=catalogPool().findIndex(p=>p.id===hash);if(hashIndex>=0)currentPage=Math.floor(hashIndex/pageSize)+1;
  let incomingCart=false;
  if(location.hash.startsWith('#cart=')){
    try{const encoded=location.hash.slice(6);if(encoded.length<12000){const incoming=normalizeCart(JSON.parse(decodeURIComponent(encoded)),products);if(incoming.length){cart=incoming;incomingCart=true;localStorage.setItem('aisik-cart-v1',JSON.stringify(cart));}}}catch{}
    history.replaceState(null,'',location.pathname+location.search);
  }
  renderCart();renderProducts();
  if(incomingCart)openDialog('#cart-dialog');
  if(hashIndex>=0)document.getElementById(hash)?.scrollIntoView({block:'center'});
}catch{
  toast('Не удалось загрузить каталог. Обновите страницу.');
  document.querySelectorAll('[data-add],[data-quick],#checkout-form button').forEach(button=>button.disabled=true);
}

export {products};
