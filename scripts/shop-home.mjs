import { formatMoney } from '../public/product-card.js';

export function shopHome(html, products) {
  const stock = products.filter(p => p.productType === 'Настенные' && p.availability === 'in_stock' && p.price > 0);
  const tiers = [
    {key:'economy',name:'Эконом',copy:'Для тех, кому нужно простое охлаждение без доплаты за функции.', features:'Настенный кондиционер On/Off', filter:p=>p.specs?.inverter===false,drive:'off'},
    {key:'optimal',name:'Оптимум',copy:'Для ежедневного использования и плавного поддержания температуры.', features:'Инверторная модель', filter:p=>p.specs?.inverter===true,drive:'inv'},
    {key:'premium',name:'Премиум',copy:'Для спальни или кабинета, где особенно важна тишина.', features:'Инвертор с шумом до 22 дБ', filter:p=>{const noise=String(p.specs?.noiseDb??p.specs?.indoorNoiseDb??'').match(/\d+(?:[.,]\d+)?/g);return p.specs?.inverter===true&&noise&&Math.min(...noise.map(n=>Number(n.replace(',','.'))))<=22},drive:'inv',noise:22}
  ];
  const blocks=tiers.map((tier,i)=>{
    const lower=Math.min(...stock.filter(tier.filter).map(p=>Number(p.price)));
    return `<article class="shop-home-package${i===1?' is-featured':''}">
    <h3>${tier.name}</h3>
    <strong>${Number.isFinite(lower)?'от '+formatMoney(lower):'Цена по подбору'}</strong>
    <small>за оборудование</small>
    <p>${tier.copy}</p>
    <ul><li>${tier.features}</li><li>Расчёт базового монтажа под объект</li><li>Гарантия по условиям модели</li></ul>
    <button type="button" class="shop-home-secondary" data-shop-package="${tier.key}" data-shop-drive="${tier.drive}"${tier.noise?' data-shop-noise="'+tier.noise+'"':''}>Подобрать пакет</button>
    </article>`;
  });
  const hero=`<div class="shop-home">
  <section class="shop-home-hero" id="selection" aria-labelledby="shop-home-title">
   <img class="shop-home-photo" src="/living.webp" alt="" width="1100" height="550" fetchpriority="high">
   <div class="shop-home-shell">
    <div class="shop-home-eyebrow">КАЛЬКУЛЯТОР ПОД КЛЮЧ · МИНСК</div>
    <h1 id="shop-home-title">Кондиционеры с установкой под ключ в Минске</h1>
    <p class="shop-home-intro">Подберите модель под вашу комнату и бюджет. Монтаж рассчитаем отдельно под ваш объект.</p>
    <div class="shop-home-calculator" id="shop-calculator" role="group" aria-label="Быстрый подбор кондиционера">
     <fieldset><legend>1. Площадь комнаты</legend><div class="shop-home-choices" id="shop-area">
      ${[15,20,25,35,50].map(n=>`<label><input name="shop-room-area" type="radio" value="${n}"${n===20?' checked':''}><span>${n===50?'50+':n} м²</span></label>`).join('')}
     </div><label class="shop-home-large" hidden>Точная площадь, м²<input type="number" inputmode="numeric" min="50" max="200" placeholder="50" id="shop-area-exact"></label></fieldset>
     <fieldset><legend>2. Солнечная сторона?</legend><div class="shop-home-choices" id="shop-sun">
      <label><input type="radio" name="shop-sunny" value="1"><span>Да</span></label><label><input type="radio" name="shop-sunny" value="0" checked><span>Нет</span></label>
     </div></fieldset>
     <label class="shop-home-budget">3. Бюджет на технику, BYN<input type="number" min="1" step="1" inputmode="numeric" id="shop-budget" placeholder="Без ограничения"></label>
     <div class="shop-home-actions"><button type="button" class="shop-home-primary" id="shop-calculate">Подобрать и рассчитать с монтажом <span aria-hidden="true">→</span></button><a href="/catalog/">Весь каталог</a></div>
    </div>
    <div class="shop-home-packages" aria-label="Пакеты оборудования и монтажа">${blocks.join('')}</div>
   </div>
  </section>
  <span id="choose" aria-hidden="true"></span>
  </div>`;
  const extra=`<div class="shop-home shop-home-extra">
   <section id="service"><div class="shop-home-eyebrow">УСЛОВИЯ ПОКУПКИ</div><h2>Подбор, установка и сервис</h2>
    <div class="shop-home-cases"><article><h3>Смета до заказа</h3><p>Оборудование, материалы и монтаж показываем отдельно.</p></article><article><h3>Монтаж по договору</h3><p>Согласуем объём работ, прокладку трассы и удобную дату.</p></article><article><h3>Гарантия</h3><p>Перед покупкой уточним срок и условия для выбранной модели.</p></article></div>
   </section>
   <section><div class="shop-home-eyebrow">ПРИМЕРЫ ПОДБОРА</div><h2>Как выбрать под вашу задачу</h2>
    <div class="shop-home-cases"><article><h3>Спальня · 15 м²</h3><p>Нужен тихий ночной режим: сравните минимальный шум внутреннего блока и инверторные модели.</p></article><article><h3>Гостиная · 25 м²</h3><p>Окна на солнечной стороне: при подборе учитываем дополнительный нагрев и проверяем, хватит ли мощности.</p></article><article><h3>Офис · 35 м²</h3><p>Много людей и техники: уточняем нагрузку и место установки, чтобы не направлять поток на рабочие места.</p></article></div>
   </section>
   <section id="faq"><div class="shop-home-eyebrow">ПЕРЕД ПОКУПКОЙ</div><h2>Частые вопросы</h2>
    <details><summary>Почему цена монтажа указана отдельно?</summary><p>На неё влияют длина трассы, доступ к фасаду и объём дополнительных работ. Подтвердим смету до заказа.</p></details>
    <details><summary>Что значит «В наличии по прайсу»?</summary><p>Модель есть в прайсе поставщика. Остаток на момент заказа подтвердит менеджер.</p></details>
    <details><summary>Как узнать, есть ли Wi-Fi?</summary><p>Модуль бывает встроенным или отдельным, комплектация может отличаться по партии. Проверим по артикулу.</p></details>
    <details><summary>Куда обратиться по гарантии?</summary><p>Обратитесь в «Айсик Бел». Перед покупкой уточним условия и порядок обслуживания по выбранной модели.</p></details>
   </section>
  </div>`;
  const script=`<script>
  (()=>{const calc=document.getElementById('shop-calculator'), field=calc.querySelector('#shop-area-exact'),budget=calc.querySelector('#shop-budget');
    const areaInput=()=>calc.querySelector('[name="shop-room-area"]:checked');
    calc.addEventListener('change',event=>{if(event.target.name==='shop-room-area')field.closest('label').hidden=areaInput().value!=='50';});
    function apply(packageButton){
      const exact=areaInput().value==='50'&&field.value!=='';
      if((exact&&!field.reportValidity())||!budget.reportValidity())return;
      const detail={area:Number(exact?field.value:areaInput().value),sun:calc.querySelector('[name="shop-sunny"]:checked').value==='1',budget:Number(budget.value)||0};
      if(packageButton){detail.drive=packageButton.dataset.shopDrive;detail.noise=Number(packageButton.dataset.shopNoise)||0;}
      document.dispatchEvent(new CustomEvent('shop:filter',{detail}));
      const catalog=document.getElementById('catalog');
      catalog.scrollIntoView({block:'start'});
    }
    document.getElementById('shop-calculate').addEventListener('click',()=>apply());
    document.querySelectorAll('[data-shop-package]').forEach(b=>b.addEventListener('click',()=>apply(b)));
    [field,budget].forEach(f=>f.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply();}}));
  })();
  </script>`;
  const initial=html.indexOf('<main id="main">'), catalog=html.indexOf('<div class="shop-width"><section class="shop-section" id="catalog">',initial), info=html.indexOf('<section class="shop-install shop-section" id="selection">',catalog), footer=html.indexOf('</main>',info);
  if(initial<0||catalog<0||info<0||footer<0)throw Error('Missing home sections in redesigned template');
  return (html.slice(0,initial)+'<main id="main">'+hero+html.slice(catalog,info)+extra+'</div>'+html.slice(footer))
   .replace('<script type="module" src="/blue.js"></script>','<link rel="stylesheet" href="/shop-home.css">')
   .replace('</body>',script+'</body>');
}
