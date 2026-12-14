export const MAX_QUANTITY = 20;
export function normalizeCart(value, products) {
  if (!Array.isArray(value)) return [];
  const known = new Set(products.filter(p=>Number.isFinite(p.price)&&p.price>0&&p.availability!=='out_of_stock').map(p => p.id));
  const result = new Map(), mounted=new Set();
  for (const item of value) {
    if (!item || !known.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
    if(!result.has(item.id)&&result.size>=12)continue;
    if(item.installation===true)mounted.add(item.id);
    result.set(item.id, Math.min(MAX_QUANTITY, (result.get(item.id) || 0) + item.quantity));
  }
  return [...result].map(([id, quantity]) => ({id, quantity,...(mounted.has(id)?{installation:true}:{})}));
}
export function changeQuantity(cart, id, quantity, products) {
  if (!products.some(p => p.id === id)) return normalizeCart(cart, products);
  const next = cart.filter(item => item.id !== id);
  if (Number.isInteger(quantity) && quantity > 0) next.push({id, installation:cart.find(x=>x.id===id)?.installation, quantity:Math.min(quantity, MAX_QUANTITY)});
  return normalizeCart(next, products);
}
export function totalCents(cart, products) {
  return normalizeCart(cart, products).reduce((sum, item) => sum + Math.round(products.find(p => p.id === item.id).price * 100) * item.quantity, 0);
}
