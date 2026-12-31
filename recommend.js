// Online equipment recommendation: deterministic rules over the real WDER
// catalog + a zero-dependency PDF generator. No fabricated specs or prices:
// every model, name and price comes from data/site-seed.json catalog data and
// totals are labelled as catalog references only.

const GYM_TYPES = {
  home: 'Home gym',
  commercial: 'Commercial gym',
  hotel: 'Hotel / hospitality gym',
  studio: 'Training studio',
};
const FOCUS_LABELS = {
  balanced: 'Balanced full-body',
  strength: 'Strength machines',
  lower: 'Lower body & glutes',
  functional: 'Functional & cable',
  freeweights: 'Free weights',
};
const BUDGETS = {
  '': { label: 'Not specified', max: null },
  'under-5k': { label: 'Under $5,000 USD', max: 5000 },
  '5k-15k': { label: '$5,000–$15,000 USD', max: 15000 },
  '15k-30k': { label: '$15,000–$30,000 USD', max: 30000 },
  '30k-60k': { label: '$30,000–$60,000 USD', max: 60000 },
  '60k-plus': { label: '$60,000+ USD', max: null },
};

// Equipment groups matched against real catalog names/categories.
const GROUPS = {
  smith: { zone: 'Racks & Smith', test: (p) => /smith/i.test(p.name) },
  rack: { zone: 'Racks & Smith', test: (p) => /squat rack|power rack|half rack/i.test(p.name) && !/smith/i.test(p.name) },
  functional: { zone: 'Cable & Functional', test: (p) => /functional trainer|multi-station|high low pull/i.test(p.name) },
  chest: { zone: 'Strength Machines', test: (p) => /chest press|pec fly|chest push|pec deck/i.test(p.name) },
  back: { zone: 'Strength Machines', test: (p) => /lat pull|row|high pull|pullover/i.test(p.name) && !/smith/i.test(p.name) },
  shoulder: { zone: 'Strength Machines', test: (p) => /shoulder press|lateral raise/i.test(p.name) },
  arms: { zone: 'Strength Machines', test: (p) => /biceps|triceps/i.test(p.name) },
  legpress: { zone: 'Lower Body', test: (p) => /leg press/i.test(p.name) },
  hacksquat: { zone: 'Lower Body', test: (p) => /hack squat|belt squat/i.test(p.name) },
  hip: { zone: 'Lower Body', test: (p) => /hip thrust|hip bridge|glute/i.test(p.name) },
  legiso: { zone: 'Lower Body', test: (p) => /leg extension|leg curl|inner outer thigh|calf|stretch bend leg/i.test(p.name) },
  bench: { zone: 'Benches & Free Weights', test: (p) => /bench/i.test(p.name) },
  storage: { zone: 'Benches & Free Weights', test: (p) => /plate tree|dumbbell rack|kettlebell rack/i.test(p.name) },
  core: { zone: 'Strength Machines', test: (p) => /abdominal|reverse crunch/i.test(p.name) },
};
const ZONE_ORDER = ['Racks & Smith', 'Strength Machines', 'Lower Body', 'Cable & Functional', 'Benches & Free Weights'];

