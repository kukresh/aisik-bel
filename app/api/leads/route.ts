import {getDb} from '../../../db';
import {leads} from '../../../db/schema';
import {desc,eq} from 'drizzle-orm';
import {sendLeadNotification} from '../../../lib/telegram';
import {HttpError,assertSameOrigin,errorResponse,isOwner,readJson,strictUuid} from '../../../lib/security';
import {checkSubmission,rateLimit,limitSubmissionAttempts} from '../../../lib/bot-guard';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const clean=(v:unknown,n:number)=>typeof v==='string'?v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,n):'';
export async function saveLead(request:Request,body:Record<string,any>){
  assertSameOrigin(request);
  if(body.website)throw new HttpError(400,'Не удалось отправить запрос.');
  if(typeof body.formToken!=='string'||!/^[a-f0-9]{48}$/.test(body.formToken))throw new HttpError(403,'Обновите форму перед отправкой.','challenge');
  const phone=clean(body.phone,24),digits=phone.replace(/\D/g,'');
  if(!/^[+\d\s()\-]+$/.test(phone)||digits.length<9||digits.length>15)throw new HttpError(400,'Укажите корректный телефон с кодом страны.');
  if(body.consent!==true)throw new HttpError(400,'Подтвердите согласие на обратную связь.');
  const area=clean(body.area,10);
  if(area&&(!Number.isFinite(Number(area))||Number(area)<5||Number(area)>500))throw new HttpError(400,'Укажите площадь от 5 до 500 м².');
  if(!strictUuid(body.requestKey))throw new HttpError(400,'Обновите страницу и повторите отправку.');
  const page=clean(body.page,300);
  const data={id:body.requestKey,name:clean(body.name,80),phone,area,room:clean(body.room,80),wishes:clean(body.wishes,4000),context:clean(body.context,500),page:page.startsWith('/')&&!page.startsWith('//')?page:'/'};
  await limitSubmissionAttempts(request);
  const db=getDb();
  const existing=async()=> (await db.select().from(leads).where(eq(leads.id,data.id)).limit(1))[0];
  const checkExisting=(row:typeof leads.$inferSelect)=>{
    if(['name','phone','area','room','wishes','context','page'].some(k=>row[k as keyof typeof row]!==data[k as keyof typeof data]))throw new HttpError(409,'Этот номер запроса уже использован. Обновите форму.','request_key');
    return reply({id:row.id},200);
  };
  const prior=await existing();if(prior)return checkExisting(prior);
  await checkSubmission(request,body.formToken,digits);
  const inserted=await db.insert(leads).values({...data,createdAt:new Date().toISOString(),consent:1,status:'new',telegramStatus:'pending'}).onConflictDoNothing().returning({id:leads.id});
  if(!inserted.length){const prior=await existing();if(prior)return checkExisting(prior);throw new HttpError(503,'Не удалось сохранить запрос.');}
  try{await sendLeadNotification(data.id);}catch{/* Saved records survive notification failure. */}
  return reply({id:data.id},201);
}
export async function POST(r:Request){try{return await saveLead(r,await readJson(r));}catch(e){return errorResponse(e);}}
export async function GET(r:Request){
  if(!isOwner(r))return reply({error:'Доступ только владельцу.'},403);
  try{await rateLimit('admin-read',r.headers.get('oai-authenticated-user-id')!,60,60);return reply({leads:await getDb().select().from(leads).orderBy(desc(leads.createdAt)).limit(500)});}catch(e){return errorResponse(e);}
}
export async function PATCH(r:Request){
  if(!isOwner(r))return reply({error:'Доступ только владельцу.'},403);
  try{const body=await readJson(r,1000);if(!strictUuid(body.id)||!['new','contacted','done'].includes(body.status))throw new HttpError(400,'Неверные данные.');
    await rateLimit('admin-change',r.headers.get('oai-authenticated-user-id')!,30,60);
    await getDb().update(leads).set({status:body.status}).where(eq(leads.id,body.id));return reply({ok:true});
  }catch(e){return errorResponse(e);}
}
