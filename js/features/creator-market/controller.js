import { gameState } from '../../state.js';
import { chooseCreator } from './logic.js';
import { chooseContent } from '../operations/logic.js';

// Content presentation belongs to P1; committed path/accounting stays with P2.
export function createCreatorMarketActions({ navigate, refreshSelection }) {
  return {
    'select-creator': target => { chooseCreator(target.dataset.key); refreshSelection('select-creator', target.dataset.key); },
    'confirm-creator': () => { if (gameState.creatorType) navigate('trends'); },
    'to-trends': () => navigate('trends'),
    'to-content': () => navigate('content'),
    'select-content': target => { chooseContent(target.dataset.key); refreshSelection('select-content', target.dataset.key); },
  };
}