// A plan is a list of slots: [group, distinctModels, qtyEach]
function planFor(type, area, focus) {
  const has = (f) => focus.includes(f);
  let slots;
  if (type === 'home') {
    if (area < 20) slots = [['smith', 1, 1], ['bench', 1, 1]];
    else if (area < 40) slots = [['smith', 1, 1], ['functional', 1, 1], ['bench', 1, 1]];
    else if (area < 80) slots = [['smith', 1, 1], ['functional', 1, 1], ['bench', 1, 1], ['legpress', 1, 1], ['hip', 1, 1]];
    else slots = [['smith', 1, 1], ['rack', 1, 1], ['functional', 1, 1], ['bench', 2, 1], ['legpress', 1, 1], ['hacksquat', 1, 1], ['chest', 1, 1], ['back', 1, 1]];
  } else if (type === 'hotel') {
    if (area < 60) slots = [['functional', 1, 1], ['smith', 1, 1], ['bench', 1, 1], ['legpress', 1, 1], ['chest', 1, 1], ['back', 1, 1]];
    else if (area < 120) slots = [['functional', 1, 1], ['smith', 1, 1], ['bench', 2, 1], ['legpress', 1, 1], ['hip', 1, 1], ['chest', 1, 1], ['back', 1, 1], ['shoulder', 1, 1], ['legiso', 1, 1]];
    else slots = [['functional', 2, 1], ['smith', 1, 1], ['rack', 1, 1], ['bench', 2, 1], ['legpress', 1, 1], ['hacksquat', 1, 1], ['hip', 1, 1], ['chest', 2, 1], ['back', 2, 1], ['shoulder', 1, 1], ['legiso', 2, 1], ['arms', 1, 1]];
  } else if (type === 'studio') {
    if (area < 100) slots = [['rack', 1, 1], ['functional', 1, 1], ['bench', 2, 1], ['hip', 1, 1], ['legpress', 1, 1], ['back', 1, 1]];
    else if (area < 250) slots = [['rack', 2, 1], ['smith', 1, 1], ['functional', 1, 1], ['bench', 3, 1], ['hip', 1, 1], ['hacksquat', 1, 1], ['legpress', 1, 1], ['chest', 1, 1], ['back', 1, 1], ['legiso', 1, 1]];
    else slots = [['rack', 2, 1], ['smith', 1, 1], ['functional', 2, 1], ['bench', 3, 1], ['hip', 2, 1], ['hacksquat', 1, 1], ['legpress', 1, 1], ['chest', 2, 1], ['back', 2, 1], ['shoulder', 1, 1], ['legiso', 2, 1], ['arms', 1, 1]];
  } else { // commercial
    if (area < 200) slots = [['smith', 1, 1], ['rack', 1, 1], ['functional', 1, 1], ['bench', 2, 1], ['legpress', 1, 1], ['hip', 1, 1], ['chest', 1, 1], ['back', 1, 1], ['shoulder', 1, 1], ['legiso', 1, 1]];
    else if (area < 400) slots = [['smith', 1, 1], ['rack', 2, 1], ['functional', 2, 1], ['bench', 3, 1], ['legpress', 1, 1], ['hacksquat', 1, 1], ['hip', 1, 1], ['chest', 2, 1], ['back', 2, 1], ['shoulder', 1, 1], ['legiso', 2, 1], ['arms', 1, 1]];
    else if (area < 700) slots = [['smith', 2, 1], ['rack', 2, 1], ['functional', 2, 1], ['bench', 4, 1], ['legpress', 2, 1], ['hacksquat', 1, 1], ['hip', 2, 1], ['chest', 3, 1], ['back', 3, 1], ['shoulder', 2, 1], ['legiso', 3, 1], ['arms', 2, 1], ['core', 1, 1]];
    else if (area < 1200) slots = [['smith', 2, 1], ['rack', 3, 1], ['functional', 3, 1], ['bench', 5, 1], ['legpress', 2, 1], ['hacksquat', 2, 1], ['hip', 2, 1], ['chest', 4, 1], ['back', 4, 1], ['shoulder', 2, 1], ['legiso', 4, 1], ['arms', 2, 1], ['core', 1, 1], ['storage', 1, 2]];
    else slots = [['smith', 3, 1], ['rack', 4, 1], ['functional', 4, 1], ['bench', 6, 1], ['legpress', 3, 1], ['hacksquat', 2, 1], ['hip', 3, 1], ['chest', 5, 1], ['back', 5, 1], ['shoulder', 3, 1], ['legiso', 5, 1], ['arms', 3, 1], ['core', 2, 1], ['storage', 1, 3]];
  }
  // Focus boosts: extra distinct models in the chosen direction.
  const boost = (group, n) => {
    const slot = slots.find((s) => s[0] === group);
    if (slot) slot[1] += n; else slots.push([group, n, 1]);
  };
  if (has('lower')) { boost('hip', 1); boost('hacksquat', 1); if (area >= 40) boost('legiso', 1); }
  if (has('functional')) boost('functional', area >= 150 ? 2 : 1);
  if (has('strength')) { boost('chest', 1); boost('back', 1); if (area >= 100) boost('shoulder', 1); }
  if (has('freeweights')) { boost('bench', area >= 150 ? 2 : 1); boost('rack', 1); boost('storage', 1); }
  return slots;
}

