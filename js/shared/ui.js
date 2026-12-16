import { GAME_CONFIG } from '../config.js';

const icons = {
  play: '<path d="M7 3h3v3h3v3h3v3h3v3h-3v3h-3v3H7z"/>',
  camera: '<path d="M7 3h10v3h5v15H2V6h5zm2 5v2H7v7h2v2h6v-2h2v-7h-2V8zm1 3h4v5h-4z"/>',
  book: '<path d="M2 4h8l2 2 2-2h8v16h-8l-2 2-2-2H2zm3 3v10h5V8zm9 1v9h5V7z"/>',
  spark: '<path d="M10 1h4v6h3v3h6v4h-6v3h-3v6h-4v-6H7v-3H1v-4h6V7h3z"/>',
  flower: '<path d="M9 2h6v5h5v6h-5v5H9v-5H4V7h5zm1 7v3h4V9zm1 10h3v5h-3z"/>',
  coin: '<path d="M7 2h10v3h4v14h-4v3H7v-3H3V5h4zm2 3v3H7v8h3v3h5v-3h2v-3h-5v-2h5V8h-3V5z"/>',
  eye: '<path d="M6 5h12v3h3v3h3v3h-3v3h-3v3H6v-3H3v-3H0v-3h3V8h3zm3 3v9h6V8z"/>',
  people: '<path d="M5 2h6v7H5zM2 11h12v11H2zM15 5h5v6h-5zm1 8h7v9h-7z"/>',
  heart: '<path d="M2 4h7v3h6V4h7v3h2v8h-3v3h-3v3h-3v3H9v-3H6v-3H3v-3H0V7h2z"/>',
  calendar: '<path d="M5 1h3v4h8V1h3v4h4v18H1V5h4zm-1 10v9h16v-9zm3 2h4v4H7z"/>',
  bulb: '<path d="M7 1h10v3h4v9h-4v5H7v-5H3V4h4zm2 4v7h6V5zM8 20h8v3H8z"/>',
  megaphone: '<path d="M18 2h4v18h-4v-3h-6v-3H7v7H3v-9H0V6h12V4h6z"/>',
  tools: '<path d="M2 1h5v6h5V1h5v10h-4v12H6V11H2zm17 13h4v9h-4z"/>',
  pivot: '<path d="M10 1h4v6h6v4H9V7H5v12h8v4H1V3h9zm7 14h6v8h-4v-4h-6v-4z"/>',
  plant: '<path d="M1 3h7v3h3v5H4V8H1zm15 2h7v6h-3v3h-6V8h2zM10 12h4v6h5v4H6v-4h4z"/>',
  trophy: '<path d="M4 2h16v3h4v9h-6v3h-4v4h5v3H5v-3h5v-4H6v-3H0V5h4zm0 6H3v3h3zm16 0h-2v3h3V8z"/>',
  mail: '<path d="M1 4h22v17H1zm3 3v3h3v3h3v3h4v-3h3v-3h3V7h-3v3h-3v3h-4v-3H7V7z"/>',
  chat: '<path d="M1 2h22v16H10v3H6v3H2V2zm4 4v8h14V6zm3 2h3v3H8zm6 0h3v3h-3z"/>',
  check: '<path d="M18 3h5v5h-4v4h-4v4h-4v5H6v-5H2v-5h5v4h3v-4h4V7h4z"/>',
  'face-happy': '<path fill-rule="evenodd" d="M6 1h12v2h3v3h2v12h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zm1 6v3h3V7zm7 0v3h3V7zM6 13v2h2v2h8v-2h2v-2h-3v2H9v-2z"/>',
  'face-okay': '<path fill-rule="evenodd" d="M6 1h12v2h3v3h2v12h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zm1 6v3h3V7zm7 0v3h3V7zM7 15v2h10v-2z"/>',
  'face-sad': '<path fill-rule="evenodd" d="M6 1h12v2h3v3h2v12h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zm1 6v3h3V7zm7 0v3h3V7zM8 14v2H6v2h3v-2h6v2h3v-2h-2v-2z"/>',
};

export const icon = (name, extraClass = '') => `<svg class="pixel-icon ${extraClass}" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${icons[name] ?? icons.spark}</svg>`;
export const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const number = value => new Intl.NumberFormat('en-US').format(value);
export const compact = value => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
export const money = value => `$${number(value)}`;
export const scoreLabel = (value, bands) => bands.find(band => value >= band.min).label;
export const fitLabel = value => scoreLabel(value, GAME_CONFIG.presentation.fitLabels);
export const dots = '<span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
export const badge = (text, color = '') => `<span class="badge ${color}">${text}</span>`;
export const art = (key, className = '') => `<img class="pixel-art ${className}" src="assets/characters/${key}.svg" alt="Original pixel portrait of the ${GAME_CONFIG.creators[key].name}">`;
export const progress = (value, color = '', label = '') => `<div class="meter ${color}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>`;
export const button = (text, action, className = 'primary', disabled = false) => `<button type="button" class="pixel-button ${className}" data-action="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`;

export function intro(kicker, title, description = '', tag = '') {
  return `<div class="screen-intro"><div><p class="eyebrow">${kicker}</p><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>${tag}</div>`;
}

// Change indicators: arrow + green/red + signed number. `invert` is for costs.
export function delta(change, format = number, { suffix = '', invert = false } = {}) {
  if (!Number.isFinite(change)) return '';
  if (change === 0) return `<span class="delta flat">± 0${suffix}</span>`;
  const good = invert ? change < 0 : change > 0;
  return `<span class="delta ${good ? 'up' : 'down'}">${change > 0 ? '▲ +' : '▼ −'}${format(Math.abs(change))}${suffix}</span>`;
}

export function deltaChip(label, change, format = number, { invert = false, prefix = '' } = {}) {
  const good = invert ? change < 0 : change > 0;
  const tone = change === 0 ? '' : good ? 'up' : 'down';
  const sign = change > 0 ? '▲ +' : change < 0 ? '▼ −' : '';
  return `<div class="delta-chip ${tone}"><label>${label}</label><strong>${sign}${prefix}${format(Math.abs(change))}</strong></div>`;
}

export const moodOf = value => value >= 65 ? 'happy' : value >= 40 ? 'okay' : 'sad';
export function mood(value, { face = true } = {}) {
  const tone = moodOf(value);
  return `<span class="mood">${face ? icon(`face-${tone}`, `mood-face ${tone}`) : ''}<span class="mood-bar" role="meter" aria-label="Audience sentiment" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span class="${tone}" style="width:${Math.max(0, Math.min(100, value))}%"></span></span></span>`;
}

// Tiny budget trend line, drawn from day-start snapshots plus the current value.
export function sparkline(values, label = 'Budget trend') {
  if (values.length < 2) return '';
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const span = max - min || 1;
  const points = values.map((value, index) => [Math.round(index * 70 / (values.length - 1)), Math.round(28 - (value - min) / span * 26)]);
  return `<svg class="sparkline" viewBox="0 0 70 30" role="img" aria-label="${label}: ${values.map(money).join(', ')}"><polyline points="${points.map(p => p.join(',')).join(' ')}"/>${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5"/>`).join('')}</svg>`;
}

export const mark = selected => `<span class="selection-mark" aria-hidden="true">${selected ? '✓' : ''}</span>`;

export function renderStat(label, value, caption = '') {
  return `<div class="stat-card"><label>${label}</label><strong>${value}</strong>${caption ? `<small>${caption}</small>` : ''}</div>`;
}
