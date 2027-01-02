const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const tls = require('node:tls');
const BLOG_POSTS = require('./blog-posts.js');
const CUSTOMIZATION = require('./customization.js');
const { buildRecommendation, generatePdf, RECOMMEND_FAQS } = require('./recommend.js');
const ES_SITE = require('./lang-es.js');
const PT_SITE = require('./lang-pt.js');
const { productSeoEn, productSubtitleEn, clampTitle, clampDescription } = require('./product-seo.js');
const esCtx = (data) => ({ data, escapeHtml, siteUrl, CUSTOMIZATION });
const ptCtx = esCtx;

// GSC 2027-01-02: schema.org datetime values (uploadDate, datePublished,
// dateModified) must be full ISO 8601 with a timezone. Date-only values get
// 10:00 Asia/Shanghai on their real publish date; values that already carry
// a timezone are re-expressed in +08:00, preserving the instant.
const isoDateTime = (value) => {
  if (!value) return value;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T10:00:00+08:00`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) return `${s.length === 16 ? `${s}:00` : s}+08:00`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return `${new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 19)}+08:00`;
};

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
// Vercel's deployment filesystem is read-only except for /tmp, so writable
// runtime state (the JSON database and video uploads) must live there when
// running on Vercel. Seed/catalog files are still read from DATA_DIR.
const WRITABLE_DIR = process.env.VERCEL ? path.join('/tmp', 'lifefitnesssupply') : ROOT;
const DB_FILE = process.env.VERCEL
  ? path.join(WRITABLE_DIR, 'data', 'site.json')
  : path.join(DATA_DIR, 'site.json');
const UPLOAD_DIR = process.env.VERCEL
  ? path.join(WRITABLE_DIR, 'uploads', 'videos')
  : path.join(ROOT, 'uploads', 'videos');
const MAX_JSON_BYTES = 1_000_000;
const MAX_VIDEO_BYTES = 70 * 1024 * 1024;
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const sessions = new Map();
const loginAttempts = new Map();
const recommendHits = new Map();

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const source = fs.readFileSync(filePath, 'utf8');
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || Object.hasOwn(process.env, match[1])) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value.replace(/\\n/g, '\n');
  }
}
loadEnvFile(path.join(ROOT, '.env'));
loadEnvFile(path.join(ROOT, '.env.local'));
const PORT = Number(process.env.PORT || 3000);
const DEFAULT_SITE_URL = (process.env.SITE_URL || (process.env.VERCEL ? 'https://www.lifefitnesssupply.com' : `http://localhost:${PORT}`)).replace(/\/$/, '');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const pending = 'To be confirmed';
const demoProduct = 'sq7001';

function initialDatabase() {
  const seedPath = path.join(DATA_DIR, 'site-seed.json');
  if (fs.existsSync(seedPath)) {
    const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
    seed.admins = [];
    seed.inquiries = [];
    seed.recommendations = [];
    seed.settings.contactEmail = (!seed.settings.contactEmail || seed.settings.contactEmail === 'To be provided') ? 'wderfitness@gmail.com' : seed.settings.contactEmail;
    seed.settings.whatsapp = (!seed.settings.whatsapp || seed.settings.whatsapp === 'To be provided') ? '+86 136 1642 7825' : seed.settings.whatsapp;
    return seed;
  }
  const catalogPath = path.join(DATA_DIR, 'catalog-products.json');
  const products = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const videoId = 'demo-commercial-strength-floor';
  return {
    version: 1,
    settings: {
      brandName: 'WDER Fitness Equipment',
      companyIntro: 'WDER Fitness Equipment supplies commercial strength equipment, free weights and gym packages for distributors, importers, gym operators and private-label fitness brands, with OEM and export project support.',
      contactEmail: 'To be provided',
      whatsapp: 'To be provided',
      siteUrl: DEFAULT_SITE_URL,
      defaultSeoTitle: 'WDER Fitness Equipment | Commercial Gym Equipment & OEM Supply',
      defaultSeoDescription: 'Explore commercial strength equipment, free weights and gym packages from WDER Fitness Equipment. Review catalog models and request an OEM or project quotation.',
      supportedLocales: ['en', 'es'],
    },
    products,
    videos: [{
      id: videoId,
      slug: videoId,
      title: 'Planning a Commercial Strength Training Floor',
      theme: 'A practical checklist for organizing a commercial strength area',
      buyer: 'Gym owners, project buyers and fitness equipment distributors',
      script: 'When planning a strength training area, start with the activities your members need to support. Group stations by use, check the available floor area, and leave clear paths for movement and supervision.\n\nFor each candidate product, confirm its dimensions, installation requirements, included accessories and commercial terms with the supplier. This WDER catalog example uses model WDER-W1-001 as a reference item. Its listed specifications and catalog price are available on the product page. Contact WDER to confirm whether it fits your project and to request a current quotation.',
      storyboard: [
        { scene: '01', visual: 'Wide view of a commercial strength floor. Add on-screen label: “Start with the training plan.”', duration: '0–5 sec' },
        { scene: '02', visual: 'Show a simple floor plan and clear walking paths. Avoid unverified measurements.', duration: '5–10 sec' },
        { scene: '03', visual: 'Feature the catalog image for WDER model WDER-W1-001 and its published specifications.', duration: '10–17 sec' },
        { scene: '04', visual: 'End card with “Request a project quotation” and the product inquiry link.', duration: '17–22 sec' },
      ],
      captions: 'Plan for use. Check the available floor area. Confirm dimensions and installation details. Ask WDER for a current project quotation.',
      transcript: 'When planning a strength training area, begin with the activities the space needs to support. Group equipment by use and check the available floor area and clear paths. Confirm dimensions, installation requirements, accessories and commercial terms for every product. The WDER-W1-001 specifications and catalog price shown on this page are from the supplied WDER catalog. Contact WDER to confirm current details and request a project quotation.',
      summary: 'A short buyer checklist covering use, floor planning and product detail confirmation. WDER-W1-001 is included as a catalog reference item. No performance or delivery claims are made.',
      keyPoints: ['Plan the space around intended training activities.', 'Check dimensions and movement paths against the project plan.', 'Confirm installation, accessories, MOQ and current commercial terms.'],
      productId: demoProduct,
      faqs: [
        { question: 'Are the product dimensions shown on this page?', answer: 'The catalog lists dimensions for WDER-W1-001. Confirm the fit against your project plan and request current details through the inquiry form.' },
        { question: 'Is the catalog price a final project quote?', answer: 'No. The displayed USD amount is a catalog reference. Freight, order quantity and project terms need confirmation.' },
      ],
      videoUrl: null,
      status: 'published',
      seoTitle: 'Commercial Strength Floor Planning | WDER Video',
      seoDescription: 'A practical buyer checklist for planning commercial strength areas, with an example product from the WDER catalog.',
      isDemo: true,
      createdAt: now(),
    }],
    articles: [
      {
        id: 'buyer-checklist-specifications', slug: 'what-to-confirm-before-ordering-gym-equipment',
        title: 'What to Confirm Before Ordering Commercial Gym Equipment',
        excerpt: 'A concise checklist for comparing product dimensions, configuration and quotation details.',
        body: 'Before selecting equipment for a commercial gym or studio, write down the intended use and the available floor area. Compare the listed dimensions and configuration with the project plan.\n\nAsk the supplier to confirm the model, accessories, customization options, minimum order quantity, price basis, freight and installation requirements. A catalog price can be useful for early planning, while the final project quotation should be confirmed for the actual order.\n\nWDER product pages display details available in the supplied catalog. Any missing item is labeled “To be confirmed” and should be verified before purchase.',
        status: 'published', seoTitle: 'Commercial Gym Equipment Buyer Checklist | WDER',
        seoDescription: 'A practical checklist for confirming dimensions, configuration, MOQ and project quotation terms before ordering gym equipment.', isDemo: true, createdAt: now(),
      },
      {
        id: 'catalog-price-questions', slug: 'how-to-read-a-fitness-equipment-catalog-price',
        title: 'How to Read a Fitness Equipment Catalog Price',
        excerpt: 'Use a listed USD amount as a reference, then confirm the order-specific details.',
        body: 'A catalog may show a product model, specifications and a USD amount. Check that the model and configuration match the item you need. Then ask the supplier to confirm the current quotation, order quantity, freight, payment terms and any installation requirements.\n\nThe WDER product catalog supplied for this site lists USD prices. It does not specify every project term on each product page, so the website labels the amounts as catalog references and asks buyers to confirm a final quotation.',
        status: 'published', seoTitle: 'How to Read a Fitness Equipment Catalog Price | WDER',
        seoDescription: 'Learn which product and order details to confirm when using a fitness equipment catalog price for project planning.', isDemo: true, createdAt: now(),
      },
    ],
    cases: [],
    faqs: [
      { id: 'faq-specifications', question: 'Where do the product specifications come from?', answer: 'The product pages use the model names, specifications and USD amounts in the WDER priced catalog supplied for this site. Missing details are marked “To be confirmed”.', status: 'published', isDemo: true },
      { id: 'faq-prices', question: 'Are catalog prices final delivered prices?', answer: 'No. The USD amounts are catalog references. Freight, order quantity and project terms need to be confirmed in a current quotation.', status: 'published', isDemo: true },
      { id: 'faq-moq', question: 'What is the minimum order quantity?', answer: 'MOQ is not provided in the current product catalog and is marked “To be confirmed”. Include the required models and quantities in an inquiry.', status: 'published', isDemo: true },
      { id: 'faq-customization', question: 'Can equipment be customized?', answer: 'Customization options are not confirmed on this website. Send the requested changes in an inquiry so they can be reviewed.', status: 'published', isDemo: true },
      { id: 'faq-delivery', question: 'What is the delivery lead time?', answer: 'A delivery lead time has not been provided. Ask for a confirmed lead time and shipping plan in your quotation.', status: 'published', isDemo: true },
    ],
    inquiries: [],
    admins: [],
    aiGenerations: [],
  };
}

function readDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const db = initialDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return db;
  }
  try {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    for (const name of ['settings', 'products', 'videos', 'articles', 'cases', 'faqs', 'inquiries', 'admins', 'aiGenerations', 'recommendations']) {
      if (db[name] === undefined) db[name] = name === 'settings' ? {} : [];
    }
    return db;
  } catch (error) {
    throw new Error(`Database file could not be read: ${error.message}`);
  }
}
let db = readDatabase();

function writeDatabase() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const temporary = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(db, null, 2));
  fs.renameSync(temporary, DB_FILE);
}

function normalizeText(value, max = 2000) {
  return String(value ?? '').trim().slice(0, max);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function send(res, status, payload, headers = {}) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': typeof payload === 'string' ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    ...headers,
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_JSON_BYTES) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function readRaw(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Video file is larger than the 70 MB upload limit.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function publicSettings() {
  const { brandName, companyIntro, contactEmail, whatsapp, siteUrl, defaultSeoTitle, defaultSeoDescription } = db.settings;
  return { brandName, companyIntro, contactEmail, whatsapp, siteUrl, defaultSeoTitle, defaultSeoDescription };
}

function siteUrl() {
  const stored = db.settings?.siteUrl; return String(process.env.SITE_URL || (stored && !/localhost|127\.0\.0\.1/.test(stored) ? stored : DEFAULT_SITE_URL)).replace(/\/$/, '');
}

function adminForEnv() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) return null;
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  let admin = db.admins.find((entry) => entry.username === username);
  if (!admin) {
    admin = { id: uid(), username, salt, passwordHash, createdAt: now() };
    db.admins.push(admin);
  } else {
    admin.salt = salt;
    admin.passwordHash = passwordHash;
  }
  writeDatabase();
  return admin;
}
const configuredAdmin = adminForEnv();

function getCookie(req, name) {
  const cookie = req.headers.cookie || '';
  const part = cookie.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : '';
}

function requireAdmin(req, res) {
  const token = getCookie(req, 'wder_session');
  const record = sessions.get(token);
  if (!record || record.expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    send(res, 401, { error: 'Please sign in to continue.' });
    return false;
  }
  record.expiresAt = Date.now() + SESSION_TTL_MS;
  return true;
}

function slugify(value) {
  return String(value || 'item').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';
}

function stripAdminData(data) {
  const copy = structuredClone(data);
  copy.admins = copy.admins.map(({ id, username, createdAt }) => ({ id, username, createdAt }));
  return copy;
}

function summarizeDashboard() {
  const sourceCounts = {};
  for (const inquiry of db.inquiries) {
    const source = inquiry.sourceVideoTitle || inquiry.sourcePage || '/contact';
    sourceCounts[source] = (sourceCounts[source] || 0) + 1;
  }
  return {
    totalInquiries: db.inquiries.length,
    newInquiries: db.inquiries.filter((item) => item.status === 'new').length,
    followUp: db.inquiries.filter((item) => item.status === 'follow_up').length,
    quoted: db.inquiries.filter((item) => item.status === 'quoted').length,
    won: db.inquiries.filter((item) => item.status === 'won').length,
    invalid: db.inquiries.filter((item) => item.status === 'invalid').length,
    sourceCounts,
  };
}


function buildMimeMessage({ from, to, replyTo, subject, text, attachment }) {
  const boundary = `wder-${crypto.randomBytes(12).toString('hex')}`;
  const headers = [
    `From: WDER Fitness Equipment <${from}>`, `To: ${to}`,
    replyTo ? `Reply-To: ${replyTo}` : null,
    `Subject: ${subject}`, 'MIME-Version: 1.0',
  ];
  let body;
  if (attachment) {
    const b64 = attachment.content.toString('base64').replace(/(.{76})/g, '$1\r\n');
    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    body = [
      `--${boundary}`,
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: 8bit', '',
      text, '',
      `--${boundary}`,
      `Content-Type: application/pdf; name="${attachment.filename}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${attachment.filename}"`, '',
      b64, '',
      `--${boundary}--`, '',
    ].join('\r\n');
  } else {
    headers.push('Content-Type: text/plain; charset=utf-8');
    body = text;
  }
  return [...headers.filter(Boolean), '', body].join('\r\n').replace(/^\./gm, '..');
}

function sendGmailMessage({ to, replyTo, subject, text, attachment }) {
  const user = process.env.GMAIL_USER || 'wderfitness@gmail.com';
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
  if (!pass) return Promise.resolve(null);
  const message = buildMimeMessage({ from: user, to, replyTo, subject, text, attachment });
  return new Promise((resolve) => {
    const socket = tls.connect(465, 'smtp.gmail.com', { servername: 'smtp.gmail.com' });
    let buffer = ''; let step = 0;
    const commands = [
      `EHLO lifefitnesssupply.com`,
      'AUTH LOGIN',
      Buffer.from(user).toString('base64'),
      Buffer.from(pass).toString('base64'),
      `MAIL FROM:<${user}>`,
      `RCPT TO:<${to}>`,
      'DATA',
      `${message}\r\n.`,
      'QUIT',
    ];
    const timer = setTimeout(() => { socket.destroy(); resolve({ status: 'failed', note: 'Gmail SMTP timeout.' }); }, 30000);
    socket.setEncoding('utf8');
    socket.on('data', (chunk) => {
      buffer += chunk;
      if (!/\r\n$/.test(buffer)) return;
      const linesIn = buffer.trim().split('\r\n'); buffer = '';
      const last = linesIn[linesIn.length - 1];
      if (/^\d{3}-/.test(last)) return;
      const code = Number(last.slice(0, 3));
      if (code >= 400) { clearTimeout(timer); socket.destroy(); resolve({ status: 'failed', note: `Gmail SMTP rejected (${code}).` }); return; }
      if (step >= commands.length) { clearTimeout(timer); socket.end(); resolve({ status: 'sent', note: 'Email sent via Gmail.' }); return; }
      socket.write(`${commands[step++]}\r\n`);
    });
    socket.on('error', (error) => { clearTimeout(timer); resolve({ status: 'failed', note: `Gmail SMTP error: ${error.message}.` }); });
  });
}

function sendGmailSmtp(inquiry, to) {
  const subject = `New website inquiry from ${inquiry.company} - lifefitnesssupply.com`;
  const lines = [
    'New WDER website inquiry', '',
    `Name: ${inquiry.name}`, `Company: ${inquiry.company}`,
    `Email: ${inquiry.email || 'Not provided'}`, `WhatsApp: ${inquiry.whatsapp || 'Not provided'}`,
    `Country: ${inquiry.country}`, `Product: ${inquiry.productName || 'Not specified'}`,
    `Quantity: ${inquiry.quantity}`, '', 'Project requirements:', inquiry.message, '',
    `Source: ${inquiry.sourcePage} ${inquiry.sourceVideoTitle || ''}`,
  ];
  return sendGmailMessage({ to, replyTo: inquiry.email || null, subject, text: lines.join('\r\n') })
    .then((result) => (result ? { status: result.status, note: result.status === 'sent' ? 'Email notification sent via Gmail.' : `${result.note} The inquiry was saved.` } : null));
}

async function sendInquiryEmail(inquiry) {
  const apiKey = process.env.EMAIL_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = db.settings.contactEmail;
  if (!to || to === 'To be provided') {
    return { status: 'not_sent', note: 'Email notification is not configured. The inquiry was saved.' };
  }
  const gmailResult = await sendGmailSmtp(inquiry, to);
  if (gmailResult) return gmailResult;
  if (!apiKey || !from) {
    try {
      const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', origin: 'https://www.lifefitnesssupply.com', referer: 'https://www.lifefitnesssupply.com/inquiry' },
        body: JSON.stringify({
          _subject: `New website inquiry from ${inquiry.company} - lifefitnesssupply.com`,
          _template: 'table',
          name: inquiry.name, company: inquiry.company, email: inquiry.email || 'Not provided',
          whatsapp: inquiry.whatsapp || 'Not provided', country: inquiry.country,
          product: inquiry.productName || 'Not specified', quantity: inquiry.quantity,
          message: inquiry.message, source: `${inquiry.sourcePage} ${inquiry.sourceVideoTitle || ''}`,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && String(data.success) === 'true') return { status: 'sent', note: 'Email notification sent.' };
      return { status: 'failed', note: `Email relay response: ${data.message || response.status}. The inquiry was saved.` };
    } catch (error) {
      return { status: 'failed', note: `Email relay error: ${error?.message || error}. The inquiry was saved.` };
    }
  }
  try {
    const response = await fetch(process.env.EMAIL_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `New website inquiry from ${inquiry.company}`,
        html: `<h2>New WDER website inquiry</h2><p><b>Name:</b> ${escapeHtml(inquiry.name)}</p><p><b>Company:</b> ${escapeHtml(inquiry.company)}</p><p><b>Email:</b> ${escapeHtml(inquiry.email || 'Not provided')}</p><p><b>WhatsApp:</b> ${escapeHtml(inquiry.whatsapp || 'Not provided')}</p><p><b>Country:</b> ${escapeHtml(inquiry.country)}</p><p><b>Product:</b> ${escapeHtml(inquiry.productName || 'Not specified')}</p><p><b>Quantity:</b> ${escapeHtml(inquiry.quantity)}</p><p><b>Need:</b> ${escapeHtml(inquiry.message).replace(/\n/g, '<br>')}</p><p><b>Source:</b> ${escapeHtml(inquiry.sourcePage)} ${escapeHtml(inquiry.sourceVideoTitle || '')}</p>`,
      }),
    });
    if (!response.ok) return { status: 'failed', note: 'Email provider did not accept the notification. The inquiry was saved.' };
    return { status: 'sent', note: 'Email notification sent.' };
  } catch {
    return { status: 'failed', note: 'Email notification could not be sent. The inquiry was saved.' };
  }
}

function aiPrompt(kind, input) {
  const product = db.products.find((item) => item.id === input.productId);
  const facts = product ? {
    name: product.name, model: product.model, series: product.series,
    specifications: product.specifications, catalogPriceUsd: product.priceUsd,
    application: product.application, customization: product.customization, moq: product.moq,
  } : null;
  const common = `You write accurate English B2B fitness equipment website content for WDER Fitness Equipment. Use only the supplied facts. Never invent certifications, factory details, customer stories, performance claims, prices, stock, delivery dates, dimensions, materials, MOQ, warranty, or shipping terms. If information is missing, say "To be confirmed". Use short, clear copy for international business buyers. Return one JSON object only.\nKnown site details: ${JSON.stringify({ brand: db.settings.brandName, companyIntro: db.settings.companyIntro, product: facts })}`;
  const prompts = {
    product: 'Return JSON with keys description, seoTitle, seoDescription. Write a concise factual product description, title and meta description for the selected product.',
    video: 'Return JSON with keys title, theme, buyer, script, storyboard, captions, transcript, summary, keyPoints, faqs. The storyboard must be an array of objects with scene, visual and duration. FAQs must be an array of question and answer objects. Do not claim a real video was generated.',
    article: 'Return JSON with keys title, excerpt, body, seoTitle, seoDescription. Write a useful buyer guide grounded in the supplied facts and generic procurement questions. Do not imply WDER has credentials or experience that are not supplied.',
    faq: 'Return JSON with keys question, answer, seoTitle, seoDescription. Answer one buyer question using only supplied facts.',
    seo: 'Return JSON with keys seoTitle and seoDescription for the selected product. Keep both accurate and concise.',
  };
  return `${common}\nContent type: ${kind}\nTopic or direction: ${normalizeText(input.topic, 1200)}\nRequested title: ${normalizeText(input.title, 180)}\n${prompts[kind] || prompts.article}`;
}

async function generateWithOpenAI(kind, input) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw Object.assign(new Error('AI is not configured. Set OPENAI_API_KEY in .env.local to enable generation.'), { status: 503 });
  const response = await fetch(process.env.OPENAI_API_URL || 'https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      instructions: 'Follow the request exactly. Return valid JSON. Never add unsupported business claims.',
      input: aiPrompt(kind, input),
      text: { format: { type: 'json_object' } },
    }),
  });
  if (!response.ok) throw Object.assign(new Error('The AI provider could not complete this request. Check the model configuration and try again.'), { status: 502 });
  const data = await response.json();
  const output = data.output_text || (data.output || []).flatMap((item) => item.content || []).map((item) => item.text || '').join('\n');
  if (!output) throw Object.assign(new Error('The AI provider returned no content.'), { status: 502 });
  let parsed;
  try { parsed = JSON.parse(output); }
  catch { throw Object.assign(new Error('The AI provider returned content that was not valid JSON. Nothing was saved.'), { status: 502 }); }
  return parsed;
}

function publicData() {
  return {
    settings: publicSettings(),
    products: db.products.filter((item) => item.status === 'published'),
    videos: db.videos.filter((item) => item.status === 'published'),
    articles: db.articles.filter((item) => item.status === 'published'),
    cases: db.cases.filter((item) => item.status === 'published'),
    faqs: db.faqs.filter((item) => item.status === 'published'),
  };
}

function asMoney(value) {
  return `$${Number(value || 0).toLocaleString('en-US')} USD`;
}


