import {cardFacts} from './product-card.js';
export function highlights(p){
 const s=p.specs||{}, f=cardFacts(p), unit=(x,u)=>x==null||x===''?'Уточняется':String(x).replace(/(\d)\.(?=\d)/g,'$1,').replace(/\s*—\s*/g,'–')+' '+u;
 const rows=[
 ['Площадь',f.rows[1][1]],['Компрессор',f.inverter===false&&f.rows[0][1]!=='Не применяется'?'On/Off':f.rows[0][1]],
 ['Охлаждение',unit(s.coolingKw,'кВт')],['Обогрев',unit(s.heatingKw,'кВт')],['Уровень шума',unit(s.noiseDb,'дБ')],['Wi-Fi',s.wifi==='Опция'?'Опция':f.wifi]];
 return rows;
}
