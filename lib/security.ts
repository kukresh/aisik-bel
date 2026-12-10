export class HttpError extends Error {
  constructor(public status:number, message:string, public code='request', public retryAfter?:number){super(message);}
}
export const isOwner=(r:Request)=>Boolean(r.headers.get('oai-authenticated-user-id')&&r.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()==='kukresh@gmail.com');
export function assertSameOrigin(r:Request){
  if(r.headers.get('origin')!==new URL(r.url).origin)throw new HttpError(403,'Отправляйте форму со страницы сайта.','origin');
  if(['cross-site','same-site'].includes(r.headers.get('sec-fetch-site')||''))throw new HttpError(403,'Недопустимый источник запроса.','origin');
}
export async function readJson(r:Request,max=10000):Promise<Record<string,any>>{
  assertSameOrigin(r);
  if(r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw new HttpError(415,'Ожидается JSON.');
  if(r.headers.has('content-encoding')&&r.headers.get('content-encoding')!=='identity')throw new HttpError(415,'Сжатые запросы не поддерживаются.');
  if(Number(r.headers.get('content-length')||0)>max)throw new HttpError(413,'Запрос слишком большой.');
  if(!r.body)throw new HttpError(400,'Пустой запрос.');
  const reader=r.body.getReader();const chunks:Uint8Array[]=[];let size=0;
  const timer=setTimeout(()=>{void reader.cancel();},6000);
  let ended=false;
  try{while(true){const {done,value}=await reader.read();if(done){ended=true;break;}size+=value.byteLength;if(size>max){await reader.cancel();throw new HttpError(413,'Запрос слишком большой.');}chunks.push(value);}}finally{clearTimeout(timer);reader.releaseLock();}
  if(!ended)throw new HttpError(408,'Запрос передавался слишком долго.');
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new HttpError(400,'Некорректный JSON.');}
  if(!body||typeof body!=='object'||Array.isArray(body))throw new HttpError(400,'Ожидается объект.');
  return body;
}
export const errorResponse=(e:unknown)=>Response.json({error:e instanceof HttpError?e.message:'Сервис временно недоступен. Попробуйте позже.',code:e instanceof HttpError?e.code:'unavailable'},{status:e instanceof HttpError?e.status:503,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(e instanceof HttpError&&e.retryAfter?{'Retry-After':String(e.retryAfter)}:{})}});
export const strictUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export function protectResponse(request:Request,response:Response){
  const headers=new Headers(response.headers);const privatePath=/^\/(?:admin|api)(?:\/|$)/.test(new URL(request.url).pathname);
  headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('Cross-Origin-Resource-Policy','same-origin');
  if(new URL(request.url).protocol==='https:')headers.set('Strict-Transport-Security','max-age=31536000');
  if(privatePath){headers.set('Cache-Control','private, no-store');headers.set('X-Robots-Tag','noindex, nofollow, noarchive');headers.set('Vary','Cookie, oai-authenticated-user-id');}
  if(response.status>=400)headers.set('X-Robots-Tag','noindex, nofollow');
  let body:BodyInit|null=response.body;
  if(headers.get('content-type')?.includes('text/html')){
    const nonce=crypto.randomUUID().replaceAll('-','');
    headers.set('Content-Security-Policy',`default-src 'self'; script-src 'self' 'nonce-${nonce}'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors ${privatePath?"'none'":"'self' https://chatgpt.com https://*.chatgpt.com"}`);
    headers.set('Cache-Control',privatePath?'private, no-store':'public, max-age=0, must-revalidate');
    headers.delete('Content-Length');headers.delete('ETag');
    const rewritten=new HTMLRewriter().on('script',{element(el){el.setAttribute('nonce',nonce);}}).transform(response);
    body=rewritten.body;
  }
  if(request.method==='HEAD'){void response.body?.cancel();body=null;}
  return new Response(body,{status:response.status,statusText:response.statusText,headers});
}
