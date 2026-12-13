import { pending } from '../../shared/logic.js';

// Legacy facade contract retained until Person 4 migrates shared smoke checks.
// New opt-in controller uses the implemented session API below, never these stubs.
export const checkBrandDeal = () => pending('checkBrandDeal');
export const checkBacklash = () => pending('checkBacklash');

export { getBrandEligibility, getBacklashEligibility, createEventSession, applyNextRoundPenalty } from './session.js';
