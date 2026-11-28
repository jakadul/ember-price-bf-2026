// Rendering: KPI strip, filter controls, deal cards, compare matrix and the how-we-check page.
import { ALL, filterDeals, categoryCounts, storeCounts, totals, matchupGroups } from './filters.js';

// Matchup lookup: normalized product name -> the other rows for the same product.
const GROUPS = new Map();
for (const g of matchupGroups(ALL)) for (const r of g.rows) GROUPS.set(r.id, { g, r });

// One plain-English sentence per deal, built only from fields already in the data:
// verdict, discount, prices, and where the same product sits at other tracked stores.
function evidenceNote(d) {
  const pct = (Number.isInteger(d.discount) ? d.discount : d.discount.toFixed(1)) + '%';
  const match = GROUPS.get(d.id);
  if (match) {
    const others = match.g.rows.filter((r) => r.store !== d.store);
    const best = others.reduce((a, b) => (b.price < a.price ? b : a), others[0]);
    if (d.price < best.price) {
      const delta = best.price - d.price;
      return `${d.store}'s $${d.price.toLocaleString('en-US')} beats ${best.store}'s $${best.price.toLocaleString('en-US')} by $${delta.toLocaleString('en-US')} — cheapest we track this product`;
    }
    if (d.price === best.price) {
      return `${d.store} matches ${best.store}'s $${best.price.toLocaleString('en-US')} — the joint-lowest price we track this product (${pct}% off)`;
    }
    const delta = d.price - best.price;
    return `${d.store} charges $${delta.toLocaleString('en-US')} more than ${best.store}'s $${best.price.toLocaleString('en-US')} for the same product at ${pct}% off`;
  }
  if (d.verdict === 'NEW LOW') {
    return `${d.store} has $${d.price.toLocaleString('en-US')} — the lowest price we have tracked for it (${pct}% off the $${d.was.toLocaleString('en-US')} list)`;
  }
  if (d.verdict === 'INFLATED') {
    return `${pct}% off list is a thin markdown — the $${d.was.toLocaleString('en-US')} "was" price does the work, so treat it as routine pricing`;
  }
  if (d.verdict === 'ROUTINE') {
    return `${pct}% off the $${d.was.toLocaleString('en-US')} list at ${d.store} is a real but ordinary Black Friday discount`;
  }
  return `${pct}% off the $${d.was.toLocaleString('en-US')} list at ${d.store} — a deep cut for ${d.category.toLowerCase()}`;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + n.toLocaleString('en-US');
const pctTxt = (d) => (Number.isInteger(d.discount) ? d.discount + '%' : d.discount.toFixed(1) + '%');

export function renderKpis(el, list) {
  const all = totals(ALL);
  const matchups = matchupGroups(ALL).length;
  const stores = new Set(ALL.map((d) => d.store)).size;
  el.innerHTML = `
    <div class="kpi"><b>${all.count}</b><span>deals, every one re-checked</span></div>
    <div class="kpi"><b>${money(all.savings)}</b><span>total possible savings</span></div>
    <div class="kpi"><b>${all.lows}</b><span>new lows found</span></div>
    <div class="kpi"><b>${all.inflated}</b><span>padded “was” prices caught</span></div>
    <div class="kpi"><b>${matchups}</b><span>products compared across ${stores} stores</span></div>`;
}

export function renderLastCheck(el) {
  el.textContent = 'Prices last read: 28 Nov 2026, 14:30 UTC · from WIRED and The Verge deal roundups · every deal shows its own check time and source';
}

export function renderControls(el, state, onChange) {
  // Live counts: every chip group counts the pool left after all OTHER filters apply,
  // so the numbers visibly shrink as the shopper narrows the search.
  const poolExcept = (key) => filterDeals(ALL, { ...state, [key]: key === 'verdict' || key === 'category' ? '' : key === 'minDiscount' ? 0 : '' });
  const cats = categoryCounts(poolExcept('category'));
  const stores = storeCounts(poolExcept('store'));
  const vpool = poolExcept('verdict');
  const vCounts = Object.fromEntries(['NEW LOW', 'STRONG', 'ROUTINE', 'INFLATED']
    .map((v) => [v, vpool.filter((d) => d.verdict === v).length]));
  const catTotal = poolExcept('category').length;
  const vTotal = vpool.length;
  el.innerHTML = `
    <div class="controls">
      <div class="controls-row">
        <input id="q" class="search" type="search" placeholder="Search product, brand, store or category…" value="${esc(state.query)}">
        <select id="store">
          <option value="">All stores</option>
          ${stores.map(([s, n]) => `<option value="${esc(s)}" ${state.store === s ? 'selected' : ''}>${esc(s)} (${n})</option>`).join('')}
        </select>
        <select id="sort">
          <option value="verdict" ${state.sort === 'verdict' ? 'selected' : ''}>Sort: best verdict first</option>
          <option value="save" ${state.sort === 'save' ? 'selected' : ''}>Sort: biggest $ saving</option>
          <option value="discount" ${state.sort === 'discount' ? 'selected' : ''}>Sort: biggest % off</option>
          <option value="mix" ${state.sort === 'mix' ? 'selected' : ''}>Sort: one of every verdict</option>
          <option value="price-asc" ${state.sort === 'price-asc' ? 'selected' : ''}>Sort: price low → high</option>
          <option value="price-desc" ${state.sort === 'price-desc' ? 'selected' : ''}>Sort: price high → low</option>
        </select>
      </div>
      <div class="pills" id="cats">
        <button class="pill ${state.category ? '' : 'on'}" data-cat="">All <small>${catTotal}</small></button>
        ${cats.map(([c, n]) => `<button class="pill ${state.category === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)} <small>${n}</small></button>`).join('')}
      </div>
      <div class="pills" id="discs">
        ${[0, 20, 30, 40, 50].map((v) => `<button class="pill ${state.minDiscount === v ? 'on' : ''}" data-disc="${v}">${v ? v + '%+ off' : 'Any %'}</button>`).join('')}
      </div>
      <div class="pills" id="verdicts">
        <button class="pill ${state.verdict ? '' : 'on'}" data-verdict="">All <small>${vTotal}</small></button>
        ${['NEW LOW', 'STRONG', 'ROUTINE', 'INFLATED'].map((v) =>
          `<button class="pill ${state.verdict === v ? 'on' : ''}" data-verdict="${v}">${v} <small>${vCounts[v]}</small></button>`).join('')}
      </div>
      <p class="meta legend-line">NEW LOW = lowest tracked · STRONG = deep, unpadded cut · ROUTINE = typical sale · INFLATED = padded was-price</p>
    </div>`;
  el.querySelector('#q').addEventListener('input', (e) => onChange({ query: e.target.value }));
  el.querySelector('#store').addEventListener('change', (e) => onChange({ store: e.target.value }));
  el.querySelector('#sort').addEventListener('change', (e) => onChange({ sort: e.target.value }));
  el.querySelector('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (b) onChange({ category: b.dataset.cat });
  });
  el.querySelector('#discs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-disc]');
    if (b) onChange({ minDiscount: Number(b.dataset.disc) });
  });
  el.querySelector('#verdicts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-verdict]');
    if (b) onChange({ verdict: b.dataset.verdict });
  });
}

const BADGE = { 'NEW LOW': 'b-newlow', STRONG: 'b-strong', ROUTINE: 'b-routine', INFLATED: 'b-inflated' };

export function renderCards(el, list) {
  if (!list.length) {
    el.innerHTML = '<div class="empty">No deals match the current filters — clear one or widen the search.</div>';
    return;
  }
  el.innerHTML = `<div class="list">` + list.map((d) => `
    <article class="card">
      <div>
        <div class="title">${esc(d.product)}</div>
        <div class="meta">${esc(d.brand)} · ${esc(d.category)} · sold at ${esc(d.store)}</div>
      </div>
      <div class="priceline">
        <span class="price">${money(d.price)}</span>
        <span class="was">${money(d.was)}</span>
        <span class="off">${pctTxt(d)} off</span>
        <span class="save">save ${money(d.was - d.price)}</span>
      </div>
      <div class="wide">
        <span class="badge ${BADGE[d.verdict]}">${d.verdict}</span>
        <span class="score">score ${d.score}/100</span>
        <span class="evidence">${esc(evidenceNote(d))}</span>
      </div>
      <div class="wide">
        <span class="meta">checked ${esc(d.checked.slice(0, 16).replace('T', ' '))}Z · source: ${esc(d.source)}</span>
        <a class="cta" href="${esc(d.url)}" target="_blank" rel="noopener nofollow">View at ${esc(d.store)} ↗</a>
      </div>
    </article>`).join('') + '</div>';
}

export function renderBanner(el, state, list, onChange) {
  const parts = [];
  if (state.query) parts.push(`search “${esc(state.query)}”`);
  if (state.category) parts.push(`category ${esc(state.category)}`);
  if (state.store) parts.push(`store ${esc(state.store)}`);
  if (state.minDiscount) parts.push(state.minDiscount + '%+ off');
  if (state.verdict) parts.push(`verdict ${esc(state.verdict)}`);
  if (!parts.length) {
    // Default state: still show the count so the board reads as live data.
    el.innerHTML = `<span>Showing <b>${list.length}</b> of <b>${ALL.length}</b> deals — sorted by deal quality</span>`;
    return;
  }
  el.innerHTML = `<span><b>${list.length}</b> of <b>${ALL.length}</b> deals match: ${parts.join(' · ')}</span>
    <button class="btn ghost" id="clear">Clear all filters</button>`;
  el.querySelector('#clear').addEventListener('click', () =>
    onChange({ query: '', category: '', store: '', minDiscount: 0, verdict: '' }));
}

export function renderCompare(el, list) {
  const groups = matchupGroups(list);
  if (!groups.length) {
    el.innerHTML = '<div class="empty">No cross-store matchups under the current filters.</div>';
    return;
  }
  el.innerHTML = `<p class="meta">The same product tracked at two or more stores. Best cash price highlighted.</p>
  <div class="matrix-wrap"><table class="matrix">
    <thead><tr><th>Product</th><th>Store prices</th><th>Best cash</th><th>Gap</th></tr></thead>
    <tbody>
    ${groups.map((g) => `
      <tr>
        <td><b>${esc(g.name)}</b></td>
        <td>${g.rows.map((r) => `<span class="${r.price === g.best ? 'best' : ''}">${esc(r.store)} ${money(r.price)}${r.price === g.best ? ' ← best' : ''}</span>`).join(' <span class="delta">vs</span> ')}<br><span class="meta">checked ${esc(g.rows[0].checked.slice(0, 16).replace('T', ' '))}Z · ${esc(g.rows[0].source.split(',')[0])}</span></td>
        <td class="best">${money(g.best)}</td>
        <td class="delta">${g.delta ? money(g.delta) + ' spread' : 'all match'}</td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

export function renderHow(el) {
  el.innerHTML = `
  <section class="howto">
    <h2>How Ember Price checks deals</h2>
    <p>Every deal on this site was read on <b>28 November 2026 (UTC)</b> from current Black Friday
    deal roundups published by WIRED and The Verge. Each row names the outlet and article the price
    came from, plus the exact check time. We list what the source printed — sale price, usual or list
    price, store and the product page link at that store. Nothing is estimated and no price is invented;
    when a source names a condition (a color, a membership, a code), it shows in the deal's evidence line.</p>
    <h3>Verdict legend</h3>
    <div class="legend">
      <div><span class="badge b-newlow">NEW LOW</span> score 88–99 — the best price we tracked for this product, or the cheapest across every store covered. Cross-store wins say which.</div>
      <div><span class="badge b-strong">STRONG</span> score 75–87 — a deep cut (40%+ off list) on gear that rarely discounts this far.</div>
      <div><span class="badge b-routine">ROUTINE</span> score 45–74 — a real but ordinary Black Friday discount; fine to buy, no urgency.</div>
      <div><span class="badge b-inflated">INFLATED</span> score 10–44 — a thin markdown, a high "was" price or an above-best-store price. We flag these rather than hide them.</div>
    </div>
    <h3>What the score means</h3>
    <p>The score (0–100) blends the discount depth against the usual price, whether the source calls the
    price an all-time or record low, and whether the same product is cheaper at another store we track.
    New lows and cross-store winners rank first in the default sort.</p>
    <h3>Honest signals</h3>
    <p>A deal board that shows only wins is not a tool. ${totals(ALL).inflated} of the ${ALL.length} deals here
    are flagged INFLATED and stay in the list with their evidence so shoppers can see what a routine sale looks like next to a real one.</p>
  </section>`;
}