const SOCIAL_LINKS = [
  ['Instagram', 'https://www.instagram.com/lifefitnessssupply/'],
  ['YouTube', 'https://www.youtube.com/@lifefitnesssupply'],
  ['TikTok', 'https://www.tiktok.com/@wderfitnessmanufacturer'],
  ['Pinterest', 'https://www.pinterest.com/lifefitnesssupply/'],
  ['LinkedIn', 'https://www.linkedin.com/company/wder-fitness-equipment-manufacturer'],
  ['X', 'https://x.com/Abnerlikefitnes'],
];
function socialLinksHtml(label) {
  return `<nav class="footer-social" aria-label="${label}"><h3>${label}</h3><div class="footer-social-links">${SOCIAL_LINKS.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener me">${name}</a>`).join('')}</div></nav>`;
}

function pageSeoFor(pathname, data) {
  let title = data.settings.defaultSeoTitle;
  let description = data.settings.defaultSeoDescription;
  let schema = [];
  let image = pathname === '/' ? '/assets/blog-ai/us-hero-gym.webp' : '/assets/illustrative-gym.png';
  if (pathname === '/') { title = 'Commercial Gym Equipment for US Dealers & Gym Owners | WDER'; description = '335 factory-direct strength models for US dealers, wholesalers, gym owners and agents: container pricing, private label/OEM, 25 frame colors + 19 cushion leathers, full-gym packages by sq ft.'; }
  let ogType = 'website';
  const product = data.products.find((item) => item.slug === pathname.split('/')[2]);
  const video = data.videos.find((item) => item.slug === pathname.split('/')[2]);
  const article = data.articles.find((item) => item.slug === pathname.split('/')[2]);
  const org = {
    '@context': 'https://schema.org', '@type': 'Organization',
    name: data.settings.brandName,
    url: siteUrl(),
    description: data.settings.companyIntro,
    sameAs: SOCIAL_LINKS.map(([, url]) => url),
  };
  if (data.settings.contactEmail && data.settings.contactEmail !== 'To be provided') org.email = data.settings.contactEmail;
  if (data.settings.whatsapp && data.settings.whatsapp !== 'To be provided') org.contactPoint = { '@type': 'ContactPoint', contactType: 'sales', telephone: data.settings.whatsapp };
  schema.push(org);
  if (product) {
    const generated = productSeoEn(product);
    title = generated.title;
    description = generated.description;
    image = product.image || image;
    schema.push({ '@context': 'https://schema.org', '@type': 'Product', name: `${product.name} ${product.model}`, sku: product.model, description: generated.description || product.description, category: product.category, brand: { '@type': 'Brand', name: data.settings.brandName }, image: product.image ? `${siteUrl()}${product.image}` : undefined, offers: { '@type': 'Offer', url: `${siteUrl()}/products/${product.slug}`, priceCurrency: 'USD', price: Number(product.priceUsd || 0), itemCondition: 'https://schema.org/NewCondition', availability: 'https://schema.org/PreOrder', shippingDetails: ["US"].map((cc) => ({ '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: cc }, deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: 15, maxValue: 45, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: 20, maxValue: 60, unitCode: 'DAY' } } })), hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: ["US"], returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' }, seller: { '@type': 'Organization', name: data.settings.brandName } } });
  } else if (video) {
    title = video.seoTitle || `${video.title} | ${data.settings.brandName}`;
    description = video.seoDescription || video.summary;
    image = video.posterUrl || image;
    ogType = 'video.other';
    schema.push({ '@context': 'https://schema.org', '@type': 'VideoObject', name: video.title, description: video.summary, transcript: video.transcript || video.script, ...(video.videoUrl ? { contentUrl: `${siteUrl()}${video.videoUrl}` } : {}), ...(video.posterUrl ? { thumbnailUrl: `${siteUrl()}${video.posterUrl}` } : {}), ...(video.durationSeconds ? { duration: `PT${Number(video.durationSeconds)}S` } : {}), ...(video.createdAt ? { uploadDate: isoDateTime(video.createdAt) } : {}) });
    if (video.faqs?.length) schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: video.faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
  } else if (article) {
    title = article.seoTitle || `${article.title} | ${data.settings.brandName}`;
    description = article.seoDescription || article.excerpt;
    schema.push({ '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.excerpt, author: { '@type': 'Organization', name: data.settings.brandName } });
  } else if (pathname === '/cases') {
    title = 'Gym Equipment Space References & Case Galleries | WDER';
    description = 'Browse commercial gym and training-space photo galleries. Request model and project details directly from WDER.';
  } else if (pathname.startsWith('/cases/')) {
    const slug = pathname.split('/')[2];
    const caseItem = data.cases.find((item) => item.slug === slug) || projectPhotoCases().find((item) => item.slug === slug && !isImportedGymCase(item));
    if (caseItem) {
      title = caseItem.seoTitle || `${caseItem.title} | ${data.settings.brandName}`;
      description = caseItem.seoDescription || caseItem.excerpt;
      schema.push({ '@context': 'https://schema.org', '@type': 'Article', headline: caseItem.title, description: caseItem.excerpt, author: { '@type': 'Organization', name: data.settings.brandName } });
    }
  } else if (pathname.startsWith('/products')) {
    title = 'Commercial Fitness Equipment Catalog | WDER';
    description = 'Browse WDER commercial fitness equipment by series, model and product type. See catalog specifications and reference USD prices, then request a project quote.';
  } else if (pathname.startsWith('/videos')) {
    title = 'Fitness Equipment Videos and Buyer Guides | WDER';
    description = 'Watch practical equipment and project planning videos. Each landing page includes a transcript, product details, FAQs and an inquiry form.';
  } else if (pathname === '/solutions') {
    title = 'Gym Equipment Solutions & Packages by Project Type | WDER';
    description = 'Gym, studio, importer and hotel equipment solutions: packages by sq ft, zone planning, OEM colors and a 335-model catalog.';
    schema.push({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'WDER Gym Equipment Solutions', url: `${siteUrl()}/solutions` });
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: SOLUTIONS_FAQS.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
  } else if (pathname === '/blog') {
    title = 'Commercial Gym Equipment Blog & Buying Guides | WDER';
    description = 'Data-led gym equipment guides for US dealers and gym owners: strength machines, racks, budgets, zone planning and importing from China.';
    schema.push({ '@context': 'https://schema.org', '@type': 'Blog', name: 'WDER Gym Equipment Blog', url: `${siteUrl()}/blog`, blogPost: BLOG_POSTS.map((post) => ({ '@type': 'BlogPosting', headline: post.title, url: `${siteUrl()}/blog/${post.slug}`, datePublished: isoDateTime(post.publishedAt) })) });
  } else if (pathname.startsWith('/blog/')) {
    const post = BLOG_POSTS.find((item) => item.slug === pathname.split('/')[2]);
    if (post) {
      title = post.seoTitle || `${post.title} | WDER Blog`;
      description = post.seoDescription || post.excerpt;
      image = post.heroImage || image;
      ogType = 'article';
      schema.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, image: post.heroImage ? `${siteUrl()}${post.heroImage}` : undefined, datePublished: isoDateTime(post.publishedAt), dateModified: isoDateTime(post.updatedAt || post.publishedAt), author: { '@type': 'Organization', name: data.settings.brandName, url: siteUrl() }, publisher: { '@type': 'Organization', name: data.settings.brandName }, mainEntityOfPage: `${siteUrl()}/blog/${post.slug}`, articleSection: post.category });
      if (post.faqs?.length) schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: post.faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
    }
  } else if (pathname === '/insights') {
    title = 'Gym Equipment Buyer Guides: Costs & Lists | WDER';
    description = 'Buyer resource hub for commercial gym equipment: opening budgets, equipment lists by size, plate-loaded vs selectorized comparisons, import checklists, videos and FAQs.';
    schema.push({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'WDER Gym Equipment Buyer Resource Hub', url: `${siteUrl()}/insights`, hasPart: BLOG_POSTS.map((post) => ({ '@type': 'BlogPosting', headline: post.title, url: `${siteUrl()}/blog/${post.slug}` })) });
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: INSIGHTS_FAQS.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
  } else if (pathname.startsWith('/insights/')) {
    const article = data.articles.find((item) => item.slug === pathname.split('/')[2]);
    title = article ? `${article.title} | WDER Buyer Guides` : 'Fitness Equipment Buyer Guides | WDER';
    description = article ? article.excerpt : 'Clear answers to common commercial fitness equipment sourcing questions, based on information available on the WDER site.';
  } else if (pathname === '/faq') {
    title = 'Commercial Fitness Equipment FAQ | WDER';
    description = 'Answers on WDER product categories, factory profile, OEM support, catalog references and B2B project inquiries.';
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: data.faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
  } else if (pathname === '/customization') {
    title = 'Customization: 25 Frame Colors, 19 Leathers | WDER';
    description = 'Customize WDER gym equipment: 25 powder-coating frame colors with order codes and 19 microfiber cushion leathers, PANTONE-matched.';
  } else if (pathname === '/about') {
    title = 'About WDER: 335-Model Catalog, OEM & Export | WDER';
    description = 'WDER supplies commercial strength equipment and gym packages: 335 models across W1-W5, 25 frame colors, 19 leathers, OEM and export packing.';
    schema.push({ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About WDER Fitness Equipment', url: `${siteUrl()}/about`, mainEntity: { '@type': 'Organization', name: data.settings.brandName, url: siteUrl(), description: data.settings.companyIntro, email: 'wderfitness@gmail.com', contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+86 136 1642 7825' } } });
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: ABOUT_FAQS.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
  } else if (pathname.startsWith('/solutions/')) {
    const solutionTitles = {
      'commercial-gyms': ['Commercial Gym Equipment Planning | WDER', 'Plan strength, cardio, free-weight and functional training zones for a commercial gym project with WDER equipment sourcing support.'],
      'training-studios': ['Equipment for Training Studios | WDER', 'Review commercial equipment options for studios and training facilities, then confirm the models and order details for your project.'],
      'importers-distributors': ['Gym Equipment for Importers & Distributors | WDER', 'Explore model ranges, private-label topics and export packing considerations for gym equipment sourcing with WDER.'],
      'hospitality-projects': ['Hotel Gym Equipment Projects | WDER', 'Share your hotel or hospitality fitness project requirements and review equipment categories with WDER.'],
    };
    const route = pathname.split('/')[2];
    if (solutionTitles[route]) [title, description] = solutionTitles[route];
  } else if (pathname === '/recommend') {
    title = 'Gym Equipment List Generator + PDF | WDER';
    description = 'Enter gym type, floor area and budget for an instant zoned equipment list from 335 models, with quantities and prices, emailed as a PDF.';
    schema.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'WDER Gym Equipment Recommendation', url: `${siteUrl()}/recommend`, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, provider: { '@type': 'Organization', name: data.settings.brandName, url: siteUrl() } });
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: RECOMMEND_FAQS.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) });
  } else if (pathname === '/contact') {
    title = 'Contact WDER: Email, WhatsApp & Sales Team | WDER';
    description = 'Contact WDER Fitness Equipment by email or WhatsApp for product questions, dealer programs and agent territories in the USA.';
  } else if (pathname === '/inquiry') {
    title = 'Request Dealer Pricing & a Gym Equipment Quote | WDER';
    description = 'Send your company, US port or ZIP, models and quantities to request dealer, wholesale or container pricing from WDER.';
  }
  return { title: clampTitle(title), description: clampDescription(description), schema, image, ogType };
}

function addToInquiryButton(product, extraClass = '') {
  return `<button type="button" class="add-inquiry-btn ${extraClass}" data-add-inquiry data-model="${escapeHtml(product.model)}" data-name="${escapeHtml(product.name)}" data-slug="${escapeHtml(product.slug)}" data-image="${escapeHtml(product.image || '/assets/illustrative-gym.png')}" data-series="${escapeHtml(product.series)}" aria-pressed="false"><span class="add-inquiry-icon" aria-hidden="true">+</span><span class="add-inquiry-label">Add to Inquiry</span></button>`;
}

function productCard(product) {
  return `<article class="product-card"><a class="product-image" href="/products/${escapeHtml(product.slug)}" aria-label="View ${escapeHtml(product.name)} ${escapeHtml(product.model)}"><img src="${escapeHtml(product.image || '/assets/illustrative-gym.png')}" alt="${escapeHtml(product.name)} ${escapeHtml(product.model)}" loading="lazy"></a><div class="product-card-copy"><div class="product-card-top"><span>${escapeHtml(product.series)} series</span><span>${escapeHtml(product.category)}</span></div><h3><a href="/products/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a></h3><p class="model">Model ${escapeHtml(product.model)}</p><p class="maker-badge">Factory Direct · Custom Colors &amp; Logo</p><div class="product-price">${asMoney(product.priceUsd)} <small>catalog reference</small></div><a class="text-link" href="/products/${escapeHtml(product.slug)}">View specifications <span>↗</span></a>${addToInquiryButton(product)}</div></article>`;
}

function seriesTile(series, index, products) {
  const product = products.find((item) => item.series === series);
  const image = product?.image || '/assets/illustrative-gym.png';
  const alt = product ? `${product.name} model ${product.model}` : `${series} series equipment`;
  const href = `/products?series=${encodeURIComponent(series)}`;
  return `<a class="series-tile series-tile-${index + 1}" href="${escapeHtml(href)}"><span class="series-visual"><img src="${escapeHtml(image)}" alt="${escapeHtml(alt)}" loading="lazy"></span><span class="series-index">0${index + 1}</span><span class="series-arrow" aria-hidden="true">↗</span><span class="series-copy"><strong>${escapeHtml(series)}</strong><small>${product ? `Featured model ${escapeHtml(product.model)}` : 'Explore series'}</small></span></a>`;
}

function faqItems(faqs) {
  if (!faqs?.length) return '<p class="muted">No published answers yet. Contact us with your question.</p>';
  return `<div class="faq-list">${faqs.map((item) => `<details class="faq-item"><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join('')}</div>`;
}

function inquiryForm(data, params = {}) {
  const selectedProduct = params.productId || '';
  const selectedVideo = params.videoId || '';
  const products = data.products.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === selectedProduct ? 'selected' : ''}>${escapeHtml(item.model)} · ${escapeHtml(item.name)}</option>`).join('');
  return `<section class="inquiry-panel" id="inquiry"><div class="inquiry-copy"><span class="section-overline">PROJECT INQUIRY</span><h2>Get dealer pricing.</h2><p>Tell us if you are a dealer, wholesaler, gym owner or agent, plus models, quantities and your US port or ZIP. We reply with a factory quotation.</p><div class="contact-lines"><div><span>Email</span><b>${escapeHtml(data.settings.contactEmail || 'To be provided')}</b></div><div><span>WhatsApp</span><b><a href="https://wa.me/8613616427825" target="_blank" rel="noopener">${escapeHtml(data.settings.whatsapp || '+86 136 1642 7825')}</a></b></div></div><p><a class="button button-dark" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp ↗</a></p></div><form class="inquiry-form" data-form="public-inquiry"><input type="hidden" name="sourcePage" value="${escapeHtml(params.sourcePage || '')}"><input type="hidden" name="sourceVideoId" value="${escapeHtml(selectedVideo)}"><label>Name<input name="name" autocomplete="name" required maxlength="100" placeholder="Your name"></label><label>Company<input name="company" autocomplete="organization" required maxlength="160" placeholder="Company name"></label><label>Email<input name="email" type="email" autocomplete="email" maxlength="200" placeholder="name@company.com"></label><label>WhatsApp<input name="whatsapp" autocomplete="tel" maxlength="80" placeholder="Country code + number"></label><p class="form-hint full-span">Provide at least one contact method, email or WhatsApp.</p><label>Country<input name="country" autocomplete="country-name" required maxlength="120" placeholder="USA / your country"></label><label>Product<select name="productId"><option value="">Select a product</option>${products}</select></label><label>Quantity<input name="quantity" required maxlength="100" placeholder="For example, 2 units"></label><label class="full-span">Project requirements<textarea name="message" rows="4" maxlength="4000" required placeholder="Tell us about the application, configuration or questions to confirm."></textarea></label><div class="inquiry-cart full-span" data-inquiry-cart hidden></div><button class="button button-dark full-span" type="submit">Send inquiry <span>↗</span></button><p class="form-response full-span" aria-live="polite"></p><p class="form-hint full-span">Submitting this form emails your inquiry to the WDER team at wderfitness@gmail.com.</p></form></section>`;
}

function homeVideoCard(video) {
  const videoHref = `/videos/${video.slug}`;
  const media = video.videoUrl
    ? `<video controls playsinline preload="none" poster="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" src="${escapeHtml(video.videoUrl)}">Video playback is unavailable in this browser.</video>`
    : `<a class="home-video-placeholder" href="${escapeHtml(videoHref)}" aria-label="Open video page for ${escapeHtml(video.title)}"><img src="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(video.posterAlt || 'Illustrative training-space image used as a labeled video placeholder')}"><span class="home-video-play" aria-hidden="true">▶</span></a>`;
  const badge = video.videoUrl
    ? '<span class="home-video-badge">WATCH VIDEO</span>'
    : `<span class="home-video-badge">${video.isDemo ? 'DEMO · NO VIDEO FILE' : 'VIDEO FILE TO BE UPLOADED'}</span>`;
  return `<article class="home-video-card"><div class="home-video-media">${media}${badge}</div><div class="home-video-card-copy"><span class="home-video-kind">${video.isDemo ? 'DEMO CONTENT' : 'WDER VIDEO'}</span><h3><a href="${escapeHtml(videoHref)}">${escapeHtml(video.title)}</a></h3><p>${escapeHtml(video.summary || 'Video summary to be added.')}</p><a class="home-video-link" href="${escapeHtml(videoHref)}">View transcript & details <span>↗</span></a></div></article>`;
}

function homeVideosSection(videos) {
  const content = videos.length
    ? `<div class="home-video-grid count-${videos.length}">${videos.map(homeVideoCard).join('')}</div>`
    : `<div class="home-video-empty"><strong>No published videos yet.</strong><p>New uploads will appear here after they are reviewed and published.</p><a href="/videos">Open video library <span>↗</span></a></div>`;
  return `<section class="home-video-section"><div class="home-video-inner"><div class="home-video-heading"><div><span class="section-overline">LATEST VIDEO UPDATES</span><h2>New from WDER.</h2><p>New videos published from the operations workspace appear here automatically.</p></div><a class="text-link" href="/videos">Browse video library <span>↗</span></a></div>${content}</div></section>`;
}

function projectPhotoCases() {
  return [
    {
      slug: 'product-exhibition-hall', title: 'Product exhibition hall', category: 'Product exhibition hall',
      image: '/assets/cases/syt/product-exhibition-hall-cover.jpg', alt: 'A large product exhibition hall with rows of cardio and strength machines along a central aisle.',
      images: ['/assets/cases/syt/product-exhibition-hall-01.jpg', '/assets/cases/syt/product-exhibition-hall-02.jpg', '/assets/cases/syt/product-exhibition-hall-03.jpg'],
      excerpt: 'A product exhibition space with cardio and strength equipment arranged along a broad central aisle.',
      body: 'The photos show a dedicated equipment exhibition space with multiple product categories arranged for viewing. They provide a visual reference for equipment presentation and floor organization.\n\nExact model lists, specifications and project terms should be confirmed for each inquiry.',
    },
    {
      slug: 'gym-case-04', title: 'Gym case 04', category: 'Commercial gym',
      image: '/assets/cases/syt/customer-gym-case-4-cover.jpg', alt: 'A modern gym floor with strength machines, open walkways and mirrored walls.',
      images: ['/assets/cases/syt/customer-gym-case-4-01.jpg', '/assets/cases/syt/customer-gym-case-4-02.jpg', '/assets/cases/syt/customer-gym-case-4-03.jpg', '/assets/cases/syt/customer-gym-case-4-04.jpg'],
      excerpt: 'A modern training room arranged with strength machines across an open floor.',
      body: 'The photo set shows strength equipment arranged across a commercial training floor, with clear walkways between training stations.\n\nCustomer identity, location, model list and project terms are not stated. Share the room dimensions and intended equipment mix to discuss a comparable setup.',
    },
    {
      slug: 'gym-case-03', title: 'Gym case 03', category: 'Commercial gym',
      image: '/assets/cases/syt/customer-gym-case-3-cover.jpg', alt: 'A gym floor with green and black strength machines arranged in training zones.',
      images: ['/assets/cases/syt/customer-gym-case-3-01.jpg', '/assets/cases/syt/customer-gym-case-3-02.jpg', '/assets/cases/syt/customer-gym-case-3-03.jpg', '/assets/cases/syt/customer-gym-case-3-04.jpg'],
      excerpt: 'A strength training floor featuring green and black equipment across several training zones.',
      body: 'The photos show a gym floor with green and black strength stations, benches and open circulation space.\n\nCustomer identity, location, model list and project terms are not stated. Contact WDER with your available floor area and product requirements for a project discussion.',
    },
    {
      slug: 'gym-case-02', title: 'Gym case 02', category: 'Commercial gym',
      image: '/assets/cases/syt/customer-gym-case-2-cover.jpg', alt: 'A bright gym with cable stations, benches and strength equipment arranged in rows.',
      images: ['/assets/cases/syt/customer-gym-case-2-01.jpg', '/assets/cases/syt/customer-gym-case-2-02.jpg', '/assets/cases/syt/customer-gym-case-2-03.jpg'],
      excerpt: 'A bright training room with cable stations, benches and strength equipment arranged in rows.',
      body: 'The photo set shows a gym floor with cable stations, benches and strength equipment positioned across the room.\n\nCustomer identity, location, model list and project terms are not stated. Share your project brief to confirm suitable models and quantities.',
    },
    {
      slug: 'gym-case-01', title: 'Gym case 01', category: 'Commercial gym',
      image: '/assets/cases/syt/customer-gym-case-cover.jpg', alt: 'A strength training room with racks, plate-loaded equipment and benches.',
      images: ['/assets/cases/syt/customer-gym-case-01.jpg', '/assets/cases/syt/customer-gym-case-02.jpg', '/assets/cases/syt/customer-gym-case-03.jpg'],
      excerpt: 'A strength training room with racks, plate-loaded equipment and benches.',
      body: 'The photos show a strength-focused gym floor with racks, plate-loaded equipment and benches.\n\nCustomer identity, location, model list and project terms are not stated. Use the inquiry form to share the space and equipment details you need confirmed.',
    },
    {
      slug: 'commercial-strength-floor', title: 'Commercial strength floor', category: 'Commercial gym',
      image: '/assets/cases/echo-strength-floor.jpg', alt: 'A commercial strength floor with a rack, benches and cardio equipment.',
      excerpt: 'A commercial training floor combining rack stations, benches and cardio equipment in one space.',
      body: 'This space reference shows a training floor with a multi-station rack, benches, plate storage and cardio equipment. It offers a visual starting point for planning strength and cardio areas together.\n\nFor a similar project, confirm the available floor area, equipment list, quantities and destination before selecting models or finalizing a layout.',
    },
    {
      slug: 'home-gym-layout', title: 'Home gym layout', category: 'Home gym',
      image: '/assets/cases/gmwd-home-gym-wide.jpg', alt: 'A home gym with strength machines arranged around an open training area.',
      excerpt: 'A home training room with several strength stations arranged around an open central area.',
      body: 'This space reference shows multiple strength stations arranged around an open training area. Room dimensions, access paths and the intended equipment mix are important when planning a similar space.\n\nProduct models, quantities and project terms depend on the requirements provided for each inquiry.',
    },
    {
      slug: 'strength-room-setup', title: 'Strength room setup', category: 'Strength training room',
      image: '/assets/cases/gmwd-home-gym-detail.jpg', alt: 'A strength training room with machines, benches and weight storage.',
      excerpt: 'A strength room featuring training machines, benches and organized weight storage.',
      body: 'This space reference includes strength machines, benches and weight storage. The equipment arrangement can help buyers think through training zones and circulation within a room.\n\nShare the room dimensions, intended use, model preferences and target quantities to discuss a comparable equipment list.',
    },
  ];
}

function isImportedGymCase(item) {
  return item?.slug === 'product-exhibition-hall' || /^gym-case-0[1-4]$/.test(item?.slug || '');
}

function ensureImportedCaseRecords() {
  if (!Array.isArray(db.migrations)) db.migrations = [];
  const migrationName = 'syt-gym-case-gallery-v1';
  if (db.migrations.includes(migrationName)) return;
  const existing = new Set(db.cases.map((item) => item.slug));
  for (const item of projectPhotoCases().filter(isImportedGymCase)) {
    if (existing.has(item.slug)) continue;
    db.cases.push({ ...item, id: `imported-${item.slug}`, status: 'published', isDemo: false, createdAt: now() });
  }
  db.migrations.push(migrationName);
  writeDatabase();
}

function projectPhotoCasePage(item) {
  const paragraphs = item.body.split(/\n\n+/).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
  const projectFacts = [
    ['Country', item.country],
    ['City', item.city && item.city !== item.country ? item.city : ''],
    ['Project size', item.projectSize],
    ['Facility type', item.clientType],
  ].filter(([, value]) => value && value !== 'To be confirmed');
  const factMarkup = projectFacts.length ? `<dl class="case-facts">${projectFacts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>` : '';
  const gallery = (item.images || []).length ? `<section class="project-photo-gallery"><div class="section-heading"><div><span class="section-overline">PHOTO GALLERY</span><h2>Views of the space.</h2></div></div><div class="project-photo-gallery-grid">${item.images.map((src, index) => `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(item.title)} photo ${index + 1}" loading="lazy"><figcaption>Photo ${String(index + 1).padStart(2, '0')}</figcaption></figure>`).join('')}</div></section>` : '';
  return `<main class="page-main"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/cases">Project cases</a><span>/</span><span>${escapeHtml(item.title)}</span></div><article class="project-photo-detail"><figure class="project-photo-detail-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt)}"><figcaption>${escapeHtml(item.imageCaption || 'Project space reference')}</figcaption></figure><div class="project-photo-detail-copy"><span class="section-overline">${escapeHtml(item.category)} · PROJECT REFERENCE</span><h1>${escapeHtml(item.title)}</h1><p class="project-photo-excerpt">${escapeHtml(item.excerpt)}</p>${factMarkup}<div class="article-body">${paragraphs}</div><div class="project-photo-actions"><a class="button button-dark" href="/inquiry?sourcePage=${encodeURIComponent(`/cases/${item.slug}`)}">Ask about a similar setup <span>↗</span></a><a class="text-link" href="/products">Explore the product catalog <span>↗</span></a></div></div></article>${gallery}</main>`;
}

function homeProjectGallerySection(data) {
  const existingCases = data.cases.filter((item) => item.image && item.sourceSite !== 'wderfitness.com');
  const wderFeatured = data.cases.filter((item) => item.image && item.sourceSite === 'wderfitness.com' && item.featuredOnHome);
  const photos = [...existingCases, ...projectPhotoCases().filter((item) => !isImportedGymCase(item)), ...wderFeatured].slice(0, 12);
  return `<section class="home-project-gallery"><div class="home-project-inner"><div class="home-project-heading"><div><span class="section-overline">COMMERCIAL GYM PROJECT REFERENCES</span><h2>Explore the space and equipment plan.</h2><p>Review hotel, club and training-space examples. Concept visuals are identified on their project pages.</p></div></div><div class="home-project-grid">${photos.map((photo, index) => `<a class="home-project-card" href="/cases/${escapeHtml(photo.slug)}" aria-label="View ${escapeHtml(photo.title)} details"><span class="home-project-image"><img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.alt)}" loading="lazy"><span class="home-project-index">0${index + 1}</span></span><span class="home-project-copy"><span class="section-overline">${escapeHtml(photo.category)}</span><strong>${escapeHtml(photo.title)}</strong><span class="home-project-card-action">View details <span aria-hidden="true">↗</span></span></span></a>`).join('')}</div></div></section>`;
}

function homePage(data) {
  const featuredModels = ['WDER-W1-001', 'WDER-W2-018', 'WDER-W3-003', 'WDER-W2-054', 'WDER-W4-004', 'WDER-W5-002', 'WDER-W1-045', 'WDER-W5-112'];
  const products = featuredModels.map((model) => data.products.find((item) => item.model === model)).filter(Boolean);
  if (products.length < 8) products.push(...data.products.filter((item) => !products.includes(item)).slice(0, 8 - products.length));
  const videos = [...data.videos].filter((v) => v.videoUrl).sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || '') || 0) - (Date.parse(a.updatedAt || a.createdAt || '') || 0)).slice(0, 6);
  const series = [...new Set(data.products.map((item) => item.series))];
  return `<main><section class="hero hero-us"><div class="hero-media"><img src="/assets/blog-ai/us-hero-gym.webp" alt="Dark American commercial strength gym with plate-loaded machines (AI scene illustration)" fetchpriority="high"><span class="image-caption">AI scene illustration</span><div class="hero-media-note"><span>BUILT FOR THE US MARKET</span><strong>Dealer pricing · Container loads · Private label</strong></div></div><div class="hero-copy"><span class="hero-kicker">FOR US DEALERS, GYM OWNERS &amp; WHOLESALERS</span><h1>EQUIP AMERICA.<br><em>KEEP THE MARGIN.</em></h1><p>335 commercial strength models, factory-direct. Stock your warehouse, open your gym, or build your own equipment brand — with container pricing, OEM/private label and 25 frame colors + 19 cushion leathers on every line.</p><div class="hero-actions"><a class="button button-dark" href="/inquiry">Get dealer pricing <span>↗</span></a><a class="button button-quiet" href="/recommend">Build my equipment list</a></div><div class="hero-stats"><div><strong>335</strong><span>Catalog models</span></div><div><strong>W1–W5</strong><span>Equipment series</span></div><div><strong>25 + 19</strong><span>Frame colors + leathers</span></div><div><strong>USD</strong><span>Reference pricing online</span></div></div><div class="hero-facts"><span>Ships to US ports</span><i></i><span>Private label / OEM</span><i></i><span>Full-gym packages</span></div></div></section><section class="segment-section"><div class="segment-inner"><div class="section-heading"><div><span class="section-overline">WHO WE SUPPLY</span><h2>Pick your lane.</h2></div><a class="text-link" href="/solutions">All solutions <span>↗</span></a></div><div class="segment-grid"><article class="segment-card"><img src="/assets/blog-ai/us-dealer-warehouse.webp" alt="Dealer warehouse loading strength equipment into a container (AI scene illustration)" loading="lazy"><div class="segment-copy"><span>01 · DEALERS &amp; WHOLESALERS</span><h3>Stock it. Sell it. Repeat.</h3><p>Container-load pricing across 335 models, private-label branding and color codes your sales team can quote from. Mix models in one shipment to protect cash flow.</p><ul><li>Dealer / wholesale pricing on request</li><li>Private label, logo &amp; packaging options</li><li>Mixed-model container planning</li></ul><a class="button button-dark button-small" href="/solutions/importers-distributors">Dealer program <span>↗</span></a></div></article><article class="segment-card"><img src="/assets/blog-ai/us-gym-owner.webp" alt="American gym owner in his dark strength gym (AI scene illustration)" loading="lazy"><div class="segment-copy"><span>02 · GYM OWNERS</span><h3>Open strong. Fill the floor.</h3><p>Full-gym packages sized to your space — from a 2,000 sq ft studio to a 10,000+ sq ft club. Plate-loaded, selectorized, racks and free weights members actually queue for.</p><ul><li>Packages by sq ft (m² shown too)</li><li>Instant list + PDF from the recommender</li><li>Custom frame &amp; pad colors for your brand</li></ul><a class="button button-dark button-small" href="/recommend">Build my gym list <span>↗</span></a></div></article><article class="segment-card segment-card-text"><div class="segment-copy"><span>03 · AGENTS &amp; DISTRIBUTORS</span><h3>Own your territory.</h3><p>Rep WDER in your state or region. We supply the catalog, customization story and factory pricing — you bring the gyms, dealers and relationships.</p><ul><li>Territory discussion by state / region</li><li>335-model catalog + video &amp; guide content</li><li>Direct factory quote support</li></ul><a class="button button-dark button-small" href="/inquiry?sourcePage=%2Fagent">Become an agent <span>↗</span></a></div><div class="segment-agent-stats"><div><strong>50</strong><span>US states to cover</span></div><div><strong>335</strong><span>Models to sell</span></div><div><strong>44</strong><span>Color options</span></div></div></article></div></div></section><section class="section series-section"><div class="section-heading"><div><span class="section-overline">PRODUCT RANGE</span><h2>Explore by series.</h2></div><a class="text-link" href="/products">Browse every model <span>↗</span></a></div><div class="series-grid">${series.map((s, index) => seriesTile(s, index, data.products)).join('')}</div></section><section class="section us-packages"><div class="section-heading"><div><span class="section-overline">FULL-GYM PACKAGES · US SIZES</span><h2>Sized for American floors.</h2></div><a class="text-link" href="/recommend">Get my exact list <span>↗</span></a></div><div class="package-grid"><article><span>STUDIO</span><strong>2,000 sq ft</strong><small>≈185 m²</small><p>Smith + functional trainer, compact leg line, dumbbells to 90 lb, 2–3 benches. Built for PT and boutique strength.</p><a href="/recommend">Build this package ↗</a></article><article class="package-hot"><span>COMMERCIAL CLUB</span><strong>5,000 sq ft</strong><small>≈465 m²</small><p>Rack bays, plate-loaded + selectorized lines, full lower-body row, dumbbells to 110 lb. The money floor.</p><a href="/recommend">Build this package ↗</a></article><article><span>BIG BOX / CHAIN</span><strong>10,000+ sq ft</strong><small>≈930+ m²</small><p>Duplicated leg press and cable zones, 6+ rack bays, dumbbells to 130 lb, dedicated glute and functional areas.</p><a href="/recommend">Build this package ↗</a></article><article><span>DEALER CONTAINER</span><strong>40HQ mix</strong><small>Mixed models</small><p>Best-sellers across W1–W5 in one load: Smiths, leg press, hack squat, cable, benches and free weights.</p><a href="/inquiry">Price a container ↗</a></article></div><p class="catalog-note">Package outlines are planning starting points. Final model mix, quantities, freight to your US port and terms are confirmed in your quotation.</p></section><section class="featured-section"><div class="section-heading"><div><span class="section-overline">FROM THE CATALOG</span><h2>Start with a few models.</h2></div><a class="text-link" href="/products">View the full catalog <span>↗</span></a></div><div class="product-grid">${products.map(productCard).join('')}</div><p class="catalog-note">Prices are catalog references in USD. Confirm the current quote, freight, MOQ and order terms before purchase.</p></section>${homeProjectGallerySection(data)}${homeVideosSection(videos)}<section class="recommend-cta"><div><span class="section-overline">ONLINE RECOMMENDATION</span><h2>Opening a gym? Get the list in 60 seconds.</h2><p>Enter your floor size in sq ft, training focus and budget. Get a zoned equipment list with quantities and USD reference prices — emailed as a PDF with photos and color options.</p></div><a class="button button-dark" href="/recommend">Build my equipment list <span>↗</span></a></section><section class="quote-band"><div><span class="section-overline">NEXT STEP</span><h2>Ready for dealer pricing?</h2><p>Send your model list, quantities and US port or ZIP. We reply with a factory quotation.</p></div><a class="button button-light" href="/inquiry">Get dealer pricing <span>↗</span></a></section></main>`;
}

