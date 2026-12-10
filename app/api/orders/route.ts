import {saveLead} from '../leads/route';
import {quoteOrder} from '../../../lib/order';
import {readJson,errorResponse} from '../../../lib/security';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request) {
  let body;
  try{body=await readJson(request);}catch(e){return errorResponse(e);}
  let quote;
  try {quote=quoteOrder(body.items);}catch(e){return reply({error:e instanceof Error?e.message:'Проверьте корзину.'},400);}
  if(body.expectedTotalCents!==quote.totalCents) return reply({error:'Стоимость изменилась. Корзина обновлена — проверьте сумму и отправьте заказ ещё раз.',totalCents:quote.totalCents},409);
  const wishes=typeof body.wishes==='string'?body.wishes.trim().slice(0,250):'';
  const lines=quote.lines.map(p=>`${p.brand} ${p.model} ×${p.quantity} — ${(p.lineTotalCents/100).toFixed(2)} BYN`).join('\n');
  const payload={requestKey:body.requestKey,formToken:body.formToken,name:body.name,phone:body.phone,area:'',room:'Заказ из корзины',wishes:lines+(wishes?'\nПожелания: '+wishes:''),context:`Заказ оборудования: ${(quote.totalCents/100).toFixed(2)} BYN. Монтаж и доставка отдельно.`,page:'/catalog/',consent:body.consent,website:body.website};
  if(payload.wishes.length>4000) return reply({error:'Слишком длинный заказ. Сократите пожелания.'},400);
  try{return await saveLead(request,payload);}catch(e){return errorResponse(e);}
}
