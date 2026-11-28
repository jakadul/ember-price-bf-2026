// App shell: state, tabs (Deals / Compare / How we check), wiring between filters and rendering.
import { ALL, filterDeals, sortDeals } from './filters.js';
import {
  renderKpis, renderLastCheck, renderControls, renderCards,
  renderBanner, renderCompare, renderHow,
} from './render.js';

const state = { query: '', category: '', store: '', minDiscount: 0, verdict: '', sort: 'verdict', tab: 'deals' };

const app = document.getElementById('app');

app.innerHTML = `
  <div id="banner" class="banner-slot"></div>
  <div class="tabs" id="tabs">
    <button class="tab on" data-tab="deals">Deals</button>
    <button class="tab" data-tab="compare">Compare stores</button>
    <button class="tab" data-tab="how">How we check</button>
  </div>
  <div id="controls"></div>
  <div id="view"></div>`;

const banner = document.getElementById('banner');
const controls = document.getElementById('controls');
const view = document.getElementById('view');

function apply(patch) {
  Object.assign(state, patch);
  draw();
}

function draw() {
  const filtered = sortDeals(filterDeals(ALL, state), state.sort);
  renderBanner(banner, state, filtered, apply);
  renderControls(controls, state, apply);
  document.querySelectorAll('#tabs .tab').forEach((t) =>
    t.classList.toggle('on', t.dataset.tab === state.tab));
  if (state.tab === 'compare') renderCompare(view, filtered);
  else if (state.tab === 'how') renderHow(view);
  else renderCards(view, filtered);
}

document.getElementById('tabs').addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t) apply({ tab: t.dataset.tab });
});

renderKpis(document.getElementById('kpis'), ALL);
renderLastCheck(document.getElementById('lastcheck'));
draw();