function productsPage(data, url) {
  const query = (url.searchParams.get('q') || '').toLowerCase();
  const series = url.searchParams.get('series') || '';
  let products = data.products.filter((item) => !series || item.series === series);
  if (query) products = products.filter((item) => `${item.name} ${item.model} ${item.series} ${item.category}`.toLowerCase().includes(query));
  const visible = products.slice(0, 72);
  const seriesOptions = [...new Set(data.products.map((item) => item.series))].map((s) => `<option value="${escapeHtml(s)}" ${series === s ? 'selected' : ''}>${escapeHtml(s)} series</option>`).join('');
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Products</span></div><span class="section-overline">WDER PRODUCT CATALOG</span><h1>Find the right model for your project.</h1><p>Browse 335 models across the W1, W2, W3, W4 and W5 series. Product details and catalog prices are shown as supplied. Final terms require confirmation.</p><div class="catalog-count"><strong>335</strong><span>models from the supplied priced catalog</span></div></section><form class="catalog-toolbar" action="/products"><label class="search-field"><span>Search by model or product type</span><input name="q" value="${escapeHtml(query)}" placeholder="Try WDER-W1-001 or Smith"></label><label><span>Series</span><select name="series"><option value="">All series</option>${seriesOptions}</select></label><button class="button button-dark" type="submit">Search</button></form><div class="catalog-results-head"><p><strong>${products.length}</strong> matching models</p><span>Catalog price USD · project terms to confirm</span></div>${visible.length ? `<div class="product-grid catalog-grid">${visible.map(productCard).join('')}</div>` : '<div class="empty-state"><h2>No models match this search.</h2><p>Try a model number, product type or another series.</p><a class="button button-dark" href="/products">Clear filters</a></div>'}${products.length > visible.length ? `<p class="catalog-more">Showing the first ${visible.length} matches. Narrow the search to view a specific model.</p>` : ''}${allModelsIndex(data)}<section class="catalog-help"><div><span class="section-overline">NEED HELP WITH A LIST?</span><h2>Send the models and quantities together.</h2><p>Use the inquiry form to request a combined project quotation.</p></div><a class="button button-dark" href="/inquiry">Prepare an inquiry <span>↗</span></a></section></main>`;
}


const CUSTOM_STYLE = `<style>
.custom-section{margin:3rem 0}.custom-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin:1rem 0 2rem}
.custom-card{border:1px solid #e3e6e1;border-radius:12px;overflow:hidden;background:#fff}
.custom-card img{width:100%;height:84px;object-fit:cover;display:block}
.custom-card div{padding:10px 12px}.custom-card strong{display:block;font-size:.92rem}
.custom-card span{font-size:.8rem;color:#5b665e;display:block;margin-top:2px}
.custom-badge{display:inline-block;background:#14532d;color:#fff;border-radius:999px;padding:1px 8px;font-size:.7rem;margin-left:6px;vertical-align:middle}
.custom-note{color:#5b665e;max-width:820px}
</style>`;
function frameColorCards() {
  return CUSTOMIZATION.frameColors.map((c) => `<article class="custom-card"><img src="/assets/blog-ai/frame-${c.code.toLowerCase()}.webp" alt="${escapeHtml(c.name)} powder-coating swatch" loading="lazy"><div><strong>${escapeHtml(c.name)} · ${c.code}${c.recommended ? '<span class="custom-badge">Recommended</span>' : ''}</strong><span>${escapeHtml(c.zh)} · ${escapeHtml(c.parts)}</span><span>Clear coat: ${c.clearCoat ? 'available' : 'not applied'}</span>${c.note ? `<span>${escapeHtml(c.note)}</span>` : ''}</div></article>`).join('');
}
function cushionColorCards() {
  return CUSTOMIZATION.cushionColors.map((c) => `<article class="custom-card"><img src="/assets/blog-ai/cushion-${String(c.n).padStart(2, '0')}.webp" alt="${escapeHtml(c.name)} cushion leather swatch" loading="lazy"><div><strong>${escapeHtml(c.name)}${c.recommended ? '<span class="custom-badge">Recommended</span>' : ''}</strong><span>${escapeHtml(c.texture)}</span><span>${escapeHtml(c.note)}</span></div></article>`).join('');
}
function customizationSection(product) {
  return `${CUSTOM_STYLE}<section class="custom-section" id="customization"><span class="section-overline">MANUFACTURER CUSTOMIZATION</span><h2>Custom-built by the manufacturer: colors, pads &amp; logo for ${escapeHtml(product.model)}.</h2>
  <p class="custom-note">Every WDER model can be finished to match your gym brand. Frames use electrostatic powder coating in 25 colors (quote the color code when ordering); seat cushions use microfiber-reinforced PU leather in 19 colors and textures - wear-resistant, cold-resistant, breathable, anti-aging, tear- and tensile-strong, anti-mold, low-VOC and easy to clean, with Lab color values and ISO 105-B02 lightfastness testing. Colors can be matched to the PANTONE color system; screen display may differ from the physical finish, so confirm with a physical swatch for exact matching. Customization MOQ and lead time: to be confirmed per order. See the full <a href="/customization">customization overview</a>.</p>
  <h3>Frame powder-coating colors (25)</h3><div class="custom-grid">${frameColorCards()}</div>
  <h3>Seat cushion microfiber leather (19)</h3><div class="custom-grid">${cushionColorCards()}</div>
  <p><a class="button button-dark" href="/inquiry?product=${encodeURIComponent(product.slug)}&sourcePage=${encodeURIComponent(`/products/${product.slug}`)}">Ask about customizing ${escapeHtml(product.model)} <span>↗</span></a></p></section>`;
}
function customizationPage() {
  return `<main class="page-main">${CUSTOM_STYLE}<div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Customization</span></div>
  <section class="page-intro"><span class="section-overline">CUSTOMIZATION</span><h1>Frame colors and cushion leather, matched to your brand.</h1>
  <p>WDER commercial gym equipment can be customized across the catalog: 25 electrostatic powder-coating frame colors and 19 seat-cushion microfiber leather options. Quote the color code with your model list and the factory finish will follow it.</p></section>
  <section class="custom-section"><h2>Frame powder-coating colors (25)</h2>
  <p class="custom-note">Electrostatic powder coating for moving arms and main frames. Black Sand Texture (BS) is the most popular finish with international buyers and the easiest to maintain. Colors are matched in the PANTONE color system; because screens render in RGB, displayed colors may differ from the physical coating - request a physical swatch for exact matching. Customization MOQ and lead time: to be confirmed per order.</p>
  <div class="custom-grid">${frameColorCards()}</div></section>
  <section class="custom-section"><h2>Seat cushion microfiber leather (19)</h2>
  <p class="custom-note">Microfiber-reinforced PU leather: wear-resistant, cold-resistant, breathable, anti-aging, high tear and tensile strength, anti-mold, low-VOC and easy to clean. Colors carry Lab values with ISO 105-B02 lightfastness ratings (for example Orange Fine Lines Lab 70/35/66, lightfastness grade 6; Grey Elephant-Skin Lab 65/0/-3, grade 7). Classic black textures are the standard choice; warm browns, reds and accent colors match branded interiors.</p>
  <div class="custom-grid">${cushionColorCards()}</div></section>
  <section class="question-strip"><p>Planning a branded equipment order?</p><a class="text-link" href="/inquiry?sourcePage=${encodeURIComponent('/customization')}">Send your model list and color codes <span>↗</span></a></section></main>`;
}

function imperialNote(value) {
  const text = String(value || '');
  const dims = text.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*mm/i);
  const kg = text.match(/(\d+(?:\.\d+)?)\s*kg/i);
  const notes = [];
  if (dims) notes.push(`${[dims[1], dims[2], dims[3]].map((n) => Math.round(Number(n) / 25.4)).join(' × ')} in`);
  if (kg) notes.push(`≈${Math.round(Number(kg[1]) * 2.20462).toLocaleString('en-US')} lb`);
  return notes.length ? ` <span class="imperial-note">(${notes.join(' · ')})</span>` : '';
}

// Balanced related-products ring (audit I3): neighbors inside the same
// category by catalog index, so every model receives inlinks, not only the
// first models of each series.
function relatedProducts(product, data, count = 4) {
  const sameCat = data.products.filter((item) => item.category === product.category);
  const idx = sameCat.findIndex((item) => item.id === product.id);
  const picks = [];
  const seen = new Set([product.id]);
  const push = (item) => { if (item && !seen.has(item.id)) { seen.add(item.id); picks.push(item); } };
  // Same-name variants first (direct comparison shoppers).
  data.products.filter((item) => item.name === product.name && item.id !== product.id).slice(0, 2).forEach(push);
  for (const offset of [1, 3, 7, 13, 29, 53]) {
    if (picks.length >= count) break;
    if (idx >= 0 && sameCat.length > 1) push(sameCat[(idx + offset) % sameCat.length]);
  }
  return picks.slice(0, count);
}
// Match content (blog/video/case) to relevant catalog models by name terms
// and category keywords (audit I2).
const CONTENT_CATEGORY_TERMS = [
  [/smith|rack|squat rack|power rack/i, 'Racks & Smith Machines'],
  [/leg press|hack squat|hip thrust|belt squat|pendulum|leg extension|leg curl|glute|lower.body/i, 'Lower Body Strength'],
  [/dumbbell|bench|free weight/i, 'Benches & Free Weights'],
  [/cable|functional trainer|pulley/i, 'Strength & Accessories'],
  [/chest press|shoulder press|lat pulldown|row|selectorized|plate.loaded|strength machine/i, 'Strength Machines'],
];
function productsForContent(text, data, count = 4) {
  const hay = String(text || '').toLowerCase();
  const scored = data.products.map((product) => {
    let score = 0;
    const name = product.name.toLowerCase();
    if (hay.includes(name)) score += 10;
    for (const word of name.split(/[^a-z]+/).filter((w) => w.length > 3)) {
      if (hay.includes(word)) score += 1;
    }
    for (const [re, cat] of CONTENT_CATEGORY_TERMS) if (re.test(hay) && product.category === cat) score += 3;
    return { product, score };
  }).filter((x) => x.score > 3).sort((a, b) => b.score - a.score);
  const picks = []; const names = new Set();
  for (const { product } of scored) {
    if (names.has(product.name)) continue;
    names.add(product.name); picks.push(product);
    if (picks.length >= count) break;
  }
  if (picks.length < count) {
    for (const model of ['WDER-W1-001', 'WDER-W2-054', 'WDER-W5-002', 'WDER-W1-045']) {
      const p = data.products.find((item) => item.model === model);
      if (p && !picks.includes(p)) picks.push(p);
      if (picks.length >= count) break;
    }
  }
  return picks;
}
function contentProductLinks(products, heading) {
  if (!products.length) return '';
  const inline = products.map((p) => `<a href="/products/${escapeHtml(p.slug)}">${escapeHtml(p.name)} ${escapeHtml(p.model)}</a>`).join(', ');
  return `<section class="section content-product-links"><div class="section-heading"><div><span class="section-overline">FROM THE CATALOG</span><h2>${escapeHtml(heading)}</h2></div><a class="text-link" href="/products">View all 335 models <span>↗</span></a></div><p>Models discussed in this guide: ${inline}. Each product page lists catalog specifications, the USD reference price and dealer-pricing inquiry options.</p><div class="product-grid">${products.map(productCard).join('')}</div></section>`;
}
function allModelsIndex(data) {
  const series = ['W1', 'W2', 'W3', 'W4', 'W5'];
  const groups = series.map((s) => {
    const items = data.products.filter((p) => p.series === s);
    return `<details class="model-index-group"><summary>${s} series — ${items.length} models</summary><ul>${items.map((p) => `<li><a href="/products/${escapeHtml(p.slug)}">${escapeHtml(p.name)} ${escapeHtml(p.model)}</a></li>`).join('')}</ul></details>`;
  }).join('');
  return `<section class="section model-index"><div class="section-heading"><div><span class="section-overline">FULL CATALOG INDEX</span><h2>Every model, one click away.</h2></div></div>${groups}</section>`;
}

function productDetailPage(product, data) {
  if (!product) return notFoundPage();
  const specRows = (product.specifications || []).map((spec) => {
    const index = spec.indexOf(':');
    const label = index >= 0 ? spec.slice(0, index).trim() : 'Specification';
    const value = index >= 0 ? spec.slice(index + 1).trim() : spec;
    return `<div class="spec-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}${imperialNote(value)}</dd></div>`;
  }).join('');
  const related = relatedProducts(product, data, 4);
  return `<main class="page-main"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/products">Products</a><span>/</span><span>${escapeHtml(product.model)}</span></div><section class="product-detail"><div class="product-detail-image"><img src="${escapeHtml(product.image || '/assets/illustrative-gym.png')}" alt="${escapeHtml(product.name)} model ${escapeHtml(product.model)}" fetchpriority="high"><span>Catalog image · model ${escapeHtml(product.model)}</span></div><div class="product-detail-copy"><span class="section-overline">${escapeHtml(product.series)} SERIES · MODEL ${escapeHtml(product.model)}</span><h1>${escapeHtml(productSeoEn(product).h1)}</h1><h2 class="product-subtitle">${escapeHtml(productSubtitleEn(product))}</h2><ul class="maker-strip"><li><strong>Factory-direct</strong><span>Manufacturer pricing, no middleman</span></li><li><strong>Fully customizable</strong><span>25 frame colors · 19 cushion leathers · your logo</span></li><li><strong>OEM / private label</strong><span>Build your own equipment brand</span></li><li><strong>Container pricing</strong><span>Dealer, wholesale &amp; mixed loads</span></li></ul><p class="detail-description">${escapeHtml(product.description)}</p><div class="price-box"><span>Catalog price reference (USD)</span><small class="price-dealer-note">Dealer / container pricing on request</small><strong>${asMoney(product.priceUsd)}</strong><small>Shown as supplied in the product catalog. Current quote and order terms need confirmation.</small></div><div class="detail-actions"><a class="button button-dark" href="/inquiry?product=${encodeURIComponent(product.slug)}&sourcePage=${encodeURIComponent(`/products/${product.slug}`)}">Get dealer pricing <span>↗</span></a><a class="button button-quiet" href="/contact">Ask a product question</a>${addToInquiryButton(product, 'add-inquiry-btn-large')}</div><p class="detail-disclaimer">MOQ, stock, price validity, freight, delivery lead time and customization are not stated here. Please confirm them for your order.</p></div></section><section class="detail-data"><div><span class="section-overline">PRODUCT DETAILS</span><h2>Specifications from the catalog.</h2><dl class="spec-list">${specRows || `<div class="spec-row"><dt>Specifications</dt><dd>${pending}</dd></div>`}</dl></div><div class="detail-side"><h3>Project details</h3><div class="spec-row"><dt>Application</dt><dd>${escapeHtml(product.application || pending)}</dd></div><div class="spec-row"><dt>Customization</dt><dd>${escapeHtml(product.customization || pending)}</dd></div><div class="spec-row"><dt>MOQ</dt><dd>${escapeHtml(product.moq || pending)}</dd></div><div class="spec-row"><dt>Catalog source</dt><dd>WDER supplied priced catalog, page ${escapeHtml(product.sourceCatalogPage)}</dd></div></div></section>${customizationSection(product)}${related.length ? `<section class="related-products"><div class="section-heading"><div><span class="section-overline">COMPARE &amp; COMBINE</span><h2>Related models.</h2></div><a class="text-link" href="/products?series=${encodeURIComponent(product.series)}">View the series <span>↗</span></a></div><div class="product-grid">${related.map(productCard).join('')}</div></section>` : ''}<section class="question-strip"><p>Need to confirm a specification or project quantity?</p><a class="text-link" href="/inquiry?product=${encodeURIComponent(product.slug)}&sourcePage=${encodeURIComponent(`/products/${product.slug}`)}">Include ${escapeHtml(product.model)} in an inquiry <span>↗</span></a></section></main>`;
}

function videosPage(data) {
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Video & guides</span></div><span class="section-overline">VIDEO & BUYER GUIDES</span><h1>Useful details for your next equipment decision.</h1><p>Every video page includes an English transcript, concise takeaways, linked products and questions buyers may want to confirm.</p></section>${data.videos.length ? `<div class="video-list">${data.videos.map((video) => `<article class="video-list-item"><a class="video-thumb" href="/videos/${escapeHtml(video.slug)}"><img src="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(video.posterAlt || video.title)}">${video.videoUrl ? '<span class="play-mark">▶</span>' : '<span class="video-placeholder-tag">DEMO · NO VIDEO FILE</span>'}</a><div class="video-list-copy"><span class="section-overline">${video.isDemo ? 'DEMO CONTENT' : 'WDER BUYER GUIDE'}</span><h2><a href="/videos/${escapeHtml(video.slug)}">${escapeHtml(video.title)}</a></h2><p>${escapeHtml(video.summary)}</p><a class="text-link" href="/videos/${escapeHtml(video.slug)}">Open video landing page <span>↗</span></a></div></article>`).join('')}</div>` : '<div class="empty-state"><h2>No published videos yet.</h2><p>The team can add a video file or publish an approved AI script from the admin workspace.</p></div>'}</main>`;
}

function videoDetailPage(video, data) {
  if (!video) return notFoundPage();
  const product = data.products.find((item) => item.id === video.productId);
  const media = video.videoUrl ? `<video class="video-player" controls playsinline preload="none" poster="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" src="${escapeHtml(video.videoUrl)}">Your browser does not support HTML video.</video>` : `<div class="video-demo-placeholder"><img src="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(video.posterAlt || 'Illustrative commercial strength training space')}"><div><span class="placeholder-icon">▶</span><strong>Demo placeholder</strong><p>No video file has been uploaded for this landing page.</p></div></div>`;
  const points = (video.keyPoints || []).map((point, index) => `<li><span>0${index + 1}</span>${escapeHtml(point)}</li>`).join('');
  const faqs = video.faqs?.length ? video.faqs : data.faqs.slice(0, 3);
  return `<main class="page-main video-detail-page"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/videos">Video & guides</a><span>/</span><span>${escapeHtml(video.title)}</span></div><section class="video-detail-heading"><span class="section-overline">${video.aiGenerated ? 'AI-GENERATED · REVIEWED' : (video.isDemo ? 'DEMO VIDEO LANDING PAGE' : 'WDER VIDEO GUIDE')}</span><h1>${escapeHtml(video.title)}</h1><p>${escapeHtml(video.summary)}</p></section><section class="video-detail-media">${media}</section><div class="video-reading-grid"><div class="video-main-copy"><section class="article-section"><span class="section-overline">KEY TAKEAWAYS</span><h2>What this guide covers.</h2><ul class="takeaway-list">${points}</ul></section><section class="article-section"><span class="section-overline">ENGLISH TRANSCRIPT</span><h2>Read the full text.</h2><div class="transcript-box"><p>${escapeHtml(video.transcript || video.script).replace(/\n\n/g, '</p><p>')}</p></div></section><section class="article-section"><span class="section-overline">BUYER QUESTIONS</span><h2>Answers grounded in current site information.</h2>${faqItems(faqs)}</section></div><aside class="video-sidebar"><div class="sidebar-panel"><span class="section-overline">RELATED PRODUCT</span>${product ? `<a class="sidebar-product-image" href="/products/${escapeHtml(product.slug)}"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)} ${escapeHtml(product.model)}"></a><h3><a href="/products/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a></h3><p>Model ${escapeHtml(product.model)} · ${escapeHtml(product.series)} series</p><strong>${asMoney(product.priceUsd)}</strong>` : '<p>Product association to be confirmed.</p>'}<a class="text-link" href="/products/${product ? escapeHtml(product.slug) : ''}">View product details <span>↗</span></a></div><div class="sidebar-panel sidebar-cta"><span class="section-overline">PROJECT INQUIRY</span><h3>Ask about this product.</h3><p>Its model will be included with the inquiry.</p><a class="button button-dark" href="/inquiry?product=${encodeURIComponent(product?.slug || '')}&sourceVideo=${encodeURIComponent(video.id)}&sourcePage=${encodeURIComponent(`/videos/${video.slug}`)}">Request a quote <span>↗</span></a></div></aside></div>${contentProductLinks(productsForContent(`${video.title} ${video.summary || ''} ${product ? product.name + ' ' + product.category : ''}`, data, 4).filter((p) => !product || p.id !== product.id), 'Models in this guide.')}${inquiryForm(data, { productId: product?.id || '', videoId: video.id, sourcePage: `/videos/${video.slug}` })}</main>`;
}

const SOLUTIONS_FAQS = [
  { question: 'How do I choose an equipment package for my gym size?', answer: 'Start from floor area and training format. As planning ranges from our buyer guides: a 300 m² gym typically runs 1 multi-functional Smith plus 1 rack, 8–10 strength machines and a 2.5–40 kg dumbbell range; a 500 m² club runs 2 racks plus a Smith, 10–14 machines and dumbbells to 50 kg; a 1,000 m² facility runs 4–6 racks, 18–26 machines and a dedicated functional zone. Confirm the final list against your floor plan, ceiling height and delivery access before ordering.' },
  { question: 'What equipment does a hotel gym need?', answer: 'From our hotel package guide: at 50 m², a multi-functional Smith or functional trainer, dumbbells to 30 kg and an adjustable bench cover most guest training; at 100 m² add selectorized chest, lat and leg stations; at 200 m² a full strength corner including a plate-loaded leg press works. Selectorized machines suit unsupervised guests because pin changes are intuitive and stacks are enclosed.' },
  { question: 'Can WDER supply a complete gym package, or only single machines?', answer: 'Both. You can order individual catalog models or build a full equipment list by zone — racks and Smith machines, strength machines, lower-body stations, cable and functional trainers, benches and free weights — and send it as one inquiry for a combined project quotation. Add models to the inquiry list from any product card.' },
  { question: 'Can equipment be branded and color-matched to our facility?', answer: 'WDER publishes OEM/ODM topics such as custom logo, equipment colors, selected labels and packaging. On this site you can specify 25 electrostatic powder-coating frame colors and 19 seat-cushion microfiber leather options by color code for each model. The available private-label scope is confirmed per model and order.' },
  { question: 'Are package prices published on this site?', answer: 'No. Product pages show catalog price references in USD, and package totals depend on the final model list, quantities, customization, packing and freight terms. Send your list and destination country for a confirmed project quotation; MOQ and lead time are likewise confirmed per order.' },
  { question: 'What should I send to get a solution quotation?', answer: 'Your company name, project type and floor size, destination country or port, the model list or zones you want covered, target quantities, and any logo, frame-color or cushion requirements. Use the inquiry form, email wderfitness@gmail.com, or WhatsApp +86 136 1642 7825.' },
];

function solutionsPage(slug, data) {
  const solutions = {
    'commercial-gyms': {
      title: 'Gym owners: commercial clubs & health clubs',
      intro: 'Opening or refitting a US gym? Plan the floor by sq ft — racks, plate-loaded and selectorized lines, lower-body row, cables and a full dumbbell run — then confirm the mix against your budget.',
      who: 'Independent US gym owners, chains and health clubs opening or refitting a full training floor (2,000–10,000+ sq ft).',
      mix: 'Racks & Smith bays, plate-loaded + selectorized strength lines, a dedicated lower-body row, cable stations and a full dumbbell run.',
      image: '/assets/cases/wder/the-rig-gym-epsom-1500sqm.webp',
      imageAlt: 'Commercial gym strength floor reference image',
      steps: ['Share the floor plan, intended users and training zones.', 'List the strength, cardio, free-weight and functional categories in scope.', 'Review model dimensions, configuration, quantities and quote terms before purchase.'],
      checklist: [['Racks & Smith', '1–6 bays by floor size', 'Multi-functional Smith covers guided lifting + cables'], ['Strength machines', '8–26 stations', 'Mix selectorized (beginners) and plate-loaded (heavy training)'], ['Lower body', 'Leg press + hack squat + extension/curl', 'Duplicate leg press at 10,000 sq ft scale'], ['Cable & functional', '1–3 dual pulley stations', 'Separate cable zone from racks at larger sizes'], ['Free weights', 'Dumbbells to 90/110/130 lb by size', 'Duplicates in the most-used band, benches to match']],
      guides: ['complete-commercial-gym-equipment-list-by-size', 'how-much-does-it-cost-to-open-a-gym-2026-equipment-budget-by-size', 'how-to-plan-a-strength-training-zone-racks-plate-loaded-free-weights'],
      models: ['WDER-W1-001', 'WDER-W2-054', 'WDER-W5-002', 'WDER-W1-045'],
    },
    'training-studios': {
      title: 'Studios & training facilities',
      intro: 'Match equipment categories to the sessions your studio runs and the space available for training, storage and movement.',
      who: 'PT studios, boutique and functional-training facilities where every station must earn its space twice.',
      mix: 'Multi-functional Smith/cable stations, compact leg machines, adjustable benches and a focused dumbbell range, with open floor protected for classes.',
      image: '/assets/blog-ai/blog-leg-combo-hero.webp',
      imageAlt: 'Compact leg machine in a small training studio (illustrative image)',
      steps: ['Describe the training formats and equipment priorities.', 'Identify target models or categories and initial quantities.', 'Confirm dimensions, configuration, accessories and project terms.'],
      checklist: [['Multi-functional station', '1 Smith + cable bay', 'Replaces three single-purpose machines'], ['Compact leg training', 'Extension/curl combo or hip thrust', 'Small footprint, high member demand'], ['Cable training', 'Dual adjustable pulley', 'Covers most accessory movements'], ['Free weights', 'Dumbbells to 30–40 kg, 2–4 benches', 'Adjustable benches for space efficiency'], ['Open floor', 'Protected class/PT area', 'Circulation retains members better than a packed floor']],
      guides: ['functional-training-zone-equipment-list-hyrox-style-gym', 'leg-extension-leg-curl-combo-machine-vs-separate-machines', 'hip-thrust-glute-machine-buying-guide-commercial-gym'],
      models: ['WDER-W2-018', 'WDER-W5-112', 'WDER-W1-045', 'WDER-W1-001'],
    },
    'importers-distributors': {
      title: 'Dealers, wholesalers & agents',
      intro: 'Stock the lines US gyms actually buy. Container-load and mixed-model pricing, private label/OEM, and an agent program for reps who want to own a state or region.',
      who: 'US equipment dealers, wholesalers, private-label brands — and agents/distributors who want WDER territory.',
      mix: 'Repeatable model ranges across W1–W5, private-label branding and color codes, export packing and container planning confirmed per order.',
      image: '/assets/cases/wder/saudi-high-end-commercial-gym-customization.webp',
      imageAlt: 'Customized commercial gym equipment reference image',
      steps: ['Collect target models, quantities and destination country or port.', 'List logo, color, label and packaging requirements for review.', 'Confirm the current quotation, production inspection and shipment preparation details.'],
      checklist: [['Model range', 'Core sellers across W1–W5', '335 catalog models to build a local range from'], ['Private label', 'Logo, labels, packaging topics', 'Scope confirmed per model and order'], ['Colors', '25 frame + 19 cushion codes', 'Quote the code with each model'], ['Packing', 'Protective export packing', 'Confirm packing spec in the quotation'], ['Terms', 'MOQ, lead time, freight to US port', 'To be confirmed per order — not published']],
      guides: ['importing-gym-equipment-from-china-landed-cost-moq-quality-checks', 'plate-loaded-vs-selectorized-machines-commercial-gym', 'commercial-smith-machine-buying-guide-size-weight-stack-safety'],
      models: ['WDER-W1-001', 'WDER-W3-003', 'WDER-W4-004', 'WDER-W2-018'],
    },
    'hospitality-projects': {
      title: 'Hotels & fitness projects',
      intro: 'Share the facility type and intended use so strength, cardio and free-weight options can be reviewed for a hotel or hospitality fitness area.',
      who: 'Hotels, resorts and residential projects where the gym is a photographed, reviewed guest amenity.',
      mix: 'Selectorized strength circuit for unsupervised guests, a cable/Smith station, dumbbells and benches, plus open mobility space; plate-loaded pieces at premium scale.',
      image: '/assets/blog-ai/blog-hip-thrust-hero.webp',
      imageAlt: 'Premium hotel-style strength training area (illustrative image)',
      steps: ['Summarize the project stage, space and intended users.', 'List the equipment categories, models and target quantities.', 'Confirm product fit, delivery, installation preparation and commercial terms.'],
      checklist: [['50 m² room', 'Smith/functional trainer + dumbbells to 30 kg', 'Plus bench and 6–8 m² mobility mats'], ['100 m² room', 'Selectorized chest + lat + leg', 'Dumbbells to 40 kg, 2 benches, stretching zone'], ['200 m² room', 'Full strength corner incl. leg press', 'Cable crossover, dumbbells to 50 kg, recovery corner'], ['Guest-proofing', 'Enclosed stacks, wipe-clean pads', 'Quiet operation above/below guest rooms'], ['Access check', 'Doors, lifts, delivery route', 'Confirm before ordering large stations']],
      guides: ['hotel-gym-equipment-package-guide-2026', 'cable-machine-functional-trainer-guide-pulley-ratio-weight-stack', 'commercial-dumbbell-set-and-bench-package-guide'],
      models: ['WDER-W2-018', 'WDER-W3-003', 'WDER-W5-002', 'WDER-W5-112'],
    },
  };
  const item = solutions[slug];
  if (slug && !item) return notFoundPage();
  const playableVideos = data.videos.filter((video) => video.videoUrl);
  const latestVideos = [...playableVideos].sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || '') || 0) - (Date.parse(a.updatedAt || a.createdAt || '') || 0)).slice(0, 4);
  const cta = `<section class="insights-cta"><div><span class="section-overline">NEXT STEP</span><h2>Have a project or equipment list?</h2><p>Send your project type, floor size, models and destination country for a confirmed quotation — or message the team directly. Email: <a class="about-cta-mail" href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a> · WhatsApp: +86 136 1642 7825.</p></div><div class="insights-cta-actions"><a class="button button-light" href="/inquiry?sourcePage=${encodeURIComponent(slug ? `/solutions/${slug}` : '/solutions')}">Request a quote <span>↗</span></a><a class="button insights-whatsapp" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div></section>`;

  if (!item) {
    const featuredModels = ['WDER-W1-001', 'WDER-W2-018', 'WDER-W3-003', 'WDER-W2-054', 'WDER-W4-004', 'WDER-W5-002', 'WDER-W1-045', 'WDER-W5-112'];
    const featured = featuredModels.map((model) => data.products.find((p) => p.model === model)).filter(Boolean);
    const zones = [
      ['Strength zone', 'Plate-loaded and selectorized machines for chest, back, shoulders and arms.', 'Strength Machines', 'plate-loaded-vs-selectorized-machines-commercial-gym'],
      ['Lower-body zone', 'Leg press, hack squat, hip thrust and extension/curl stations members queue for.', 'Lower Body Strength', 'plate-loaded-leg-press-vs-hack-squat-lower-body-machine'],
      ['Cable & functional zone', 'Functional trainers and dual pulleys covering the most exercises per square metre.', 'Strength & Accessories', 'cable-machine-functional-trainer-guide-pulley-ratio-weight-stack'],
      ['Racks & free weights', 'Smith machines, racks, benches and dumbbell runs that anchor heavy training.', 'Racks & Smith Machines', 'commercial-smith-machine-buying-guide-size-weight-stack-safety'],
    ];
    const steps = [
      ['Send your list', 'Project type, floor size, models or zones, quantities and destination country — via the inquiry form, email or WhatsApp.'],
      ['Get a quotation', 'WDER confirms product fit and returns a project quotation. Catalog USD prices are references; freight, MOQ and payment terms are confirmed per order.'],
      ['Confirm specs & colors', 'Lock configuration per model: frame color code, cushion leather, branding and packing requirements.'],
      ['Production & inspection', 'Published process: steel processing, welding, surface finishing, assembly, quality inspection and protective export packing.'],
      ['Shipment', 'Container loading and shipment preparation on the agreed terms; lead time and freight scope confirmed in your quotation.'],
    ];
    return `<main class="page-main">
    <section class="page-intro insights-hero"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Solutions</span></div><span class="section-overline">PROJECT SOLUTIONS</span><h1>Equipment packages planned around your project.</h1><p>WDER supplies commercial gym equipment for health clubs, training studios, importers and distributors, and hotel fitness projects. Start with your floor size and training format, build the list zone by zone from the ${data.products.length}-model catalog, then confirm pricing, customization and freight in one project quotation.</p>
    <div class="insights-hero-actions"><a class="button button-dark" href="/inquiry?sourcePage=${encodeURIComponent('/solutions')}">Request a quote <span>↗</span></a><a class="button button-quiet" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div>
    <div class="insights-stats"><div><strong>${data.products.length}</strong><span>Catalog models</span></div><div><strong>W1–W5</strong><span>Equipment series</span></div><div><strong>${CUSTOMIZATION.frameColors.length} + ${CUSTOMIZATION.cushionColors.length}</strong><span>Frame colors + cushion leathers</span></div><div><strong>${BLOG_POSTS.length} + ${playableVideos.length}</strong><span>Blog & video buyer guides</span></div></div></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">PROJECT TYPES</span><h2>Who these solutions serve.</h2></div><a class="text-link" href="/about">About WDER <span>↗</span></a></div>
    <div class="about-cat-grid sol-grid">${Object.entries(solutions).map(([key, value]) => `<a class="about-cat-card" href="/solutions/${key}"><span class="about-cat-media"><img src="${escapeHtml(value.image)}" alt="${escapeHtml(value.imageAlt)}" loading="lazy"></span><span class="about-cat-copy"><strong>${escapeHtml(value.title)}</strong><small>${escapeHtml(value.who)}</small><span>${escapeHtml(value.mix)}</span><b>Explore the checklist ↗</b></span></a>`).join('')}</div></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">PACKAGE PLANNING</span><h2>Equipment quantities by gym size.</h2></div><a class="text-link" href="/blog/complete-commercial-gym-equipment-list-by-size">Full equipment-list guide <span>↗</span></a></div>
    <p class="insights-note">Indicative planning ranges from the WDER buyer guides — confirm the final list against your floor plan, ceiling height, delivery access and budget. Package pricing is quoted per project; no package price is published here.</p>
    <div class="blog-table-wrap"><table class="blog-table"><caption>Commercial gym packages: 300 / 500 / 1,000 m²</caption><thead><tr><th>Zone</th><th>300 m²</th><th>500 m²</th><th>1,000 m²</th></tr></thead><tbody>
    <tr><td>Racks & Smith</td><td>1 multi-functional Smith + 1 rack</td><td>2 racks + 1 Smith machine</td><td>4–6 racks + 1–2 Smith machines</td></tr>
    <tr><td>Strength machines</td><td>8–10 selectorized / plate-loaded</td><td>10–14, mixed lines</td><td>18–26, duplicate key stations</td></tr>
    <tr><td>Lower body</td><td>Leg press + 1–2 stations</td><td>3–4 stations</td><td>5–7 stations, leg press ×2 possible</td></tr>
    <tr><td>Cable stations</td><td>1 dual adjustable pulley</td><td>1–2 dual pulley stations</td><td>2–3, separate cable zone</td></tr>
    <tr><td>Dumbbells & benches</td><td>2.5–40 kg, 4–6 benches</td><td>2.5–50 kg, 8–12 benches</td><td>2.5–60 kg, 14–20 benches</td></tr>
    </tbody></table></div>
    <div class="blog-table-wrap"><table class="blog-table"><caption>Hotel gym packages: 50 / 100 / 200 m² (from the hotel package guide)</caption><thead><tr><th>Room</th><th>Strength core</th><th>Open floor</th></tr></thead><tbody>
    <tr><td>50 m²</td><td>Multi-functional Smith or functional trainer, dumbbells to 30 kg, adjustable bench</td><td>6–8 m² mats and mobility</td></tr>
    <tr><td>100 m²</td><td>Smith/cable station, selectorized chest + lat + leg, dumbbells to 40 kg, 2 benches</td><td>10–14 m² stretching zone</td></tr>
    <tr><td>200 m²</td><td>Full strength corner incl. plate-loaded leg press, cable crossover, dumbbells to 50 kg</td><td>Recovery corner with rollers and mats</td></tr>
    </tbody></table></div></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">ZONE PLANNING</span><h2>Build the floor zone by zone.</h2></div><a class="text-link" href="/blog/how-to-plan-a-strength-training-zone-racks-plate-loaded-free-weights">Strength-zone planning guide <span>↗</span></a></div>
    <div class="insights-topics">${zones.map((zone) => `<div class="insights-topic"><h3>${escapeHtml(zone[0])}</h3><p>${escapeHtml(zone[1])}</p><ul><li><a href="/products?q=${encodeURIComponent(zone[2])}">Browse ${escapeHtml(zone[2])} models</a><small>${data.products.filter((p) => p.category === zone[2]).length} models in catalog</small></li><li><a href="/blog/${zone[3]}">Read the buying guide</a><small>WDER Blog</small></li></ul></div>`).join('')}</div></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">OEM & PRIVATE LABEL</span><h2>Your brand on every station.</h2></div><a class="text-link" href="/customization">See all color options <span>↗</span></a></div>
    <p class="insights-note">WDER's published OEM/ODM scope covers custom logo, equipment colors, selected labels and packaging, and product development requests. Specify finishes by code: ${CUSTOMIZATION.frameColors.length} electrostatic powder-coating frame colors (Black Sand Texture BS is the international best-seller) and ${CUSTOMIZATION.cushionColors.length} microfiber cushion leathers, PANTONE-matched. Screen colors can differ from the physical finish; customization MOQ and lead time are to be confirmed per order.</p></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">HOW IT WORKS</span><h2>From project brief to loaded container.</h2></div><a class="text-link" href="/insights">Buyer resource hub <span>↗</span></a></div>
    <div class="about-steps sol-steps">${steps.map((step, index) => `<div class="about-step"><span>0${index + 1}</span><h3>${escapeHtml(step[0])}</h3><p>${escapeHtml(step[1])}</p></div>`).join('')}</div></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">FROM THE CATALOG</span><h2>Popular starting models.</h2></div><a class="text-link" href="/products">View the full catalog <span>↗</span></a></div>
    <div class="product-grid">${featured.map(productCard).join('')}</div>
    <p class="catalog-note">Prices are catalog references in USD. Confirm the current quote, freight, MOQ and order terms before purchase. Use “Add to Inquiry” to build your project list.</p></section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">LEARN BEFORE YOU BUY</span><h2>Guides and videos for project buyers.</h2></div><a class="text-link" href="/insights">Open the resource hub <span>↗</span></a></div>
    <div class="blog-grid">${sortedBlogPosts().slice(0, 3).map(blogCard).join('')}</div>
    ${latestVideos.length ? `<div class="insights-videos about-videos">${latestVideos.map((video) => `<article class="insights-video-card"><a class="insights-video-media" href="/videos/${escapeHtml(video.slug)}"><img src="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(video.posterAlt || video.title)}" loading="lazy"><span class="insights-video-play" aria-hidden="true">▶</span></a><div class="insights-video-copy"><h3><a href="/videos/${escapeHtml(video.slug)}">${escapeHtml(video.title)}</a></h3><p>${escapeHtml(video.summary || '')}</p><a class="text-link" href="/videos/${escapeHtml(video.slug)}">Watch & read transcript <span>↗</span></a></div></article>`).join('')}</div>` : ''}</section>

    <section class="insights-section"><div class="section-heading"><div><span class="section-overline">SOLUTIONS · FAQ</span><h2>Questions project buyers ask first.</h2></div><a class="text-link" href="/faq">All FAQs <span>↗</span></a></div>
    ${faqItems(SOLUTIONS_FAQS)}</section>
    ${cta}</main>`;
  }

  const related = item.models.map((model) => data.products.find((p) => p.model === model)).filter(Boolean);
  const guides = item.guides.map((s) => BLOG_POSTS.find((post) => post.slug === s)).filter(Boolean);
  const others = Object.entries(solutions).filter(([key]) => key !== slug);
  return `<main class="page-main"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/solutions">Solutions</a><span>/</span><span>${escapeHtml(item.title)}</span></div>
  <section class="page-intro solution-detail-intro insights-hero"><span class="section-overline">PROJECT SOLUTION</span><h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(item.intro)}</p><p class="insights-note"><strong>Who it's for:</strong> ${escapeHtml(item.who)}<br><strong>Typical equipment mix:</strong> ${escapeHtml(item.mix)}</p>
  <div class="insights-hero-actions"><a class="button button-dark" href="/inquiry?sourcePage=${encodeURIComponent(`/solutions/${slug}`)}">Request a quote <span>↗</span></a><a class="button button-quiet" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div></section>
  <section class="detail-data"><div><span class="section-overline">A CLEAR STARTING POINT</span><h2>Details to prepare.</h2><ol class="numbered-list">${item.steps.map((step, index) => `<li><span>0${index + 1}</span>${escapeHtml(step)}</li>`).join('')}</ol></div><div class="detail-side"><h3>What the site can confirm</h3><p>Product models, catalog specifications and catalog USD prices are shown where available, plus ${CUSTOMIZATION.frameColors.length} frame colors and ${CUSTOMIZATION.cushionColors.length} cushion leathers by code.</p><h3>What still needs confirmation</h3><p>MOQ, stock, price validity, freight, lead time, installation and customization details.</p></div></section>
  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">EQUIPMENT CHECKLIST</span><h2>Planning checklist for this project type.</h2></div><a class="text-link" href="/products">Browse all models <span>↗</span></a></div>
  <div class="blog-table-wrap"><table class="blog-table"><caption>Indicative planning ranges — confirm against your floor plan and budget</caption><thead><tr><th>Area</th><th>Typical provision</th><th>Notes</th></tr></thead><tbody>${item.checklist.map((row) => `<tr><td>${escapeHtml(row[0])}</td><td>${escapeHtml(row[1])}</td><td>${escapeHtml(row[2])}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">RECOMMENDED STARTING MODELS</span><h2>Models buyers start with.</h2></div><a class="text-link" href="/products">View the full catalog <span>↗</span></a></div>
  <div class="product-grid">${related.map(productCard).join('')}</div>
  <p class="catalog-note">Prices are catalog references in USD. Confirm the current quote, freight, MOQ and order terms before purchase.</p></section>
  ${guides.length ? `<section class="insights-section"><div class="section-heading"><div><span class="section-overline">RELATED GUIDES</span><h2>Read before you specify.</h2></div><a class="text-link" href="/blog">Browse the blog <span>↗</span></a></div><div class="blog-grid">${guides.map(blogCard).join('')}</div></section>` : ''}
  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">OTHER PROJECT TYPES</span><h2>Explore other solutions.</h2></div><a class="text-link" href="/solutions">All solutions <span>↗</span></a></div>
  <div class="solution-grid">${others.map(([key, value], index) => `<a class="solution-card" href="/solutions/${key}"><span class="solution-index">0${index + 1}</span><h2>${escapeHtml(value.title)}</h2><p>${escapeHtml(value.intro)}</p><span class="text-link">Explore the checklist <span>↗</span></span></a>`).join('')}</div></section>
  ${inquiryForm(data, { sourcePage: `/solutions/${slug}` })}
  ${cta}</main>`;
}

const ABOUT_FAQS = [
  { question: 'What does WDER Fitness Equipment supply?', answer: 'WDER supplies commercial strength equipment, free weights and gym packages for B2B buyers. This site publishes a 335-model catalog across the W1, W2, W3, W4 and W5 series: strength machines, racks and Smith machines, lower-body equipment, benches and free weights, and strength accessories. WDER\'s published range also includes cardio equipment; confirm model availability for your project in an inquiry.' },
  { question: 'Where is WDER based?', answer: 'The WDER company site describes its manufacturing base in Ningjin, Dezhou, Shandong, China, with support across product selection, OEM branding, factory production review, quality inspection, export packing and shipment preparation. Its public site reports a 7,000 m² factory, 200+ employees and exports to 80+ countries; ask WDER to confirm current company figures and documents for your order.' },
  { question: 'Does WDER offer OEM or private-label support?', answer: 'WDER\'s website lists OEM/ODM topics such as custom logo, equipment colors, selected labels and packaging, and product development requests. On this site you can already specify 25 electrostatic powder-coating frame colors and 19 seat-cushion microfiber leather options by color code. The available private-label scope depends on the model and order, and is confirmed per project.' },
  { question: 'Are the USD prices on product pages final prices?', answer: 'No. Product pages show catalog price references in USD as supplied. Your final quotation depends on models, quantities, customization, packing and freight terms, and is confirmed in a current project quotation before ordering.' },
  { question: 'What are the MOQ and delivery lead time?', answer: 'MOQ and lead time are not published in the current catalog and are marked to be confirmed, because they depend on the models, quantities, customization and destination. Include your target quantity and timeline in the inquiry so WDER can confirm both in the quotation.' },
  { question: 'How do I request a quotation from WDER?', answer: 'Send your company name, destination country or port, model list with quantities, facility type, and any logo, frame-color or cushion requirements through the inquiry form, by email at wderfitness@gmail.com, or on WhatsApp at +86 136 1642 7825. You can also add models to the inquiry list from any product card before submitting.' },
];

function aboutPage(data) {
  const seriesList = [...new Set(data.products.map((item) => item.series))].sort();
  const seriesCounts = seriesList.map((s) => ({ series: s, count: data.products.filter((item) => item.series === s).length, sample: data.products.find((item) => item.series === s) }));
  const categoryOrder = ['Strength Machines', 'Racks & Smith Machines', 'Lower Body Strength', 'Benches & Free Weights', 'Strength & Accessories'];
  const categoryBlurbs = {
    'Strength Machines': 'Plate-loaded and selectorized stations for chest, back, shoulders and arms — the core of a commercial strength floor.',
    'Racks & Smith Machines': 'Power racks, Smith machines and multi-functional stations that anchor free-weight and guided-lifting zones.',
    'Lower Body Strength': 'Leg press, hack squat, hip thrust and extension/curl machines for a complete leg-day line-up.',
    'Benches & Free Weights': 'Adjustable and Olympic benches plus free-weight essentials for dumbbell and barbell areas.',
    'Strength & Accessories': 'Functional trainers, cable stations and accessories that add exercise variety per square metre.',
  };
  const categories = categoryOrder.map((name) => ({ name, count: data.products.filter((item) => item.category === name).length, sample: data.products.find((item) => item.category === name) })).filter((c) => c.count > 0);
  const featuredModels = ['WDER-W1-001', 'WDER-W2-018', 'WDER-W3-003', 'WDER-W2-054', 'WDER-W4-004', 'WDER-W5-002', 'WDER-W1-045', 'WDER-W5-112'];
  const featured = featuredModels.map((model) => data.products.find((item) => item.model === model)).filter(Boolean);
  const playableVideos = data.videos.filter((video) => video.videoUrl);
  const latestVideos = [...playableVideos].sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || '') || 0) - (Date.parse(a.updatedAt || a.createdAt || '') || 0)).slice(0, 4);
  const latestPosts = sortedBlogPosts().slice(0, 3);
  const frameSwatches = ['BS', 'TSB', 'WL', 'GR', 'GFL', 'TBL', 'GD', 'VL'].map((code) => CUSTOMIZATION.frameColors.find((c) => c.code === code)).filter(Boolean);
  const cushionSwatches = [1, 10, 8, 14, 16, 19].map((n) => CUSTOMIZATION.cushionColors.find((c) => c.n === n)).filter(Boolean);
  const steps = [
    ['Send your list', 'Share models or categories, quantities, destination country or port, facility type, and any logo, color or packaging requirements — via the inquiry form, email or WhatsApp.'],
    ['Get a quotation', 'WDER confirms product fit and returns a project quotation. Catalog USD prices on this site are references; freight, MOQ and payment terms are confirmed per order.'],
    ['Confirm specs & colors', 'Lock the configuration for each model: frame color code, cushion leather, branding and packing requirements, so production follows an unambiguous brief.'],
    ['Production', 'WDER\'s published factory overview describes steel processing, cutting and bending, welding, surface finishing and assembly. Production schedule is confirmed with your order.'],
    ['Inspection & packing', 'Quality inspection and protective export packing are part of the published process. Confirm any specific inspection or documentation needs before shipment.'],
    ['Shipment', 'Container loading and shipment preparation follow the agreed terms. Freight arrangement, lead time and delivery scope are to be confirmed in your quotation.'],
  ];
  const buyers = [
    ['commercial-gyms', 'Commercial gyms & health clubs', 'Build a balanced strength floor zone by zone, from racks and plate-loaded machines to free weights.'],
    ['training-studios', 'Studios & training facilities', 'Match compact, versatile stations to your session formats and available training space.'],
    ['importers-distributors', 'Importers & distributors', 'Source repeatable model ranges with private-label topics and export packing confirmed up front.'],
    ['hospitality-projects', 'Hotels & fitness projects', 'Equip hotel and hospitality fitness areas with commercial-grade strength and free-weight options.'],
  ];
  return `<main class="page-main">
  <section class="page-intro insights-hero"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>About</span></div><span class="section-overline">ABOUT WDER</span><h1>Commercial gym equipment, supplied for serious fitness businesses.</h1><p>${escapeHtml(data.settings.companyIntro)} WDER works with private-label brands, importers, distributors and gym projects — from a single equipment list to a full-floor package.</p>
  <div class="insights-hero-actions"><a class="button button-dark" href="/inquiry?sourcePage=${encodeURIComponent('/about')}">Request a quote <span>↗</span></a><a class="button button-quiet" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div>
  <div class="insights-stats"><div><strong>${data.products.length}</strong><span>Catalog models</span></div><div><strong>${seriesList.join('–')}</strong><span>Equipment series</span></div><div><strong>${CUSTOMIZATION.frameColors.length} + ${CUSTOMIZATION.cushionColors.length}</strong><span>Frame colors + cushion leathers</span></div><div><strong>${BLOG_POSTS.length} + ${playableVideos.length}</strong><span>Blog & video buyer guides</span></div></div></section>

  <section class="about-editorial"><div class="about-mark"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment logo"><span>COMMERCIAL FITNESS EQUIPMENT</span></div><div><span class="section-overline">COMPANY PROFILE</span><h2>Who WDER is.</h2><p>WDER Fitness Equipment focuses on commercial strength equipment and free weights. Its published range also includes cardio equipment, benches, racks and gym packages for distributors, importers, gym operators and private-label fitness brands.</p><p>The WDER company site describes its base in Ningjin, Dezhou, Shandong, China, and outlines support across product selection, OEM branding, factory production review, quality inspection, export packing and shipment preparation. The available options and order details depend on the selected model and project brief.</p><div class="about-facts"><div><strong>7,000 m²</strong><span>Factory area reported by WDER</span></div><div><strong>200+</strong><span>Employees reported by WDER</span></div><div><strong>80+</strong><span>Export countries reported by WDER</span></div></div><p class="about-source-note">Company figures and capabilities above reflect information published on the WDER company website. Ask WDER to confirm current details, documents and the scope available for your order.</p></div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">WHAT WE SUPPLY</span><h2>Five equipment categories, ${data.products.length} models.</h2></div><a class="text-link" href="/products">Browse the full catalog <span>↗</span></a></div>
  <div class="about-cat-grid">${categories.map((c) => `<a class="about-cat-card" href="/products?q=${encodeURIComponent(c.name)}"><span class="about-cat-media"><img src="${escapeHtml(c.sample?.image || '/assets/illustrative-gym.png')}" alt="${escapeHtml(c.name)} — ${escapeHtml(c.sample?.name || '')} ${escapeHtml(c.sample?.model || '')}" loading="lazy"></span><span class="about-cat-copy"><strong>${escapeHtml(c.name)}</strong><small>${c.count} models in catalog</small><span>${escapeHtml(categoryBlurbs[c.name] || '')}</span><b>Browse models ↗</b></span></a>`).join('')}</div>
  <p class="insights-note">Model counts are from the catalog published on this site. WDER's wider published range also includes cardio equipment and complete gym packages — ask about availability for your project.</p></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">PRODUCT SERIES</span><h2>W1 to W5, one catalog.</h2></div><a class="text-link" href="/products">Compare every model <span>↗</span></a></div>
  <div class="about-series-grid">${seriesCounts.map((s) => `<a class="about-series-card" href="/products?series=${encodeURIComponent(s.series)}"><span class="about-series-media"><img src="${escapeHtml(s.sample?.image || '/assets/illustrative-gym.png')}" alt="${escapeHtml(s.series)} series — ${escapeHtml(s.sample?.name || '')} ${escapeHtml(s.sample?.model || '')}" loading="lazy"></span><strong>${escapeHtml(s.series)} series</strong><small>${s.count} models · from ${escapeHtml(s.sample?.model || '')}</small><b>View series ↗</b></a>`).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">OEM & CUSTOMIZATION</span><h2>Your brand, your colors.</h2></div><a class="text-link" href="/customization">See all color options <span>↗</span></a></div>
  <p class="insights-note">WDER's published OEM/ODM scope covers topics such as custom logo, equipment colors, selected labels and packaging, and product development requests. Finishes on this site are specified by code, so every model in your order is unambiguous: ${CUSTOMIZATION.frameColors.length} electrostatic powder-coating frame colors and ${CUSTOMIZATION.cushionColors.length} seat-cushion microfiber leather options, matched in the PANTONE color system. Black Sand Texture (BS) is the most popular frame finish with international buyers. Screen colors can differ from the physical finish — confirm critical brand colors with a physical swatch. Customization MOQ and lead time: to be confirmed per order.</p>
  <div class="about-swatch-row">${frameSwatches.map((c) => `<a class="about-swatch" href="/customization"><img src="/assets/blog-ai/frame-${c.code.toLowerCase()}.webp" alt="${escapeHtml(c.name)} frame powder-coating swatch" loading="lazy"><span>${escapeHtml(c.name)} · ${c.code}</span></a>`).join('')}${cushionSwatches.map((c) => `<a class="about-swatch" href="/customization"><img src="/assets/blog-ai/cushion-${String(c.n).padStart(2, '0')}.webp" alt="${escapeHtml(c.name)} cushion leather swatch" loading="lazy"><span>${escapeHtml(c.name)}</span></a>`).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">HOW ORDERING WORKS</span><h2>From equipment list to loaded container.</h2></div><a class="text-link" href="/insights">Read the buyer guides <span>↗</span></a></div>
  <div class="about-steps">${steps.map((step, index) => `<div class="about-step"><span>0${index + 1}</span><h3>${escapeHtml(step[0])}</h3><p>${escapeHtml(step[1])}</p></div>`).join('')}</div></section>

  <section class="detail-data about-process"><div><span class="section-overline">QUALITY & PACKING</span><h2>Production and export preparation.</h2><p>WDER's published factory overview describes stages including steel processing, cutting and bending, welding, surface finishing, assembly, quality inspection, protective packing and container loading. Seat cushions use microfiber-reinforced PU leather described as wear-resistant, cold-resistant, breathable, anti-aging, anti-mold, low-VOC and easy to clean, with Lab color values and ISO 105-B02 lightfastness ratings published on the customization page.</p><p class="about-source-note">This page does not list certifications or standards beyond what WDER publishes. If your market requires specific documents or inspection arrangements, raise them in the inquiry so WDER can confirm what is available for your order.</p></div><div class="detail-side"><h3>For a clear first inquiry</h3><p>Share the product model or category, quantity, destination country, facility type and any logo, color or packaging requirements. WDER can then confirm product fit, available options and order-specific terms.</p><a class="text-link" href="/inquiry?sourcePage=${encodeURIComponent('/about')}">Send project details <span>↗</span></a></div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">WHO WE WORK WITH</span><h2>Built for B2B buyers.</h2></div><a class="text-link" href="/solutions">All project types <span>↗</span></a></div>
  <div class="solution-grid">${buyers.map((buyer, index) => `<a class="solution-card" href="/solutions/${buyer[0]}"><span class="solution-index">0${index + 1}</span><h2>${escapeHtml(buyer[1])}</h2><p>${escapeHtml(buyer[2])}</p><span class="text-link">Explore the checklist <span>↗</span></span></a>`).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">FROM THE CATALOG</span><h2>Start with a few models.</h2></div><a class="text-link" href="/products">View the full catalog <span>↗</span></a></div>
  <div class="product-grid">${featured.map(productCard).join('')}</div>
  <p class="catalog-note">Prices are catalog references in USD. Confirm the current quote, freight, MOQ and order terms before purchase. Use “Add to Inquiry” on any model to build your list.</p></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">LEARN BEFORE YOU BUY</span><h2>Guides and videos from the WDER team.</h2></div><a class="text-link" href="/insights">Open the resource hub <span>↗</span></a></div>
  <div class="blog-grid">${latestPosts.map(blogCard).join('')}</div>
  ${latestVideos.length ? `<div class="insights-videos about-videos">${latestVideos.map((video) => `<article class="insights-video-card"><a class="insights-video-media" href="/videos/${escapeHtml(video.slug)}"><img src="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(video.posterAlt || video.title)}" loading="lazy"><span class="insights-video-play" aria-hidden="true">▶</span>${video.durationSeconds ? `<span class="insights-video-duration">${Math.floor(video.durationSeconds / 60)}:${String(Math.round(video.durationSeconds % 60)).padStart(2, '0')}</span>` : ''}</a><div class="insights-video-copy"><h3><a href="/videos/${escapeHtml(video.slug)}">${escapeHtml(video.title)}</a></h3><p>${escapeHtml(video.summary || '')}</p><a class="text-link" href="/videos/${escapeHtml(video.slug)}">Watch & read transcript <span>↗</span></a></div></article>`).join('')}</div>` : ''}</section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">ABOUT WDER · FAQ</span><h2>Questions buyers ask first.</h2></div><a class="text-link" href="/faq">All FAQs <span>↗</span></a></div>
  ${faqItems(ABOUT_FAQS)}</section>

  <section class="insights-cta"><div><span class="section-overline">NEXT STEP</span><h2>Have a model list in mind?</h2><p>Send your models, quantities and destination country for a confirmed quotation — or message the team directly. Email: <a class="about-cta-mail" href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a> · WhatsApp: +86 136 1642 7825.</p></div><div class="insights-cta-actions"><a class="button button-light" href="/inquiry?sourcePage=${encodeURIComponent('/about')}">Request a quote <span>↗</span></a><a class="button insights-whatsapp" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div></section>
  </main>`;
}

function faqPage(data) {
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>FAQ</span></div><span class="section-overline">BUYER QUESTIONS</span><h1>Clear answers from available product information.</h1><p>Questions are answered from information currently published on this site. Ask the team to confirm anything not listed.</p></section><section class="faq-page-body"><div>${faqItems(data.faqs)}</div><aside class="faq-aside"><span class="section-overline">NEED ANOTHER ANSWER?</span><h2>Send your question with the product model.</h2><p>Include the model number and project quantity when available.</p><a class="button button-dark" href="/inquiry">Ask WDER <span>↗</span></a></aside></section></main>`;
}

const INSIGHTS_FAQS = [
  { question: 'Where should a first-time gym buyer start?', answer: 'Start with floor size and training format, then work through the equipment list by zone. The gym cost and complete equipment list guides on this page turn a floor plan into a model list you can send for a confirmed quotation.' },
  { question: 'Are the USD prices on product pages final delivered prices?', answer: 'No. Product pages show catalog price references as supplied. Your final quotation depends on model, quantity, customization, packing and freight terms, and is confirmed per project before ordering.' },
  { question: 'How do I specify frame and cushion colors?', answer: 'Use the color codes on the customization page: 25 electrostatic powder-coating frame colors and 19 microfiber cushion leather options. Quote the code (for example BS for black sand texture) with each model so the order is unambiguous. Screen colors can differ from the physical finish, so confirm critical brand colors before production.' },
  { question: 'Plate-loaded, selectorized or cable — which should a commercial gym buy?', answer: 'Plate-loaded machines suit heavy strength zones and need plates and loading space. Selectorized (pin-loaded) machines are faster to adjust and popular with beginners and hotels. Cable and functional trainers cover the most exercise variety per square metre. Most commercial floors mix all three; the comparison guide on this page breaks down cost, footprint and maintenance.' },
  { question: 'What information does WDER need for a quotation?', answer: 'Company name, destination country and port, model list with quantities, any customization color codes, and your target timeline. Send it through the inquiry form or WhatsApp and the team will confirm pricing, packing and freight terms for your project.' },
  { question: 'Are MOQ, lead time and freight terms published on this site?', answer: 'They are confirmed per order because they depend on models, quantities, customization and destination. Anything not stated on a product page should be treated as to be confirmed in your quotation, not assumed.' },
];

function insightsPage(article, data) {
  if (article) {
    const relatedPosts = sortedBlogPosts().slice(0, 3);
    const otherGuides = data.articles.filter((item) => item.slug !== article.slug);
    return `<main class="page-main"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/insights">Buyer guides</a><span>/</span><span>${escapeHtml(article.title)}</span></div><article class="article-detail"><header><span class="section-overline">BUYER GUIDE</span><h1>${escapeHtml(article.title)}</h1><p>${escapeHtml(article.excerpt)}</p></header><div class="article-body">${escapeHtml(article.body).split(/\n\n+/).map((paragraph) => `<p>${paragraph}</p>`).join('')}</div></article>${contentProductLinks(productsForContent(`${article.title} ${article.excerpt || ''}`, data, 4), 'Models buyers compare.')}${otherGuides.length ? `<section class="insights-section"><div class="section-heading"><div><span class="section-overline">KEEP READING</span><h2>More buyer guides.</h2></div><a class="text-link" href="/insights">All insights <span>↗</span></a></div><div class="article-list">${otherGuides.map((item, index) => `<a class="article-list-item" href="/insights/${escapeHtml(item.slug)}"><span class="article-index">0${index + 1}</span><div><span class="section-overline">BUYER GUIDE</span><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.excerpt)}</p></div><b>↗</b></a>`).join('')}</div></section>` : ''}<section class="insights-section"><div class="section-heading"><div><span class="section-overline">FROM THE BLOG</span><h2>Guides with numbers.</h2></div><a class="text-link" href="/blog">Browse the blog <span>↗</span></a></div><div class="blog-grid">${relatedPosts.map(blogCard).join('')}</div></section><section class="insights-cta"><div><span class="section-overline">NEXT STEP</span><h2>Have a model list ready?</h2><p>Send your models, quantities and destination country for a confirmed quotation.</p></div><div class="insights-cta-actions"><a class="button button-light" href="/inquiry?sourcePage=${encodeURIComponent(`/insights/${article.slug}`)}">Request a quote <span>↗</span></a><a class="button insights-whatsapp" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div></section></main>`;
  }
  const playableVideos = data.videos.filter((video) => video.videoUrl);
  const latestVideos = [...playableVideos].sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || '') || 0) - (Date.parse(a.updatedAt || a.createdAt || '') || 0)).slice(0, 4);
  const featuredSlugs = [
    'how-much-does-it-cost-to-open-a-gym-2026-equipment-budget-by-size',
    'complete-commercial-gym-equipment-list-by-size',
    'importing-gym-equipment-from-china-landed-cost-moq-quality-checks',
    'plate-loaded-vs-selectorized-machines-commercial-gym',
    'commercial-smith-machine-buying-guide-size-weight-stack-safety',
    'hip-thrust-glute-machine-buying-guide-commercial-gym',
  ];
  const featured = featuredSlugs.map((slug) => BLOG_POSTS.find((post) => post.slug === slug)).filter(Boolean);
  const topics = [
    { title: 'Gym planning & budgets', blurb: 'Size the floor, set the equipment budget and build the opening list zone by zone.', slugs: ['how-much-does-it-cost-to-open-a-gym-2026-equipment-budget-by-size', 'complete-commercial-gym-equipment-list-by-size', 'how-to-plan-a-strength-training-zone-racks-plate-loaded-free-weights', 'functional-training-zone-equipment-list-hyrox-style-gym', 'hotel-gym-equipment-package-guide-2026'] },
    { title: 'Strength machines & free weights', blurb: 'Compare machine types, weight stacks, pulley ratios and bench packages before you commit floor space.', slugs: ['plate-loaded-vs-selectorized-machines-commercial-gym', 'commercial-smith-machine-buying-guide-size-weight-stack-safety', 'cable-machine-functional-trainer-guide-pulley-ratio-weight-stack', 'commercial-dumbbell-set-and-bench-package-guide'] },
    { title: 'Lower-body equipment', blurb: 'Leg press, hack squat, hip thrust and belt squat: which stations earn their footprint.', slugs: ['plate-loaded-leg-press-vs-hack-squat-lower-body-machine', 'hip-thrust-glute-machine-buying-guide-commercial-gym', 'belt-squat-machine-vs-barbell-squat-commercial-gym', 'leg-extension-leg-curl-combo-machine-vs-separate-machines'] },
    { title: 'Importing, flooring & customization', blurb: 'Landed-cost math, quality checks, flooring thickness and matching equipment colors to your brand.', slugs: ['importing-gym-equipment-from-china-landed-cost-moq-quality-checks', 'rubber-gym-flooring-thickness-guide-8mm-10mm-15mm-20mm'] },
  ];
  const seriesRows = [...new Set(data.products.map((item) => item.series))].sort().map((series) => {
    const models = data.products.filter((item) => item.series === series);
    const categories = [...new Set(models.map((item) => item.category))].join(' · ');
    return `<tr><td><strong>${escapeHtml(series)} series</strong></td><td>${models.length}</td><td>${escapeHtml(categories)}</td><td><a class="text-link" href="/products?series=${encodeURIComponent(series)}">Browse ${escapeHtml(series)} <span>↗</span></a></td></tr>`;
  }).join('');
  const checklistRows = [
    ['Model & specification', 'Exact model number (for example WDER-W1-001), dimensions, weight stack or plate capacity from the product page.', 'Confirm any spec not listed'],
    ['Quantity per model', 'Units per model and total order volume; note spare parts or extra weight plates if needed.', 'MOQ to be confirmed per model'],
    ['Customization', 'Frame color code and cushion leather from the customization page, quoted per model.', 'Color availability to be confirmed'],
    ['Branding', 'Logo placement and private-label requirements, with artwork files ready to share.', 'Feasibility to be confirmed'],
    ['Packing', 'Export packing method, carton or crate dimensions and gross weight for freight planning.', 'To be confirmed in quotation'],
    ['Freight terms', 'Destination country and port, and whether you want EXW, FOB or delivered terms priced.', 'Freight quoted per project'],
    ['Payment terms', 'Currency and payment schedule you can work with.', 'To be confirmed before ordering'],
    ['Lead time & timeline', 'Your opening or delivery deadline, so production and shipping can be checked against it.', 'Lead time to be confirmed'],
  ].map((row) => `<tr><td><strong>${row[0]}</strong></td><td>${row[1]}</td><td>${row[2]}</td></tr>`).join('');
  return `<main class="page-main">
  <section class="page-intro insights-hero"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Insights</span></div><span class="section-overline">BUYER RESOURCE HUB</span><h1>Gym equipment buying, explained with numbers.</h1><p>Cost benchmarks, equipment lists by gym size, machine comparisons and import checklists for gym owners, importers and distributors. Every figure is a published planning range or a catalog reference — final pricing, MOQ, lead time and freight are confirmed per project.</p>
  <div class="insights-stats"><div><strong>${data.products.length}</strong><span>Catalog models</span></div><div><strong>${BLOG_POSTS.length}</strong><span>Blog guides</span></div><div><strong>${playableVideos.length}</strong><span>Short video guides</span></div><div><strong>${CUSTOMIZATION.frameColors.length} + ${CUSTOMIZATION.cushionColors.length}</strong><span>Frame colors + cushion leathers</span></div></div>
  <div class="insights-hero-actions"><a class="button button-dark" href="/products">Browse the catalog <span>↗</span></a><a class="button button-quiet" href="/inquiry">Request a quote</a></div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">START HERE</span><h2>The six guides buyers read first.</h2></div><a class="text-link" href="/blog">All blog guides <span>↗</span></a></div><div class="blog-grid">${featured.map(blogCard).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">BROWSE BY TOPIC</span><h2>Every guide, grouped by decision.</h2></div></div><div class="insights-topics">${topics.map((topic) => `<article class="insights-topic"><h3>${escapeHtml(topic.title)}</h3><p>${escapeHtml(topic.blurb)}</p><ul>${topic.slugs.map((slug) => { const post = BLOG_POSTS.find((item) => item.slug === slug); return post ? `<li><a href="/blog/${escapeHtml(post.slug)}">${escapeHtml(post.title)} <span>↗</span></a><small>${escapeHtml(post.category)} · ${post.readingMinutes} min read</small></li>` : ''; }).join('')}</ul>${topic.title.startsWith('Importing') ? '<a class="text-link" href="/customization">See all customization colors <span>↗</span></a>' : ''}</article>`).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">BUYER GUIDES</span><h2>Before you order.</h2></div><a class="text-link" href="/faq">Buyer FAQs <span>↗</span></a></div><div class="article-list">${data.articles.map((item, index) => `<a class="article-list-item" href="/insights/${escapeHtml(item.slug)}"><span class="article-index">0${index + 1}</span><div><span class="section-overline">BUYER GUIDE</span><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.excerpt)}</p></div><b>↗</b></a>`).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">BUYER CHECKLIST</span><h2>What to confirm before ordering.</h2></div></div><p class="insights-note">Work through this table before you request a quotation. Items marked to be confirmed are agreed in writing for your order — they are not assumed from catalog pages.</p><div class="blog-table-wrap"><table class="blog-table"><caption>Pre-order confirmation checklist for commercial gym equipment</caption><thead><tr><th>Confirm</th><th>What to prepare</th><th>Status</th></tr></thead><tbody>${checklistRows}</tbody></table></div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">CATALOG AT A GLANCE</span><h2>W1–W5 series overview.</h2></div><a class="text-link" href="/products">Full catalog <span>↗</span></a></div><div class="blog-table-wrap"><table class="blog-table"><caption>Published catalog models by series (${data.products.length} total)</caption><thead><tr><th>Series</th><th>Models</th><th>Categories covered</th><th></th></tr></thead><tbody>${seriesRows}</tbody></table></div>
  <div class="blog-table-wrap"><table class="blog-table"><caption>Machine types compared: plate-loaded vs selectorized vs cable</caption><thead><tr><th></th><th>Plate-loaded</th><th>Selectorized (pin-loaded)</th><th>Cable / functional trainer</th></tr></thead><tbody>
  <tr><td><strong>Best for</strong></td><td>Heavy strength zones, experienced lifters</td><td>Beginners, hotels, fast changeovers</td><td>Exercise variety in a small footprint</td></tr>
  <tr><td><strong>Extra kit needed</strong></td><td>Weight plates and loading space</td><td>None — stack is built in</td><td>Handles and attachments</td></tr>
  <tr><td><strong>Adjustment speed</strong></td><td>Slower — load plates each set</td><td>Fastest — move one pin</td><td>Fast — pin plus pulley height</td></tr>
  <tr><td><strong>Watch out for</strong></td><td>Plate storage and floor loading</td><td>Stack top-out for strong members</td><td>Pulley ratio (1:1 vs 2:1) changes effective load</td></tr>
  </tbody></table></div><p class="insights-note">Deep dive: <a class="text-link" href="/blog/plate-loaded-vs-selectorized-machines-commercial-gym">Plate-loaded vs selectorized machines <span>↗</span></a> · <a class="text-link" href="/blog/cable-machine-functional-trainer-guide-pulley-ratio-weight-stack">Cable machine &amp; pulley ratio guide <span>↗</span></a></p></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">WATCH INSTEAD</span><h2>Latest video guides.</h2></div><a class="text-link" href="/videos">All videos <span>↗</span></a></div><div class="insights-videos">${latestVideos.map((video) => `<article class="insights-video-card"><a class="insights-video-media" href="/videos/${escapeHtml(video.slug)}"><img src="${escapeHtml(video.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(video.posterAlt || video.title)}" loading="lazy"><span class="insights-video-play" aria-hidden="true">▶</span>${video.durationSeconds ? `<span class="insights-video-duration">${Math.floor(video.durationSeconds / 60)}:${String(video.durationSeconds % 60).padStart(2, '0')}</span>` : ''}</a><div class="insights-video-copy"><h3><a href="/videos/${escapeHtml(video.slug)}">${escapeHtml(video.title)}</a></h3><p>${escapeHtml(video.summary || '')}</p><a class="text-link" href="/videos/${escapeHtml(video.slug)}">Watch with transcript <span>↗</span></a></div></article>`).join('')}</div></section>

  <section class="insights-section"><div class="section-heading"><div><span class="section-overline">QUICK ANSWERS</span><h2>Buyer questions, answered straight.</h2></div><a class="text-link" href="/faq">All FAQs <span>↗</span></a></div>${faqItems(INSIGHTS_FAQS)}</section>

  <section class="insights-cta"><div><span class="section-overline">NEXT STEP</span><h2>Turn the reading into a quote.</h2><p>Send your model list, quantities, color codes and destination country — or start the conversation on WhatsApp.</p></div><div class="insights-cta-actions"><a class="button button-light" href="/inquiry?sourcePage=%2Finsights">Request a project quote <span>↗</span></a><a class="button insights-whatsapp" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div></section>
  </main>`;
}

