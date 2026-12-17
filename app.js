import { types, extras, calculateEstimate } from './estimate.js';

const money = value => new Intl.NumberFormat('ru-BY').format(value);
const scopeText = (type, count) => `${count} ${count < 5 ? { landing: 'блока', site: 'страницы', shop: 'раздела' }[type] : types[type].unit}`;
const params = new URLSearchParams(location.search);
const menu = document.querySelector('#header-nav');
const menuToggle = document.querySelector('#menu-toggle');
function closeMenu() {
  menu.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
}
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menu.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
menu.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuToggle.focus();
  }
});
matchMedia('(min-width: 861px)').addEventListener('change', event => { if (event.matches) closeMenu(); });

const filterButtons = document.querySelectorAll('[data-filter]');
if (filterButtons.length) {
  const cards = document.querySelectorAll('[data-project-kind]');
  function applyFilter(filter) {
    filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    let count = 0;
    cards.forEach(card => {
      card.hidden = filter !== 'all' && card.dataset.projectKind !== filter;
      if (!card.hidden) count++;
    });
    document.querySelector('#project-count').textContent = `Показано концептов: ${count} из ${cards.length}`;
  }
  const initial = params.get('filter');
  applyFilter(['site', 'shop'].includes(initial) ? initial : 'all');
  filterButtons.forEach(button => button.addEventListener('click', () => {
    applyFilter(button.dataset.filter);
    const url = new URL(location.href);
    if (button.dataset.filter === 'all') url.searchParams.delete('filter');
    else url.searchParams.set('filter', button.dataset.filter);
    history.replaceState(null, '', url);
  }));
}

function readEstimateParams() {
  const type = Object.hasOwn(types, params.get('type')) ? params.get('type') : 'landing';
  const config = types[type];
  const rawCount = params.get('count');
  const parsed = rawCount === null || rawCount.trim() === '' ? config.included : Number(rawCount);
  const count = Number.isFinite(parsed) ? Math.max(config.min, Math.min(config.max, Math.round(parsed))) : config.included;
  const selected = [...new Set((params.get('extras') || '').split(',').filter(key => Object.hasOwn(extras, key)))];
  return { type, count, selected };
}

const estimator = document.querySelector('#estimator');
if (estimator) {
  const range = document.querySelector('#scope');
  const initial = readEstimateParams();
  estimator.elements.type.value = initial.type;
  estimator.querySelectorAll('[name=extras]').forEach(input => { input.checked = initial.selected.includes(input.value); });
  function setRange(type, value = types[type].included) {
    const config = types[type];
    range.min = config.min;
    range.max = config.max;
    range.value = value;
    document.querySelector('#scope-label').textContent = type === 'landing' ? 'Количество блоков' : type === 'site' ? 'Количество страниц' : 'Количество разделов';
    document.querySelector('#scope-min').textContent = config.min;
    document.querySelector('#scope-max').textContent = config.max;
  }
  function updateEstimate() {
    const type = estimator.elements.type.value;
    const count = Number(range.value);
    const selected = [...estimator.querySelectorAll('[name=extras]:checked')].map(input => input.value);
    const result = calculateEstimate(type, count, selected);
    document.querySelector('#scope-output').textContent = count;
    document.querySelector('#estimate-price').textContent = `${money(result.minimum)}–${money(result.maximum)}`;
    document.querySelector('#estimate-type').textContent = types[type].label;
    document.querySelector('#estimate-scope').textContent = scopeText(type, count);
    document.querySelector('#estimate-time').textContent = `${result.weeks}–${result.weeksMaximum} нед.`;
    document.querySelector('#estimate-extras').textContent = selected.length === 1 ? '1 опция' : selected.length ? `${selected.length} опции` : 'Без дополнений';
    const url = new URL('contact.html', location.href);
    url.search = new URLSearchParams({ type, count: String(count), extras: selected.join(',') }).toString();
    document.querySelector('#estimate-contact').href = url.pathname.split('/').pop() + url.search;
  }
  setRange(initial.type, initial.count);
  estimator.addEventListener('input', event => {
    if (event.target.name === 'type') setRange(event.target.value);
    updateEstimate();
  });
  estimator.addEventListener('submit', event => event.preventDefault());
  updateEstimate();
}