function pickModels(products, group, count, used, prefs) {
  const pool = products.filter((p) => GROUPS[group].test(p) && !used.has(p.model) && Number(p.priceUsd) > 0);
  if (!pool.length) return [];
  const prices = pool.map((p) => Number(p.priceUsd)).sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)];
  const scored = pool.map((p) => {
    let score = 0;
    if (prefs.series && p.series === prefs.series) score -= 100000;
    // Budget-tight buyers get cheaper picks; otherwise prefer near-median
    // catalog models (avoid the cheapest outlier and the flagship).
    score += prefs.cheap ? Number(p.priceUsd) : Math.abs(Number(p.priceUsd) - median);
    return { p, score };
  }).sort((a, b) => a.score - b.score || a.p.model.localeCompare(b.p.model));
  const picked = [];
  const seenNames = new Set();
  // First pass: distinct product names for variety, then fill.
  for (const { p } of scored) {
    if (picked.length >= count) break;
    if (seenNames.has(p.name)) continue;
    seenNames.add(p.name); picked.push(p);
  }
  for (const { p } of scored) {
    if (picked.length >= count) break;
    if (!picked.includes(p)) picked.push(p);
  }
  picked.forEach((p) => used.add(p.model));
  return picked;
}

function buildRecommendation(products, input) {
  const type = GYM_TYPES[input.gymType] ? input.gymType : 'commercial';
  const area = Math.max(5, Math.min(10000, Number(input.areaM2) || 100));
  const focus = (Array.isArray(input.focus) ? input.focus : [input.focus]).filter((f) => FOCUS_LABELS[f]);
  if (!focus.length) focus.push('balanced');
  const users = Math.max(0, Math.min(10000, Number(input.users) || 0));
  const budget = BUDGETS[input.budget] || BUDGETS[''];
  const series = ['W1', 'W2', 'W3', 'W4', 'W5'].includes(input.series) ? input.series : '';
  const prefs = { series, cheap: Boolean(budget.max && budget.max <= 15000) };

  const slots = planFor(type, area, focus);
  // Busy commercial floors: duplicate the highest-traffic stations.
  if (type === 'commercial' && users >= 300) {
    for (const s of slots) if (['bench', 'functional', 'rack'].includes(s[0])) s[2] += 1;
  }
  const used = new Set();
  let items = [];
  for (const [group, count, qty] of slots) {
    for (const p of pickModels(products, group, count, used, prefs)) {
      items.push({
        group, zone: GROUPS[group].zone, model: p.model, name: p.name, series: p.series,
        category: p.category, slug: p.slug, image: p.image || '/assets/illustrative-gym.png',
        qty, unitPriceUsd: Number(p.priceUsd) || 0,
        specs: (p.specifications || []).slice(0, 3),
      });
    }
  }
  const total = () => items.reduce((sum, i) => sum + i.unitPriceUsd * i.qty, 0);
  // Fit the stated budget: swap expensive picks for cheaper same-group
  // alternatives first, then trim quantities, then drop lowest-priority
  // (last-planned) items, keeping a sensible minimum list.
  let budgetNote = '';
  if (budget.max && total() > budget.max) {
    for (let guard = 0; guard < 60 && total() > budget.max; guard += 1) {
      const sorted = [...items].sort((a, b) => b.unitPriceUsd - a.unitPriceUsd);
      let swapped = false;
      for (const item of sorted) {
        const alt = products
          .filter((p) => GROUPS[item.group].test(p) && !used.has(p.model) && Number(p.priceUsd) > 0 && Number(p.priceUsd) < item.unitPriceUsd)
          .sort((a, b) => Number(a.priceUsd) - Number(b.priceUsd))[0];
        if (alt) {
          used.delete(item.model); used.add(alt.model);
          Object.assign(item, { model: alt.model, name: alt.name, series: alt.series, category: alt.category, slug: alt.slug, image: alt.image || item.image, unitPriceUsd: Number(alt.priceUsd), specs: (alt.specifications || []).slice(0, 3) });
          swapped = true; break;
        }
      }
      if (!swapped) break;
    }
    while (total() > budget.max && items.some((i) => i.qty > 1)) {
      const item = [...items].filter((i) => i.qty > 1).sort((a, b) => b.unitPriceUsd - a.unitPriceUsd)[0];
      item.qty -= 1;
    }
    while (total() > budget.max && items.length > 3) items.pop();
    budgetNote = total() <= budget.max
      ? `Models were selected to stay within your stated budget range (${budget.label}) at catalog reference prices.`
      : `Even the most compact suitable list is above your stated budget range (${budget.label}) at catalog reference prices — WDER can confirm a phased plan or alternatives.`;
  }
  items = items.map((i) => ({ ...i, lineTotalUsd: i.unitPriceUsd * i.qty }));
  const zones = ZONE_ORDER
    .map((zone) => ({ zone, items: items.filter((i) => i.zone === zone) }))
    .filter((z) => z.items.length);
  const units = items.reduce((sum, i) => sum + i.qty, 0);
  const notes = [
    `Planned for a ${GYM_TYPES[type].toLowerCase()} of about ${Math.round(area)} m² (${Math.round(area * 10.7639).toLocaleString('en-US')} ft²): ${items.length} models, ${units} units across ${zones.length} zones.`,
    area < 40
      ? 'Compact spaces work best with multi-function stations (Smith / functional trainer) and one adjustable bench; keep at least 0.8–1 m clear around each station.'
      : 'Allow roughly 4–8 m² per strength station including circulation, and keep free-weight and cable zones apart from walkways. Final layout depends on ceiling height, doors and columns — share a floor plan for a checked layout.',
    'Prices are WDER catalog references in USD. Final quotation, freight, MOQ, customization and lead time are to be confirmed for your order.',
  ];
  if (budgetNote) notes.push(budgetNote);
  if (input.customization) notes.push('Customization requested: 25 frame powder-coating colors and 19 cushion leathers are available — see lifefitnesssupply.com/customization and confirm color codes with your quote.');
  return {
    needs: {
      gymType: type, gymTypeLabel: GYM_TYPES[type], areaM2: Math.round(area),
      areaFt2: Math.round(area * 10.7639), focus, focusLabels: focus.map((f) => FOCUS_LABELS[f]),
      users: users || null, budget: input.budget || '', budgetLabel: budget.label,
      series: series || null, customization: Boolean(input.customization),
      country: String(input.country || '').slice(0, 120),
    },
    zones, items, units,
    totalUsd: total(),
    notes,
    generatedAt: new Date().toISOString(),
  };
}