function casesPage(data, item, photoCase = null) {
  if (item?.image) return projectPhotoCasePage(item);
  if (item) return `<main class="page-main"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/cases">Project cases</a><span>/</span><span>${escapeHtml(item.title)}</span></div><article class="article-detail"><header><span class="section-overline">PROJECT CASE</span><h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(item.excerpt || '')}</p></header><div class="article-body">${escapeHtml(item.body || '').split(/\n\n+/).map((paragraph) => `<p>${paragraph}</p>`).join('')}</div></article>${contentProductLinks(productsForContent(`${item.title} ${item.category || ''} ${item.excerpt || ''}`, data, 4), 'Equipment for a similar floor.')}<section class="question-strip"><p>Planning a similar project?</p><a class="text-link" href="/inquiry?sourcePage=${encodeURIComponent(`/cases/${item.slug}`)}">Share your project brief <span>↗</span></a></section></main>`;
  if (photoCase) return projectPhotoCasePage(photoCase);
  const entries = [...data.cases, ...projectPhotoCases().filter((entry) => !isImportedGymCase(entry))];
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Project cases</span></div><span class="section-overline">PROJECT REFERENCES</span><h1>Commercial gym project references.</h1><p>Review hotel and club layouts, project size and training zones. Concept visuals are labelled, and model details and order terms are confirmed for each inquiry.</p></section>${entries.length ? `<div class="article-list">${entries.map((entry, index) => `<a class="article-list-item" href="/cases/${escapeHtml(entry.slug)}"><span class="article-index">0${String(index + 1).padStart(2, '0')}</span><div><span class="section-overline">${escapeHtml(entry.category || 'SPACE REFERENCE')}</span><h2>${escapeHtml(entry.title)}</h2><p>${escapeHtml(entry.excerpt)}</p></div><b>↗</b></a>`).join('')}</div>` : '<div class="empty-state"><strong>Case information to be provided</strong><p>No project stories have been supplied for publication.</p><a class="button button-dark" href="/inquiry">Discuss a project <span>↗</span></a></div>'}</main>`;
}

function inquiryPage(data, url) {
  const requestedProduct = url.searchParams.get('product') || '';
  const legacyProductId = url.searchParams.get('productId') || '';
  const product = data.products.find((item) => item.slug === requestedProduct || item.model === requestedProduct || item.id === legacyProductId);
  const productId = product?.id || '';
  const videoId = url.searchParams.get('sourceVideo') || '';
  const sourcePage = url.searchParams.get('sourcePage') || (videoId ? `/videos/${videoId}` : (product ? `/products/${product.slug}` : '/contact'));
  return `<main class="page-main"><section class="page-intro inquiry-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Contact & inquiry</span></div><span class="section-overline">CONTACT WDER</span><h1>Request a project quotation.</h1><p>Share your company, country, model and target quantity. The product details and commercial terms will be reviewed based on your requirements.</p></section>${inquiryForm(data, { productId, videoId, sourcePage })}<section class="contact-secondary"><div><span class="section-overline">CONTACT DETAILS</span><h2>Prefer email or WhatsApp?</h2><p>Current contact details can be configured by the site administrator.</p></div><div class="contact-lines"><div><span>Email</span><b>${escapeHtml(data.settings.contactEmail || 'To be provided')}</b></div><div><span>WhatsApp</span><b>${escapeHtml(data.settings.whatsapp || 'To be provided')}</b></div></div></section></main>`;
}

