import {readFileSync,writeFileSync} from 'node:fs';

const catalogFile = new URL('../public/store-products.json', import.meta.url);
const sourceFile = new URL('../data/ballu-specifications.json', import.meta.url);
const normalize = model => model.toUpperCase().replace(/\s/g, '');
const catalog = JSON.parse(readFileSync(catalogFile, 'utf8'));
const verified = new Map(JSON.parse(readFileSync(sourceFile, 'utf8'))
  .map(({model, specs}) => [normalize(model), specs]));

let updated = 0;
for (const product of catalog.products) {
  if (product.brand.toLowerCase() !== 'ballu') continue;
  const specs = verified.get(normalize(product.model));
  if (!specs) continue;
  const previous = product.specs ?? {};
  if (Object.entries(specs).every(([key, value]) => previous[key] === value)) continue;
  product.specs = {...previous, ...specs};
  product.specsCheckedAt = '2026-12-11';
  updated++;
}
if (updated) writeFileSync(catalogFile, JSON.stringify(catalog, null, 2) + '\n');
console.log('Applied catalog specifications to ' + updated + ' Ballu products.');