// ---------- Minimal PDF generator (text, multi-page, Helvetica) ----------
function pdfEscape(text) {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, (ch) => ({ '²': '2', '·': '-', '—': '-', '–': '-', '✓': 'v', '×': 'x' }[ch] || ''))
    .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}
const money = (v) => `$${Number(v || 0).toLocaleString('en-US')}`;

function generatePdf(rec, contact = {}) {
  const W = 595; const H = 842; const M = 48; // A4
  const pages = [];
  let ops = [];
  let y = H - M;
  const newPage = () => { pages.push(ops.join('\n')); ops = []; y = H - M; header(); };
  const header = () => {
    ops.push('0.086 0.302 0.212 rg', `0 ${H - 64} ${W} 64 re f`, '1 1 1 rg');
    ops.push(`BT /F2 20 Tf ${M} ${H - 42} Td (WDER Fitness Equipment) Tj ET`);
    ops.push(`BT /F1 10 Tf ${M} ${H - 56} Td (Commercial gym equipment - lifefitnesssupply.com) Tj ET`);
    ops.push('0.1 0.1 0.1 rg');
    y = H - 96;
  };
  const ensure = (need) => { if (y - need < M + 28) newPage(); };
  const text = (str, x, size = 10, bold = false, color = null) => {
    if (color) ops.push(color);
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${pdfEscape(str)}) Tj ET`);
    if (color) ops.push('0.1 0.1 0.1 rg');
  };
  const line = (str, size = 10, bold = false, gap = 15, x = M) => { ensure(gap); text(str, x, size, bold); y -= gap; };
  const para = (str, size = 10, gap = 14) => { for (const l of wrapText(str, 92)) line(l, size, false, gap); };
  const rule = () => { ensure(10); ops.push('0.8 0.82 0.8 RG', `1 w ${M} ${y + 4} m ${W - M} ${y + 4} l S`); y -= 8; };

  header();
  line('Your gym equipment list', 20, true, 26);
  line(`Generated ${new Date(rec.generatedAt).toISOString().slice(0, 10)} for ${contact.name || 'you'}${contact.email ? ` (${contact.email})` : ''}`, 10, false, 20);
  const n = rec.needs;
  line('Your requirements', 13, true, 19);
  para(`Gym type: ${n.gymTypeLabel}   |   Floor area: about ${n.areaM2} m2 (${n.areaFt2.toLocaleString('en-US')} ft2)   |   Focus: ${n.focusLabels.join(', ')}`);
  para(`Users/members: ${n.users || 'not specified'}   |   Budget: ${n.budgetLabel}   |   Preferred series: ${n.series || 'any'}   |   Country: ${n.country || 'not specified'}${n.customization ? '   |   Customization colors: yes' : ''}`);
  y -= 6;
  for (const zone of rec.zones) {
    ensure(46);
    line(zone.zone, 13, true, 18);
    // Table header
    ensure(16);
    text('Model', M, 9, true); text('Equipment', M + 92, 9, true);
    text('Qty', W - M - 150, 9, true); text('Catalog ref.', W - M - 118, 9, true); text('Line total', W - M - 52, 9, true);
    y -= 6; rule();
    for (const item of zone.items) {
      const nameLines = wrapText(`${item.name} (${item.series} series)`, 44);
      ensure(14 * nameLines.length + 4);
      text(item.model, M, 9.5);
      nameLines.forEach((l, idx) => { if (idx) y -= 12; text(l, M + 92, 9.5); });
      const rowY = y + 12 * (nameLines.length - 1);
      const saved = y; y = rowY;
      text(String(item.qty), W - M - 150, 9.5);
      text(money(item.unitPriceUsd), W - M - 118, 9.5);
      text(money(item.lineTotalUsd), W - M - 52, 9.5);
      y = saved - 15;
    }
    y -= 8;
  }
  rule();
  line(`Estimated total (catalog reference): ${money(rec.totalUsd)} USD  -  ${rec.items.length} models, ${rec.units} units`, 12, true, 22);
  line('Planning notes', 13, true, 19);
  for (const note of rec.notes) { para(`- ${note}`); y -= 2; }
  y -= 6;
  line('Next steps', 13, true, 19);
  para('Reply to this email or message WDER on WhatsApp (+86 136 1642 7825) with this list and your destination country. WDER will confirm the final quotation, freight, MOQ, customization colors and lead time for your order. You can also adjust quantities or swap models - the full 335-model catalog is at lifefitnesssupply.com/products.');
  para('Disclaimer: this list is an automated planning suggestion based on the details you entered. Catalog prices are references in USD, not a final quotation. Confirm specifications, quantities and commercial terms before ordering.');
  pages.push(ops.join('\n'));

  // Assemble objects with correct xref offsets.
  const objects = [];
  const add = (body) => { objects.push(body); return objects.length; };
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const pageIds = [];
  const contentIds = pages.map((content) => add(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`));
  // Pages object id reserved after contents
  const pagesId = objects.length + pages.length + 1;
  pages.forEach((content, i) => {
    const footer = `BT /F1 8 Tf ${M} 30 Td (WDER Fitness Equipment - wderfitness@gmail.com - WhatsApp +86 136 1642 7825) Tj ET\nBT /F1 8 Tf ${W - M - 60} 30 Td (Page ${i + 1} of ${pages.length}) Tj ET`;
    // footer appended via second content stream reference is complex; instead
    // merge by rewriting the content object:
    const merged = `${content}\n0.45 0.45 0.45 rg\n${footer}`;
    objects[contentIds[i] - 1] = `<< /Length ${Buffer.byteLength(merged)} >>\nstream\n${merged}\nendstream`;
    pageIds.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${fontId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`));
  });
  const pagesObjId = add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`);
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, i) => {
    offsets[i] = Buffer.byteLength(pdf);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

const RECOMMEND_FAQS = [
  { question: 'How does the WDER equipment recommendation work?', answer: 'Tell us your gym type (home, commercial, hotel or studio), floor area, training focus and budget range. The tool instantly builds a zoned equipment list from real WDER catalog models with quantities and catalog reference prices, shows it on screen, and emails you the same list as a PDF.' },
  { question: 'Is the PDF list a final quotation?', answer: 'No. Prices in the list are WDER catalog references in USD. Your final quotation, freight, MOQ, customization and lead time are confirmed by the WDER team for your destination and order quantity.' },
  { question: 'Can I change the recommended models or quantities?', answer: 'Yes. Add the list to your inquiry cart in one click, adjust quantities, or reply to the email / message WDER on WhatsApp to swap models across the W1-W5 series before a quote is confirmed.' },
  { question: 'What floor area should I enter?', answer: 'Enter the usable training area, not the whole building. As a planning guide, allow roughly 4-8 m2 per strength station including circulation; compact home gyms usually start with a multi-function Smith or functional trainer plus an adjustable bench.' },
  { question: 'Can the equipment be customized with my colors or logo?', answer: 'WDER offers 25 frame powder-coating colors and 19 cushion leather options, and private-label topics can be discussed. Tick the customization option in the form and confirm color codes with your quotation.' },
];

module.exports = { buildRecommendation, generatePdf, GYM_TYPES, FOCUS_LABELS, BUDGETS, RECOMMEND_FAQS };
