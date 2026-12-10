import { env } from 'cloudflare:workers';
import { getDb } from '../db';
import { leads, telegramSettings } from '../db/schema';
import { eq, and, ne } from 'drizzle-orm';
export {isOwner as isSiteOwner} from './security';
export class TelegramError extends Error { constructor(public code: string, message: string) { super(message); } }
const bytesTo64 = (data: Uint8Array) => btoa(String.fromCharCode(...data));
const from64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function key() {
  if (!env.TELEGRAM_CONFIG_KEY) throw new TelegramError('configuration','Настройка Telegram недоступна. Обратитесь к владельцу сайта.');
  return crypto.subtle.importKey('raw',from64(env.TELEGRAM_CONFIG_KEY),{name:'AES-GCM'},false,['encrypt','decrypt']);
}
export async function encryptToken(token: string) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),new TextEncoder().encode(token));
  return bytesTo64(iv)+'.'+bytesTo64(new Uint8Array(encrypted));
}
export async function decryptToken(encrypted: string) {
  const [iv,body]=encrypted.split('.');
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(iv)},await key(),from64(body)));
}
export async function telegramApi(token: string, method: string, payload: Record<string,unknown> = {}) {
  let response: Response;
  try { response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(8000)}); }
  catch { throw new TelegramError('network','Telegram не ответил. Попробуйте ещё раз.'); }
  let data: any;try{data=await response.json()}catch{throw new TelegramError('response','Некорректный ответ Telegram.');}
  if(!response.ok || !data.ok){
    const code=data.error_code;
    if(code===401) throw new TelegramError('unauthorized','Токен бота недействителен. Проверьте его в BotFather.');
    if(code===409) throw new TelegramError('conflict','Бот уже подключён к другому сервису. Создайте отдельного бота для заявок.');
    if(code===403) throw new TelegramError('forbidden','Бот не может писать в этот чат. Нажмите «Старт» или проверьте права бота в группе.');
    if(code===429) throw new TelegramError('rate_limit','Telegram просит подождать перед повторной отправкой.');
    throw new TelegramError('api','Telegram не принял запрос. Проверьте чат и права бота.');
  }
  return data.result;
}
export async function settings() {
  return (await getDb().select().from(telegramSettings).where(eq(telegramSettings.id,'main')).limit(1))[0];
}
export function leadMessage(lead: typeof leads.$inferSelect) {
  return ['❄️ Новая заявка — Айсик Бел','',`№ ${lead.id.slice(0,8).toUpperCase()}`,`Имя: ${lead.name||'Не указано'}`,`Телефон: ${lead.phone}`,`Помещение: ${lead.room||'Не указано'}`,`Площадь: ${lead.area?lead.area+' м²':'Не указана'}`,'',`Запрос: ${lead.context||'Подбор кондиционера'}`,`Пожелания: ${lead.wishes||'Не указаны'}`,'',`Страница: ${lead.page||'/'}`,`Время: ${new Date(lead.createdAt).toLocaleString('ru-RU',{timeZone:'Europe/Minsk'})}`,'','Открыть заявки: https://minsk-air-studio.kukresh.chatgpt.site/admin'].join('\n').slice(0,3900);
}
export async function sendLeadNotification(id: string) {
  const db=getDb();
  const lead=(await db.select().from(leads).where(eq(leads.id,id)).limit(1))[0];
  if(!lead || lead.telegramStatus==='sent') return {status:lead?'sent':'missing'};
  const config=await settings();
  if(!config?.chatId){await db.update(leads).set({telegramStatus:'not_configured',telegramError:'Telegram не подключён'}).where(eq(leads.id,id));return {status:'not_configured'};}
  const claimed=await db.update(leads).set({telegramStatus:'sending',telegramError:null}).where(and(eq(leads.id,id),ne(leads.telegramStatus,'sending'),ne(leads.telegramStatus,'sent'))).returning({id:leads.id});
  if(!claimed.length) return {status:'sending'};
  try {
    const token=await decryptToken(config.encryptedToken);
    await telegramApi(token,'sendMessage',{chat_id:config.chatId,text:leadMessage(lead),link_preview_options:{is_disabled:true}});
    await db.update(leads).set({telegramStatus:'sent',telegramSentAt:new Date().toISOString(),telegramError:null}).where(eq(leads.id,id));
    return {status:'sent'};
  } catch(e) {
    const message=e instanceof TelegramError?e.message:'Не удалось отправить уведомление.';
    await db.update(leads).set({telegramStatus:'failed',telegramError:message}).where(eq(leads.id,id));
    return {status:'failed'};
  }
}
