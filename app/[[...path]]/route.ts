import {brandPage,productPage,origin} from '../../lib/seo-pages';
const pages=import.meta.glob('../../site-content/**/*.html',{eager:true,query:'?raw',import:'default'}) as Record<string,string>;
const base=pages['../../site-content/catalog/index.html'];
const reply=(html:string,status=200)=>new Response(html,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=0, must-revalidate'}});
export async function GET(request:Request){
 const path=new URL(request.url).pathname.replace(/\/+$/,'')||'/';
 const product=path.match(/^\/catalog\/product\/(ac-[a-z0-9-]+)$/i);
 if(product){const html=productPage(base,product[1]);if(html)return reply(html);}
 else{
  const brand=path.match(/^\/brands\/([^/]+)(?:\/page\/(\d+))?$/);
  if(brand){let slug;try{slug=decodeURIComponent(brand[1]);}catch{return reply('Неверный адрес.',400);}const html=brandPage(base,slug,Number(brand[2]||1));if(html)return reply(html);}
  else if(/^\/catalog\/(?!page\/|product\/)[^/]+$/.test(path))return Response.redirect(new URL('/catalog',origin),301);
  else if(path==='/'||/^\/(catalog(?:\/page\/\d+)?|brands|faq|contacts|offer|privacy|ustanovka|kak-vybrat|o-cenah)$/.test(path)){
   const key='../../site-content/'+(path==='/'?'index.html':path.slice(1)+'/index.html');if(pages[key])return reply(pages[key]);
  }
 }
 return reply('<!doctype html><html lang="ru-BY"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Страница не найдена | Айсик Бел</title><body><h1>Страница не найдена</h1><a href="/catalog">Открыть каталог</a></body></html>',404);
}