function notFoundPage() {
  return `<main class="page-main"><section class="empty-state"><span class="section-overline">404 · PAGE NOT FOUND</span><h1>That page could not be found.</h1><p>The product or content may have moved or been unpublished. Browse the 335-model catalog, build an equipment list, or talk to WDER on WhatsApp.</p><p><a class="button button-dark" href="/products">Browse products</a> <a class="button button-quiet" href="/recommend">Build my equipment list</a> <a class="button button-quiet" href="/blog">Read buyer guides</a> <a class="button button-quiet" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20need%20gym%20equipment%20pricing." target="_blank" rel="noopener">WhatsApp WDER</a></p></section></main>`;
}


// BLOG_POSTS is stored oldest-first (daily batches append). Always present
// newest first so fresh posts get homepage/list/related internal links.
function sortedBlogPosts() {
  return BLOG_POSTS.map((post, index) => ({ post, index }))
    .sort((a, b) => (Date.parse(b.post.publishedAt || '') || 0) - (Date.parse(a.post.publishedAt || '') || 0) || b.index - a.index)
    .map((item) => item.post);
}
function blogCard(post) {
  return `<article class="blog-card"><a class="blog-card-media" href="/blog/${escapeHtml(post.slug)}"><img src="${escapeHtml(post.heroImage)}" alt="${escapeHtml(post.heroAlt)}" loading="lazy"></a><div class="blog-card-copy"><span class="section-overline">${escapeHtml(post.category)}</span><h2><a href="/blog/${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt)}</p><span class="blog-meta">${escapeHtml(post.publishedAt)} · ${post.readingMinutes} min read</span><a class="text-link" href="/blog/${escapeHtml(post.slug)}">Read the guide <span>↗</span></a></div></article>`;
}
function blogListPage() {
  const posts = sortedBlogPosts();
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Blog</span></div><span class="section-overline">WDER BLOG · BUYER DATA & GUIDES</span><h1>Gym equipment decisions, backed by numbers.</h1><p>Cost benchmarks, flooring specifications, strength-zone planning and import checklists for gym owners, importers and distributors. Figures are published industry ranges — confirm project pricing before ordering.</p></section><div class="blog-grid">${posts.map(blogCard).join('')}</div></main>`;
}
function blogTable(table) {
  if (!table) return '';
  return `<div class="blog-table-wrap"><table class="blog-table">${table.caption ? `<caption>${escapeHtml(table.caption)}</caption>` : ''}<thead><tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function blogPostPage(post, data) {
  if (!post) return notFoundPage();
  const toc = post.sections.map((section, i) => `<a href="#section-${i + 1}">${i + 1}. ${escapeHtml(section.heading)}</a>`).join('');
  const related = sortedBlogPosts().filter((item) => item.slug !== post.slug).sort((a, b) => (b.category === post.category) - (a.category === post.category)).slice(0, 3);
  const body = post.sections.map((section, i) => `<section id="section-${i + 1}"><h2>${escapeHtml(section.heading)}</h2>${(section.paragraphs || []).map((para) => `<p>${escapeHtml(para)}</p>`).join('')}${section.list?.length ? `<ul>${section.list.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}${blogTable(section.table)}${section.image ? `<figure class="blog-figure"><img src="${escapeHtml(section.image.src)}" alt="${escapeHtml(section.image.alt)}" loading="lazy"><figcaption>${escapeHtml(section.image.caption || '')}</figcaption></figure>` : ''}</section>`).join('');
  return `<main class="page-main"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><a href="/blog">Blog</a><span>/</span><span>${escapeHtml(post.title)}</span></div><article><header class="page-intro"><span class="section-overline">${escapeHtml(post.category)}</span><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.excerpt)}</p><span class="blog-meta">WDER Fitness Equipment · Published ${escapeHtml(post.publishedAt)} · Updated ${escapeHtml(post.updatedAt || post.publishedAt)} · ${post.readingMinutes} min read</span></header><figure class="blog-hero"><img src="${escapeHtml(post.heroImage)}" alt="${escapeHtml(post.heroAlt)}"><figcaption>${escapeHtml(post.heroAlt)}</figcaption></figure><div class="blog-layout"><div class="blog-body"><div class="blog-answer"><strong>Short answer:</strong> ${escapeHtml(post.answerBox)}</div><div class="blog-takeaways"><strong>Key takeaways</strong><ul>${post.keyTakeaways.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></div>${body}<section><h2>Frequently asked questions</h2>${faqItems(post.faqs)}</section></div><aside class="blog-sidebar"><nav class="blog-toc"><strong>On this page</strong>${toc}</nav><div class="sidebar-panel sidebar-cta"><span class="section-overline">PROJECT INQUIRY</span><h3>Planning a gym or an import order?</h3><p>Send your floor plan, model list and destination country for a confirmed quotation.</p><a class="button button-dark" href="/inquiry?sourcePage=${encodeURIComponent(`/blog/${post.slug}`)}">Request a quote <span>↗</span></a></div>${post.relatedLinks?.length ? `<nav class="blog-toc"><strong>Related pages</strong>${post.relatedLinks.map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)} ↗</a>`).join('')}</nav>` : ''}</aside></div></article>${data ? contentProductLinks(productsForContent(`${post.title} ${post.category} ${post.sections.map((s) => s.heading).join(' ')}`, data, 4), 'Equipment for this guide.') : ''}<section><h2>More from the blog</h2><div class="blog-grid">${related.map(blogCard).join('')}</div></section></main>`;
}

