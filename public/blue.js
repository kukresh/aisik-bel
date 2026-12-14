import {products} from './store.js';
import {escapeHtml as e,productUrl,productImage,formatMoney} from './product-card.js';
const $=s=>document.querySelector(s), q=$('#sky-q'), field=$('#search');
function find(){
 const query=q.value.trim();
 $('#reset-filters').click();
 field.value=query;
 field.dispatchEvent(new Event('input',{bubbles:true}));
 $('#catalog').scrollIntoView();
}
$('#sky-find').onclick=find;
q.onkeydown=e=>{if(e.key==='Enter')find()};
field.addEventListener('input',()=>q.value=field.value);
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-room-area],[data-clear-area],#reset-filters');
 if(!button)return;
 if(!button.hasAttribute('data-clear-area'))q.value='';
 document.querySelectorAll('.sky-area button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.roomArea===button.dataset.roomArea)));
});
const key='aisik-favorites-v1', fav=$('#sky-fav'), picks=$('#sky-picks'), cards=[...picks.querySelectorAll('[data-like]')];
let saved=new Set(), only=false;
try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
function refresh(){
 let visible=0;
 picks.querySelectorAll('[data-extra]').forEach(x=>x.remove());
 if(only)for(const p of products.filter(p=>saved.has(p.id)&&!cards.some(b=>b.dataset.like===p.id))){
  const item=document.createElement('article');
  item.className='sky-item';item.dataset.extra='';
  item.innerHTML='<div><strong>'+e(p.brand)+'</strong><button aria-label="Убрать из избранного">×</button></div><a href="'+e(productUrl(p))+'"><img src="'+e(productImage(p))+'" alt=""><b>'+e(p.model)+'</b></a><small>'+formatMoney(p.price)+'</small>';
  item.querySelector('button').onclick=()=>{saved.delete(p.id);try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}refresh()};
  picks.querySelector('.sky-grid').append(item);visible++;
 }
 for(const btn of cards){
   const liked=saved.has(btn.dataset.like);
   btn.setAttribute('aria-pressed',String(liked));
   btn.closest('article').hidden=only&&!liked;
   if(liked)visible++;
 }
 fav.setAttribute('aria-pressed',String(only));
 fav.classList.toggle('has-items',saved.size>0);
 picks.querySelector('h2').textContent=only?'Избранное':'Популярные модели';
 $('#sky-empty').hidden=!only||visible>0;
 $('#sky-back').hidden=!only;
}
for(const btn of cards)btn.onclick=()=>{
 const id=btn.dataset.like;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
 refresh();
};
fav.onclick=$('#sky-back').onclick=()=>{only=!only;refresh();picks.scrollIntoView()};
refresh();

const brand=$('#brand');
const makes=[...document.querySelectorAll('[data-make]')];
function syncBrand(){
 for(const button of makes)button.setAttribute('aria-pressed',String(brand.value===button.dataset.make));
}
for(const button of makes)button.onclick=()=>{
 brand.value=button.dataset.make;
 brand.dispatchEvent(new Event('input',{bubbles:true}));
};
brand.addEventListener('input',syncBrand);
document.addEventListener('click',event=>{
 if(event.target.closest('[data-room-area],#reset-filters'))syncBrand();
});
syncBrand();
