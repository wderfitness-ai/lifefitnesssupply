// Per-product SEO generation (2027-01-01 audit fix I1/I4/G5).
// Every product gets a unique Title / Meta Description / H1 built from its
// real catalog data (name, model, series, category, specifications, catalog
// reference price). No invented parameters: spec highlights are parsed from
// the catalog specification strings only.
'use strict';

function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function parseSpecs(product) {
  const specs = Array.isArray(product.specifications) ? product.specifications : [];
  const out = { size: '', stack: '', weight: '', raw: specs };
  for (const spec of specs) {
    const i = String(spec).indexOf(':');
    if (i < 0) continue;
    const label = String(spec).slice(0, i).trim().toLowerCase();
    const value = String(spec).slice(i + 1).trim();
    if (label === 'size' && !out.size) out.size = value.replace(/\s+/g, '').replace(/\*/g, '×');
    else if (label === 'stack' && !out.stack) out.stack = value.replace(/\s+/g, ' ');
    else if ((label.startsWith('n.w') || label === 'weight') && !out.weight) out.weight = value;
  }
  return out;
}

// Short factual differentiator, e.g. "80KGX2 stack" / "1915×1775×2395mm".
function specHighlightEn(product) {
  const s = parseSpecs(product);
  if (s.stack) return `${s.stack.replace(/kgs?/i, 'kg')} weight stack`;
  if (s.size) return `${s.size} footprint`;
  if (s.weight) return `${s.weight} catalog weight`;
  return `${product.series} series build`;
}
function specHighlightEs(product) {
  const s = parseSpecs(product);
  if (s.stack) return `lastre de ${s.stack.replace(/kgs?/i, 'kg')}`;
  if (s.size) return `medidas ${s.size}`;
  if (s.weight) return `peso de catálogo ${s.weight}`;
  return `serie ${product.series}`;
}

function fitTitle(candidates, max = 60) {
  for (const c of candidates) if (c.length <= max) return c;
  // Last resort: trim the shortest candidate at a word boundary, keep model.
  const shortest = candidates.slice().sort((a, b) => a.length - b.length)[0];
  return shortest.slice(0, max).replace(/\s+\S*$/, '').trim();
}