function recommendPage(data) {
  const focusOptions = [['balanced', 'Balanced full-body'], ['strength', 'Strength machines'], ['lower', 'Lower body & glutes'], ['functional', 'Functional & cable'], ['freeweights', 'Free weights']]
    .map(([value, label]) => `<label class="recommend-check"><input type="checkbox" name="focus" value="${value}" ${value === 'balanced' ? 'checked' : ''}><span>${label}</span></label>`).join('');
  return `<main class="page-main recommend-page"><section class="page-intro"><div class="breadcrumbs"><a href="/">Home</a><span>/</span><span>Equipment recommendation</span></div><span class="section-overline">ONLINE RECOMMENDATION</span><h1>Tell us your space.<br>Get your equipment list.</h1><p>Answer a few questions — gym type, floor area, training focus and budget — and we instantly build a zoned equipment list from the 335-model WDER catalog, with quantities and catalog reference prices. Leave your email and the list is sent to you as a PDF.</p></section>
<section class="recommend-steps"><div><strong>1</strong><span>Describe your gym</span><p>Home, commercial, hotel or studio, plus your floor area.</p></div><div><strong>2</strong><span>See your list instantly</span><p>Real catalog models grouped by training zone, with quantities.</p></div><div><strong>3</strong><span>PDF in your inbox</span><p>The same list as a PDF, ready to share or send back for a quote.</p></div></section>
<section class="inquiry-panel recommend-panel"><div class="inquiry-copy"><span class="section-overline">YOUR REQUIREMENTS</span><h2>Build my list.</h2><p>Home gym or commercial floor — the recommendation scales stations and quantities to your area, users and budget. Prices shown are catalog references; your final quote, freight and lead time are confirmed by the WDER team.</p><div class="contact-lines"><div><span>Email</span><b>wderfitness@gmail.com</b></div><div><span>WhatsApp</span><b><a href="https://wa.me/8613616427825" target="_blank" rel="noopener">+86 136 1642 7825</a></b></div></div><p><a class="text-link" href="/solutions">See package guides by project type <span>↗</span></a></p></div>
<form class="inquiry-form recommend-form" data-form="recommend">
<label>Gym type<select name="gymType" required><option value="home">Home gym</option><option value="commercial" selected>Commercial gym</option><option value="hotel">Hotel / hospitality gym</option><option value="studio">Training studio</option></select></label>
<label>Floor area<span class="recommend-area"><input name="area" type="number" min="5" max="100000" step="1" required placeholder="e.g. 300"><select name="areaUnit" aria-label="Area unit"><option value="m2" selected>m²</option><option value="ft2">ft²</option></select></span></label>
<fieldset class="full-span recommend-focus"><legend>Main training focus (choose any)</legend><div class="recommend-checks">${focusOptions}</div></fieldset>
<label>Expected users / members<input name="users" type="number" min="0" max="10000" placeholder="e.g. 300"></label>
<label>Budget range (USD)<select name="budget"><option value="">Not specified</option><option value="under-5k">Under $5,000</option><option value="5k-15k">$5,000–$15,000</option><option value="15k-30k">$15,000–$30,000</option><option value="30k-60k">$30,000–$60,000</option><option value="60k-plus">$60,000+</option></select></label>
<label>Preferred series<select name="series"><option value="">Any series (W1–W5)</option><option value="W1">W1 series</option><option value="W2">W2 series</option><option value="W3">W3 series</option><option value="W4">W4 series</option><option value="W5">W5 series</option></select></label>
<label>Country<input name="country" autocomplete="country-name" maxlength="120" placeholder="Country / region"></label>
<label>Your name<input name="name" autocomplete="name" maxlength="100" placeholder="Your name"></label>
<label>Email for the PDF<input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="name@company.com"></label>
<label>WhatsApp (optional)<input name="whatsapp" autocomplete="tel" maxlength="80" placeholder="Country code + number"></label>
<label class="recommend-check recommend-custom"><input type="checkbox" name="customization" value="1"><span>I want customization (frame / cushion colors)</span></label>
<label class="full-span">Notes (optional)<textarea name="notes" rows="3" maxlength="1000" placeholder="Ceiling height, opening date, brands you like, anything else…"></textarea></label>
<label class="recommend-honeypot" aria-hidden="true">Website<input name="website_url" tabindex="-1" autocomplete="off"></label>
<button class="button button-dark full-span" type="submit">Generate my equipment list <span>↗</span></button>
<p class="form-response full-span" aria-live="polite"></p>
<p class="form-hint full-span">Your list appears here instantly and a PDF copy is emailed to the address above. No spam — one email with your list, and the WDER team may follow up about your project.</p>
</form></section>
<section class="recommend-result" data-recommend-result hidden></section>
<section class="recommend-guide"><div class="section-heading"><div><span class="section-overline">PLANNING GUIDE</span><h2>What different spaces usually need.</h2></div><a class="text-link" href="/blog/complete-commercial-gym-equipment-list-by-size">Equipment list by gym size <span>↗</span></a></div>
<div class="table-wrap"><table class="recommend-table"><thead><tr><th>Space</th><th>Typical core stations</th><th>Planning note</th></tr></thead><tbody>
<tr><td>Home gym 20–40 m²</td><td>Multi-function Smith, functional trainer, adjustable bench</td><td>Multi-function stations save the most floor space.</td></tr>
<tr><td>Hotel gym 50–120 m²</td><td>Functional trainer, leg press, chest/back/shoulder machines, benches</td><td>Selectorized, quiet and low-maintenance choices suit guests.</td></tr>
<tr><td>Studio 100–250 m²</td><td>2 racks, Smith, cable station, hip thrust, hack squat, benches</td><td>Duplicate the stations your classes queue for.</td></tr>
<tr><td>Commercial 300–500 m²</td><td>Smith + racks, 2 cable stations, full strength line, lower-body zone</td><td>Allow 4–8 m² per station including circulation.</td></tr>
<tr><td>Commercial 700 m²+</td><td>Duplicated racks/cable/benches, 3–5 models per muscle group</td><td>Zone the floor: racks, machines, lower body, free weights.</td></tr>
</tbody></table></div></section>
<section class="recommend-faq"><span class="section-overline">QUESTIONS</span><h2>Before you generate your list.</h2>${faqItems(RECOMMEND_FAQS)}</section>
<section class="quote-band"><div><span class="section-overline">PREFER A HUMAN?</span><h2>Send us your floor plan.</h2><p>Share your layout, model list and destination country for a checked quotation.</p></div><a class="button button-light" href="/inquiry?sourcePage=/recommend">Request a project quote <span>↗</span></a></section></main>`;
}

function routePublic(url) {
  let pathname = decodeURIComponent(url.pathname).replace(/\/$/, '') || '/';
  if (pathname === '/en' || pathname.startsWith('/en/')) pathname = pathname.slice(3) || '/';
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/')) return false;
  const data = publicData();
  const segments = pathname.split('/').filter(Boolean);
  let body;
  let status = 200;
  const notFound = () => { status = 404; return pathname.startsWith('/pt') ? PT_SITE.notFoundPt(ptCtx(data)) : pathname.startsWith('/es') ? ES_SITE.notFoundEs(esCtx(data)) : notFoundPage(); };
  if (pathname === '/') body = homePage(data);
  else if (pathname === '/products') body = productsPage(data, url);
  else if (segments[0] === 'products' && segments.length === 2) { const p = data.products.find((item) => item.slug === segments[1]); body = p ? productDetailPage(p, data) : notFound(); }
  else if (pathname === '/videos') body = videosPage(data);
  else if (segments[0] === 'videos' && segments.length === 2) { const v = data.videos.find((item) => item.slug === segments[1]); body = v ? videoDetailPage(v, data) : notFound(); }
  else if (pathname === '/solutions') body = solutionsPage('', data);
  else if (segments[0] === 'solutions' && segments.length === 2 && ['commercial-gyms', 'training-studios', 'importers-distributors', 'hospitality-projects'].includes(segments[1])) body = solutionsPage(segments[1], data);
  else if (pathname === '/customization') body = customizationPage();
  else if (pathname === '/about') body = aboutPage(data);
  else if (pathname === '/faq') body = faqPage(data);
  else if (pathname === '/blog') body = blogListPage();
  else if (segments[0] === 'blog' && segments.length === 2) { const post = BLOG_POSTS.find((item) => item.slug === segments[1]); body = post ? blogPostPage(post, data) : notFound(); }
  else if (pathname === '/insights') body = insightsPage(null, data);
  else if (segments[0] === 'insights' && segments.length === 2) { const a = data.articles.find((item) => item.slug === segments[1]); body = a ? insightsPage(a, data) : notFound(); }
  else if (pathname === '/cases') body = casesPage(data, null);
  else if (segments[0] === 'cases' && segments.length === 2) {
    const item = data.cases.find((entry) => entry.slug === segments[1]);
    const photo = projectPhotoCases().find((entry) => entry.slug === segments[1] && !isImportedGymCase(entry));
    body = (item || photo) ? casesPage(data, item, photo) : notFound();
  }
  else if (pathname === '/recommend') body = recommendPage(data);
  else if (pathname === '/contact' || pathname === '/inquiry') body = inquiryPage(data, url);
  else if (segments[0] === 'es') {
    const esPath = pathname === '/es' ? '/es/' : pathname;
    if (ES_SITE.isValidEs(esPath, esCtx(data))) body = ES_SITE.renderEs(esPath, url, esCtx(data));
    else body = notFound();
  }
  else if (segments[0] === 'pt') {
    const ptPath = pathname === '/pt' ? '/pt/' : pathname;
    if (PT_SITE.isValidPt(ptPath, ptCtx(data))) body = PT_SITE.renderPt(ptPath, url, ptCtx(data));
    else body = notFound();
  }
  else body = notFound();
  return { body, data, pathname, status };
}

function footerColEs(title, links) {
  return `<nav class="footer-col" aria-label="${escapeHtml(title)}"><h3>${escapeHtml(title)}</h3>${links.map(([text, url]) => `<a href="${url}">${escapeHtml(text)}</a>`).join('')}</nav>`;
}
function renderDocument(pathname, body, data, url, status = 200) {
  const isEs = pathname === '/es' || pathname.startsWith('/es/');
  const isPt = pathname === '/pt' || pathname.startsWith('/pt/');
  const normPath = pathname === '/es' ? '/es/' : pathname === '/pt' ? '/pt/' : pathname;
  let seo = isPt ? PT_SITE.seoPt(normPath, ptCtx(data)) : isEs ? ES_SITE.seoEs(normPath, esCtx(data)) : pageSeoFor(pathname, data);
  if (status === 404) seo = { ...seo, title: isPt ? 'Página não encontrada | WDER' : isEs ? 'Página no encontrada | WDER' : 'Page not found | WDER', description: isPt ? 'A página que você procura não existe. Explore o catálogo WDER ou peça orçamento pelo WhatsApp.' : isEs ? 'La página que buscas no existe. Explora el catálogo WDER o pide presupuesto por WhatsApp.' : 'That page could not be found. Browse the WDER catalog or request dealer pricing.', schema: [] };
  const canonical = `${siteUrl()}${normPath}`;
  const language = isPt ? 'pt-BR' : isEs ? 'es' : 'en';
  const enPair = isPt ? PT_SITE.enCounterpart(normPath) : isEs ? ES_SITE.enCounterpart(normPath) : pathname;
  const esPair = isPt ? PT_SITE.esCounterpart(normPath) : isEs ? normPath : ES_SITE.esCounterpart(pathname);
  const ptPair = isPt ? normPath : PT_SITE.ptCounterpart(normPath);
  const enHref = enPair || '/';
  const esHref = esPair || '/es/';
  const ptHref = ptPair || '/pt/';
  const hreflangLinks = [
    enPair ? `<link rel="alternate" hreflang="en" href="${escapeHtml(siteUrl() + enPair)}">` : '',
    esPair ? `<link rel="alternate" hreflang="es" href="${escapeHtml(siteUrl() + esPair)}">` : '',
    ptPair ? `<link rel="alternate" hreflang="pt-BR" href="${escapeHtml(siteUrl() + ptPair)}">` : '',
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(siteUrl() + (enPair || esPair || ptPair || '/'))}">`,
  ].join('');
  const languageMenu = `<span class="language-menu"><a class="language-link" href="${escapeHtml(enHref)}" hreflang="en">EN</a><a class="language-link" href="${escapeHtml(esHref)}" hreflang="es">ES</a><a class="language-link" href="${escapeHtml(ptHref)}" hreflang="pt-BR">PT</a></span>`;
  const schemas = [
    ...seo.schema,
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumbSchema(pathname) },
  ];
  const shell = (navHtml, footerHtml, waText, waLabel) => `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0b0c0e"><link rel="icon" href="/favicon.ico?v=1" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=1"><link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=1"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=1"><link rel="manifest" href="/site.webmanifest?v=1"><title>${escapeHtml(seo.title)}</title><meta name="description" content="${escapeHtml(seo.description)}"><link rel="canonical" href="${escapeHtml(canonical)}">${`<meta name="google-site-verification" content="${escapeHtml(process.env.GOOGLE_SITE_VERIFICATION || 'gbnpOUOBsSJXZP2AACMKdHrRs1KBzjRsnpcTsMcf9oU')}">`}<meta property="og:type" content="${escapeHtml(seo.ogType || 'website')}"><meta property="og:image" content="${escapeHtml(seo.image && seo.image.startsWith('http') ? seo.image : siteUrl() + (seo.image || '/assets/illustrative-gym.png'))}"><meta property="og:title" content="${escapeHtml(seo.title)}"><meta property="og:description" content="${escapeHtml(seo.description)}"><meta property="og:url" content="${escapeHtml(canonical)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escapeHtml(seo.image && seo.image.startsWith('http') ? seo.image : siteUrl() + (seo.image || '/assets/illustrative-gym.png'))}">${hreflangLinks}${status === 404 ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}${pathname === '/' ? '<link rel="preload" href="/assets/blog-ai/us-hero-gym.webp" as="image" fetchpriority="high">' : pathname === '/es/' || pathname === '/es' ? '<link rel="preload" href="/assets/blog-ai/es-latam-hero.webp" as="image" fetchpriority="high">' : pathname === '/pt/' || pathname === '/pt' ? '<link rel="preload" href="/assets/blog-ai/pt-hero-academia.webp" as="image" fetchpriority="high">' : ''}<link rel="stylesheet" href="/styles.css?v=20"><script type="application/ld+json">${safeJson(schemas)}</script><script src="/app.js?v=9" defer></script></head><body class="public-body${isEs ? ' es-latam' : ''}${isPt ? ' pt-brasil' : ''}">${navHtml}${body}${footerHtml}<a class="whatsapp-float" href="https://wa.me/8613616427825?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener" aria-label="${escapeHtml(waLabel)}">WhatsApp</a></body></html>`;
  body = body
    .replace(/<img src="\/assets\/catalog\//g, '<img width="800" height="800" src="/assets/catalog/')
    .replace(/<img src="\/assets\/blog-ai\/(frame|cushion)-/g, '<img width="400" height="225" src="/assets/blog-ai/$1-')
    .replace(/<img src="\/assets\/wder-logo\.png"/g, '<img width="640" height="640" src="/assets/blog-ai/wder-logo.webp"');
  const latestVideos = [...(data.videos || [])].filter((v) => v.videoUrl).sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || '') || 0) - (Date.parse(a.updatedAt || a.createdAt || '') || 0)).slice(0, 4);
  const navItem = (label, href, active, groups) => {
    if (!groups) return `<div class="nav-item"><a href="${href}" class="${active ? 'active' : ''}">${label}</a></div>`;
    const panel = groups.map((group) => `<div class="dropdown-group">${group.title ? `<span class="dropdown-title">${group.title}</span>` : ''}${group.links.map(([text, url]) => `<a href="${url}">${text}</a>`).join('')}</div>`).join('');
    return `<div class="nav-item has-dropdown"><a href="${href}" class="${active ? 'active' : ''}" aria-haspopup="true" aria-expanded="false">${label}<span class="nav-chevron" aria-hidden="true">▾</span></a><button type="button" class="dropdown-toggle" aria-label="Toggle ${label} submenu" aria-haspopup="true" aria-expanded="false">▾</button><div class="nav-dropdown" role="menu">${panel}</div></div>`;
  };
  const catLink = (name) => [name, `/products?q=${encodeURIComponent(name)}`];
  if (isPt) {
    const ptNavLinks = [
      navItem('Produtos', '/pt/produtos', pathname.startsWith('/pt/produtos') || pathname === '/pt/personalizacao', [
        { title: 'Catálogo', links: [['Todos os produtos (335 modelos)', '/pt/produtos'], ['Recomendador online', '/pt/recomendador'], ['Cores de personalização', '/pt/personalizacao']] },
        { title: 'Por categoria', links: [['Máquinas de musculação', '/pt/produtos?categoria=musculacao'], ['Racks e Smith', '/pt/produtos?categoria=racks'], ['Pernas e glúteos', '/pt/produtos?categoria=pernas'], ['Bancos e peso livre', '/pt/produtos?categoria=bancos'], ['Força e acessórios', '/pt/produtos?categoria=acessorios']] },
        { title: 'Por série', links: ['W1', 'W2', 'W3', 'W4', 'W5'].map((x) => [`Série ${x}`, `/pt/produtos?serie=${x}`]) },
      ]),
      navItem('Soluções', '/pt/solucoes', pathname.startsWith('/pt/solucoes'), [
        { links: [['Todas as soluções', '/pt/solucoes'], ['Academias comerciais', '/pt/solucoes/academias-comerciais'], ['Studios boutique', '/pt/solucoes/studios'], ['Importadores e distribuidores', '/pt/solucoes/importadores-distribuidores'], ['Hotéis', '/pt/solucoes/hoteis'], ['Montar minha lista', '/pt/recomendador']] },
      ]),
      navItem('Recomendador', '/pt/recomendador', pathname === '/pt/recomendador', null),
      navItem('Vídeos', '/pt/videos', pathname.startsWith('/pt/videos'), [
        { title: 'Assistir', links: [['Todos os vídeos em português', '/pt/videos']] },
        { title: 'Destaques', links: PT_SITE.PT_VIDEOS.slice(0, 4).map((v) => [escapeHtml(v.title), `/pt/videos/${escapeHtml(v.slug)}`]) },
      ]),
      navItem('Blog', '/pt/blog', pathname.startsWith('/pt/blog') || pathname === '/pt/perguntas-frequentes', [
        { links: [['Blog em português', '/pt/blog'], ['Perguntas frequentes', '/pt/perguntas-frequentes']] },
      ]),
      navItem('Sobre a WDER', '/pt/sobre-wder', pathname === '/pt/sobre-wder' || pathname === '/pt/orcamento', [
        { links: [['Sobre a WDER', '/pt/sobre-wder'], ['Personalização', '/pt/personalizacao'], ['Orçamento e contato', '/pt/orcamento'], ['Pedir orçamento', '/pt/orcamento']] },
      ]),
    ].join('');
    const ptNav = `<div class="utility-bar" id="top"><div class="utility-inner"><span>WDER · Equipamentos para academias no Brasil</span><span>Distribuidores · Atacadistas · Academias · Representantes</span></div></div><header class="site-header"><a class="brand" href="/pt/" aria-label="WDER Fitness Equipment início"><span class="brand-logo"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment"></span></a><button class="mobile-menu-toggle" aria-label="Abrir navegação" aria-expanded="false">☰</button><nav class="site-nav" aria-label="Navegação principal">${ptNavLinks}</nav><div class="header-actions"><a class="inquiry-cart-link" href="/pt/orcamento" aria-label="Ver sua lista de orçamento">Orçamento <span class="inquiry-cart-count" data-cart-count hidden>0</span></a>${languageMenu}<a class="button button-small button-whatsapp" href="https://wa.me/8613616427825?text=Ol%C3%A1%20WDER%2C%20quero%20pre%C3%A7o%20de%20distribuidor%20para%20o%20Brasil." target="_blank" rel="noopener">WhatsApp</a><a class="button button-small button-dark" href="/pt/orcamento">Pedir orçamento <span>↗</span></a></div></header>`;
    const ptFooter = `<footer class="site-footer">
    <div class="footer-cta"><div><span class="footer-cta-overline">COMECE SUA LISTA</span><h2>Distribuidor ou academia no Brasil?</h2><p>Fale no WhatsApp com sua cidade, porto e lista de modelos, ou monte sua lista por m² na hora.</p></div><div class="footer-cta-actions"><a class="button button-dark" href="/pt/recomendador">Montar minha lista <span>↗</span></a><a class="button button-quiet" href="/pt/orcamento">Pedir orçamento</a><a class="footer-whatsapp" href="https://wa.me/8613616427825?text=${encodeURIComponent('Olá WDER, quero um orçamento de equipamentos para minha academia no Brasil.')}" target="_blank" rel="noopener">WhatsApp em português</a></div></div>
    <div class="footer-main">
      <div class="footer-brand-col"><a class="brand footer-brand" href="/pt/" aria-label="WDER início"><span class="brand-logo"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment"></span></a><p>Equipamentos profissionais de musculação para distribuidores, atacadistas, academias e marcas próprias no Brasil: São Paulo, Rio de Janeiro, Minas Gerais, Paraná, Santa Catarina, Bahia e todo o país.</p><div class="footer-stats"><div><strong>${data.products.length}</strong><span>Modelos de catálogo</span></div><div><strong>W1–W5</strong><span>Séries</span></div><div><strong>25 + 19</strong><span>Cores e estofados</span></div></div></div>
      ${socialLinksHtml('Siga a WDER')}
      ${footerColEs('Produtos', [['Todos os produtos', '/pt/produtos'], ['Máquinas de musculação', '/pt/produtos?categoria=musculacao'], ['Racks e Smith', '/pt/produtos?categoria=racks'], ['Pernas e glúteos', '/pt/produtos?categoria=pernas'], ['Bancos e peso livre', '/pt/produtos?categoria=bancos']])}
      ${footerColEs('Soluções', [['Todas as soluções', '/pt/solucoes'], ['Academias comerciais', '/pt/solucoes/academias-comerciais'], ['Studios boutique', '/pt/solucoes/studios'], ['Importadores', '/pt/solucoes/importadores-distribuidores'], ['Hotéis', '/pt/solucoes/hoteis'], ['Recomendador', '/pt/recomendador']])}
      ${footerColEs('Recursos', [['Blog em português', '/pt/blog'], ['Vídeos em português', '/pt/videos'], ['Perguntas frequentes', '/pt/perguntas-frequentes'], ['Personalização', '/pt/personalizacao']])}
      <div class="footer-col footer-contact"><h3>Empresa e contato</h3><a href="/pt/sobre-wder">Sobre a WDER</a><a href="/pt/orcamento">Orçamento e contato</a><span>E-mail<br><a href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a></span><span>WhatsApp<br><a href="https://wa.me/8613616427825" target="_blank" rel="noopener">+86 136 1642 7825</a></span></div>
    </div>
    <div class="footer-notes"><p><strong>Preços de catálogo</strong> em USD como referência. Confirme orçamento, frete, quantidade mínima e impostos conforme destino.</p><p><strong>Personalização:</strong> 25 cores de estrutura e 19 estofados com código de pedido. <a href="/pt/personalizacao">Ver códigos</a>.</p></div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} WDER Fitness Equipment. Equipamentos profissionais e fornecimento OEM.</span><span class="footer-bottom-links"><a href="${escapeHtml(enHref)}">English</a><a href="${escapeHtml(esHref)}">Español</a><a href="/pt/">Português</a><a href="/sitemap.xml">Sitemap</a><a href="#top">Voltar ao topo ↑</a></span></div>
  </footer>`;
    return shell(ptNav, ptFooter, 'Olá WDER, quero um orçamento de equipamentos para minha academia no Brasil.', 'Falar com a WDER no WhatsApp');
  }
  if (isEs) {
    const esNavLinks = [
      navItem('Productos', '/es/productos', pathname.startsWith('/es/productos') || pathname === '/es/personalizacion', [
        { title: 'Catálogo', links: [['Todos los productos (335 modelos)', '/es/productos'], ['Recomendador en línea', '/es/recomendador'], ['Colores de personalización', '/es/personalizacion']] },
        { title: 'Por categoría', links: [['Máquinas de fuerza', '/es/productos?categoria=fuerza'], ['Racks y Smith', '/es/productos?categoria=racks'], ['Pierna y glúteo', '/es/productos?categoria=pierna'], ['Bancos y peso libre', '/es/productos?categoria=bancos'], ['Fuerza y accesorios', '/es/productos?categoria=accesorios']] },
        { title: 'Por serie', links: ['W1', 'W2', 'W3', 'W4', 'W5'].map((x) => [`Serie ${x}`, `/es/productos?serie=${x}`]) },
      ]),
      navItem('Soluciones', '/es/soluciones', pathname.startsWith('/es/soluciones'), [
        { links: [['Todas las soluciones', '/es/soluciones'], ['Gimnasios comerciales', '/es/soluciones/gimnasios-comerciales'], ['Estudios boutique', '/es/soluciones/estudios'], ['Importadores y distribuidores', '/es/soluciones/importadores'], ['Hoteles', '/es/soluciones/hoteles'], ['Generar mi lista', '/es/recomendador']] },
      ]),
      navItem('Recomendador', '/es/recomendador', pathname === '/es/recomendador', null),
      navItem('Vídeos', '/es/videos', pathname.startsWith('/es/videos'), [
        { title: 'Ver', links: [['Todos los vídeos en español', '/es/videos']] },
        { title: 'Destacados', links: ES_SITE.ES_VIDEOS.slice(0, 4).map((v) => [escapeHtml(v.title), `/es/videos/${escapeHtml(v.slug)}`]) },
      ]),
      navItem('Blog', '/es/blog', pathname.startsWith('/es/blog') || pathname === '/es/preguntas-frecuentes', [
        { links: [['Blog en español', '/es/blog'], ['Preguntas frecuentes', '/es/preguntas-frecuentes']] },
      ]),
      navItem('Sobre WDER', '/es/sobre-wder', pathname === '/es/sobre-wder' || pathname === '/es/consulta', [
        { links: [['Sobre WDER', '/es/sobre-wder'], ['Personalización', '/es/personalizacion'], ['Consulta y contacto', '/es/consulta'], ['Pedir presupuesto', '/es/consulta']] },
      ]),
    ].join('');
    const esNav = `<div class="utility-bar" id="top"><div class="utility-inner"><span>WDER · Equipamiento para gimnasios en Latinoamérica</span><span>Distribuidores · Mayoristas · Gimnasios · Agentes por país</span></div></div><header class="site-header"><a class="brand" href="/es/" aria-label="WDER Fitness Equipment inicio"><span class="brand-logo"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment"></span></a><button class="mobile-menu-toggle" aria-label="Abrir navegación" aria-expanded="false">☰</button><nav class="site-nav" aria-label="Navegación principal">${esNavLinks}</nav><div class="header-actions"><a class="inquiry-cart-link" href="/es/consulta" aria-label="Ver tu lista de consulta">Consulta <span class="inquiry-cart-count" data-cart-count hidden>0</span></a>${languageMenu}<a class="button button-small button-whatsapp" href="https://wa.me/8613616427825?text=Hola%20WDER%2C%20quiero%20precio%20de%20distribuidor%20para%20Latinoam%C3%A9rica." target="_blank" rel="noopener">WhatsApp</a><a class="button button-small button-dark" href="/es/consulta">Pedir presupuesto <span>↗</span></a></div></header>`;
    const esFooter = `<footer class="site-footer">
    <div class="footer-cta"><div><span class="footer-cta-overline">EMPIEZA TU LISTA</span><h2>¿Distribuidor o gimnasio en Latinoamérica?</h2><p>Escríbenos por WhatsApp con tu país, puerto y lista de modelos, o genera tu lista por m² al instante.</p></div><div class="footer-cta-actions"><a class="button button-dark" href="/es/recomendador">Generar mi lista <span>↗</span></a><a class="button button-quiet" href="/es/consulta">Pedir presupuesto</a><a class="footer-whatsapp" href="https://wa.me/8613616427825?text=${encodeURIComponent('Hola WDER, quiero un presupuesto de equipamiento para mi gimnasio.')}" target="_blank" rel="noopener">WhatsApp en español</a></div></div>
    <div class="footer-main">
      <div class="footer-brand-col"><a class="brand footer-brand" href="/es/" aria-label="WDER inicio"><span class="brand-logo"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment"></span></a><p>Equipamiento profesional de fuerza para distribuidores, mayoristas, gimnasios y marcas propias en Latinoamérica: México, Colombia, Chile, Perú, Argentina, Ecuador y más.</p><div class="footer-stats"><div><strong>${data.products.length}</strong><span>Modelos de catálogo</span></div><div><strong>W1–W5</strong><span>Series</span></div><div><strong>25 + 19</strong><span>Colores y tapicerías</span></div></div></div>
      ${socialLinksHtml('Síguenos')}
      ${footerColEs('Productos', [['Todos los productos', '/es/productos'], ['Máquinas de fuerza', '/es/productos?categoria=fuerza'], ['Racks y Smith', '/es/productos?categoria=racks'], ['Pierna y glúteo', '/es/productos?categoria=pierna'], ['Bancos y peso libre', '/es/productos?categoria=bancos']])}
      ${footerColEs('Soluciones', [['Todas las soluciones', '/es/soluciones'], ['Gimnasios comerciales', '/es/soluciones/gimnasios-comerciales'], ['Estudios boutique', '/es/soluciones/estudios'], ['Importadores', '/es/soluciones/importadores'], ['Hoteles', '/es/soluciones/hoteles'], ['Recomendador', '/es/recomendador']])}
      ${footerColEs('Recursos', [['Blog en español', '/es/blog'], ['Vídeos en español', '/es/videos'], ['Preguntas frecuentes', '/es/preguntas-frecuentes'], ['Personalización', '/es/personalizacion']])}
      <div class="footer-col footer-contact"><h3>Empresa y contacto</h3><a href="/es/sobre-wder">Sobre WDER</a><a href="/es/consulta">Consulta y contacto</a><span>Correo<br><a href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a></span><span>WhatsApp<br><a href="https://wa.me/8613616427825" target="_blank" rel="noopener">+86 136 1642 7825</a></span></div>
    </div>
    <div class="footer-notes"><p><strong>Precios de catálogo</strong> en USD como referencia. Confirma presupuesto, transporte, cantidad mínima e impuestos según destino.</p><p><strong>Personalización:</strong> 25 colores de chasis y 19 tapicerías con código de pedido. <a href="/es/personalizacion">Ver códigos</a>.</p></div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} WDER Fitness Equipment. Equipamiento profesional y suministro OEM.</span><span class="footer-bottom-links"><a href="${escapeHtml(enHref)}">English</a><a href="/es/">Español</a><a href="${escapeHtml(ptHref)}">Português</a><a href="/sitemap.xml">Sitemap</a><a href="#top">Volver arriba ↑</a></span></div>
  </footer>`;
    return shell(esNav, esFooter, 'Hola WDER, quiero un presupuesto de equipamiento para mi gimnasio.', 'Hablar con WDER por WhatsApp');
  }
  const navLinks = [
    navItem('Products', '/products', pathname.startsWith('/products') || pathname === '/customization', [
      { title: 'Catalog', links: [['All products (335 models)', '/products'], ['Online recommendation', '/recommend'], ['Customization colors', '/customization']] },
      { title: 'By category', links: ['Strength Machines', 'Racks & Smith Machines', 'Lower Body Strength', 'Benches & Free Weights', 'Strength & Accessories'].map(catLink) },
      { title: 'By series', links: ['W1', 'W2', 'W3', 'W4', 'W5'].map((s) => [`${s} series`, `/products?series=${s}`]) },
    ]),
    navItem('Solutions', '/solutions', pathname.startsWith('/solutions'), [
      { links: [['All solutions', '/solutions'], ['Commercial gyms', '/solutions/commercial-gyms'], ['Training studios', '/solutions/training-studios'], ['Importers & distributors', '/solutions/importers-distributors'], ['Hotels & hospitality', '/solutions/hospitality-projects'], ['Build my equipment list', '/recommend']] },
    ]),
    navItem('Recommend', '/recommend', pathname === '/recommend', null),
    navItem('Videos', '/videos', pathname.startsWith('/videos'), [
      { title: 'Watch', links: [['All videos', '/videos']] },
      { title: 'Latest', links: latestVideos.map((v) => [escapeHtml(v.title), `/videos/${escapeHtml(v.slug)}`]) },
    ]),
    navItem('Insights', '/insights', pathname.startsWith('/insights') || pathname.startsWith('/blog') || pathname === '/faq', [
      { links: [['Buyer guides', '/insights'], ['Blog', '/blog'], ['FAQs', '/faq'], ['Project cases', '/cases']] },
    ]),
    navItem('About', '/about', pathname === '/about' || pathname.startsWith('/cases') || pathname === '/contact', [
      { links: [['About WDER', '/about'], ['Customization', '/customization'], ['Project cases', '/cases'], ['Contact', '/contact'], ['Request a quote', '/inquiry']] },
    ]),
  ].join('');
  const nav = `<div class="utility-bar" id="top"><div class="utility-inner"><span>WDER · Commercial gym equipment for the USA</span><span>Dealers · Gym owners · Wholesalers · Agents</span></div></div><header class="site-header"><a class="brand" href="/" aria-label="WDER Fitness Equipment home"><span class="brand-logo"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment"></span></a><button class="mobile-menu-toggle" aria-label="Open navigation" aria-expanded="false">☰</button><nav class="site-nav" aria-label="Main navigation">${navLinks}</nav><div class="header-actions"><a class="inquiry-cart-link" href="/inquiry" aria-label="View your inquiry list">Inquiry <span class="inquiry-cart-count" data-cart-count hidden>0</span></a>${languageMenu}<a class="button button-small button-dark" href="/inquiry">Request a quote <span>↗</span></a></div></header>`;
  const latestPosts = BLOG_POSTS.map((post, index) => ({ post, index })).sort((a, b) => (Date.parse(b.post.publishedAt || '') || 0) - (Date.parse(a.post.publishedAt || '') || 0) || b.index - a.index).slice(0, 3).map((item) => item.post);
  const footerCol = (title, links) => `<nav class="footer-col" aria-label="${title}"><h3>${title}</h3>${links.map(([text, url]) => `<a href="${url}">${text}</a>`).join('')}</nav>`;
  const footer = `<footer class="site-footer">
    <div class="footer-cta"><div><span class="footer-cta-overline">START YOUR EQUIPMENT LIST</span><h2>Stocking a warehouse or opening a gym in the US?</h2><p>Tell us your floor size in sq ft and training focus for an instant equipment list, or send your model list and US destination port or ZIP for dealer pricing.</p></div><div class="footer-cta-actions"><a class="button button-dark" href="/recommend">Get my equipment list <span>↗</span></a><a class="button button-quiet" href="/inquiry">Request a quote</a><a class="footer-whatsapp" href="https://wa.me/8613616427825?text=Hello%20WDER%2C%20I%20would%20like%20a%20gym%20equipment%20quotation." target="_blank" rel="noopener">Chat on WhatsApp</a></div></div>
    <div class="footer-main">
      <div class="footer-brand-col"><a class="brand footer-brand" href="/" aria-label="WDER Fitness Equipment home"><span class="brand-logo"><img src="/assets/blog-ai/wder-logo-dark.webp?v=2" alt="WDER Fitness Equipment"></span></a><p>${escapeHtml(data.settings.companyIntro)}</p><div class="footer-stats"><div><strong>${data.products.length}</strong><span>Catalog models</span></div><div><strong>W1–W5</strong><span>Equipment series</span></div><div><strong>${CUSTOMIZATION.frameColors.length} + ${CUSTOMIZATION.cushionColors.length}</strong><span>Frame colors + cushion leathers</span></div></div></div>
      ${socialLinksHtml('Follow WDER')}
      ${footerCol('Products', [['All products', '/products'], ...['Strength Machines', 'Racks & Smith Machines', 'Lower Body Strength', 'Benches & Free Weights', 'Strength & Accessories'].map(catLink)])}
      <nav class="footer-col" aria-label="Series and customization"><h3>Series &amp; customization</h3><div class="footer-series">${['W1', 'W2', 'W3', 'W4', 'W5'].map((series) => `<a href="/products?series=${series}">${series}</a>`).join('')}</div><a href="/customization">Frame &amp; cushion colors</a><a href="/recommend">Online recommendation</a><a href="/inquiry">Add models to an inquiry</a></nav>
      ${footerCol('Solutions', [['All solutions', '/solutions'], ['Commercial gyms', '/solutions/commercial-gyms'], ['Training studios', '/solutions/training-studios'], ['Importers & distributors', '/solutions/importers-distributors'], ['Hotels & hospitality', '/solutions/hospitality-projects'], ['Build my equipment list', '/recommend']])}
      ${footerCol('Resources', [['Blog', '/blog'], ['Buyer guides', '/insights'], ['Videos', '/videos'], ['FAQs', '/faq'], ['Project cases', '/cases']])}
      <nav class="footer-col footer-latest" aria-label="Latest guides"><h3>Latest guides</h3>${latestPosts.map((post) => `<a href="/blog/${escapeHtml(post.slug)}"><small>Blog · ${escapeHtml(post.category || 'Guide')}</small>${escapeHtml(post.title)}</a>`).join('')}${latestVideos.slice(0, 2).map((video) => `<a href="/videos/${escapeHtml(video.slug)}"><small>Video guide</small>${escapeHtml(video.title)}</a>`).join('')}</nav>
      <div class="footer-col footer-contact"><h3>Company &amp; contact</h3><a href="/about">About WDER</a><a href="/contact">Contact</a><a href="/inquiry">Project inquiry</a><span>Email<br><a href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a></span><span>WhatsApp<br><a href="https://wa.me/8613616427825" target="_blank" rel="noopener">+86 136 1642 7825</a></span></div>
    </div>
    <div class="footer-notes"><p><strong>Catalog prices</strong> are USD references shown as supplied. Confirm the current quote, freight, MOQ and order terms for your project.</p><p><strong>Customization:</strong> ${CUSTOMIZATION.frameColors.length} powder-coating frame colors and ${CUSTOMIZATION.cushionColors.length} cushion leathers, with PANTONE matching available. <a href="/customization">See color codes</a>.</p><p><strong>Next step:</strong> send your equipment list, quantities and destination country, and WDER will prepare a project quotation.</p></div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${escapeHtml(data.settings.brandName)}. Commercial gym equipment &amp; OEM supply.</span><span class="footer-bottom-links"><a href="${escapeHtml(pathname)}">English</a><a href="/es/">Español</a><a href="/pt/">Português</a><a href="/sitemap.xml">Sitemap</a><a href="/admin">Admin</a><a href="#top">Back to top ↑</a></span></div>
  </footer>`;
  return shell(nav, footer, 'Hello WDER, I would like a gym equipment quotation.', 'Chat with WDER on WhatsApp');
}

