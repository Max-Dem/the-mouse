export const types = {
  landing: { label: 'Лендинг', base: 1500, included: 6, min: 4, max: 16, unit: 'блоков', step: 180, weeks: 2 },
  site: { label: 'Сайт компании', base: 3200, included: 5, min: 3, max: 20, unit: 'страниц', step: 250, weeks: 4 },
  shop: { label: 'Интернет-магазин', base: 5900, included: 5, min: 3, max: 20, unit: 'разделов', step: 300, weeks: 6 }
};
export const extras = {
  copy: { label: 'Тексты под ключ', price: 350 },
  crm: { label: 'Подключение CRM', price: 450 },
  language: { label: 'Второй язык', price: 500 },
  quiz: { label: 'Квиз или калькулятор', price: 400 }
};
export function calculateEstimate(type, count, selected) {
  const config = types[type];
  const extraUnits = Math.max(0, count - config.included);
  const minimum = config.base + extraUnits * config.step + selected.reduce((sum, key) => sum + extras[key].price, 0);
  const maximum = Math.ceil(minimum * 1.2 / 50) * 50;
  const weeks = config.weeks + Math.ceil(extraUnits / 5) + Math.floor(selected.length / 3);
  return { minimum, maximum, weeks, weeksMaximum: weeks + 2 };
}
