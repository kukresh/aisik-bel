import {env} from 'cloudflare:workers';
import {HttpError} from './security';
const db=()=>{if(!env.DB)throw new HttpError(503,'Сервис временно недоступен.');return env.DB;};
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
export const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const cookieName=(r:Request)=>new URL(r.url).protocol==='https:'?'__Host-aisik_form':'aisik_form_local';
function session(r:Request){const value=r.headers.get('cookie')?.split(';').map(c=>c.trim()).find(c=>c.startsWith(cookieName(r)+'='))?.split('=')[1];return value&&/^[a-f0-9]{48}$/.test(value)?value:null;}
export async function rateLimit(scope:string,key:string,limit:number,seconds:number){
 const bucket=Math.floor(Date.now()/1000/seconds),id=await hash(scope+'|'+key+'|'+bucket);
 const result=await db().prepare('INSERT INTO abuse_windows (key,hits,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 WHERE hits < ? RETURNING hits').bind(id,(bucket+2)*seconds*1000,limit).first();
 if(!result)throw new HttpError(429,'Слишком много запросов. Попробуйте позже.','rate_limit',seconds-Math.floor(Date.now()/1000)%seconds);
}
function clientIp(r:Request){const ip=r.headers.get('cf-connecting-ip');return ip&&ip!=='2a06:98c0:3600::103'&&/^[\da-fA-F.:]{3,64}$/.test(ip)?ip:null;}
export async function limitSubmissionAttempts(r:Request){
 const sid=session(r);if(!sid)throw new HttpError(403,'Обновите форму перед отправкой.','challenge');
 await rateLimit('attempt-session',sid,20,600);const ip=clientIp(r);if(ip)await rateLimit('attempt-ip',ip,100,600);
 await rateLimit('attempt-global','site',2000,600);
}
export async function issueChallenge(r:Request){
 if(r.headers.get('sec-fetch-site')==='cross-site')throw new HttpError(403,'Недопустимый источник.','origin');
 const sid=session(r)||random(),ip=clientIp(r);
 await rateLimit('tokens-session',sid,40,600);if(ip)await rateLimit('tokens-ip',ip,120,600);
 await rateLimit('tokens-global','site',1000,600);
 const token=random(),now=Date.now(),expires=now+30*60*1000;
 await db().batch([
  db().prepare('DELETE FROM form_challenges WHERE expires_at < ?').bind(now),
  db().prepare('DELETE FROM abuse_windows WHERE expires_at < ?').bind(now),
  db().prepare('INSERT INTO form_challenges (token_hash,session_hash,created_at,expires_at) VALUES (?,?,?,?)').bind(await hash(token),await hash(sid),now,expires),
 ]);
 return Response.json({token,expiresAt:expires,readyAfterMs:2000},{headers:{'Cache-Control':'no-store','Set-Cookie':`${cookieName(r)}=${sid}; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600${new URL(r.url).protocol==='https:'?'; Secure':''}`}});
}
export async function checkSubmission(r:Request,token:unknown,phone:string){
 const sid=session(r);if(!sid||typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))throw new HttpError(403,'Обновите форму и повторите отправку.','challenge');
 await rateLimit('submit-session',sid,6,600);
 const ip=clientIp(r);if(ip)await rateLimit('submit-ip',ip,30,600);
 const now=Date.now();
 const row=await db().prepare('SELECT created_at FROM form_challenges WHERE token_hash=? AND session_hash=? AND expires_at>?').bind(await hash(token),await hash(sid),now).first<{created_at:number}>();
 if(!row)throw new HttpError(403,'Защитный код формы истёк. Повторите отправку.','challenge');
 if(now-row.created_at<2000)throw new HttpError(429,'Подождите пару секунд перед отправкой.','too_fast',2);
 await rateLimit('submit-phone',phone,3,3600);await rateLimit('submit-global','site',150,3600);
 const consumed=await db().prepare('DELETE FROM form_challenges WHERE token_hash=? AND session_hash=? AND expires_at>? RETURNING token_hash').bind(await hash(token),await hash(sid),now).first();
 if(!consumed)throw new HttpError(403,'Форма уже отправлена. Повторите запрос.','challenge');
}
