import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';
import { icon, button, money } from './ui.js';
import { showModal } from './modal.js';

export function stepTrack() {
  if (['start', 'creator', 'wrapped'].includes(gameState.phase)) return '';
  const phases = ['trends', 'content', 'performance', 'operation'];
  const labels = ['Read the market', 'Make content', 'First results', 'Your next move'];
  const index = phases.indexOf(gameState.phase);
  return `<nav class="step-track" aria-label="Round progress">${phases.map((phase, i) => `${i ? '<span class="step-line" aria-hidden="true"></span>' : ''}<span class="step ${i === index ? 'active' : i < index ? 'done' : ''}" ${i === index ? 'aria-current="step"' : ''}>${labels[i]}</span>`).join('')}</nav>`;
}

export function renderStart() {
  return `<section class="home-screen" aria-label="Welcome to Creator Life">
    <div class="home-topline"><span class="eyebrow">WELCOME TO YOUR NEXT CHAPTER</span><span class="save-label">${icon('spark')} NEW GAME. YOUR RULES.</span></div>
    <div class="hero panel">
      <div class="hero-copy">
        <div class="hero-kicker"><span></span>A COZY CREATOR STRATEGY SIM</div>
        <h1 class="hero-title">CREATOR<br><em>LIFE</em><span class="title-spark">✦</span></h1>
        <p class="hero-tagline">Small studio.<br>Big possibilities.</p>
        <p class="hero-description">Turn a little creativity into your own kind of success. Read the trends, make your next move, and see where your story goes.</p>
        <div class="hero-cta">${button(`${icon('play')} START YOUR CAREER`, 'start')}<span>No followers. No problem.</span></div>
        <div class="starter-stats"><span><strong>${GAME_CONFIG.rounds}</strong> career days</span><span><strong>${Object.keys(GAME_CONFIG.content).length}</strong> content lanes</span><span><strong>${money(GAME_CONFIG.initial.budget)}</strong> to begin</span></div>
      </div>
      <div class="hero-world"><img src="assets/backgrounds/studio.svg" class="pixel-art studio-scene" alt="An original pixel art creator studio: a sunny city window, cozy desk, camera, plants, and a sleeping cat."><div class="world-note"><span class="note-pin"></span><span>EVERY BIG STORY<br>STARTS SOMEWHERE.</span>${icon('heart')}</div><div class="world-caption">${icon('plant')} YOUR FIRST STUDIO <span>EST. TODAY</span></div></div>
    </div>
    <div class="home-features">
      <div class="feature-card"><div class="feature-icon pink">${icon('camera')}</div><div><h2>FIND YOUR LANE</h2><p>Three creator identities.<br>A story only you can make.</p></div></div>
      <div class="feature-card"><div class="feature-icon yellow">${icon('bulb')}</div><div><h2>MAKE YOUR MOVE</h2><p>Chase a trend or trust your gut.<br>Every choice has a trade-off.</p></div></div>
      <div class="feature-card"><div class="feature-icon green">${icon('trophy')}</div><div><h2>DEFINE SUCCESS</h2><p>Views aren’t the whole story.<br>Discover your Creator Wrapped.</p></div></div>
    </div>
    <div class="home-bottom"><span>${icon('heart')} A SMALL GAME ABOUT BIG CREATOR CHOICES</span><span>PHASE 1 · INTERACTIVE VISUAL PROTOTYPE</span></div>
  </section>`;
}

export function showGuide() {
  showModal('Your little creator field guide.', `<p>Three days to explore your own version of creator success.</p><ol class="dialog-list"><li><strong>Pick your creator.</strong> Each identity has different strengths.</li><li><strong>Read the market.</strong> Trends and competition change each day.</li><li><strong>Publish a video.</strong> See an illustrative organic result.</li><li><strong>Make one operating choice.</strong> Promote, optimize, pivot, or hold.</li><li><strong>Open your Wrapped.</strong> Look back at your three-day story.</li></ol><p class="prototype-note">PHASE 1 · Costs and shared state work. Performance uses deterministic samples. Event probabilities, earned strengths, and persona scores are Phase 2 stubs. No account or save is required; refreshing starts over. All values are fictional.</p><div class="dialog-actions">${button('GOT IT', 'close-modal')}${button('PREVIEW A BRAND EVENT', 'preview-brand', '')}${button('PREVIEW BACKLASH', 'preview-backlash', '')}</div>`, { eyebrow: 'THE FIELD GUIDE / PHASE 1' });
}

export function showRestartDialog() {
  showModal('A fresh little beginning?', '<p>Starting again clears this prototype career.</p><div class="dialog-actions"><button class="pixel-button primary" data-action="restart-from-dialog">START FRESH</button><button class="pixel-button" data-action="close-modal">KEEP MY CAREER</button></div>');
}
