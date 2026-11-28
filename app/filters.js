// Pure helpers over the deal dataset: filtering, sorting, KPI totals and matchup groups.
import { deals } from './data.js';

export const ALL = deals;

export function storeCounts(list) {
  const m = new Map();
  for (const d of list) m.set(d.store, (m.get(d.store) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function categoryCounts(list) {
  const m = new Map();
  for (const d of list) m.set(d.category, (m.get(d.category) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// One deal matches when every active filter lets it through.
export function filterDeals(list, f) {
  const q = f.query.trim().toLowerCase();
  return list.filter((d) => {
    if (f.category && d.category !== f.category) return false;
    if (f.store && d.store !== f.store) return false;
    if (d.discount < f.minDiscount) return false;
    if (f.verdict && d.verdict !== f.verdict) return false;
    if (q) {
      const hay = `${d.product} ${d.brand} ${d.store} ${d.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// Verdict order first (NEW LOW → STRONG → ROUTINE → INFLATED), then score, then biggest saving.
const VERDICT_RANK = { 'NEW LOW': 0, STRONG: 1, ROUTINE: 2, INFLATED: 3 };
// 'mix' sort: one of every verdict in the first few rows (NEW LOW, INFLATED, ROUTINE, STRONG), then biggest % off.
// INFLATED and ROUTINE rank second and third so the cover shows flagged deals too — honest board, all signal types visible.
const MIX_RANK = { 'NEW LOW': 0, INFLATED: 1, ROUTINE: 2, STRONG: 3 };
const MIX_TOP = 16; // how many verdict-grouped rows before falling back to biggest % off
export function sortDeals(list, mode) {
  const c = [...list];
  if (mode === 'save') c.sort((a, b) => (b.was - b.price) - (a.was - a.price));
  else if (mode === 'discount') c.sort((a, b) => b.discount - a.discount);
  else if (mode === 'price-asc') c.sort((a, b) => a.price - b.price);
  else if (mode === 'price-desc') c.sort((a, b) => b.price - a.price);
  else if (mode === 'mix') {
    // First MIX_TOP rows: spread across all four verdicts (NEW LOW, then INFLATED, ROUTINE, STRONG)
    // so the flagged deals are visible up top. Rest: biggest % off.
    const head = [];
    for (const v of ['NEW LOW', 'INFLATED', 'ROUTINE', 'STRONG']) {
      head.push(...c.filter((d) => d.verdict === v)
        .sort((a, b) => (b.discount - a.discount) || (b.score - a.score))
        .slice(0, Math.ceil(MIX_TOP / 4)));
    }
    const chosen = new Set(head);
    const rest = c.filter((d) => !chosen.has(d)).sort((a, b) => (b.discount - a.discount) || (b.score - a.score));
    return [...head, ...rest];
  }
  else {
    c.sort((a, b) =>
      (VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict]) ||
      (b.score - a.score) ||
      ((b.was - b.price) - (a.was - a.price)));
  }
  return c;
}

// Group rows by normalized product name; keep groups seen at 2+ stores.
export function matchupGroups(list) {
  const norm = (p) => p.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const m = new Map();
  for (const d of list) {
    const k = norm(d.product);
    if (!k) continue;
    if (!m.has(k)) m.set(k, { name: d.product, rows: [] });
    m.get(k).rows.push(d);
  }
  return [...m.values()]
    .filter((g) => new Set(g.rows.map((r) => r.store)).size >= 2)
    .map((g) => {
      const best = Math.min(...g.rows.map((r) => r.price));
      g.rows.sort((a, b) => a.price - b.price);
      g.best = best;
      g.worst = Math.max(...g.rows.map((r) => r.price));
      g.delta = g.worst - best;
      return g;
    })
    .sort((a, b) => b.delta - a.delta || a.name.localeCompare(b.name));
}

export function totals(list) {
  const savings = list.reduce((s, d) => s + (d.was - d.price), 0);
  const lows = list.filter((d) => d.verdict === 'NEW LOW').length;
  const inflated = list.filter((d) => d.verdict === 'INFLATED').length;
  return { count: list.length, savings, lows, inflated };
}