function breadcrumbSchema(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  const items = [{ '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl() }];
  let pathPart = '';
  parts.forEach((part, index) => {
    pathPart += `/${part}`;
    const title = part.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    items.push({ '@type': 'ListItem', position: index + 2, name: title, item: `${siteUrl()}${pathPart}` });
  });
  return items;
}

function xmlEscape(value) {
  return String(value).replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]);
}

function sitemap() {
  const entries = new Map();
  const add = (route, lastmod) => { if (!entries.has(route) || lastmod) entries.set(route, lastmod || entries.get(route) || ''); };
  const dateOnly = (value) => { const d = value ? new Date(value) : null; return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : ''; };
  const newest = (dates) => dates.filter(Boolean).sort().pop() || '';
  const newestPost = newest(BLOG_POSTS.map((post) => dateOnly(post.updatedAt || post.publishedAt)));
  const newestVideo = newest(db.videos.filter((item) => item.status === 'published').map((item) => dateOnly(item.updatedAt || item.createdAt)));
  const newestEsPost = newest(ES_SITE.ES_POSTS.map((post) => dateOnly(post.updatedAt || post.publishedAt)));
  const newestPtPost = newest(PT_SITE.PT_POSTS.map((post) => dateOnly(post.updatedAt || post.publishedAt)));
  // Core pages: lastmod tracks the content that actually changes them
  // (homepage/blog/videos refresh with each daily batch; the rest were
  // rebuilt in the 2027-01-01 redesign).
  const coreLastmod = { '/': newest([newestPost, newestVideo]), '/blog': newestPost, '/videos': newestVideo, '/insights': newestPost };
  for (const route of ['/', '/products', '/videos', '/solutions', '/solutions/commercial-gyms', '/solutions/training-studios', '/solutions/importers-distributors', '/solutions/hospitality-projects', '/about', '/faq', '/contact', '/inquiry', '/insights', '/cases', '/blog', '/customization', '/recommend']) add(route, coreLastmod[route] || '2027-01-01');
  for (const post of BLOG_POSTS) add(`/blog/${post.slug}`, dateOnly(post.updatedAt || post.publishedAt));
  for (const item of db.products) if (item.status === 'published') add(`/products/${item.slug}`, '2027-01-01');
  for (const item of db.videos) if (item.status === 'published') add(`/videos/${item.slug}`, dateOnly(item.updatedAt || item.createdAt));
  for (const item of db.articles) if (item.status === 'published') add(`/insights/${item.slug}`, dateOnly(item.updatedAt || item.createdAt));
  for (const item of db.cases) if (item.status === 'published') add(`/cases/${item.slug}`, dateOnly(item.updatedAt || item.createdAt));
  for (const item of projectPhotoCases().filter((entry) => !isImportedGymCase(entry))) add(`/cases/${item.slug}`, '2027-01-01');
  for (const route of ES_SITE.ES_STATIC_ROUTES) add(route, ['/es/', '/es/blog', '/es/videos'].includes(route) ? newest([newestEsPost, '2027-01-01']) : '2027-01-01');
  for (const post of ES_SITE.ES_POSTS) add(`/es/blog/${post.slug}`, dateOnly(post.updatedAt || post.publishedAt));
  for (const video of ES_SITE.ES_VIDEOS) add(`/es/videos/${video.slug}`, dateOnly(video.publishedAt) || '2027-01-01');
  for (const item of db.products) if (item.status === 'published') add(`/es/productos/${item.slug}`, '2027-01-01');
  for (const route of PT_SITE.PT_STATIC_ROUTES) add(route, ['/pt/', '/pt/blog', '/pt/videos'].includes(route) ? newest([newestPtPost, '2027-01-02']) : '2027-01-02');
  for (const post of PT_SITE.PT_POSTS) add(`/pt/blog/${post.slug}`, dateOnly(post.updatedAt || post.publishedAt));
  for (const video of PT_SITE.PT_VIDEOS) add(`/pt/videos/${video.slug}`, '2027-01-02');
  for (const item of db.products) if (item.status === 'published') add(`/pt/produtos/${item.slug}`, '2027-01-02');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...entries].map(([route, lastmod]) => `<url><loc>${xmlEscape(`${siteUrl()}${route}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('')}</urlset>`;
}

function staticFile(req, res, pathname) {
  let target;
  try { target = decodeURIComponent(pathname); } catch { return send(res, 400, { error: 'Invalid path.' }); }
  const isUpload = target.startsWith('/uploads/videos/');
  // Bundled videos live in ROOT/uploads/videos; videos uploaded at runtime on
  // Vercel are written to UPLOAD_DIR under /tmp. Check both locations.
  const roots = isUpload ? [path.join(ROOT, 'uploads', 'videos'), UPLOAD_DIR] : [PUBLIC_DIR];
  const relative = isUpload ? target.slice('/uploads/videos/'.length) : target.slice(1);
  let resolved = null;
  for (const root of roots) {
    const candidate = path.resolve(root, relative || 'index.html');
    if (!candidate.startsWith(root + path.sep) && candidate !== root) return send(res, 403, { error: 'Forbidden.' });
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) { resolved = candidate; break; }
  }
  if (!resolved && target.startsWith('/assets/blog-ai/')) {
    // AI blog images committed as base64 chunks (binary cannot go through
    // the GitHub connector) are reassembled once, then served normally.
    const name = path.basename(relative);
    const chunkDir = path.join(ROOT, 'public', 'assets', 'blog-ai', 'b64');
    try {
      const parts = fs.readdirSync(chunkDir).filter((f) => f.startsWith(`${name}.`)).sort();
      if (parts.length) {
        const destDir = path.join(WRITABLE_DIR, 'blog-ai-cache');
        fs.mkdirSync(destDir, { recursive: true });
        const dest = path.join(destDir, name);
        fs.writeFileSync(dest, Buffer.from(parts.map((f) => fs.readFileSync(path.join(chunkDir, f), 'utf8')).join(''), 'base64'));
        resolved = dest;
      }
    } catch {}
  }
  if (!resolved && !isUpload && !relative.includes('/')) {
    // Favicon set committed as base64 chunks in public/assets/b64
    // (binary cannot go through the GitHub connector).
    const name = path.basename(relative);
    const chunkDir = path.join(ROOT, 'public', 'assets', 'b64');
    try {
      const parts = fs.readdirSync(chunkDir).filter((f) => f.startsWith(`${name}.`)).sort();
      if (parts.length) {
        const destDir = path.join(WRITABLE_DIR, 'icon-cache');
        fs.mkdirSync(destDir, { recursive: true });
        const dest = path.join(destDir, name);
        fs.writeFileSync(dest, Buffer.from(parts.map((f) => fs.readFileSync(path.join(chunkDir, f), 'utf8')).join(''), 'base64'));
        resolved = dest;
      }
    } catch {}
  }
  if (!resolved && isUpload) {
    // Videos committed as base64 chunks (binary cannot go through the GitHub
    // connector) are reassembled once into UPLOAD_DIR, then served normally.
    const name = path.basename(relative);
    const chunkDir = path.join(ROOT, 'uploads', 'videos', 'b64');
    try {
      const parts = fs.readdirSync(chunkDir).filter((f) => f.startsWith(`${name}.`)).sort();
      if (parts.length) {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
        const dest = path.join(UPLOAD_DIR, name);
        fs.writeFileSync(dest, Buffer.from(parts.map((f) => fs.readFileSync(path.join(chunkDir, f), 'utf8')).join(''), 'base64'));
        resolved = dest;
      }
    } catch {}
  }
  if (!resolved) return send(res, 404, { error: 'File not found.' });
  const ext = path.extname(resolved).toLowerCase();
  const types = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
  const versioned = /[?&]v=/.test(req.url || ''); const cacheControl = ext === '.html' ? 'no-cache' : versioned ? 'public, max-age=31536000, immutable' : (ext === '.js' || ext === '.css') ? 'public, max-age=86400' : 'public, max-age=2592000';
  const size = fs.statSync(resolved).size;
  const headers = { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': cacheControl, 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes' };
  // Range support is required for video playback/seeking in Safari (iOS)
  // and lets browsers fetch the MP4 moov atom without downloading the file.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    let end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      res.writeHead(416, { ...headers, 'content-range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(resolved, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'content-length': size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(resolved).pipe(res);
}

async function api(req, res, url) {
  const route = url.pathname;
  if (route === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true, database: 'json-file', adminConfigured: Boolean(configuredAdmin) });
  if (route === '/api/public' && req.method === 'GET') return send(res, 200, publicData());
  if (route === '/api/inquiries' && req.method === 'POST') {
    const input = await readJson(req);
    const name = normalizeText(input.name, 100);
    const company = normalizeText(input.company, 160);
    const email = normalizeText(input.email, 200);
    const whatsapp = normalizeText(input.whatsapp, 80);
    const country = [normalizeText(input.country, 80), normalizeText(input.city, 80)].filter(Boolean).join(' · ').slice(0, 160);
    const quantity = normalizeText(input.quantity, 100);
    const message = normalizeText(input.message, 4000);
    if (!name || !company || !country || !quantity || !message) return send(res, 400, { error: 'Please complete the required fields.' });
    if (!email && !whatsapp) return send(res, 400, { error: 'Please provide an email address or WhatsApp number.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'Please check the email address.' });
    const product = db.products.find((item) => item.id === normalizeText(input.productId, 120));
    const video = db.videos.find((item) => item.id === normalizeText(input.sourceVideoId, 120));
    const inquiry = {
      id: uid(), name, company, email, whatsapp, country, quantity, message,
      productId: product?.id || '', productName: product ? `${product.model} · ${product.name}` : '',
      sourcePage: normalizeText(input.sourcePage, 300) || '/contact',
      sourceVideoId: video?.id || '', sourceVideoTitle: video?.title || '',
      status: 'new', createdAt: now(), notificationStatus: 'not_sent', notificationNote: '',
    };
    db.inquiries.unshift(inquiry);
    writeDatabase();
    const notification = await sendInquiryEmail(inquiry);
    inquiry.notificationStatus = notification.status;
    inquiry.notificationNote = notification.note;
    writeDatabase();
    return send(res, 201, { ok: true, inquiryId: inquiry.id, notification: notification.status, message: 'Your inquiry was saved. ' + notification.note });
  }
  if ((route === '/api/recommend' || route === '/api/recommend/pdf') && req.method === 'POST') {
    const input = await readJson(req);
    // Honeypot: real visitors never fill this hidden field.
    if (normalizeText(input.website_url, 200)) return send(res, 400, { error: 'Please try again.' });
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const nowMs = Date.now();
    const hits = (recommendHits.get(ip) || []).filter((t) => nowMs - t < 10 * 60 * 1000);
    const isPdfOnly = route === '/api/recommend/pdf';
    if (hits.length >= (isPdfOnly ? 30 : 6)) return send(res, 429, { error: 'Too many requests. Please wait a few minutes and try again, or message us on WhatsApp.' });
    hits.push(nowMs); recommendHits.set(ip, hits);

    const areaValue = Number(input.area);
    if (!Number.isFinite(areaValue) || areaValue <= 0) return send(res, 400, { error: 'Please enter your floor area.' });
    const areaM2 = input.areaUnit === 'ft2' ? areaValue / 10.7639 : areaValue;
    if (areaM2 < 5 || areaM2 > 10000) return send(res, 400, { error: 'Please enter a floor area between 5 and 10,000 m².' });
    const needs = {
      gymType: normalizeText(input.gymType, 30),
      areaM2,
      focus: Array.isArray(input.focus) ? input.focus.map((f) => normalizeText(f, 30)).slice(0, 5) : [normalizeText(input.focus, 30)],
      users: Number(input.users) || 0,
      budget: normalizeText(input.budget, 30),
      series: normalizeText(input.series, 10),
      customization: Boolean(input.customization),
      country: normalizeText(input.country, 120),
    };
    const rec = buildRecommendation(db.products.filter((item) => item.status === 'published'), needs);
    const name = normalizeText(input.name, 100);
    const email = normalizeText(input.email, 200);
    const lang = ['es', 'pt'].includes(normalizeText(input.lang, 10)) ? normalizeText(input.lang, 10) : 'en';
    const pdf = generatePdf(rec, { name, email, lang });
    if (isPdfOnly) {
      res.writeHead(200, {
        'content-type': 'application/pdf',
        'content-disposition': 'attachment; filename="WDER-gym-equipment-list.pdf"',
        'content-length': pdf.length,
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-store',
      });
      return res.end(pdf);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'Please enter a valid email address so we can send the PDF.' });
    const whatsapp = normalizeText(input.whatsapp, 80);
    const notes = normalizeText(input.notes, 1000);
    const lead = {
      id: uid(), name, email, whatsapp, notes,
      needs: rec.needs, itemCount: rec.items.length, units: rec.units, totalUsd: rec.totalUsd,
      models: rec.items.map((i) => `${i.model} x${i.qty}`),
      status: 'new', createdAt: now(), emailStatus: 'not_sent', emailNote: '',
    };
    if (!Array.isArray(db.recommendations)) db.recommendations = [];
    db.recommendations.unshift(lead);
    writeDatabase();

    const itemLines = rec.zones.flatMap((zone) => [
      '', zone.zone,
      ...zone.items.map((i) => `- ${i.model} ${i.name} (${i.series} series) x ${i.qty} - ${asMoney(i.unitPriceUsd)} catalog reference`),
    ]);
    const customerTextEs = [
      `Hola ${name || ''},`, '',
      'Gracias por usar el recomendador de equipamiento de WDER. Tu lista va adjunta en PDF y resumida abajo.', '',
      `Tipo de gimnasio: ${rec.needs.gymTypeLabel}`,
      `Superficie: unos ${rec.needs.areaM2} m2`,
      `Enfoque: ${rec.needs.focusLabels.join(', ')}`,
      `Presupuesto: ${rec.needs.budgetLabel}`,
      ...itemLines, '',
      `Total estimado (referencia de catálogo): ${asMoney(rec.totalUsd)} - ${rec.items.length} modelos, ${rec.units} unidades.`,
      'Precios de referencia de catálogo en USD. Presupuesto final, transporte, cantidad mínima, personalización y plazo a confirmar.', '',
      'Siguiente paso: responde a este correo o escríbenos por WhatsApp (+86 136 1642 7825) con tu ciudad de destino y cambios, y te confirmamos presupuesto.',
      'Catálogo completo en español: https://www.lifefitnesssupply.com/es/productos', '',
      'WDER Fitness Equipment',
      'wderfitness@gmail.com | WhatsApp +86 136 1642 7825',
    ].join('\r\n');
    const customerTextPt = [
      `Olá ${name || ''},`, '',
      'Obrigado por usar o recomendador de equipamentos da WDER. Sua lista vai anexa em PDF e resumida abaixo.', '',
      `Tipo de academia: ${rec.needs.gymTypeLabel}`,
      `Metragem: cerca de ${rec.needs.areaM2} m2`,
      `Foco: ${rec.needs.focusLabels.join(', ')}`,
      `Orçamento: ${rec.needs.budgetLabel}`,
      ...itemLines, '',
      `Total estimado (referência de catálogo): ${asMoney(rec.totalUsd)} - ${rec.items.length} modelos, ${rec.units} unidades.`,
      'Preços de referência de catálogo em USD. Orçamento final, frete, quantidade mínima, personalização e prazo a confirmar.', '',
      'Próximo passo: responda este e-mail ou fale no WhatsApp (+86 136 1642 7825) com sua cidade de destino e ajustes, e confirmamos o orçamento.',
      'Catálogo completo em português: https://www.lifefitnesssupply.com/pt/produtos', '',
      'WDER Fitness Equipment',
      'wderfitness@gmail.com | WhatsApp +86 136 1642 7825',
    ].join('\r\n');
    const customerText = [
      `Hello ${name || 'there'},`, '',
      'Thanks for using the WDER online equipment recommendation. Your equipment list is attached as a PDF and summarized below.', '',
      `Gym type: ${rec.needs.gymTypeLabel}`,
      `Floor area: about ${rec.needs.areaM2} m2 (${rec.needs.areaFt2.toLocaleString('en-US')} ft2)`,
      `Focus: ${rec.needs.focusLabels.join(', ')}`,
      `Budget: ${rec.needs.budgetLabel}`,
      ...itemLines, '',
      `Estimated total (catalog reference): ${asMoney(rec.totalUsd)} - ${rec.items.length} models, ${rec.units} units.`,
      'Prices are catalog references in USD. Final quotation, freight, MOQ, customization and lead time are to be confirmed for your order.', '',
      'Next step: reply to this email or message WDER on WhatsApp (+86 136 1642 7825) with your destination country and any changes, and we will confirm a quotation.',
      'Full catalog: https://www.lifefitnesssupply.com/products', '',
      'WDER Fitness Equipment',
      'wderfitness@gmail.com | WhatsApp +86 136 1642 7825',
    ].join('\r\n');
    const customerResult = await sendGmailMessage({
      to: email,
      replyTo: 'wderfitness@gmail.com',
      subject: lang === 'pt' ? 'Sua lista de equipamentos WDER - lifefitnesssupply.com' : lang === 'es' ? 'Tu lista de equipamiento WDER - lifefitnesssupply.com' : 'Your WDER gym equipment list - lifefitnesssupply.com',
      text: lang === 'pt' ? customerTextPt : lang === 'es' ? customerTextEs : customerText,
      attachment: { filename: 'WDER-gym-equipment-list.pdf', content: pdf },
    });
    const emailSent = customerResult?.status === 'sent';
    lead.emailStatus = customerResult ? customerResult.status : 'not_sent';
    lead.emailNote = customerResult ? customerResult.note : 'Gmail SMTP is not configured.';
    writeDatabase();
    // Notify WDER of the lead (summary only, no customer data beyond the lead).
    const ownerText = [
      `New equipment recommendation lead from lifefitnesssupply.com${lang === 'pt' ? '/pt/recomendador (Portuguese)' : lang === 'es' ? '/es/recomendador (Spanish)' : '/recommend'}`, '',
      `Name: ${name || 'Not provided'}`, `Email: ${email}`,
      `WhatsApp: ${whatsapp || 'Not provided'}`, `Country: ${rec.needs.country || 'Not provided'}`,
      `Gym type: ${rec.needs.gymTypeLabel}`, `Area: ${rec.needs.areaM2} m2`,
      `Focus: ${rec.needs.focusLabels.join(', ')}`, `Users: ${rec.needs.users || 'Not specified'}`,
      `Budget: ${rec.needs.budgetLabel}`, `Series: ${rec.needs.series || 'Any'}`,
      `Customization: ${rec.needs.customization ? 'Yes' : 'No'}`,
      `List: ${rec.items.length} models, ${rec.units} units, catalog reference total ${asMoney(rec.totalUsd)}`,
      `PDF emailed to customer: ${emailSent ? 'Yes' : 'No (' + lead.emailNote + ')'}`,
      '', 'Models:', ...lead.models.map((m) => `- ${m}`),
      '', 'Customer notes:', notes || 'None',
    ].join('\r\n');
    await sendGmailMessage({
      to: db.settings.contactEmail || 'wderfitness@gmail.com',
      replyTo: email,
      subject: `New recommendation lead: ${rec.needs.gymTypeLabel}, ${rec.needs.areaM2} m2 - lifefitnesssupply.com`,
      text: ownerText,
    }).catch(() => null);
    return send(res, 201, {
      ok: true,
      recommendation: rec,
      emailSent,
      message: lang === 'pt'
        ? (emailSent ? `Sua lista está pronta e o PDF foi enviado para ${email}. Confira sua caixa de entrada (e spam).` : 'Sua lista está abaixo. O e-mail com o PDF não pôde ser enviado agora: baixe o PDF ou fale no WhatsApp.')
        : lang === 'es'
        ? (emailSent ? `Tu lista está lista y el PDF se envió a ${email}. Revisa tu bandeja de entrada (y spam).` : 'Tu lista está abajo. El correo con el PDF no se pudo enviar ahora: descarga el PDF o escríbenos por WhatsApp.')
        : (emailSent ? `Your equipment list is ready and the PDF was sent to ${email}. Please check your inbox (and spam folder).` : 'Your equipment list is ready below. The PDF email could not be sent right now — please use the Download PDF button or message us on WhatsApp.'),
    });
  }
  if (route === '/api/admin/login' && req.method === 'POST') {
    const input = await readJson(req);
    const username = normalizeText(input.username, 100);
    const password = String(input.password || '');
    const attemptKey = `${req.socket.remoteAddress || 'local'}:${username}`;
    const attempt = loginAttempts.get(attemptKey) || { count: 0, resetAt: Date.now() + 60_000 };
    if (attempt.resetAt < Date.now()) { attempt.count = 0; attempt.resetAt = Date.now() + 60_000; }
    if (attempt.count >= 8) return send(res, 429, { error: 'Too many attempts. Try again in one minute.' });
    attempt.count += 1;
    loginAttempts.set(attemptKey, attempt);
    if (!configuredAdmin) return send(res, 503, { error: 'Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD in .env.local, then restart the server.' });
    const user = db.admins.find((item) => item.username === username);
    const salt = user?.salt || 'invalid-login-salt';
    const hash = crypto.scryptSync(password, salt, 64);
    const expected = user ? Buffer.from(user.passwordHash, 'hex') : Buffer.alloc(64);
    if (!user || !crypto.timingSafeEqual(hash, expected)) return send(res, 401, { error: 'Username or password is incorrect.' });
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { adminId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
    loginAttempts.delete(attemptKey);
    return send(res, 200, { ok: true, user: { id: user.id, username: user.username } }, { 'set-cookie': `wder_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_MS / 1000}` });
  }
  if (route === '/api/admin/logout' && req.method === 'POST') {
    const token = getCookie(req, 'wder_session');
    sessions.delete(token);
    return send(res, 200, { ok: true }, { 'set-cookie': 'wder_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
  }
  if (route === '/api/admin/session' && req.method === 'GET') {
    const token = getCookie(req, 'wder_session');
    const record = sessions.get(token);
    const user = record && db.admins.find((item) => item.id === record.adminId);
    return send(res, 200, { authenticated: Boolean(user), user: user ? { id: user.id, username: user.username } : null, adminConfigured: Boolean(configuredAdmin) });
  }
  if (!route.startsWith('/api/admin/')) return send(res, 404, { error: 'API route not found.' });
  if (!requireAdmin(req, res)) return;

  if (route === '/api/admin/data' && req.method === 'GET') {
    return send(res, 200, { ...stripAdminData(db), dashboard: summarizeDashboard(), aiConfigured: Boolean(process.env.OPENAI_API_KEY), emailConfigured: Boolean(process.env.EMAIL_API_KEY && process.env.EMAIL_FROM && db.settings.contactEmail && db.settings.contactEmail !== 'To be provided') });
  }
  if (route === '/api/admin/settings' && req.method === 'PUT') {
    const input = await readJson(req);
    for (const key of ['brandName', 'companyIntro', 'contactEmail', 'whatsapp', 'siteUrl', 'defaultSeoTitle', 'defaultSeoDescription']) {
      if (input[key] !== undefined) db.settings[key] = normalizeText(input[key], key === 'companyIntro' || key === 'defaultSeoDescription' ? 2000 : 300);
    }
    if (input.supportedLocales !== undefined && Array.isArray(input.supportedLocales)) db.settings.supportedLocales = input.supportedLocales.filter((value) => ['en', 'es'].includes(value));
    writeDatabase();
    return send(res, 200, { ok: true, settings: publicSettings() });
  }
  if (route === '/api/admin/demo-data' && req.method === 'DELETE') {
    for (const key of ['videos', 'articles', 'cases', 'faqs']) db[key] = db[key].filter((item) => !item.isDemo);
    db.aiGenerations = db.aiGenerations.filter((item) => !item.isDemo);
    writeDatabase();
    return send(res, 200, { ok: true, message: 'Demo videos, guides and FAQs were removed. Catalog products and inquiries were preserved.' });
  }

  const collections = ['products', 'videos', 'articles', 'cases', 'faqs'];
  for (const collection of collections) {
    const base = `/api/admin/${collection}`;
    if (route === base && req.method === 'GET') return send(res, 200, db[collection]);
    if (route === base && req.method === 'POST') {
      const input = await readJson(req);
      const entry = normalizeEntry(collection, input);
      db[collection].unshift(entry);
      writeDatabase();
      return send(res, 201, { ok: true, entry });
    }
    const match = route.match(new RegExp(`^${base}/([^/]+)$`));
    if (match) {
      const id = decodeURIComponent(match[1]);
      const index = db[collection].findIndex((item) => item.id === id);
      if (req.method === 'GET') return index < 0 ? send(res, 404, { error: 'Item not found.' }) : send(res, 200, db[collection][index]);
      if (req.method === 'PUT') {
        if (index < 0) return send(res, 404, { error: 'Item not found.' });
        const input = await readJson(req);
        db[collection][index] = normalizeEntry(collection, { ...db[collection][index], ...input, id });
        writeDatabase();
        return send(res, 200, { ok: true, entry: db[collection][index] });
      }
      if (req.method === 'DELETE') {
        if (index < 0) return send(res, 404, { error: 'Item not found.' });
        db[collection].splice(index, 1);
        writeDatabase();
        return send(res, 200, { ok: true });
      }
    }
  }

  const uploadMatch = route.match(/^\/api\/admin\/videos\/([^/]+)\/upload$/);
  if (uploadMatch && req.method === 'POST') {
    const id = decodeURIComponent(uploadMatch[1]);
    const video = db.videos.find((item) => item.id === id);
    if (!video) return send(res, 404, { error: 'Video not found.' });
    const mime = String(req.headers['content-type'] || '').split(';')[0].toLowerCase();
    const extByMime = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };
    if (!extByMime[mime]) return send(res, 415, { error: 'Upload an MP4, WebM or MOV video file.' });
    const buffer = await readRaw(req, MAX_VIDEO_BYTES);
    if (!buffer.length) return send(res, 400, { error: 'The selected video file is empty.' });
    if (video.videoUrl?.startsWith('/uploads/videos/')) {
      const previous = path.join(UPLOAD_DIR, path.basename(video.videoUrl));
      if (fs.existsSync(previous)) fs.unlinkSync(previous);
    }
    const filename = `${slugify(video.id)}-${Date.now()}${extByMime[mime]}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer, { flag: 'wx' });
    video.videoUrl = `/uploads/videos/${filename}`;
    video.status = 'draft';
    video.updatedAt = now();
    writeDatabase();
    return send(res, 200, { ok: true, videoUrl: video.videoUrl, message: 'Video uploaded. The landing page remains a draft until it is reviewed and published.' });
  }

  const inquiryMatch = route.match(/^\/api\/admin\/inquiries\/([^/]+)$/);
  if (inquiryMatch && (req.method === 'GET' || req.method === 'PUT' || req.method === 'DELETE')) {
    const id = decodeURIComponent(inquiryMatch[1]);
    const item = db.inquiries.find((entry) => entry.id === id);
    if (!item) return send(res, 404, { error: 'Inquiry not found.' });
    if (req.method === 'GET') return send(res, 200, item);
    if (req.method === 'DELETE') {
      db.inquiries = db.inquiries.filter((entry) => entry.id !== id);
      writeDatabase();
      return send(res, 200, { ok: true });
    }
    const input = await readJson(req);
    if (['new', 'follow_up', 'quoted', 'won', 'invalid'].includes(input.status)) item.status = input.status;
    if (input.internalNote !== undefined) item.internalNote = normalizeText(input.internalNote, 3000);
    item.updatedAt = now();
    writeDatabase();
    return send(res, 200, { ok: true, inquiry: item });
  }

  if (route === '/api/admin/ai/generate' && req.method === 'POST') {
    const input = await readJson(req);
    const kind = normalizeText(input.kind, 40);
    if (!['product', 'video', 'article', 'faq', 'seo'].includes(kind)) return send(res, 400, { error: 'Unsupported content type.' });
    if (kind !== 'article' && kind !== 'faq' && kind !== 'video' && !db.products.some((product) => product.id === input.productId)) return send(res, 400, { error: 'Select a product for this content type.' });
    const output = await generateWithOpenAI(kind, input);
    const draft = { id: uid(), kind, title: normalizeText(output.title || input.title || kind, 220), topic: normalizeText(input.topic, 1200), productId: normalizeText(input.productId, 120), output, status: 'draft', createdAt: now(), isDemo: false };
    db.aiGenerations.unshift(draft);
    writeDatabase();
    return send(res, 201, { ok: true, draft });
  }
  const draftMatch = route.match(/^\/api\/admin\/drafts\/([^/]+)(?:\/(publish))?$/);
  if (draftMatch) {
    const draft = db.aiGenerations.find((item) => item.id === decodeURIComponent(draftMatch[1]));
    if (!draft) return send(res, 404, { error: 'Draft not found.' });
    if (req.method === 'PUT' && !draftMatch[2]) {
      const input = await readJson(req);
      if (input.output !== undefined) {
        if (typeof input.output === 'string') {
          try { draft.output = JSON.parse(input.output); }
          catch { return send(res, 400, { error: 'Draft content must be valid JSON.' }); }
        } else draft.output = input.output;
      }
      if (input.title !== undefined) draft.title = normalizeText(input.title, 220);
      draft.updatedAt = now();
      writeDatabase();
      return send(res, 200, { ok: true, draft });
    }
    if (req.method === 'DELETE' && !draftMatch[2]) {
      db.aiGenerations = db.aiGenerations.filter((item) => item.id !== draft.id);
      writeDatabase();
      return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && draftMatch[2]) {
      const out = draft.output || {};
      if (draft.kind === 'product') {
        const product = db.products.find((item) => item.id === draft.productId);
        if (!product) return send(res, 400, { error: 'The selected product no longer exists.' });
        product.description = normalizeText(out.description, 3000) || product.description;
        if (out.seoTitle) product.seoTitle = normalizeText(out.seoTitle, 220);
        if (out.seoDescription) product.seoDescription = normalizeText(out.seoDescription, 500);
        product.status = 'published';
      } else if (draft.kind === 'seo') {
        const product = db.products.find((item) => item.id === draft.productId);
        if (!product) return send(res, 400, { error: 'The selected product no longer exists.' });
        if (out.seoTitle) product.seoTitle = normalizeText(out.seoTitle, 220);
        if (out.seoDescription) product.seoDescription = normalizeText(out.seoDescription, 500);
      } else if (draft.kind === 'video') {
        const existing = draft.videoId && db.videos.find((item) => item.id === draft.videoId);
        if (existing) {
          const updated = normalizeEntry('videos', { ...existing, ...out, id: existing.id, productId: draft.productId || out.productId || existing.productId, videoUrl: existing.videoUrl || out.videoUrl, status: 'draft', isDemo: false, aiGenerated: true, generationSource: existing.generationSource || 'AI content draft' });
          Object.assign(existing, updated);
          draft.publishedEntityId = existing.id;
        } else {
          const id = uid();
          const video = { id, slug: slugify(out.title || draft.title), title: normalizeText(out.title || draft.title, 220), theme: normalizeText(out.theme, 400), buyer: normalizeText(out.buyer, 400), script: normalizeText(out.script, 9000), storyboard: Array.isArray(out.storyboard) ? out.storyboard : [], captions: normalizeText(out.captions, 5000), transcript: normalizeText(out.transcript, 9000), summary: normalizeText(out.summary, 1800), keyPoints: Array.isArray(out.keyPoints) ? out.keyPoints.map((v) => normalizeText(v, 500)) : [], productId: draft.productId, faqs: Array.isArray(out.faqs) ? out.faqs : [], videoUrl: normalizeText(out.videoUrl, 500) || null, posterUrl: normalizeText(out.posterUrl, 500) || null, posterAlt: normalizeText(out.posterAlt, 500), durationSeconds: Number(out.durationSeconds) || null, aiGenerated: true, generationSource: 'AI content draft', status: 'draft', seoTitle: normalizeText(out.seoTitle, 220), seoDescription: normalizeText(out.seoDescription, 500), isDemo: false, createdAt: now() };
          db.videos.unshift(video);
          draft.publishedEntityId = id;
        }
      } else if (draft.kind === 'article') {
        const id = uid();
        const article = { id, slug: slugify(out.title || draft.title), title: normalizeText(out.title || draft.title, 220), excerpt: normalizeText(out.excerpt, 1000), body: normalizeText(out.body, 9000), status: 'draft', seoTitle: normalizeText(out.seoTitle, 220), seoDescription: normalizeText(out.seoDescription, 500), isDemo: false, createdAt: now() };
        db.articles.unshift(article);
        draft.publishedEntityId = id;
      } else if (draft.kind === 'faq') {
        const id = uid();
        const faq = { id, question: normalizeText(out.question || draft.title, 400), answer: normalizeText(out.answer, 3000), status: 'draft', isDemo: false };
        db.faqs.unshift(faq);
        draft.publishedEntityId = id;
      }
      draft.status = 'published';
      draft.publishedAt = now();
      writeDatabase();
      return send(res, 200, { ok: true, draft, message: draft.kind === 'product' || draft.kind === 'seo' ? 'Approved content was applied to the selected product.' : 'Approved content was added as a draft item. Publish it from its content manager when ready.' });
    }
  }
  return send(res, 404, { error: 'API route not found.' });
}

