(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const money = (value) => value == null || value === '' ? 'To be confirmed' : `$${Number(value).toLocaleString('en-US')} USD`;
  const statusLabels = { new: '新询盘', follow_up: '跟进中', quoted: '已报价', won: '已成交', invalid: '无效' };
  const statusClass = { new: 'new', follow_up: 'follow', quoted: 'quoted', won: 'won', invalid: 'invalid' };
  const kindLabels = { product: '产品介绍', video: '短视频脚本', article: '买家文章', faq: 'FAQ', seo: 'SEO 设置' };
  const IS_ES = document.documentElement.lang === 'es';
  const IS_PT = document.documentElement.lang === 'pt-BR';
  const T = IS_PT ? { added: 'Adicionado ✓', add: 'Adicionar ao orçamento', cartHead: 'Sua lista de orçamento', clear: 'Limpar', qty: 'Qtd.', remove: 'Remover', cartNote: 'Estes modelos e quantidades serão incluídos no seu pedido ao enviar o formulário.', series: 'série' } : IS_ES ? { added: 'Añadido ✓', add: 'Añadir a la consulta', cartHead: 'Tu lista de consulta', clear: 'Vaciar', qty: 'Cant.', remove: 'Quitar', cartNote: 'Estos modelos y cantidades se incluirán en tu consulta al enviar el formulario.', series: 'serie' } : { added: 'Added ✓', add: 'Add to Inquiry', cartHead: 'Your inquiry list', clear: 'Clear all', qty: 'Qty', remove: 'Remove', cartNote: 'These models and quantities will be included with your inquiry when you send the form.', series: 'series' };
  const state = { data: null, tab: 'dashboard', contentKind: 'articles', productPage: 0, productSearch: '', productSeries: '', editProductId: null, editVideoId: null, editContentId: null, editInquiryId: null, editDraftId: null, busy: false };

  async function api(url, options = {}) {
    const response = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: { ...(options.body && typeof options.body === 'string' ? { 'content-type': 'application/json' } : {}), ...(options.headers || {}) },
    });
    let data = {};
    try { data = await response.json(); } catch { data = {}; }
    if (!response.ok) throw new Error(data.error || 'Request failed. Please try again.');
    return data;
  }

  async function refreshData() {
    state.data = await api('/api/admin/data');
  }

  function toast(message, tone = 'success') {
    let node = $('.toast');
    if (!node) {
      node = document.createElement('div');
      node.className = 'toast';
      document.body.appendChild(node);
    }
    node.dataset.tone = tone;
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(node._timer);
    node._timer = setTimeout(() => node.classList.remove('show'), 4500);
  }

  // ---- Inquiry cart (localStorage) ----
  const CART_KEY = 'wder-inquiry-cart-v1';
  function readCart() {
    try {
      const items = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(items) ? items.filter((item) => item && item.model) : [];
    } catch { return []; }
  }
  function saveCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch { /* storage unavailable */ }
    updateCartUI();
  }
  function cartCount(items) {
    return items.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
  }
  function updateCartUI() {
    const items = readCart();
    const inCart = new Set(items.map((item) => item.model));
    $$('[data-cart-count]').forEach((badge) => {
      const count = cartCount(items);
      badge.textContent = String(count);
      badge.hidden = count === 0;
    });
    $$('[data-add-inquiry]').forEach((button) => {
      const added = inCart.has(button.dataset.model);
      button.classList.toggle('added', added);
      button.setAttribute('aria-pressed', added ? 'true' : 'false');
      const label = $('.add-inquiry-label', button);
      if (label) label.textContent = added ? T.added : T.add;
      const icon = $('.add-inquiry-icon', button);
      if (icon) icon.textContent = added ? '✓' : '+';
    });
    $$('[data-inquiry-cart]').forEach((container) => renderCartList(container, items));
  }
  function renderCartList(container, items) {
    if (!items.length) {
      container.hidden = true;
      container.innerHTML = '';
      return;
    }
    container.hidden = false;
    container.innerHTML = `<div class="inquiry-cart-head"><strong>${T.cartHead} (${cartCount(items)})</strong><button type="button" class="inquiry-cart-clear" data-cart-clear>${T.clear}</button></div>`
      + items.map((item) => `<div class="inquiry-cart-item"><img src="${escapeHtml(item.image || '/assets/illustrative-gym.png')}" alt="${escapeHtml(item.name || item.model)}" loading="lazy"><div class="inquiry-cart-item-copy"><strong>${escapeHtml(item.model)}</strong><span>${escapeHtml(item.name || '')}${item.series ? ` · ${T.series} ${escapeHtml(item.series)}` : ''}</span></div><label class="inquiry-cart-qty">${T.qty}<input type="number" min="1" max="999" value="${Number(item.qty) || 1}" data-cart-qty="${escapeHtml(item.model)}" aria-label="Quantity for ${escapeHtml(item.model)}"></label><button type="button" class="inquiry-cart-remove" data-cart-remove="${escapeHtml(item.model)}" aria-label="Remove ${escapeHtml(item.model)} from inquiry list">${T.remove}</button></div>`).join('')
      + `<p class="inquiry-cart-note">${T.cartNote}</p>`;
    $('[data-cart-clear]', container)?.addEventListener('click', () => saveCart([]));
    $$('[data-cart-remove]', container).forEach((button) => button.addEventListener('click', () => {
      saveCart(readCart().filter((item) => item.model !== button.dataset.cartRemove));
    }));
    $$('[data-cart-qty]', container).forEach((input) => input.addEventListener('change', () => {
      const qty = Math.max(1, Math.min(999, Number(input.value) || 1));
      saveCart(readCart().map((item) => item.model === input.dataset.cartQty ? { ...item, qty } : item));
    }));
  }
  function initInquiryCart() {
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-add-inquiry]');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      const items = readCart();
      const model = button.dataset.model;
      if (items.some((item) => item.model === model)) {
        saveCart(items.filter((item) => item.model !== model));
        toast(IS_PT ? `${model} removido da sua lista de orçamento.` : IS_ES ? `${model} eliminado de tu lista de consulta.` : `${model} removed from your inquiry list.`);
      } else {
        items.push({ model, name: button.dataset.name || '', slug: button.dataset.slug || '', image: button.dataset.image || '', series: button.dataset.series || '', qty: Number(button.dataset.qty) || 1 });
        saveCart(items);
        toast(IS_PT ? `${model} adicionado à sua lista de orçamento.` : IS_ES ? `${model} añadido a tu lista de consulta.` : `${model} added to your inquiry list.`);
      }
    });
    updateCartUI();
  }

  function initPublic() {
    const menu = $('.mobile-menu-toggle');
    menu?.addEventListener('click', () => {
      const nav = $('.site-nav');
      const isOpen = nav?.classList.toggle('open');
      menu.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    $$('.nav-item.has-dropdown').forEach((item) => {
      const toggle = $('.dropdown-toggle', item);
      const link = $('a', item);
      const setOpen = (open) => {
        item.classList.toggle('open', open);
        toggle?.setAttribute('aria-expanded', open ? 'true' : 'false');
        link?.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      toggle?.addEventListener('click', (event) => {
        event.preventDefault();
        const willOpen = !item.classList.contains('open');
        $$('.nav-item.has-dropdown.open').forEach((other) => { if (other !== item) other.classList.remove('open'); });
        setOpen(willOpen);
      });
      item.addEventListener('mouseenter', () => { if (window.innerWidth > 850) setOpen(true); });
      item.addEventListener('mouseleave', () => { if (window.innerWidth > 850) setOpen(false); });
      item.addEventListener('focusin', () => { if (window.innerWidth > 850) setOpen(true); });
      item.addEventListener('focusout', (event) => { if (!item.contains(event.relatedTarget)) setOpen(false); });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') $$('.nav-item.has-dropdown.open').forEach((item) => item.classList.remove('open'));
    });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.nav-item.has-dropdown')) $$('.nav-item.has-dropdown.open').forEach((item) => item.classList.remove('open'));
    });
    $$('[data-form="public-inquiry"]').forEach((form) => form.addEventListener('submit', submitInquiry));
    $$('[data-form="recommend"]').forEach((form) => form.addEventListener('submit', submitRecommend));
    initInquiryCart();
  }

  async function submitInquiry(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const responseNode = $('.form-response', form);
    const button = $('button[type="submit"]', form);
    const values = Object.fromEntries(new FormData(form).entries());
    const cartItems = readCart();
    if (cartItems.length) {
      const lines = cartItems.map((item) => `- ${item.model} · ${item.name || ''}${item.series ? ` (${item.series} series)` : ''} x ${Number(item.qty) || 1}`);
      values.message = `${String(values.message || '').trim()}\n\nInquiry cart items:\n${lines.join('\n')}`.trim();
      if (!String(values.quantity || '').trim()) values.quantity = `${cartCount(cartItems)} units total`;
    }
    if (!String(values.email || '').trim() && !String(values.whatsapp || '').trim()) {
      responseNode.textContent = IS_PT ? 'Informe um e-mail ou número de WhatsApp.' : IS_ES ? 'Indica un correo electrónico o un número de WhatsApp.' : 'Please provide an email address or WhatsApp number.';
      responseNode.dataset.tone = 'error';
      return;
    }
    button.disabled = true;
    button.textContent = IS_PT ? 'Enviando…' : IS_ES ? 'Enviando…' : 'Sending…';
    responseNode.textContent = '';
    try {
      const result = await api('/api/inquiries', { method: 'POST', body: JSON.stringify(values) });
      responseNode.dataset.tone = 'success';
      responseNode.textContent = IS_PT ? 'Seu pedido foi salvo e enviado à equipe WDER. Responderemos em português.' : IS_ES ? 'Tu consulta se guardó y se envió al equipo de WDER. Te responderemos en español.' : result.message;
      form.reset();
      if (cartItems.length) saveCart([]);
    } catch (error) {
      responseNode.dataset.tone = 'error';
      responseNode.textContent = error.message;
    } finally {
      button.disabled = false;
      button.innerHTML = IS_PT ? 'Enviar pedido de orçamento <span>↗</span>' : IS_ES ? 'Enviar consulta <span>↗</span>' : 'Send inquiry <span>↗</span>';
    }
  }

  // ---- Online equipment recommendation ----
  let lastRecommendPayload = null;
  async function submitRecommend(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const responseNode = $('.form-response', form);
    const button = $('button[type="submit"]', form);
    const data = new FormData(form);
    const payload = {
      gymType: data.get('gymType'),
      area: Number(data.get('area')),
      areaUnit: data.get('areaUnit'),
      focus: data.getAll('focus'),
      users: Number(data.get('users')) || 0,
      budget: data.get('budget') || '',
      series: data.get('series') || '',
      country: [data.get('country') || '', data.get('city') || ''].filter(Boolean).join(' · '),
      name: data.get('name') || '',
      email: data.get('email') || '',
      whatsapp: data.get('whatsapp') || '',
      customization: Boolean(data.get('customization')),
      notes: data.get('notes') || '',
      website_url: data.get('website_url') || '',
      lang: IS_PT ? 'pt' : IS_ES ? 'es' : 'en',
    };
    if (!payload.focus.length) payload.focus = ['balanced'];
    button.disabled = true;
    button.textContent = IS_PT ? 'Montando sua lista…' : IS_ES ? 'Creando tu lista…' : 'Building your list…';
    responseNode.textContent = '';
    try {
      const result = await api('/api/recommend', { method: 'POST', body: JSON.stringify(payload) });
      lastRecommendPayload = payload;
      responseNode.dataset.tone = result.emailSent ? 'success' : 'error';
      responseNode.textContent = result.message;
      renderRecommendResult(result);
    } catch (error) {
      responseNode.dataset.tone = 'error';
      responseNode.textContent = error.message;
    } finally {
      button.disabled = false;
      button.innerHTML = IS_PT ? 'Gerar minha lista de equipamentos <span>↗</span>' : IS_ES ? 'Generar mi lista de equipamiento <span>↗</span>' : 'Generate my equipment list <span>↗</span>';
    }
  }

  function renderRecommendResult(result) {
    const container = $('[data-recommend-result]');
    if (!container) return;
    const rec = result.recommendation;
    const n = rec.needs;
    const zoneHtml = rec.zones.map((zone) => `
      <div class="recommend-zone"><h3>${escapeHtml(zone.zone)}</h3>
      <div class="recommend-items">${zone.items.map((item) => `
        <article class="recommend-item">
          <a class="recommend-item-image" href="${IS_PT ? '/pt/produtos/' : IS_ES ? '/es/productos/' : '/products/'}${escapeHtml(item.slug)}"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)} ${escapeHtml(item.model)}" loading="lazy"></a>
          <div class="recommend-item-copy">
            <div class="product-card-top"><span>${IS_PT ? 'Série' : IS_ES ? 'Serie' : ''} ${escapeHtml(item.series)}${IS_PT || IS_ES ? '' : ' series'}</span><span>${IS_PT ? 'Qtd.' : IS_ES ? 'Cant.' : 'Qty'} ${item.qty}</span></div>
            <h4><a href="${IS_PT ? '/pt/produtos/' : IS_ES ? '/es/productos/' : '/products/'}${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a></h4>
            <p class="model">Model ${escapeHtml(item.model)}</p>
            ${item.specs?.length ? `<p class="recommend-specs">${item.specs.map(escapeHtml).join(' · ')}</p>` : ''}
            <div class="product-price">${money(item.unitPriceUsd)} <small>${IS_PT ? 'referência de catálogo' : IS_ES ? 'referencia de catálogo' : 'catalog reference'}${item.qty > 1 ? ` · ${IS_PT ? 'linha' : IS_ES ? 'línea' : 'line'} ${money(item.lineTotalUsd)}` : ''}</small></div>
            <button type="button" class="add-inquiry-btn" data-add-inquiry data-model="${escapeHtml(item.model)}" data-name="${escapeHtml(item.name)}" data-slug="${escapeHtml(item.slug)}" data-image="${escapeHtml(item.image)}" data-series="${escapeHtml(item.series)}" data-qty="${item.qty}" aria-pressed="false"><span class="add-inquiry-icon" aria-hidden="true">+</span><span class="add-inquiry-label">${T.add}</span></button>
          </div>
        </article>`).join('')}</div></div>`).join('');
    container.hidden = false;
    container.innerHTML = `
      <div class="recommend-result-head">
        <span class="section-overline">${IS_PT ? 'SUA LISTA DE EQUIPAMENTOS' : IS_ES ? 'TU LISTA DE EQUIPAMIENTO' : 'YOUR EQUIPMENT LIST'}</span>
        <h2>${escapeHtml(n.gymTypeLabel)} · about ${n.areaM2} m²</h2>
        <p>${escapeHtml(n.focusLabels.join(', '))}${n.users ? ` · ${n.users} users/members` : ''} · Budget: ${escapeHtml(n.budgetLabel)}</p>
        <p class="recommend-email-status ${result.emailSent ? 'is-sent' : 'is-failed'}">${result.emailSent ? (IS_PT ? '✓ PDF enviado para seu e-mail: confira a caixa de entrada e o spam.' : IS_ES ? '✓ PDF enviado a tu correo: revisa tu bandeja de entrada y spam.' : '✓ PDF sent to your email — please check your inbox and spam folder.') : (IS_PT ? 'O e-mail com o PDF não pôde ser enviado agora. Baixe o PDF ou fale no WhatsApp.' : IS_ES ? 'El correo con el PDF no se pudo enviar ahora. Descarga el PDF o escríbenos por WhatsApp.' : 'The PDF email could not be sent right now. Download the PDF below or message us on WhatsApp.')}</p>
        <div class="recommend-total"><strong>${money(rec.totalUsd)}</strong><span>${IS_PT ? 'total estimado, referência de catálogo' : IS_ES ? 'total estimado, referencia de catálogo' : 'estimated total, catalog reference'} · ${rec.items.length} ${IS_PT || IS_ES ? 'modelos' : 'models'} · ${rec.units} ${IS_PT ? 'unidades' : IS_ES ? 'unidades' : 'units'}. ${IS_PT ? 'Orçamento final, frete, quantidade mínima e prazo a confirmar.' : IS_ES ? 'Presupuesto final, transporte, cantidad mínima y plazo a confirmar.' : 'Final quote, freight, MOQ and lead time to be confirmed.'}</span></div>
        <div class="recommend-actions">
          <button type="button" class="button button-dark" data-recommend-download>${IS_PT ? 'Baixar PDF' : IS_ES ? 'Descargar PDF' : 'Download PDF'} <span>↓</span></button>
          <button type="button" class="button button-quiet" data-recommend-add-all>${IS_PT ? 'Adicionar tudo ao orçamento' : IS_ES ? 'Añadir todo a la consulta' : 'Add all to Inquiry'}</button>
          <a class="button button-quiet" href="https://wa.me/8613616427825?text=${encodeURIComponent(`Hello WDER, I generated an equipment list for a ${n.gymTypeLabel.toLowerCase()} of about ${n.areaM2} m2 (${rec.items.length} models, catalog reference ${money(rec.totalUsd)}). Please confirm a quotation.`)}" target="_blank" rel="noopener">Send via WhatsApp ↗</a>
          <a class="button button-quiet" href="${IS_PT ? '/pt/orcamento?sourcePage=/pt/recomendador' : IS_ES ? '/es/consulta?sourcePage=/es/recomendador' : '/inquiry?sourcePage=/recommend'}">${IS_PT ? 'Pedir orçamento' : IS_ES ? 'Pedir presupuesto' : 'Request a quote'}</a>
        </div>
      </div>
      ${zoneHtml}
      <div class="recommend-notes"><h3>${IS_PT ? 'Notas de planejamento' : IS_ES ? 'Notas de planificación' : 'Planning notes'}</h3><ul>${rec.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul></div>`;
    updateCartUI();
    $('[data-recommend-download]', container)?.addEventListener('click', downloadRecommendPdf);
    $('[data-recommend-add-all]', container)?.addEventListener('click', () => {
      const items = readCart();
      let added = 0;
      for (const item of rec.items) {
        const existing = items.find((entry) => entry.model === item.model);
        if (existing) existing.qty = Math.max(Number(existing.qty) || 1, item.qty);
        else { items.push({ model: item.model, name: item.name, slug: item.slug, image: item.image, series: item.series, qty: item.qty }); added += 1; }
      }
      saveCart(items);
      toast(added ? (IS_PT ? `${added} modelos adicionados à sua lista de orçamento.` : IS_ES ? `${added} modelos añadidos a tu lista de consulta.` : `${added} models added to your inquiry list.`) : (IS_PT ? 'Todos os modelos já estão na sua lista.' : IS_ES ? 'Todos los modelos ya están en tu lista.' : 'All models are already in your inquiry list.'));
    });
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function downloadRecommendPdf(event) {
    if (!lastRecommendPayload) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const response = await fetch('/api/recommend/pdf', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(lastRecommendPayload),
      });
      if (!response.ok) throw new Error('PDF download failed. Please try again.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = IS_PT ? 'WDER-lista-equipamentos-academia.pdf' : IS_ES ? 'WDER-lista-equipamiento-gimnasio.pdf' : 'WDER-gym-equipment-list.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  }

  function renderLogin(error = '') {
    $('#admin-root').innerHTML = `<main class="login-shell"><a class="login-brand" href="/"><span class="login-brand-mark">W</span><span><strong>WDER</strong><small>FITNESS EQUIPMENT</small></span></a><div class="login-card"><div class="login-card-top"><span class="section-overline">OPERATIONS WORKSPACE</span><h1>运营后台登录</h1><p>登录以管理产品、视频内容和买家询盘。</p></div>${error ? `<div class="alert alert-error">${escapeHtml(error)}</div>` : ''}<form data-form="login"><label>管理员账号<input name="username" autocomplete="username" required></label><label>密码<input name="password" type="password" autocomplete="current-password" required></label><button class="button button-dark" type="submit">登录后台 <span>↗</span></button><p class="form-hint">管理员账号通过服务器环境变量配置。此页面不会显示默认密码。</p></form></div><a class="back-home" href="/">← 返回前台网站</a><p class="login-footnote">AI 内容默认保存为草稿，审核后才能发布。</p></main>`;
    $('[data-form="login"]')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = $('button', form);
      const data = Object.fromEntries(new FormData(form).entries());
      button.disabled = true;
      try {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify(data) });
        await loadAdmin();
      } catch (loginError) {
        renderLogin(loginError.message);
      }
      button.disabled = false;
    });
  }

  async function loadAdmin() {
    $('#admin-root').innerHTML = '<div class="admin-loading"><span class="loading-mark">W</span><p>正在加载运营工作台…</p></div>';
    try {
      const session = await api('/api/admin/session');
      if (!session.authenticated) {
        renderLogin(session.adminConfigured ? '' : '请先在 .env.local 配置 ADMIN_USERNAME 和 ADMIN_PASSWORD，然后重启服务。');
        return;
      }
      await refreshData();
      renderAdmin();
    } catch (error) {
      renderLogin(error.message);
    }
  }

  const tabInfo = {
    dashboard: ['工作台', '运营概览与内容状态'],
    inquiries: ['询盘管理', '跟进每一条来自网站的买家需求'],
    products: ['产品管理', '管理型号、规格和目录价格'],
    videos: ['短视频管理', '脚本、分镜、文字稿和视频文件'],
    content: ['内容管理', '管理文章、案例、FAQ 和可引用答案'],
    ai: ['AI 内容生成', '生成内容先进入草稿，审核后再应用'],
    settings: ['站点设置', '品牌、联系方式和安全配置'],
  };

  function renderAdmin() {
    const [title, subtitle] = tabInfo[state.tab];
    $('#admin-root').innerHTML = `<div class="admin-layout"><aside class="admin-sidebar"><a class="admin-logo" href="/"><span class="admin-logo-mark">W</span><span><strong>WDER</strong><small>FITNESS EQUIPMENT</small></span></a><div class="admin-sidebar-label">运营工作台</div><nav class="admin-nav">${Object.entries(tabInfo).map(([key, value]) => `<button data-tab="${key}" class="${state.tab === key ? 'selected' : ''}"><span class="nav-icon">${{ dashboard: '⌂', inquiries: '↗', products: '▤', videos: '▷', content: '≡', ai: '✧', settings: '⚙' }[key]}</span><span>${value[0]}</span>${key === 'inquiries' && state.data.dashboard.newInquiries ? `<em>${state.data.dashboard.newInquiries}</em>` : ''}</button>`).join('')}</nav><div class="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer">打开英文前台 <span>↗</span></a><div class="admin-user"><span class="user-avatar">${escapeHtml(($('.admin-user-name')?.textContent || 'A').slice(0, 1).toUpperCase())}</span><div><strong class="admin-user-name">管理员</strong><small>已登录</small></div><button data-action="logout" aria-label="退出登录">↗</button></div></div></aside><main class="admin-main"><header class="admin-topbar"><div class="admin-mobile-brand"><span class="admin-logo-mark">W</span><strong>WDER WORKSPACE</strong></div><div class="admin-heading"><h1>${title}</h1><p>${subtitle}</p></div><div class="admin-top-actions"><span class="status-indicator"><i></i>本地数据已保存</span><button class="icon-button admin-logout" data-action="logout" title="退出登录">⎋</button></div></header><div class="admin-content">${renderCurrentTab()}</div></main></div>`;
    const userName = $('.admin-user-name');
    if (userName && state.data.admins?.[0]?.username) userName.textContent = state.data.admins[0].username;
    bindAdminEvents();
  }

  function renderCurrentTab() {
    if (state.tab === 'dashboard') return renderDashboard();
    if (state.tab === 'inquiries') return renderInquiries();
    if (state.tab === 'products') return renderProducts();
    if (state.tab === 'videos') return renderVideos();
    if (state.tab === 'content') return renderContent();
    if (state.tab === 'ai') return renderAi();
    return renderSettings();
  }

  function statusPill(status) {
    return `<span class="status-pill ${statusClass[status] || status}">${escapeHtml(statusLabels[status] || status)}</span>`;
  }

  function renderDashboard() {
    const d = state.data.dashboard;
    const drafts = state.data.aiGenerations.filter((item) => item.status === 'draft').length;
    const sourceEntries = Object.entries(d.sourceCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxSource = Math.max(1, ...sourceEntries.map((entry) => entry[1]));
    const recent = state.data.inquiries.slice(0, 5);
    const demoCount = [...state.data.videos, ...state.data.articles, ...state.data.cases, ...state.data.faqs].filter((item) => item.isDemo).length;
    return `<div class="admin-welcome"><div><span class="section-overline">TODAY'S WORKSPACE</span><h2>Welcome to WDER operations.</h2><p>Manage product information, review content and follow up with buyers.</p></div><button class="button button-dark" data-tab="inquiries">Open inquiries <span>↗</span></button></div><section class="metric-grid"><article class="metric-card"><span>总询盘</span><strong>${d.totalInquiries}</strong><small>网站表单保存记录</small><i class="metric-icon">↗</i></article><article class="metric-card"><span>新询盘</span><strong>${d.newInquiries}</strong><small>等待首次跟进</small><i class="metric-icon">✳</i></article><article class="metric-card"><span>待审核 AI 草稿</span><strong>${drafts}</strong><small>确认后应用或发布</small><i class="metric-icon">✧</i></article><article class="metric-card"><span>目录型号</span><strong>${state.data.products.length}</strong><small>来自 WDER 价格产品册</small><i class="metric-icon">▤</i></article></section><div class="dashboard-columns"><section class="admin-panel source-panel"><div class="panel-heading"><div><span class="section-overline">LEAD ATTRIBUTION</span><h2>询盘来源</h2></div><span>${d.totalInquiries} total</span></div>${sourceEntries.length ? `<div class="source-bars">${sourceEntries.map(([name, count]) => `<div class="source-row"><div><span>${escapeHtml(name)}</span><b>${count}</b></div><div class="source-track"><i style="width:${Math.max(8, count / maxSource * 100)}%"></i></div></div>`).join('')}</div>` : '<div class="chart-empty"><span class="empty-chart-icon">↗</span><strong>还没有询盘来源数据</strong><p>访客提交询盘后，来源页面或视频会显示在这里。</p></div>'}</section><section class="admin-panel content-health"><div class="panel-heading"><div><span class="section-overline">CONTENT HEALTH</span><h2>内容状态</h2></div><button class="text-button" data-tab="ai">查看草稿 →</button></div><div class="health-row"><span class="health-icon">▤</span><div><strong>产品型号</strong><small>可在前台浏览的目录条目</small></div><b>${state.data.products.filter((item) => item.status === 'published').length}</b></div><div class="health-row"><span class="health-icon">▷</span><div><strong>已发布视频落地页</strong><small>无视频文件时仍显示脚本与占位</small></div><b>${state.data.videos.filter((item) => item.status === 'published').length}</b></div><div class="health-row"><span class="health-icon">≡</span><div><strong>文章、案例与 FAQ</strong><small>网站公开内容</small></div><b>${state.data.articles.filter((item) => item.status === 'published').length + state.data.cases.filter((item) => item.status === 'published').length + state.data.faqs.filter((item) => item.status === 'published').length}</b></div><div class="health-row"><span class="health-icon">✧</span><div><strong>AI 草稿待审</strong><small>${state.data.aiConfigured ? 'AI API 已配置' : 'AI API 尚未配置'}</small></div><b>${drafts}</b></div></section></div><section class="admin-panel recent-panel"><div class="panel-heading"><div><span class="section-overline">LATEST REQUESTS</span><h2>最近询盘</h2></div><button class="text-button" data-tab="inquiries">查看全部 →</button></div>${recent.length ? inquiryTable(recent, true) : `<div class="table-empty"><span class="empty-table-icon">↗</span><strong>暂无买家询盘</strong><p>提交一条网站表单后，记录会显示在这里。</p><a class="text-link" href="/inquiry" target="_blank">打开前台询盘页 ↗</a></div>`}</section><div class="demo-callout"><div><span class="callout-icon">i</span><div><strong>演示内容已标记</strong><p>当前有 ${demoCount} 条演示视频、文章或 FAQ。目录产品来自提供的价格产品册，不属于演示数据。</p></div></div><button class="text-button danger" data-action="remove-demo">删除演示内容</button></div></div>`;
  }

  function inquiryTable(items, compact = false) {
    return `<div class="table-wrap"><table class="admin-table"><thead><tr><th>询盘 / 客户</th><th>国家</th><th>产品需求</th><th>来源</th><th>状态</th><th>时间</th><th></th></tr></thead><tbody>${items.map((item) => `<tr><td><button class="table-primary" data-action="view-inquiry" data-id="${escapeHtml(item.id)}">${escapeHtml(item.name)}<small>${escapeHtml(item.company)}</small></button></td><td>${escapeHtml(item.country)}</td><td>${escapeHtml(item.productName || '产品待确认')}<small>数量 ${escapeHtml(item.quantity)}</small></td><td>${escapeHtml(item.sourceVideoTitle || item.sourcePage || 'Direct')}</td><td>${statusPill(item.status)}</td><td>${new Date(item.createdAt).toLocaleDateString('en-CA')}</td><td><button class="row-arrow" data-action="view-inquiry" data-id="${escapeHtml(item.id)}" aria-label="查看询盘">↗</button></td></tr>`).join('')}</tbody></table></div>`;
  }

  function renderInquiries() {
    const filter = state.inquiryFilter || 'all';
    const filtered = state.data.inquiries.filter((item) => filter === 'all' || item.status === filter);
    const selected = state.data.inquiries.find((item) => item.id === state.editInquiryId);
    return `<div class="inquiry-overview-strip"><div><strong>${state.data.dashboard.totalInquiries}</strong><span>全部询盘</span></div><div><strong>${state.data.dashboard.newInquiries}</strong><span>新询盘</span></div><div><strong>${state.data.dashboard.followUp}</strong><span>跟进中</span></div><div><strong>${state.data.dashboard.quoted}</strong><span>已报价</span></div><div><strong>${state.data.dashboard.won}</strong><span>已成交</span></div></div><div class="toolbar-row"><div class="filter-tabs">${[['all','全部'],['new','新询盘'],['follow_up','跟进中'],['quoted','已报价'],['won','已成交'],['invalid','无效']].map(([key,label]) => `<button data-inquiry-filter="${key}" class="${filter===key?'active':''}">${label}</button>`).join('')}</div><span class="result-count">${filtered.length} 条记录</span></div>${selected ? `<section class="admin-panel editor-panel"><div class="panel-heading"><div><span class="section-overline">INQUIRY DETAIL</span><h2>${escapeHtml(selected.company)} · ${escapeHtml(selected.name)}</h2></div><button class="icon-button" data-action="close-inquiry">×</button></div><div class="lead-detail-grid"><div><span>邮箱</span><b>${escapeHtml(selected.email || '未提供')}</b></div><div><span>WhatsApp</span><b>${escapeHtml(selected.whatsapp || '未提供')}</b></div><div><span>国家 / 地区</span><b>${escapeHtml(selected.country)}</b></div><div><span>产品</span><b>${escapeHtml(selected.productName || '待确认')}</b></div><div><span>目标数量</span><b>${escapeHtml(selected.quantity)}</b></div><div><span>来源页面</span><b>${escapeHtml(selected.sourcePage)}${selected.sourceVideoTitle ? ` · ${escapeHtml(selected.sourceVideoTitle)}` : ''}</b></div><div class="lead-full"><span>需求说明</span><p>${escapeHtml(selected.message)}</p></div><div class="lead-full"><span>邮件通知</span><p>${selected.notificationStatus === 'sent' ? '已发送' : selected.notificationStatus === 'failed' ? '发送失败' : '未发送'} · ${escapeHtml(selected.notificationNote || 'No provider configured')}</p></div></div><form data-form="inquiry-edit" data-id="${escapeHtml(selected.id)}" class="admin-form inline-edit"><label>询盘状态<select name="status">${Object.entries(statusLabels).map(([key,label]) => `<option value="${key}" ${selected.status===key?'selected':''}>${label}</option>`).join('')}</select></label><label class="form-span-two">内部跟进备注<textarea name="internalNote" rows="3">${escapeHtml(selected.internalNote || '')}</textarea></label><button class="button button-dark" type="submit">保存跟进状态</button><button class="text-button danger" type="button" data-action="delete-inquiry" data-id="${escapeHtml(selected.id)}">删除询盘</button></form></section>` : ''}<section class="admin-panel list-panel"><div class="panel-heading"><div><span class="section-overline">INQUIRY REGISTER</span><h2>买家询盘</h2></div><span>${state.data.emailConfigured ? '邮件通知已配置' : '邮件通知未配置，询盘仍会保存'}</span></div>${filtered.length ? inquiryTable(filtered) : '<div class="table-empty"><span class="empty-table-icon">↗</span><strong>当前筛选下没有询盘</strong><p>提交的表单会立即保存至本地后台。</p></div>'}</section>`;
  }

  function renderProducts() {
    const query = state.productSearch.toLowerCase();
    const filtered = state.data.products.filter((item) => (!state.productSeries || item.series === state.productSeries) && (!query || `${item.model} ${item.name} ${item.category} ${item.series}`.toLowerCase().includes(query)));
    const pageSize = 30;
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    state.productPage = Math.min(state.productPage, pageCount - 1);
    const rows = filtered.slice(state.productPage * pageSize, (state.productPage + 1) * pageSize);
    const product = state.editProductId ? state.data.products.find((item) => item.id === state.editProductId) : null;
    return `${productForm(product)}<section class="admin-panel list-panel"><div class="panel-heading"><div><span class="section-overline">PRODUCT CATALOG</span><h2>${state.data.products.length} 个产品型号</h2></div><button class="button button-dark button-small" data-action="new-product">新增产品 <span>＋</span></button></div><div class="catalog-admin-toolbar"><label class="admin-search"><span>⌕</span><input data-product-search value="${escapeHtml(state.productSearch)}" placeholder="搜索型号、产品名称…"></label><select data-product-series><option value="">全部系列</option>${['W1','W2','W3','W4','W5'].map((series) => `<option value="${series}" ${state.productSeries===series?'selected':''}>${series} series</option>`).join('')}</select><span class="result-count">${filtered.length} 个匹配型号</span></div>${rows.length ? `<div class="table-wrap"><table class="admin-table product-admin-table"><thead><tr><th>产品</th><th>系列</th><th>目录价 USD</th><th>规格项</th><th>状态</th><th></th></tr></thead><tbody>${rows.map((item) => `<tr><td><div class="product-admin-name"><img src="${escapeHtml(item.image || '/assets/illustrative-gym.png')}" alt=""><div><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.model)} · ${escapeHtml(item.nameZh || '')}</small></div></div></td><td>${escapeHtml(item.series)}</td><td>${money(item.priceUsd)}<small>目录参考价</small></td><td>${item.specifications?.length || 0} 条</td><td>${item.status === 'published' ? '<span class="status-pill published">已发布</span>' : '<span class="status-pill draft">草稿</span>'}</td><td><button class="row-action" data-action="edit-product" data-id="${escapeHtml(item.id)}">编辑</button></td></tr>`).join('')}</tbody></table></div><div class="pagination"><span>第 ${state.productPage + 1} / ${pageCount} 页</span><div><button data-action="products-prev" ${state.productPage===0?'disabled':''}>上一页</button><button data-action="products-next" ${state.productPage>=pageCount-1?'disabled':''}>下一页</button></div></div>` : '<div class="table-empty"><strong>没有匹配产品</strong><p>调整筛选条件，或新增一个产品型号。</p></div>'}</section>`;
  }

  function productForm(product) {
    if (!state.editProductId && !state.newProduct) return '';
    const item = product || {};
    return `<section class="admin-panel editor-panel"><div class="panel-heading"><div><span class="section-overline">PRODUCT RECORD</span><h2>${product ? `编辑 ${escapeHtml(product.model)}` : '新增产品型号'}</h2></div><button class="icon-button" data-action="close-product">×</button></div><form class="admin-form" data-form="product-edit" data-id="${escapeHtml(item.id || '')}"><label>型号<input name="model" value="${escapeHtml(item.model || '')}" required></label><label>英文产品名<input name="name" value="${escapeHtml(item.name || '')}" required></label><label>系列<select name="series">${['W1','W2','W3','W4','W5'].map((v) => `<option value="${v}" ${(item.series||'W1')===v?'selected':''}>${v}</option>`).join('')}</select></label><label>产品分类<input name="category" value="${escapeHtml(item.category || '')}" required></label><label>目录价格 USD<input name="priceUsd" type="number" min="0" step="0.01" value="${escapeHtml(item.priceUsd ?? '')}"></label><label>发布状态<select name="status"><option value="published" ${item.status==='published'?'selected':''}>已发布</option><option value="draft" ${item.status==='draft'?'selected':''}>草稿</option></select></label><label class="form-span-two">规格（一行一项）<textarea name="specifications" rows="4" placeholder="例如 Size: ...">${escapeHtml((item.specifications || []).join('\n'))}</textarea></label><label class="form-span-two">产品介绍<textarea name="description" rows="4">${escapeHtml(item.description || '')}</textarea></label><label>应用场景<input name="application" value="${escapeHtml(item.application || 'To be confirmed')}"></label><label>MOQ<input name="moq" value="${escapeHtml(item.moq || 'To be confirmed')}"></label><label>定制能力<input name="customization" value="${escapeHtml(item.customization || 'To be confirmed')}"></label><label>SEO 标题<input name="seoTitle" value="${escapeHtml(item.seoTitle || '')}"></label><label class="form-span-two">SEO 描述<textarea name="seoDescription" rows="2">${escapeHtml(item.seoDescription || '')}</textarea></label><div class="form-actions form-span-two"><button class="button button-dark" type="submit">保存产品</button>${product ? `<button class="text-button danger" type="button" data-action="delete-product" data-id="${escapeHtml(item.id)}">删除产品</button>` : ''}</div></form></section>`;
  }

  function renderVideos() {
    const video = state.data.videos.find((item) => item.id === state.editVideoId);
    return `${videoForm(video)}<section class="admin-panel list-panel"><div class="panel-heading"><div><span class="section-overline">VIDEO CONTENT</span><h2>短视频与落地页</h2></div><button class="button button-dark button-small" data-action="new-video">新增视频内容 <span>＋</span></button></div><div class="video-admin-list">${state.data.videos.length ? state.data.videos.map((item) => `<article class="video-admin-row"><div class="video-admin-thumb"><img src="${escapeHtml(item.posterUrl || '/assets/illustrative-gym.png')}" alt="${escapeHtml(item.posterAlt || item.title)}">${item.videoUrl ? '<span>有视频</span>' : '<span class="muted-tag">无视频文件</span>'}</div><div class="video-admin-details"><div class="video-admin-top"><span class="section-overline">${item.aiGenerated ? 'AI 生成内容' : (item.isDemo ? '演示内容' : '运营内容')}</span>${item.status==='published'?'<span class="status-pill published">已发布</span>':'<span class="status-pill draft">草稿</span>'}</div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.summary || item.theme || '摘要待补充')}</p><div class="video-meta-row"><span>关联产品：${escapeHtml(state.data.products.find((p) => p.id===item.productId)?.model || '待确认')}</span><span>剧本 ${item.script ? '已填写' : '待补充'}</span><span>文字稿 ${item.transcript ? '已填写' : '待补充'}</span></div>${item.exportUrl ? '<a class="text-link video-preview-admin-link" href="' + escapeHtml(item.exportUrl) + '" target="_blank" rel="noreferrer">Open InVideo preview ↗</a>' : ''}</div><button class="row-action" data-action="edit-video" data-id="${escapeHtml(item.id)}">编辑</button></article>`).join('') : '<div class="table-empty"><strong>还没有视频内容</strong><p>可以手工创建脚本，或在 AI 生成页创建草稿。</p></div>'}</div></section>`;
  }

  function videoForm(video) {
    if (!state.editVideoId && !state.newVideo) return '';
    const item = video || {};
    const productOptions = state.data.products.map((p) => `<option value="${escapeHtml(p.id)}" ${item.productId===p.id?'selected':''}>${escapeHtml(p.model)} · ${escapeHtml(p.name)}</option>`).join('');
    return `<section class="admin-panel editor-panel"><div class="panel-heading"><div><span class="section-overline">VIDEO LANDING PAGE</span><h2>${video ? '编辑短视频内容' : '新建短视频内容'}</h2></div><button class="icon-button" data-action="close-video">×</button></div><form class="admin-form" data-form="video-edit" data-id="${escapeHtml(item.id || '')}"><label>标题<input name="title" value="${escapeHtml(item.title || '')}" required></label><label>主题<input name="theme" value="${escapeHtml(item.theme || '')}"></label><label>目标买家<input name="buyer" value="${escapeHtml(item.buyer || '')}"></label><label>关联产品<select name="productId"><option value="">待确认</option>${productOptions}</select></label><label class="form-span-two">脚本<textarea name="script" rows="6">${escapeHtml(item.script || '')}</textarea></label><label class="form-span-two">分镜 JSON<textarea name="storyboard" rows="5" placeholder='[{"scene":"01","visual":"...","duration":"0–5 sec"}]'>${escapeHtml(JSON.stringify(item.storyboard || [], null, 2))}</textarea></label><label>字幕<textarea name="captions" rows="4">${escapeHtml(item.captions || '')}</textarea></label><label>英文文字稿<textarea name="transcript" rows="4">${escapeHtml(item.transcript || '')}</textarea></label><label class="form-span-two">要点摘要<textarea name="summary" rows="2">${escapeHtml(item.summary || '')}</textarea></label><label>关键要点 JSON<textarea name="keyPoints" rows="3">${escapeHtml(JSON.stringify(item.keyPoints || [], null, 2))}</textarea></label><label>常见问题 JSON<textarea name="faqs" rows="3">${escapeHtml(JSON.stringify(item.faqs || [], null, 2))}</textarea></label><label>SEO 标题<input name="seoTitle" value="${escapeHtml(item.seoTitle || '')}"></label><label>SEO 描述<textarea name="seoDescription" rows="2">${escapeHtml(item.seoDescription || '')}</textarea></label><label>发布状态<select name="status"><option value="draft" ${item.status!=='published'?'selected':''}>草稿</option><option value="published" ${item.status==='published'?'selected':''}>已发布</option></select></label><p class="form-hint form-span-two">已发布视频会进入前台视频中心，并自动显示在首页最新视频区。草稿只保存在后台。</p><div class="upload-box form-span-two"><div><strong>视频文件</strong><p>${item.videoUrl ? '当前文件已上传。重新上传会替换旧文件。' : '当前没有视频文件。保存内容后可上传 MP4、WebM 或 MOV，最大 70 MB。'}</p>${item.videoUrl ? `<a href="${escapeHtml(item.videoUrl)}" target="_blank" rel="noreferrer">打开已上传文件 ↗</a>` : ''}${item.exportUrl ? `<a href="${escapeHtml(item.exportUrl)}" target="_blank" rel="noreferrer">Open InVideo preview ↗</a>` : ''}</div><input type="file" accept="video/mp4,video/webm,video/quicktime" data-video-file ${video ? '' : 'disabled'}><button class="button button-outline" type="button" data-action="upload-video" data-id="${escapeHtml(item.id || '')}" ${video ? '' : 'disabled'}>上传视频</button></div><div class="form-actions form-span-two"><button class="button button-dark" type="submit">保存视频内容</button>${video ? `<button class="text-button danger" type="button" data-action="delete-video" data-id="${escapeHtml(item.id)}">删除视频内容</button>` : ''}</div></form></section>`;
  }

  function renderContent() {
    const items = state.contentKind === 'articles' ? state.data.articles : state.contentKind === 'cases' ? state.data.cases : state.data.faqs;
    const item = items.find((entry) => entry.id === state.editContentId);
    const typeTitle = state.contentKind === 'articles' ? '文章' : state.contentKind === 'cases' ? '案例' : 'FAQ';
    return `${contentForm(item)}<section class="admin-panel list-panel"><div class="panel-heading"><div><span class="section-overline">BUYER CONTENT</span><h2>文章、案例与 FAQ</h2></div><button class="button button-dark button-small" data-action="new-content">新增${typeTitle} <span>＋</span></button></div><div class="filter-tabs content-kind-tabs"><button data-content-kind="articles" class="${state.contentKind==='articles'?'active':''}">文章</button><button data-content-kind="cases" class="${state.contentKind==='cases'?'active':''}">案例</button><button data-content-kind="faqs" class="${state.contentKind==='faqs'?'active':''}">FAQ</button></div><div class="content-admin-list">${items.length ? items.map((entry) => `<article class="content-admin-row"><div><div class="video-admin-top"><span class="section-overline">${entry.isDemo?'演示内容':'运营内容'}</span>${entry.status==='published'?'<span class="status-pill published">已发布</span>':'<span class="status-pill draft">草稿</span>'}</div><h3>${escapeHtml(entry.title || entry.question)}</h3><p>${escapeHtml(entry.excerpt || entry.answer || '')}</p></div><button class="row-action" data-action="edit-content" data-id="${escapeHtml(entry.id)}">编辑</button></article>`).join('') : `<div class="table-empty"><strong>${state.contentKind==='cases'?'暂无可公开案例':'暂无内容'}</strong><p>${state.contentKind==='cases'?'只有已确认并获准公开的客户案例才应发布。':'手工创建，或使用 AI 生成一个默认草稿。'}</p></div>`}</div></section>`;
  }

  function contentForm(item) {
    if (!state.editContentId && !state.newContent) return '';
    const isArticle = state.contentKind === 'articles';
    const isFaq = state.contentKind === 'faqs';
    const recordTitle = isArticle ? 'ARTICLE' : state.contentKind === 'cases' ? 'PROJECT CASE' : 'FAQ ANSWER';
    const caseFields = state.contentKind === 'cases' ? `<label>案例类别<input name="category" value="${escapeHtml(item?.category || '')}"></label><label>封面图片路径<input name="image" value="${escapeHtml(item?.image || '')}" placeholder="/assets/cases/example.jpg"></label><label class="form-span-two">图片替代文字<input name="alt" value="${escapeHtml(item?.alt || '')}"></label><label class="form-span-two">详情图片路径（每行一张）<textarea name="images" rows="4" placeholder="/assets/cases/example-01.jpg">${escapeHtml(Array.isArray(item?.images) ? item.images.join('\n') : '')}</textarea></label>` : '';
    return `<section class="admin-panel editor-panel"><div class="panel-heading"><div><span class="section-overline">${recordTitle}</span><h2>${item ? '编辑内容' : '新建内容'}</h2></div><button class="icon-button" data-action="close-content">×</button></div><form class="admin-form" data-form="content-edit" data-id="${escapeHtml(item?.id || '')}" data-kind="${state.contentKind}">${isFaq ? `<label class="form-span-two">问题<input name="question" value="${escapeHtml(item?.question || '')}" required></label><label class="form-span-two">简短回答<textarea name="answer" rows="5" required>${escapeHtml(item?.answer || '')}</textarea></label>` : `<label class="form-span-two">标题<input name="title" value="${escapeHtml(item?.title || '')}" required></label><label class="form-span-two">摘要<textarea name="excerpt" rows="2">${escapeHtml(item?.excerpt || '')}</textarea></label><label class="form-span-two">${state.contentKind==='cases'?'项目介绍':'正文'}<textarea name="body" rows="8">${escapeHtml(item?.body || '')}</textarea></label>${caseFields}<label>SEO 标题<input name="seoTitle" value="${escapeHtml(item?.seoTitle || '')}"></label><label>SEO 描述<textarea name="seoDescription" rows="2">${escapeHtml(item?.seoDescription || '')}</textarea></label>`}<label>发布状态<select name="status"><option value="draft" ${item?.status!=='published'?'selected':''}>草稿</option><option value="published" ${item?.status==='published'?'selected':''}>已发布</option></select></label><div class="form-actions form-span-two"><button class="button button-dark" type="submit">保存内容</button>${item ? `<button class="text-button danger" type="button" data-action="delete-content" data-id="${escapeHtml(item.id)}">删除</button>` : ''}</div></form></section>`;
  }

  function renderAi() {
    const drafts = state.data.aiGenerations.filter((item) => item.status === 'draft');
    return `<div class="ai-status-banner ${state.data.aiConfigured?'is-ready':'is-missing'}"><span class="ai-status-mark">✧</span><div><strong>${state.data.aiConfigured ? 'AI 内容接口已配置' : '尚未配置 AI 模型 API'}</strong><p>${state.data.aiConfigured ? '生成结果会保存为草稿。请检查所有字段后再确认。' : '配置 OPENAI_API_KEY 后可以生成内容。当前仍可通过产品、视频、文章和 FAQ 管理页手动编辑。系统不会在未配置模型时伪造生成结果。'}</p></div><span class="status-pill ${state.data.aiConfigured?'published':'draft'}">${state.data.aiConfigured?'READY':'SETUP REQUIRED'}</span></div><div class="ai-workspace"><section class="admin-panel ai-generator-panel"><div class="panel-heading"><div><span class="section-overline">CONTENT GENERATOR</span><h2>生成一份内容草稿</h2></div><span class="ai-sparkle">✧</span></div><form class="admin-form ai-form" data-form="ai-generate"><label>内容类型<select name="kind"><option value="product">产品介绍</option><option value="video">短视频脚本 / 分镜 / 字幕 / 文字稿</option><option value="article">买家文章</option><option value="faq">FAQ</option><option value="seo">SEO 标题与描述</option></select></label><label>关联产品<select name="productId"><option value="">无关联产品</option>${state.data.products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.model)} · ${escapeHtml(p.name)}</option>`).join('')}</select></label><label class="form-span-two">主题或买家问题<input name="topic" placeholder="例如：如何比较商用力量设备的占地需求"></label><label class="form-span-two">希望使用的标题（可选）<input name="title" placeholder="生成器也可以拟定标题"></label><div class="ai-prompt-note form-span-two"><span>i</span><p>提示会提供站内产品事实，并要求模型把未知项标成 To be confirmed。模型密钥只从服务器环境变量读取。</p></div><button class="button button-dark form-span-two" type="submit">${state.data.aiConfigured?'生成草稿':'检查 API 配置'} <span>✧</span></button><p class="form-response full-span" data-ai-response aria-live="polite"></p></form></section><section class="ai-review-side"><div class="ai-review-header"><div><span class="section-overline">REVIEW QUEUE</span><h2>草稿审核</h2></div><span class="draft-count">${drafts.length}</span></div>${drafts.length ? drafts.map((draft) => `<article class="ai-draft-card"><div class="draft-card-meta"><span class="ai-label">✧ AI 生成</span><span class="status-pill draft">草稿</span></div><h3>${escapeHtml(draft.title || kindLabels[draft.kind])}</h3><p>${escapeHtml(kindLabels[draft.kind])} · ${new Date(draft.createdAt).toLocaleString('zh-CN')}</p><div class="draft-card-actions"><button class="button button-outline" data-action="review-draft" data-id="${escapeHtml(draft.id)}">检查内容</button><button class="text-button danger" data-action="delete-draft" data-id="${escapeHtml(draft.id)}">删除</button></div></article>`).join('') : '<div class="draft-empty"><span>✧</span><strong>草稿队列为空</strong><p>生成器产出的内容会先到这里。需要人工检查后才可应用到站点。</p></div>'}</section></div>${state.editDraftId ? renderDraftEditor() : ''}`;
  }

  function renderDraftEditor() {
    const draft = state.data.aiGenerations.find((item) => item.id === state.editDraftId);
    if (!draft) return '';
    return `<section class="admin-panel editor-panel draft-editor-panel"><div class="panel-heading"><div><span class="section-overline">AI DRAFT REVIEW</span><h2>检查并编辑：${escapeHtml(draft.title)}</h2></div><button class="icon-button" data-action="close-draft">×</button></div><div class="draft-review-note"><span class="ai-label">✧ AI 生成</span><p>发布前请核对型号、价格、规格和所有买家承诺。保存仍是草稿，确认后才会应用或创建可发布的内容。</p></div><form class="admin-form" data-form="draft-edit" data-id="${escapeHtml(draft.id)}"><label class="form-span-two">标题<input name="title" value="${escapeHtml(draft.title)}"></label><label class="form-span-two">AI 输出（JSON）<textarea name="output" rows="16" spellcheck="false">${escapeHtml(JSON.stringify(draft.output, null, 2))}</textarea></label><div class="form-actions form-span-two"><button class="button button-outline" type="submit">保存草稿</button><button class="button button-dark" type="button" data-action="publish-draft" data-id="${escapeHtml(draft.id)}">确认并应用 <span>↗</span></button></div></form></section>`;
  }

  function renderSettings() {
    const settings = state.data.settings;
    const demoCount = [...state.data.videos, ...state.data.articles, ...state.data.cases, ...state.data.faqs].filter((item) => item.isDemo).length;
    return `<div class="settings-layout"><section class="admin-panel settings-panel"><div class="panel-heading"><div><span class="section-overline">BRAND & CONTACT</span><h2>站点信息</h2></div></div><p class="panel-intro">这些字段会显示在英文前台、联系信息区和组织结构化数据中。未填写的信息继续显示为待补充。</p><form class="admin-form" data-form="settings"><label>品牌名称<input name="brandName" value="${escapeHtml(settings.brandName)}" required></label><label>网站地址<input name="siteUrl" type="url" value="${escapeHtml(settings.siteUrl || '')}"></label><label class="form-span-two">公司介绍<textarea name="companyIntro" rows="4">${escapeHtml(settings.companyIntro)}</textarea></label><label>邮箱<input name="contactEmail" value="${escapeHtml(settings.contactEmail)}"></label><label>WhatsApp<input name="whatsapp" value="${escapeHtml(settings.whatsapp)}"></label><label class="form-span-two">首页 SEO 标题<input name="defaultSeoTitle" value="${escapeHtml(settings.defaultSeoTitle)}"></label><label class="form-span-two">首页 SEO 描述<textarea name="defaultSeoDescription" rows="3">${escapeHtml(settings.defaultSeoDescription)}</textarea></label><button class="button button-dark form-span-two" type="submit">保存站点设置</button></form></section><section class="admin-panel setup-panel"><span class="section-overline">SERVER CONFIGURATION</span><h2>环境变量状态</h2><div class="setup-row"><span>AI 模型 API</span>${state.data.aiConfigured?'<span class="status-pill published">已配置</span>':'<span class="status-pill draft">未配置</span>'}</div><p>${state.data.aiConfigured ? 'AI 生成可用，所有结果会先保存成草稿。' : '设置 OPENAI_API_KEY 后重启服务器。密钥不会通过页面传到浏览器。'}</p><div class="setup-row"><span>邮件通知</span>${state.data.emailConfigured?'<span class="status-pill published">已配置</span>':'<span class="status-pill draft">未配置</span>'}</div><p>${state.data.emailConfigured ? '新询盘邮件会发送至站点邮箱。' : '设置 EMAIL_API_KEY 和 EMAIL_FROM，并在上方配置站点邮箱。未配置时询盘仍会保存。'}</p><div class="setup-row"><span>管理员登录</span><span class="status-pill published">已启用</span></div><p>管理员口令只从 .env.local 读取，数据库中保存的是 scrypt 哈希。</p><div class="setup-divider"></div><div class="demo-data-box"><div><strong>演示视频、文章和 FAQ</strong><p>当前 ${demoCount} 条演示内容。删除后不会影响目录产品和买家询盘。</p></div><button class="button button-outline danger-outline" data-action="remove-demo">删除演示内容</button></div></section><section class="admin-panel about-site-panel"><span class="section-overline">SEO & LANGUAGE</span><h2>页面索引结构</h2><p>已为页面提供独立标题、描述和 canonical，并动态生成 sitemap.xml 与 robots.txt。英文页面带有 en 与 x-default alternate。中文路径已预留，未完成翻译的页面显示待补充并不进入 sitemap。</p><p>产品、视频、FAQ 和面包屑使用 JSON-LD。搜索排名、收录和 AI 引用无法保证。</p><div class="seo-endpoints"><a href="/sitemap.xml" target="_blank">查看 sitemap.xml ↗</a><a href="/robots.txt" target="_blank">查看 robots.txt ↗</a></div></section></div>`;
  }

  function bindAdminEvents() {
    $$('.admin-nav [data-tab], .admin-content [data-tab]').forEach((button) => button.addEventListener('click', () => {
      state.tab = button.dataset.tab;
      state.editProductId = null;
      state.editVideoId = null;
      state.editContentId = null;
      state.editDraftId = null;
      state.newProduct = state.newVideo = state.newContent = false;
      renderAdmin();
    }));
    $$('.admin-content [data-action]').forEach((button) => button.addEventListener('click', handleAction));
    $$('[data-inquiry-filter]').forEach((button) => button.addEventListener('click', () => { state.inquiryFilter = button.dataset.inquiryFilter; renderAdmin(); }));
    $$('[data-content-kind]').forEach((button) => button.addEventListener('click', () => { state.contentKind = button.dataset.contentKind; state.editContentId = null; state.newContent = false; renderAdmin(); }));
    $('[data-product-search]')?.addEventListener('input', (event) => { state.productSearch = event.target.value; state.productPage = 0; const start = event.target.selectionStart; renderAdmin(); const input = $('[data-product-search]'); input?.focus(); input?.setSelectionRange(start, start); });
    $('[data-product-series]')?.addEventListener('change', (event) => { state.productSeries = event.target.value; state.productPage = 0; renderAdmin(); });
    $$('[data-form]').forEach((form) => form.addEventListener('submit', handleForm));
  }

  async function handleAction(event) {
    const button = event.currentTarget;
    const action = button.dataset.action;
    const id = button.dataset.id;
    try {
      if (action === 'logout') {
        await api('/api/admin/logout', { method: 'POST', body: '{}' });
        renderLogin();
        return;
      }
      if (action === 'view-inquiry') { state.editInquiryId = id; renderAdmin(); return; }
      if (action === 'close-inquiry') { state.editInquiryId = null; renderAdmin(); return; }
      if (action === 'delete-inquiry') {
        if (!confirm('确定永久删除这条询盘吗？')) return;
        await api(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.editInquiryId = null; await refreshData(); renderAdmin(); toast('询盘已删除'); return;
      }
      if (action === 'edit-product') { state.editProductId = id; state.newProduct = false; renderAdmin(); $('.editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'new-product') { state.editProductId = null; state.newProduct = true; renderAdmin(); $('.editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'close-product') { state.editProductId = null; state.newProduct = false; renderAdmin(); return; }
      if (action === 'delete-product') {
        if (!confirm('删除此产品后，关联询盘会保留但产品链接会失效。确定继续吗？')) return;
        await api(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.editProductId = null; await refreshData(); renderAdmin(); toast('产品已删除'); return;
      }
      if (action === 'products-prev') { state.productPage = Math.max(0, state.productPage - 1); renderAdmin(); return; }
      if (action === 'products-next') { state.productPage += 1; renderAdmin(); return; }
      if (action === 'new-video') { state.editVideoId = null; state.newVideo = true; renderAdmin(); $('.editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'edit-video') { state.editVideoId = id; state.newVideo = false; renderAdmin(); $('.editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'close-video') { state.editVideoId = null; state.newVideo = false; renderAdmin(); return; }
      if (action === 'delete-video') {
        if (!confirm('确定删除该视频落地页吗？')) return;
        await api(`/api/admin/videos/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.editVideoId = null; await refreshData(); renderAdmin(); toast('视频内容已删除'); return;
      }
      if (action === 'upload-video') { await uploadVideo(id, button); return; }
      if (action === 'new-content') { state.editContentId = null; state.newContent = true; renderAdmin(); $('.editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'edit-content') { state.editContentId = id; state.newContent = false; renderAdmin(); $('.editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'close-content') { state.editContentId = null; state.newContent = false; renderAdmin(); return; }
      if (action === 'delete-content') {
        const collection = state.contentKind;
        if (!confirm('确定删除这条内容吗？')) return;
        await api(`/api/admin/${collection}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.editContentId = null; await refreshData(); renderAdmin(); toast('内容已删除'); return;
      }
      if (action === 'review-draft') { state.editDraftId = id; renderAdmin(); $('.draft-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (action === 'close-draft') { state.editDraftId = null; renderAdmin(); return; }
      if (action === 'delete-draft') {
        if (!confirm('删除这份 AI 草稿？')) return;
        await api(`/api/admin/drafts/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.editDraftId = null; await refreshData(); renderAdmin(); toast('草稿已删除'); return;
      }
      if (action === 'publish-draft') {
        if (!confirm('确认内容经过人工检查，并应用到网站？视频、文章和 FAQ 会先创建为草稿条目。')) return;
        const result = await api(`/api/admin/drafts/${encodeURIComponent(id)}/publish`, { method: 'POST', body: '{}' });
        await refreshData(); renderAdmin(); toast(result.message); return;
      }
      if (action === 'remove-demo') {
        if (!confirm('将删除所有已标记的演示视频、文章、案例和 FAQ。实际产品目录和询盘会保留。确定继续吗？')) return;
        const result = await api('/api/admin/demo-data', { method: 'DELETE' });
        await refreshData(); renderAdmin(); toast(result.message); return;
      }
    } catch (error) { toast(error.message, 'error'); }
  }

  async function handleForm(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formType = form.dataset.form;
    const button = $('button[type="submit"]', form);
    if (button) button.disabled = true;
    try {
      const raw = Object.fromEntries(new FormData(form).entries());
      if (formType === 'inquiry-edit') {
        await api(`/api/admin/inquiries/${encodeURIComponent(form.dataset.id)}`, { method: 'PUT', body: JSON.stringify(raw) });
        await refreshData(); renderAdmin(); toast('询盘状态已更新');
      } else if (formType === 'settings') {
        await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(raw) });
        await refreshData(); renderAdmin(); toast('站点设置已保存');
      } else if (formType === 'product-edit') {
        raw.priceUsd = raw.priceUsd === '' ? null : Number(raw.priceUsd);
        raw.specifications = raw.specifications.split('\n').map((item) => item.trim()).filter(Boolean);
        const method = form.dataset.id ? 'PUT' : 'POST';
        const endpoint = form.dataset.id ? `/api/admin/products/${encodeURIComponent(form.dataset.id)}` : '/api/admin/products';
        await api(endpoint, { method, body: JSON.stringify(raw) });
        state.editProductId = null; state.newProduct = false; await refreshData(); renderAdmin(); toast('产品信息已保存');
      } else if (formType === 'video-edit') {
        raw.storyboard = parseJsonField(raw.storyboard, '分镜 JSON');
        raw.keyPoints = parseJsonField(raw.keyPoints, '关键要点 JSON');
        raw.faqs = parseJsonField(raw.faqs, 'FAQ JSON');
        const method = form.dataset.id ? 'PUT' : 'POST';
        const endpoint = form.dataset.id ? `/api/admin/videos/${encodeURIComponent(form.dataset.id)}` : '/api/admin/videos';
        const result = await api(endpoint, { method, body: JSON.stringify(raw) });
        state.editVideoId = result.entry.id; state.newVideo = false; await refreshData(); renderAdmin(); toast('视频内容已保存为草稿');
      } else if (formType === 'content-edit') {
        const collection = form.dataset.kind;
        const method = form.dataset.id ? 'PUT' : 'POST';
        const endpoint = form.dataset.id ? `/api/admin/${collection}/${encodeURIComponent(form.dataset.id)}` : `/api/admin/${collection}`;
        await api(endpoint, { method, body: JSON.stringify(raw) });
        state.editContentId = null; state.newContent = false; await refreshData(); renderAdmin(); toast('内容已保存');
      } else if (formType === 'ai-generate') {
        const output = $('[data-ai-response]', form);
        output.dataset.tone = 'info';
        output.textContent = state.data.aiConfigured ? '正在请求模型并保存草稿…' : '模型 API 未配置。不会伪造生成内容。';
        await api('/api/admin/ai/generate', { method: 'POST', body: JSON.stringify(raw) });
        await refreshData(); renderAdmin(); toast('AI 内容已生成并保存为草稿');
      } else if (formType === 'draft-edit') {
        await api(`/api/admin/drafts/${encodeURIComponent(form.dataset.id)}`, { method: 'PUT', body: JSON.stringify({ title: raw.title, output: raw.output }) });
        await refreshData(); renderAdmin(); toast('AI 草稿已保存');
      }
    } catch (error) {
      toast(error.message, 'error');
      const response = $('[data-ai-response]', form);
      if (response) { response.dataset.tone = 'error'; response.textContent = error.message; }
    } finally {
      if (button?.isConnected) button.disabled = false;
    }
  }

  function parseJsonField(value, label) {
    try { return value.trim() ? JSON.parse(value) : []; }
    catch { throw new Error(`${label} 格式不正确，请检查 JSON 后重试。`); }
  }

  async function uploadVideo(id, button) {
    const input = $('[data-video-file]');
    const file = input?.files?.[0];
    if (!file) { toast('请先选择视频文件。', 'error'); return; }
    if (file.size > 70 * 1024 * 1024) { toast('视频文件不能大于 70 MB。', 'error'); return; }
    button.disabled = true;
    button.textContent = '上传中…';
    try {
      const result = await fetch(`/api/admin/videos/${encodeURIComponent(id)}/upload`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': file.type || 'video/mp4' }, body: file });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || '上传失败');
      await refreshData(); renderAdmin(); toast(data.message);
    } catch (error) { toast(error.message, 'error'); button.disabled = false; button.textContent = '上传视频'; }
  }

  if (location.pathname.startsWith('/admin')) loadAdmin();
  else initPublic();
})();
