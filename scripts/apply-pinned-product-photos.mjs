import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const file = 'public/store-products.json';
const catalog = JSON.parse(readFileSync(file, 'utf8'));
const pinDir = 'data/pinned-photos';
const manifest = JSON.parse(readFileSync(pinDir+'/manifest.json', 'utf8'));
const assets = new Set();
const knownPlaceholderHashes = new Set(['fe357fa04e4bd521aef05d52']);
const isPlaceholderFile = name => knownPlaceholderHashes.has(String(name).split('.')[0]);
function isPlaceholderPin(pin) {
  if (isPlaceholderFile(pin.file)) return true;
  const pathname = String(pin.sourceImage ?? '').split(/[?#]/, 1)[0];
  return /(?:^|\/)(?:no[-_ ]?(?:foto|photo|image)|placeholder|image[-_ ]?not[-_ ]?available)(?:[._/-]|$)/i.test(pathname);
}
mkdirSync('public/model-photos', { recursive: true });
for (const pack of readdirSync(pinDir).filter(name => /^pack-\d+\.json\.gz$/.test(name))) {
  for (const [filename, encoded] of Object.entries(JSON.parse(gunzipSync(readFileSync(pinDir+'/'+pack)).toString('utf8')))) {
    if (!/^[a-f0-9]{24}\.(jpg|png|webp|avif)$/.test(filename)) throw Error('Invalid pinned photo path');
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.length < 500 || !filename.startsWith(createHash('sha256').update(bytes).digest('hex').slice(0,24))) {
      throw Error('Invalid pinned photo: '+filename);
    }
    if (isPlaceholderFile(filename)) continue;
    writeFileSync('public/model-photos/'+filename, bytes);
    assets.add(filename);
  }
}
for (const product of catalog.products) {
  // Treat changed product IDs or SKU/brand as new products rather than inheriting another model's photo.
  const pin = manifest[product.id];
  if (!pin || pin.brand !== product.brand || pin.model !== product.model || isPlaceholderPin(pin)) {
    delete product.photoPath;
    delete product.photoSource;
    continue;
  }
  if (!assets.has(pin.file)) throw Error('Missing pinned photo: '+pin.file);
  product.photoPath = '/model-photos/'+pin.file;
  product.photoSource = pin.sourcePage;
}
const products = catalog.products;
const missing = products.filter(p => !p.photoPath).map(({brand,model,id,productType,availability}) => ({brand,model,id,productType,availability}));
const report = {
  catalogProducts: products.length,
  withLocalPhoto: products.length - missing.length,
  distinctPhotos: assets.size,
  wallPhotos: products.filter(p => p.productType==='Настенные' && p.photoPath).length,
  missingWallModels: missing.filter(p => p.productType==='Настенные'),
  missingModels: missing,
  byBrand: Object.fromEntries([...new Set(products.map(p => p.brand))].map(b => [b,products.filter(p => p.brand===b && p.photoPath).length]))
};
writeFileSync(file, JSON.stringify(catalog,null,2)+'\n');
writeFileSync('public/photo-sync-report.json',JSON.stringify(report,null,2)+'\n');
console.log('Pinned photos: '+report.withLocalPhoto+' / '+report.catalogProducts+'; '+report.distinctPhotos+' files');
