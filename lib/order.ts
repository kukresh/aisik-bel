import catalog from '../public/store-products.json';
export function quoteOrder(items: unknown) {
  if (!Array.isArray(items) || !items.length || items.length > 12) throw new Error('В одном заказе от 1 до 12 разных моделей.');
  const seen = new Set<string>();
  const lines = items.map(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || seen.has(item.id)) throw new Error('Некорректный состав корзины.');
    seen.add(item.id);
    const p = catalog.products.find(p => p.id === item.id);
    if (!p || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) throw new Error('Проверьте модель и количество (от 1 до 20).');
    if(p.price===null||p.price<=0||p.availability==='out_of_stock')throw new Error('Цена или поставка выбранной модели требует уточнения. Отправьте запрос на подбор.');
    return {id:p.id,brand:p.brand,model:p.model,quantity:item.quantity,price:p.price,lineTotalCents:Math.round(p.price*100)*item.quantity};
  });
  const totalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  return {lines,totalCents,currency:'BYN'};
}
