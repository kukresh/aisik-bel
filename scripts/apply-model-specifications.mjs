import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const file='public/store-products.json',factsFile='data/model-specifications.json';
if(existsSync(factsFile)){
 const catalog=JSON.parse(readFileSync(file,'utf8')), facts=JSON.parse(readFileSync(factsFile,'utf8'));
 const key=p=>p.brand.toLowerCase()+'|'+p.model.toUpperCase().replace(/\s/g,'');
 const byModel=new Map(facts.map(p=>[key(p),p]));let count=0;
 for(const p of catalog.products){const f=byModel.get(key(p));if(!f)continue;p.specs={...(p.specs||{}),...f.specs};p.specsCheckedAt=f.specsCheckedAt;if(f.description)p.description=f.description;count++;}
 writeFileSync(file,JSON.stringify(catalog,null,2)+'\n');console.log('Restored verified specifications for '+count+' products.');
}