// Assemble a description inside [min,max] chars by adding optional clauses.
function fitDescription(core, clauses, min = 140, max = 160) {
  let text = core;
  for (const clause of clauses) {
    if (text.length >= min) break;
    const next = `${text} ${clause}`;
    if (next.length <= max) text = next;
  }
  if (text.length > max) {
    const cut = text.slice(0, max - 1);
    const sentence = cut.lastIndexOf('. ');
    text = sentence >= 105 ? cut.slice(0, sentence + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
  }
  return text;
}

const CATEGORY_EN = {
  'Strength Machines': 'commercial strength machine',
  'Racks & Smith Machines': 'commercial rack station',
  'Lower Body Strength': 'lower-body strength machine',
  'Benches & Free Weights': 'free-weight station',
  'Strength & Accessories': 'strength training station',
};
const CATEGORY_ES = {
  'Strength Machines': 'máquina de fuerza profesional',
  'Racks & Smith Machines': 'rack profesional',
  'Lower Body Strength': 'máquina de pierna y glúteo',
  'Benches & Free Weights': 'banco y peso libre profesional',
  'Strength & Accessories': 'estación de fuerza profesional',
};

function money(v) { return `$${Number(v || 0).toLocaleString('en-US')}`; }

function productSeoEn(product) {
  const name = product.name;
  const model = product.model;
  const series = product.series;
  const cat = CATEGORY_EN[product.category] || 'commercial gym equipment';
  const spec = specHighlightEn(product);
  const price = money(product.priceUsd);
  const variant = hashCode(model) % 6;
  const titleCandidates = [
    `${name} ${model} Manufacturer | WDER`,
    `Custom ${name} ${model} | WDER`,
    `Commercial ${name} ${model} | WDER`,
    `${name} ${model} – Dealer Pricing | WDER`,
    `${name} ${model} for US Gyms | WDER`,
    `${series} ${name} ${model} | WDER`,
  ];
  // Rotate starting variant for template diversity; model keeps it unique.
  const rotated = titleCandidates.slice(variant).concat(titleCandidates.slice(0, variant));
  rotated.push(`${name} ${model} | WDER`);
  const title = fitTitle(rotated);
  const cores = [
    `${name} ${model} (${series} ${cat}) with ${spec}. ${price} USD reference — dealer and container pricing for US gyms.`,
    `${name} ${model} factory-direct: ${series} series, ${spec}, ${price} USD reference. Private label available.`,
    `${model} ${name} for US dealers and gym owners: ${spec}, ${price} USD reference. Quote with freight to your port.`,
    `WDER ${name} ${model}: ${series} ${cat}, ${spec}, ${price} USD reference. Wholesale and agent pricing on request.`,
  ];
  const description = fitDescription(cores[variant % cores.length], [
    'Ships to US ports.',
    'OEM/private label on request.',
    '25 frame colors + 19 cushion leathers.',
    'MOQ and freight confirmed per quote.',
    'Ask for a quote.',
    'Factory-direct supply.',
  ]);
  return { title, description, h1: `${name} ${model}` };
}

function productSeoEs(product, nameEs, catLabelEs) {
  const name = nameEs;
  const model = product.model;
  const series = product.series;
  const cat = CATEGORY_ES[product.category] || 'equipamiento profesional';
  const spec = specHighlightEs(product);
  const price = money(product.priceUsd);
  const variant = hashCode(model) % 6;
  const titleCandidates = [
    `${name} ${model} fabricante | WDER`,
    `${name} ${model} personalizado | WDER`,
    `${name} ${model} para gimnasios | WDER`,
    `${name} profesional ${model} | WDER`,
    `${name} ${model} – precio distribuidor | WDER`,
    `${name} ${model} serie ${series} | WDER`,
  ];
  const rotated = titleCandidates.slice(variant).concat(titleCandidates.slice(0, variant));
  rotated.push(`${name} ${model} | WDER`);
  const title = fitTitle(rotated);
  const cores = [
    `${name} ${model} (${cat}, serie ${series}) con ${spec}. Referencia ${price} USD: precio de distribuidor para LatAm.`,
    `${name} ${model} directo de fábrica: serie ${series}, ${spec}, referencia ${price} USD. Marca propia disponible.`,
    `${model} ${name} para distribuidores y gimnasios de LatAm: ${spec}, ${price} USD de referencia. Pide presupuesto.`,
    `WDER ${name} ${model}: serie ${series}, ${spec}, referencia ${price} USD. Precio por contenedor a tu puerto.`,
  ];
  const description = fitDescription(cores[variant % cores.length], [
    'Envío a puertos de LatAm.',
    'Marca propia / OEM a pedido.',
    '25 colores + 19 tapicerías.',
    'Cantidad mínima a confirmar.',
    'Pide tu presupuesto.',
    'Directo de fábrica.',
    'Atención en español.',
  ]);
  return { title, description, h1: `${name} ${model}` };
}

// Secondary heading (H2 under H1) highlighting manufacturer + customization
// core advantages (Abner 2027-01-01). Wording rotates by model hash and is
// differentiated by category, series and real catalog spec highlight, so the
// 335 pages do not share identical boilerplate.
const ADVANTAGE_EN = {
  'Strength Machines': 'commercial-grade selectorized/plate-loaded build for high-traffic floors',
  'Racks & Smith Machines': 'heavy-duty rack station built for daily commercial lifting',
  'Lower Body Strength': 'lower-body workhorse for leg and glute zones that members queue for',
  'Benches & Free Weights': 'free-weight staple sized for commercial dumbbell and bench areas',
  'Strength & Accessories': 'versatile strength station for cable, functional and accessory zones',
};
const ADVANTAGE_ES = {
  'Strength Machines': 'construcción profesional para salas de alto tránsito',
  'Racks & Smith Machines': 'rack reforzado para entrenamiento comercial diario',
  'Lower Body Strength': 'equipo clave de pierna y glúteo para la zona más demandada',
  'Benches & Free Weights': 'básico de peso libre para zonas de mancuernas y bancos',
  'Strength & Accessories': 'estación versátil para poleas, funcional y accesorios',
};

function productSubtitleEn(product) {
  const series = product.series;
  const spec = specHighlightEn(product);
  const adv = ADVANTAGE_EN[product.category] || 'commercial-grade build for serious gym floors';
  const templates = [
    `Factory-Direct Manufacturer · Custom Frame Colors, Pads & Logo · ${series} Series Dealer Container Pricing`,
    `Made by WDER, No Middleman · 25 Frame Colors + 19 Cushion Leathers · OEM / Private Label Ready`,
    `Direct From the Manufacturer · Customize Colors & Branding · ${spec} · Wholesale Pricing for US Dealers`,
    `Manufacturer-Direct ${series} Series · ${adv} · Custom Finish to Match Your Gym Brand`,
    `Factory Pricing, Custom Built · Powder-Coat Colors, Logo & Packaging Options · Mixed-Container Loads`,
    `WDER Manufacturer Supply · ${adv} · Private Label and Territory Pricing on Request`,
  ];
  return templates[hashCode(product.model) % templates.length];
}

function productSubtitleEs(product) {
  const series = product.series;
  const spec = specHighlightEs(product);
  const adv = ADVANTAGE_ES[product.category] || 'construcción profesional para gimnasios exigentes';
  const templates = [
    `Fabricante directo · Colores, tapicería y logo personalizados · Serie ${series} precio distribuidor por contenedor`,
    `Directo de fábrica, sin intermediarios · 25 colores de chasis + 19 tapicerías · Marca propia / OEM`,
    `Del fabricante a tu gimnasio · Personaliza colores y marca · ${spec} · Precio mayorista para LatAm`,
    `Serie ${series} directo del fabricante · ${adv} · Acabado a medida para tu marca`,
    `Precio de fábrica, hecho a medida · Pintura, logo y empaque personalizados · Contenedor mixto`,
    `Suministro directo WDER · ${adv} · Marca propia y precio por país a consultar`,
  ];
  return templates[hashCode(product.model) % templates.length];
}

// Generic length guards for non-product pages (audit I4/I5).
function clampTitle(title, max = 60) {
  let t = String(title || '').trim();
  if (t.length <= max) return t;
  // Keep a short brand suffix when possible (differentiates blog vs video
  // pages with the same headline); otherwise drop it for core keywords.
  const suffixMatch = t.match(/\s*(\|\s*(?:Blog |Vídeo |Video )?WDER[^|]*)$/i);
  const noSuffix = t.replace(/\s*\|\s*[^|]*WDER[^|]*$/i, '').trim();
  if (suffixMatch && noSuffix.length >= 25) {
    const suffix = ` ${suffixMatch[1].trim()}`;
    if (suffix.length <= 16) {
      const core = noSuffix.slice(0, max - suffix.length).replace(/\s+\S*$/, '').replace(/[:;,-–]+$/, '').trim();
      if (core.length >= 25) return core + suffix;
    }
  }
  if (noSuffix.length <= max && noSuffix.length >= 25) return noSuffix;
  const base = noSuffix.length >= 25 ? noSuffix : t;
  // Prefer cutting at a colon/dash boundary that keeps a complete phrase.
  for (const sep of [': ', ' – ', ' - ', ', ']) {
    const idx = base.indexOf(sep);
    if (idx >= 30 && idx <= max) return base.slice(0, idx).trim();
  }
  return base.slice(0, max).replace(/\s+\S*$/, '').trim();
}
function clampDescription(description, max = 160) {
  const d = String(description || '').trim();
  if (d.length <= max) return d;
  const cut = d.slice(0, max - 1);
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (sentence >= 110) return cut.slice(0, sentence + 1);
  return `${cut.replace(/\s+\S*$/, '')}…`;
}

// Portuguese (Brazil) variants, added 2027-01-02 for /pt/ site.
function specHighlightPt(product) {
  const s = parseSpecs(product);
  if (s.stack) return `bateria de ${s.stack.replace(/kgs?/i, 'kg')}`;
  if (s.size) return `medidas ${s.size}`;
  if (s.weight) return `peso de catálogo ${s.weight}`;
  return `série ${product.series}`;
}
const CATEGORY_PT = {
  'Strength Machines': 'máquina de musculação profissional',
  'Racks & Smith Machines': 'rack profissional',
  'Lower Body Strength': 'máquina de pernas e glúteos',
  'Benches & Free Weights': 'banco e peso livre profissional',
  'Strength & Accessories': 'estação de força profissional',
};
function productSeoPt(product, namePt) {
  const name = namePt;
  const model = product.model;
  const series = product.series;
  const cat = CATEGORY_PT[product.category] || 'equipamento profissional';
  const spec = specHighlightPt(product);
  const price = money(product.priceUsd);
  const variant = hashCode(model) % 6;
  const titleCandidates = [
    `${name} ${model} fabricante | WDER`,
    `${name} ${model} personalizado | WDER`,
    `${name} ${model} para academias | WDER`,
    `${name} profissional ${model} | WDER`,
    `${name} ${model} – preço distribuidor | WDER`,
    `${name} ${model} série ${series} | WDER`,
  ];
  const rotated = titleCandidates.slice(variant).concat(titleCandidates.slice(0, variant));
  rotated.push(`${name} ${model} | WDER`);
  const title = fitTitle(rotated);
  const cores = [
    `${name} ${model} (${cat}, série ${series}) com ${spec}. Referência ${price} USD: preço de distribuidor para o Brasil.`,
    `${name} ${model} direto da fábrica: série ${series}, ${spec}, referência ${price} USD. Marca própria disponível.`,
    `${model} ${name} para distribuidores e academias do Brasil: ${spec}, ${price} USD de referência. Peça orçamento.`,
    `WDER ${name} ${model}: série ${series}, ${spec}, referência ${price} USD. Preço por contêiner até seu porto.`,
  ];
  const description = fitDescription(cores[variant % cores.length], [
    'Envio para portos do Brasil.',
    'Marca própria / OEM sob consulta.',
    '25 cores + 19 estofados.',
    'Quantidade mínima a confirmar.',
    'Peça seu orçamento.',
    'Direto da fábrica.',
    'Atendimento em português.',
  ]);
  return { title, description, h1: `${name} ${model}` };
}
const ADVANTAGE_PT = {
  'Strength Machines': 'construção profissional para salões de alto movimento',
  'Racks & Smith Machines': 'rack reforçado para treino comercial diário',
  'Lower Body Strength': 'equipamento-chave de pernas e glúteos para a área mais disputada',
  'Benches & Free Weights': 'básico de peso livre para áreas de halteres e bancos',
  'Strength & Accessories': 'estação versátil para polias, funcional e acessórios',
};
function productSubtitlePt(product) {
  const series = product.series;
  const spec = specHighlightPt(product);
  const adv = ADVANTAGE_PT[product.category] || 'construção profissional para academias exigentes';
  const templates = [
    `Fabricante direto · Cores, estofado e logo personalizados · Série ${series} preço distribuidor por contêiner`,
    `Direto da fábrica, sem intermediário · 25 cores de estrutura + 19 estofados · Marca própria / OEM`,
    `Da fábrica para sua academia · Personalize cores e marca · ${spec} · Preço de atacado para o Brasil`,
    `Série ${series} direto do fabricante · ${adv} · Acabamento sob medida para sua marca`,
    `Preço de fábrica, feito sob medida · Pintura, logo e embalagem personalizados · Contêiner misto`,
    `Fornecimento direto WDER · ${adv} · Marca própria e preço por região sob consulta`,
  ];
  return templates[hashCode(product.model) % templates.length];
}

module.exports = { productSeoEn, productSeoEs, productSeoPt, productSubtitleEn, productSubtitleEs, productSubtitlePt, clampTitle, clampDescription, parseSpecs };
