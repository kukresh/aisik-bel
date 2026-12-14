// Keep the displayed installation price message consistent on every storefront page.
const notice='Стоимость монтажа уточняйте у менеджера.';
export function applyInstallationCopy(html){
 const rules=[
  ['Монтаж и доставка рассчитываются отдельно.',notice+' Доставка рассчитывается отдельно.'],
  ['Стоимость монтажа посчитаем отдельно до заказа.',notice],
  ['Стоимость монтажа в каталожную цену оборудования не входит.','Монтаж не входит в цену оборудования. '+notice],
  ['Точный подбор и стоимость монтажа подтвердит специалист.','Точный подбор подтвердит специалист. '+notice],
  ['Перед покупкой уточним наличие по прайсу, стоимость доставки и монтажа.','Наличие и доставку подтвердит менеджер. '+notice],
  ['Монтаж рассчитывается отдельно.',notice],['Монтаж отдельно.',notice],
  ['Стоимость оборудования и монтажа отдельно','Монтаж не входит в цену оборудования. '+notice],
  ['Монтаж и доставка отдельно.',notice+' Доставка рассчитывается отдельно.'],
  ['монтаж и доставка рассчитываются отдельно','стоимость монтажа уточняйте у менеджера, доставку рассчитаем отдельно'],
  ['Стоимость по расчёту','Уточняйте у менеджера'],
  ['Входит ли установка в цену?','Входит ли монтаж в цену оборудования?'],
 ];
 for(const [a,b] of rules)html=html.replaceAll(a,b);
 for(const marker of ['<div id="cart-summary" hidden>','<aside class="pd-order">']){
  if(html.includes(marker)){
   const start=html.indexOf(marker),end=Math.min(html.length,start+850);
   if(!html.slice(start,end).includes(notice))html=html.replace(marker,marker+'<p class="small installation-price-note">'+notice+'</p>');
  }
 }
 return html;
}