const briefForm = document.querySelector('#brief-form');
if (briefForm) {
  const name = document.querySelector('#client-name');
  const contact = document.querySelector('#client-contact');
  const details = document.querySelector('#client-details');
  const typeSelect = document.querySelector('#client-type');
  const budgetSelect = document.querySelector('#client-budget');
  const resultPanel = document.querySelector('#brief-result');
  let estimateContext = '';
  let currentBrief = '';
  const requestedType = params.get('type');
  if (['landing', 'site', 'shop', 'design', 'support'].includes(requestedType)) typeSelect.value = requestedType;
  if (Object.hasOwn(types, requestedType) && params.has('count')) {
    const estimate = readEstimateParams();
    const result = calculateEstimate(estimate.type, estimate.count, estimate.selected);
    estimateContext = [`Расчёт: ${types[estimate.type].label}, ${scopeText(estimate.type, estimate.count)}.`, `Дополнения: ${estimate.selected.length ? estimate.selected.map(key => extras[key].label).join(', ') : 'без дополнений'}.`, `Ориентир: ${money(result.minimum)}–${money(result.maximum)} BYN, ${result.weeks}–${result.weeksMaximum} нед.`].join('\n');
    const context = document.querySelector('#estimate-context');
    context.textContent = estimateContext;
    context.hidden = false;
    budgetSelect.value = result.minimum < 2000 ? 'under-2000' : result.minimum <= 5000 ? '2000-5000' : result.minimum <= 10000 ? '5000-10000' : 'over-10000';
  }
  typeSelect.addEventListener('change', () => {
    if (typeSelect.value !== requestedType) {
      estimateContext = '';
      document.querySelector('#estimate-context').hidden = true;
    }
  });
  briefForm.addEventListener('input', () => {
    resultPanel.hidden = true;
    currentBrief = '';
  });
  function validate(field) {
    const value = field.value.trim();
    let message = '';
    if (field === name && value.length < 2) message = 'Укажите имя: не меньше двух символов.';
    if (field === contact) {
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      const telegram = /^@[A-Za-z0-9_]{5,32}$/.test(value);
      const phone = /^[+\d\s().-]{7,30}$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15;
      if (!email && !telegram && !phone) message = 'Укажите email, телефон или Telegram в формате @username.';
    }
    if (field === details && value.length < 10) message = 'Опишите задачу хотя бы в одном предложении (от 10 символов).';
    document.querySelector(`#${field.id}-error`).textContent = message;
    field.setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
  }
  [name, contact, details].forEach(field => {
    field.addEventListener('blur', () => validate(field));
    field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') validate(field); });
  });
  briefForm.addEventListener('submit', event => {
    event.preventDefault();
    const invalid = [name, contact, details].filter(field => !validate(field));
    if (invalid.length) {
      resultPanel.hidden = true;
      invalid[0].focus();
      return;
    }
    currentBrief = ['THE MOUSE — ДЕМОНСТРАЦИОННЫЙ БРИФ', '', `Имя: ${name.value.trim()}`, `Контакт: ${contact.value.trim()}`, `Формат: ${typeSelect.selectedOptions[0].textContent}`, `Бюджет: ${budgetSelect.selectedOptions[0].textContent}`, '', ...(estimateContext ? [estimateContext, ''] : []), 'Задача:', details.value.trim(), '', 'Бриф создан локально. Данные никуда не отправлены. Цены и сроки демонстрационные.'].join('\n');
    document.querySelector('#brief-preview').textContent = currentBrief;
    resultPanel.hidden = false;
    resultPanel.focus();
  });
  document.querySelector('#brief-download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF' + currentBrief], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'the-mouse-brief.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  document.querySelector('#brief-edit').addEventListener('click', () => {
    resultPanel.hidden = true;
    details.focus();
  });
}
