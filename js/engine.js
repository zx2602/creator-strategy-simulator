// Compatibility facade. Implement features in their owned logic modules.
export { clamp } from './shared/logic.js';
export { getMarket, chooseCreator } from './features/creator-market/logic.js';
export { chooseContent, calculateFollowers, getPrototypePerformance, publishPrototypeContent, getOperationCost, canOperate, previewPrototypeOperation, applyPrototypeOperation, advanceRound, calculatePerformance, calculatePromotion, applyOptimization, pivotContent } from './features/operations/logic.js';
export { calculateFundingEfficiency, getPrototypeWrapped, calculateCreatorPersona } from './features/wrapped/logic.js';
export { checkBrandDeal, checkBacklash } from './features/events/logic.js';
