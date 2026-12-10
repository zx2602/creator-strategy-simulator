// Compatibility facade. Shared primitives and owned feature views live below.
export { icon, escapeHTML, number, compact, money, renderStat } from './shared/ui.js';
export { updateHUD } from './shared/hud.js';
export { showModal, hideModal, showFeedback } from './shared/modal.js';
export { renderScreen } from './shared/render.js';
export { showGuide } from './shared/shell.js';
export { renderTrendCard, renderContentCard } from './features/creator-market/view.js';
export { renderOperationDialog, showOperationResult } from './features/operations/view.js';
export { previewEvent } from './features/events/view.js';
