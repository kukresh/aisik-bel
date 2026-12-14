const $=q=>document.querySelector(q), stage=$('.br-stage'),note=$('.br-note'),view=$('#br-view');
const filter=$('#br-filter');
if(filter)filter.oninput=()=>{
 let n=0;
 for(const a of document.querySelectorAll('[data-name]')){
   a.hidden=!a.dataset.name.toLowerCase().includes(filter.value.toLowerCase().trim());
   if(!a.hidden)n++;
 }
 $('#br-none').hidden=n>0;
};
for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>{
 const kit=btn.dataset.view==='kit';
 stage.classList.toggle('br-kit',kit);
 note.textContent=kit?($('.br-photo').alt==='Условная иллюстрация'?'Условная иллюстрация':'Фото модели'):'Пример размещения';
 for(const other of document.querySelectorAll('[data-view]'))other.setAttribute('aria-pressed',String(btn===other));
};
$('#br-open').onclick=()=>{
 const photo=$(stage.classList.contains('br-kit')?'.br-photo':'.br-room');
 const img=view.querySelector('img');img.src=photo.src;img.alt=photo.alt;
 view.querySelector('p').textContent=note.textContent;view.showModal();
};
