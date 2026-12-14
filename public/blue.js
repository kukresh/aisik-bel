import {products} from './store.js';
import {homeCard} from './product-card.js';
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
  picks.querySelector('.sky-grid').insertAdjacentHTML('beforeend',homeCard(p));
  picks.querySelector('.sky-grid').lastElementChild.dataset.extra='';
  visible++;
 }
 for(const btn of cards){
   const liked=saved.has(btn.dataset.like);
   btn.setAttribute('aria-pressed',String(liked));
   btn.closest('article').hidden=only&&!liked;
   if(liked)visible++;
 }
 syncHearts();
 fav.setAttribute('aria-pressed',String(only));
 fav.classList.toggle('has-items',saved.size>0);
 picks.querySelector('h2').textContent=only?'Избранное':'Популярные модели';
 $('#sky-empty').hidden=!only||visible>0;
 $('#sky-back').hidden=!only;
}
function syncHearts(){
 document.querySelectorAll('.unit-card [data-like]').forEach(btn=>btn.setAttribute('aria-pressed',String(saved.has(btn.dataset.like))));
}
new MutationObserver(syncHearts).observe($('#products'),{childList:true});
document.addEventListener('click',event=>{
 const btn=event.target.closest('.unit-card [data-like]');
 if(!btn)return;
 const id=btn.dataset.like;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
 refresh();
});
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

const quiz=$('#cl-quiz');
const steps=[...quiz.querySelectorAll('[data-cl-step]')];
const results=$('#cl-results'), size=$('#cl-size'), budget=$('#cl-budget');
let stage=0, tier=1, starterArea=20;
function select(button,attribute){
 document.querySelectorAll('['+attribute+']').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
}
for(const button of document.querySelectorAll('[data-cl-area]'))button.onclick=()=>{starterArea=Number(button.dataset.clArea);select(button,'data-cl-area');};
for(const button of document.querySelectorAll('[data-cl-tier]'))button.onclick=()=>{tier=Number(button.dataset.clTier);select(button,'data-cl-tier');};
function showStep(n,focus=true){
 stage=n;
 results.hidden=true;
 steps.forEach((el,i)=>el.hidden=i!==n);
 $('#cl-progress').textContent='Шаг '+(n+1)+' из 4';
 $('#cl-meter').value=n+1;
 $('#cl-prev').disabled=n===0;
 $('#cl-next').textContent=n===3?'Показать варианты':'Дальше';
 if(focus)steps[n].querySelector('input:checked, input').focus({preventScroll:true});
}
$('#cl-start').onclick=()=>{
 quiz.hidden=false;
 size.value=starterArea;
 showStep(0,false);
 $('#cl-quiz-title').focus({preventScroll:true});
 quiz.scrollIntoView({block:'start'});
};
$('#cl-prev').onclick=()=>showStep(Math.max(0,stage-1));
$('#cl-next').onclick=()=>{
 if(stage===1&&!size.reportValidity()||stage===3&&!budget.reportValidity())return;
 if(stage<3){showStep(stage+1);return;}
 const area=Number(size.value), limit=Number(budget.value)||Infinity;
 const room=quiz.querySelector('[name="cl-room"]:checked').value;
 const sun=Number(quiz.querySelector('[name="cl-sun"]:checked').value);
 const need=Math.ceil(area*(sun===2?1.12:1)*(room==='Офис'?1.08:1));
 const choices=products.filter(p=>p.productType==='Настенные'&&p.availability==='in_stock'&&p.photoPath&&Number.isFinite(p.price)&&p.price>0&&p.price<=limit&&Number(p.specs?.areaM2)>=need&&Number(p.specs?.areaM2)<=need*1.45).sort((a,b)=>a.price-b.price);
 const middle=choices[Math.floor(choices.length*.43)], top=choices[Math.floor(choices.length*.8)];
 const seen=new Set();
 const indexes=[tier,...[0,1,2].filter(i=>i!==tier)];
 const suggestions=indexes.map(i=>{
  const p=[choices[0],middle,top][i];
  if(!p||seen.has(p.id))return '';
  seen.add(p.id);
  return '<div class="cl-reco"><span class="cl-reco-label">'+['Эконом','Оптимальный','Премиум'][i]+'</span><p>По данным модели: до '+Number(p.specs.areaM2)+' м². '+(i===0?'Самый доступный вариант из подходящих.':i===1?'Средний ценовой диапазон среди подходящих.':'Вариант из верхнего ценового диапазона.')+'</p>'+homeCard(p)+'</div>';
 }).filter(Boolean);
 results.innerHTML='<h3 tabindex="-1">'+(suggestions.length?'Варианты для '+area+' м²':'Не нашли подтверждённую модель по этим условиям')+'</h3><p>Ориентир для '+need+' м²'+(need>area?' с запасом на условия помещения':'')+'. Точный подбор подтвердит специалист. Стоимость монтажа уточняйте у менеджера.</p>'+
 (suggestions.length?'<div class="cl-reco-grid">'+suggestions.join('')+'</div>':'<p>Измените бюджет или попросите специалиста проверить дополнительные варианты.</p>')+
 '<a class="cl-primary" href="https://minsk-air-studio.kukresh.chatgpt.site/contacts#selection">Уточнить подбор и монтаж →</a>';
 const quoteLink=results.querySelector('a.cl-primary');
 const roomKey={'Квартира':'apartment','Дом':'house','Офис':'office'}[room];
 const params=new URLSearchParams({room:roomKey,area:String(area),sun:String(sun)});
 if(Number.isFinite(limit))params.set('budget',String(limit));
 quoteLink.hash='selection?'+params.toString();
 results.hidden=false;
 syncHearts();
 results.querySelector('h3').focus({preventScroll:true});
 results.scrollIntoView({block:'nearest'});
};
for(const el of [size,budget])el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#cl-next').click();}};

const siteMenu=$('#sky-menu');
document.addEventListener('click',event=>{
 if(siteMenu.open&&(!siteMenu.contains(event.target)||event.target.closest('#sky-menu-links a')))siteMenu.open=false;
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&siteMenu.open){
  siteMenu.open=false;
  siteMenu.querySelector('summary').focus();
 }
});