function normalizeEntry(collection, input) {
  const entry = { ...input };
  entry.id = normalizeText(input.id, 120) || uid();
  if (collection === 'products') {
    entry.model = normalizeText(input.model || input.sku, 80);
    entry.sku = entry.model;
    entry.name = normalizeText(input.name, 240);
    entry.slug = normalizeText(input.slug, 120) || slugify(entry.model || entry.name);
    entry.category = normalizeText(input.category, 160) || 'Strength & Accessories';
    entry.series = normalizeText(input.series, 40) || 'To be confirmed';
    entry.priceUsd = input.priceUsd === '' || input.priceUsd == null ? null : Number(input.priceUsd);
    entry.specifications = Array.isArray(input.specifications) ? input.specifications.map((value) => normalizeText(value, 400)).filter(Boolean) : normalizeText(input.specifications, 3000).split('\n').filter(Boolean);
    entry.description = normalizeText(input.description, 3000);
    entry.application = normalizeText(input.application, 1000) || pending;
    entry.customization = normalizeText(input.customization, 300) || pending;
    entry.moq = normalizeText(input.moq, 300) || pending;
    entry.status = input.status === 'draft' ? 'draft' : 'published';
    entry.isDemo = Boolean(input.isDemo);
    entry.updatedAt = now();
  } else if (collection === 'videos') {
    entry.slug = normalizeText(input.slug, 120) || slugify(input.title);
    for (const key of ['title', 'theme', 'buyer', 'script', 'captions', 'transcript', 'summary', 'seoTitle', 'seoDescription']) entry[key] = normalizeText(input[key], key === 'script' || key === 'transcript' ? 9000 : 2500);
    entry.storyboard = Array.isArray(input.storyboard) ? input.storyboard : [];
    entry.keyPoints = Array.isArray(input.keyPoints) ? input.keyPoints : [];
    entry.faqs = Array.isArray(input.faqs) ? input.faqs : [];
    entry.productId = normalizeText(input.productId, 120);
    entry.videoUrl = normalizeText(input.videoUrl, 500) || null;
    entry.posterUrl = normalizeText(input.posterUrl, 500) || null;
    entry.posterAlt = normalizeText(input.posterAlt, 500) || entry.title;
    entry.durationSeconds = input.durationSeconds == null ? null : Number(input.durationSeconds) || null;
    entry.aiGenerated = Boolean(input.aiGenerated);
    entry.generationSource = normalizeText(input.generationSource, 120);
    entry.createdAt = normalizeText(input.createdAt, 80) || now();
    entry.status = input.status === 'published' ? 'published' : 'draft';
    entry.isDemo = Boolean(input.isDemo);
    entry.updatedAt = now();
  } else if (collection === 'articles' || collection === 'cases') {
    entry.slug = normalizeText(input.slug, 120) || slugify(input.title);
    for (const key of ['title', 'excerpt', 'body', 'seoTitle', 'seoDescription']) entry[key] = normalizeText(input[key], key === 'body' ? 9000 : 2500);
    if (collection === 'cases') {
      entry.category = normalizeText(input.category, 160) || 'Project case';
      entry.image = normalizeText(input.image, 500);
      entry.alt = normalizeText(input.alt, 500) || entry.title;
      entry.images = Array.isArray(input.images) ? input.images.map((value) => normalizeText(value, 500)).filter(Boolean) : normalizeText(input.images, 6000).split('\n').map((value) => value.trim()).filter(Boolean);
    }
    entry.status = input.status === 'published' ? 'published' : 'draft';
    entry.isDemo = Boolean(input.isDemo);
    entry.updatedAt = now();
  } else {
    entry.question = normalizeText(input.question, 400);
    entry.answer = normalizeText(input.answer, 3000);
    entry.status = input.status === 'published' ? 'published' : 'draft';
    entry.isDemo = Boolean(input.isDemo);
    entry.updatedAt = now();
  }
  return entry;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || `localhost:${PORT}`}`);
    const productPath = url.pathname.replace(/^\/en(?=\/)/, '').match(/^\/products\/([^/]+)\/?$/);
    if (productPath) {
      let requestedSlug = productPath[1];
      try { requestedSlug = decodeURIComponent(requestedSlug); } catch {}
      const legacyProduct = db.products.find((item) => (item.legacySlugs || []).includes(requestedSlug));
      if (legacyProduct) return send(res, 301, 'Product model updated.', { location: `/products/${legacyProduct.slug}${url.search}`, 'cache-control': 'public, max-age=3600' });
    }
    if (url.pathname === '/zh' || url.pathname.startsWith('/zh/') || url.pathname === '/cn' || url.pathname.startsWith('/cn/')) return send(res, 301, 'Chinese pages removed.', { location: `/${url.search}`, 'cache-control': 'public, max-age=3600' });
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname === '/sitemap.xml') return send(res, 200, sitemap(), { 'content-type': 'application/xml; charset=utf-8' });
    if (url.pathname === '/robots.txt') return send(res, 200, `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${siteUrl()}/sitemap.xml\n`, { 'content-type': 'text/plain; charset=utf-8' });
    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/uploads/videos/') || url.pathname === '/styles.css' || url.pathname === '/app.js' || ['/favicon.ico', '/favicon-16x16.png', '/favicon-32x32.png', '/apple-touch-icon.png', '/android-chrome-192x192.png', '/android-chrome-512x512.png', '/site.webmanifest'].includes(url.pathname)) return staticFile(req, res, url.pathname);
    if (url.pathname.startsWith('/admin')) return send(res, 200, adminDocument(), { 'cache-control': 'no-store' });
    const page = routePublic(url);
    if (!page) return send(res, 404, 'Not found');
    return send(res, page.status || 200, renderDocument(page.pathname, page.body, page.data, url, page.status || 200), { 'cache-control': page.status === 404 ? 'public, max-age=300' : 'no-cache' });
  } catch (error) {
    const status = error.status || 500;
    const message = status === 500 ? 'The server encountered an error. Check the local server output.' : error.message;
    if (status === 500) console.error(`[server] ${error.message}`);
    if (!res.headersSent) return send(res, status, req.url.startsWith('/api/') ? { error: message } : `<main style="font:16px sans-serif;padding:3rem"><h1>Page temporarily unavailable</h1><p>${escapeHtml(message)}</p><a href="/">Return home</a></main>`, { 'cache-control': 'no-store' });
    res.destroy();
  }
});

function adminDocument() {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#f7f6f2"><link rel="icon" href="/favicon.ico?v=1" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=1"><link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=1"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=1"><link rel="manifest" href="/site.webmanifest?v=1"><title>运营后台 | WDER Fitness Equipment</title><link rel="stylesheet" href="/styles.css?v=17"><script src="/app.js?v=2" defer></script></head><body class="admin-body"><div id="admin-root"><div class="admin-loading"><span class="loading-mark">W</span><p>正在加载运营工作台…</p></div></div></body></html>`;
}

ensureImportedCaseRecords();
server.listen(PORT, '127.0.0.1', () => {
  console.log(`WDER local site ready at http://localhost:${PORT}`);
  console.log(`Admin ${configuredAdmin ? 'is configured' : 'needs ADMIN_USERNAME and ADMIN_PASSWORD in .env.local'}.`);
  console.log(`AI ${process.env.OPENAI_API_KEY ? 'is configured' : 'is not configured'}.`);
});

process.on('SIGINT', () => { server.close(() => process.exit(0)); });
process.on('SIGTERM', () => { server.close(() => process.exit(0)); });
