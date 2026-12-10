import { getDb } from '../../../db';
import { telegramSettings } from '../../../db/schema';
import { decryptToken, encryptToken, isSiteOwner, settings, TelegramError, telegramApi, sendLeadNotification } from '../../../lib/telegram';
import { eq } from 'drizzle-orm';
import {readJson,errorResponse,strictUuid} from '../../../lib/security';
import {rateLimit} from '../../../lib/bot-guard';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function GET(request:Request){
 if(!isSiteOwner(request))return reply({error:'Доступ только владельцу.'},403);
 try{const s=await settings();return reply({connected:!!s?.chatId,botUsername:s?.botUsername||null,chatTitle:s?.chatTitle||null,chatId:s?.chatId||null});}catch{return reply({error:'Не удалось прочитать настройки.'},503);}
}
export async function POST(request:Request){
 if(!isSiteOwner(request))return reply({error:'Доступ только владельцу.'},403);
 let body;try{body=await readJson(request,2000);await rateLimit('telegram-admin',request.headers.get('oai-authenticated-user-id')!,10,60);}catch(e){return errorResponse(e);}
 try{
  if(body.action==='save_token'){
   const token=typeof body.token==='string'?body.token.trim():'';
   if(!/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(token))return reply({error:'Проверьте токен из BotFather.'},400);
   const bot=await telegramApi(token,'getMe');
   const encryptedToken=await encryptToken(token),now=new Date().toISOString();
   await getDb().insert(telegramSettings).values({id:'main',encryptedToken,botUsername:bot.username,chatId:null,chatTitle:null,updatedAt:now}).onConflictDoUpdate({target:telegramSettings.id,set:{encryptedToken,botUsername:bot.username,chatId:null,chatTitle:null,updatedAt:now}});
   return reply({ok:true,botUsername:bot.username});
  }
  const s=await settings();if(!s)return reply({error:'Сначала добавьте токен бота.'},400);
  if(body.action==='disconnect'){await getDb().delete(telegramSettings).where(eq(telegramSettings.id,'main'));return reply({ok:true});}
  const token=await decryptToken(s.encryptedToken);
  if(body.action==='find_chats'){
   const info=await telegramApi(token,'getWebhookInfo');
   if(info.url)return reply({error:'У бота уже есть подключение к другому сервису. Создайте отдельного бота для заявок; существующее подключение не изменено.'},409);
   const updates=await telegramApi(token,'getUpdates',{limit:100,timeout:0});
   const chats=new Map();
   for(const update of updates){const chat=(update.message||update.channel_post||update.edited_message||update.my_chat_member)?.chat;if(chat)chats.set(String(chat.id),{id:String(chat.id),title:chat.title||[chat.first_name,chat.last_name].filter(Boolean).join(' ')||chat.username||String(chat.id),type:chat.type});}
   return reply({chats:[...chats.values()]});
  }
  if(body.action==='save_chat'){
   if(typeof body.chatId!=='string'||!/^(-?\d{1,20}|@[A-Za-z0-9_]{5,32})$/.test(body.chatId))return reply({error:'Выберите чат для заявок.'},400);
   const chat=await telegramApi(token,'getChat',{chat_id:body.chatId});
   const title=chat.title||[chat.first_name,chat.last_name].filter(Boolean).join(' ')||chat.username||String(chat.id);
   // Confirm reachability with an explicit connection message before enabling leads.
   await telegramApi(token,'sendMessage',{chat_id:String(chat.id),text:'❄️ Айсик Бел — Telegram подключён.\nНовые заявки с сайта будут приходить в этот чат.\nЭто проверочное сообщение, не заявка клиента.',link_preview_options:{is_disabled:true}});
   await getDb().update(telegramSettings).set({chatId:String(chat.id),chatTitle:title,updatedAt:new Date().toISOString()}).where(eq(telegramSettings.id,'main'));
   return reply({ok:true,chatTitle:title});
  }
  if(body.action==='test'){
   if(!s.chatId)return reply({error:'Сначала выберите чат.'},400);
   await telegramApi(token,'sendMessage',{chat_id:s.chatId,text:'✅ Проверка Айсик Бел: уведомления о заявках работают. Это тестовое сообщение.'});return reply({ok:true});
  }
  if(body.action==='retry_lead'){
   if(!strictUuid(body.id))return reply({error:'Неверный номер заявки.'},400);
   const result=await sendLeadNotification(body.id);return reply(result,result.status==='sent'?200:503);
  }
  return reply({error:'Неизвестное действие.'},400);
 }catch(e){return reply({error:e instanceof TelegramError?e.message:'Не удалось сохранить настройки. Попробуйте позже.'},502);}
}
