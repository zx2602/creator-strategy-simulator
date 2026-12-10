import { dots } from './ui.js';

let previousFocus;
export function showModal(title, body, { eyebrow = 'CREATOR LIFE / STUDIO DIALOG', closeable = true } = {}) {
  const dialog = document.querySelector('#game-dialog');
  if (!dialog.open) previousFocus = document.activeElement;
  document.querySelector('#dialog-content').innerHTML = `<div class="panel-bar"><span>${eyebrow}</span>${closeable ? '<button type="button" class="dialog-close" data-action="close-modal" aria-label="Close dialog">×</button>' : dots}</div><div class="dialog-body"><h2 id="dialog-title">${title}</h2>${body}</div>`;
  dialog.dataset.closeable = String(closeable);
  if (!dialog.open) dialog.showModal();
  (dialog.querySelector('.dialog-body button:not(:disabled)') ?? dialog.querySelector('button'))?.focus();
}

export function hideModal() {
  document.querySelector('#game-dialog').close();
  if (previousFocus?.isConnected) previousFocus.focus();
}

let toastTimer;
export function showFeedback(message) {
  const toast = document.querySelector('#toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}
