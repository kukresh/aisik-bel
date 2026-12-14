import {products} from './store.js';
import {highlights} from './detail-facts.js';
import {escapeHtml as e,productImage,productUrl,formatMoney,stockLabels} from './product-card.js';
const $=s=>document.querySelector(s), id=$('.pd').dataset.model, current=products.find(x=>x.id===id);
const key='aisik-favorites-v1',like=$('#pd-like');
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
function paint(){
 const selected=saved.has(id);
 like.setAttribute('aria-pressed',String(selected));
 like.querySelector('span').textContent=selected?'В избранном':'В избранное';
 $('#pd-saved').classList.toggle('filled',saved.size>0);
}
function toggle(k){
 saved.has(k)?saved.delete(k):saved.add(k);
 try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
 paint();
}
paint();
like.onclick=()=>toggle(id);
for(const btn of document.querySelectorAll('#pd-zoom,.pd-thumb'))btn.onclick=()=>$('#pd-view').showModal();
if($('#pd-ask'))$('#pd-ask').onclick=()=>$('#pd-contact').showModal();
const picker=$('#pd-picker'), field=picker.querySelector('input'),options=picker.querySelector('.pd-options'),result=$('#pd-result');
let mode;
function draw(){
 const words=field.value.trim().toLowerCase().split(/\s+/);
 const all=products.filter(p=>(mode!=='saved'||saved.has(p.id))&&(mode!=='compare'||id!==p.id)&&words.every(w=>[p.brand,p.model,p.series].join(' ').toLowerCase().includes(w)));
 if(mode==='compare')all.sort((a,b)=>Number(b.productType===current.productType)-Number(a.productType===current.productType));
 options.innerHTML=all.length?'<p>'+'Найдено: '+all.length+(all.length>60?' · показаны первые 60':'')+'</p>'+all.slice(0,60).map(p=>{
 const line='<img alt="" src="'+e(productImage(p))+'"><span>'+e(p.brand+' '+p.model)+'<small>'+e(p.productType)+'</small></span><b>'+formatMoney(p.price)+'</b>';
 return '<div>'+(mode==='compare'?'<button data-pair="'+e(p.id)+'">'+line+'</button>':'<a href="'+e(productUrl(p))+'">'+line+'</a>')+(mode==='saved'?'<button data-unsave="'+e(p.id)+'" aria-label="Убрать из избранного">×</button>':'')+'</div>';
 }).join(''):'<p>'+(mode==='saved'&&!saved.size?'Сохраните модель с помощью сердечка.':'Совпадений нет. Измените запрос.')+'</p>';
}
function show(next){
 mode=next;
 picker.querySelector('h2').textContent={compare:'Выберите модель',saved:'Избранное',search:'Поиск по каталогу'}[mode];
 field.value=next==='search'?$('#pd-query').value:'';
 draw();picker.showModal();field.focus();
}
$('#pd-saved').onclick=()=>show('saved');
if($('#pd-compare'))$('#pd-compare').onclick=()=>show('compare');
$('#pd-go').onclick=()=>show('search');
$('#pd-query').onkeydown=ev=>{if(ev.key==='Enter')show('search')};
field.oninput=draw;
options.onclick=ev=>{
 const btn=ev.target.closest('button');
 if(!btn)return;
 if(btn.dataset.unsave){toggle(btn.dataset.unsave);draw();return}
 const other=products.find(p=>p.id===btn.dataset.pair);
 if(!other)return;
 const pair=[current,other], rows=p=>[['Цена',formatMoney(p.price)],['Тип',p.productType],...highlights(p),['Наличие',stockLabels[p.availability]||'Уточняется']];
 const a=rows(current),b=rows(other);
 result.innerHTML='<button class="pd-close" aria-label="Убрать сравнение">×</button><h2>Сравнение</h2><table><thead><tr><th>Модель</th>'+pair.map(p=>'<th><a href="'+e(productUrl(p))+'">'+e(p.brand+' '+p.model)+'</a></th>').join('')+'</tr></thead><tbody>'+a.map(([name,v],i)=>'<tr><th>'+e(name)+'</th><td>'+e(v)+'</td><td>'+e(b[i][1])+'</td></tr>').join('')+'</tbody></table>';
 result.querySelector('button').onclick=()=>{result.hidden=true;$('#pd-compare').focus()};
 picker.close();result.hidden=false;result.scrollIntoView();
};

if(location.hash==='#installation'){
 const radio=document.querySelector('[name="mount"][value="yes"]');
 if(radio){radio.checked=true;radio.closest('aside').scrollIntoView({block:'center'});}
}
