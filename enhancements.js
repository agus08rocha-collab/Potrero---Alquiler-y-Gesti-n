/* ==================== POTRERO ENHANCEMENTS V5 (VERIFICADO) ==================== */
(function () {
  'use strict';

  const DEFAULT_WA_CATEGORIES = [
    { id: 'wcat_conf', name: 'Confirmación', emoji: '✅' },
    { id: 'wcat_pre', name: 'Pre-ingreso', emoji: '🔑' },
    { id: 'wcat_stay', name: 'Estadía', emoji: '🏡' },
    { id: 'wcat_out', name: 'Check-out', emoji: '👋' },
    { id: 'wcat_cons', name: 'Consultas', emoji: '💬' }
  ];

  const DEFAULT_PERSON_TIERS = [
    { guests: 2, usd_per_night: 80 },
    { guests: 3, usd_per_night: 95 },
    { guests: 4, usd_per_night: 110 },
    { guests: 5, usd_per_night: 125 },
    { guests: 6, usd_per_night: 140 }
  ];

  const DEFAULT_DIRECT_ADJ = {
    mode: 'pct',      // 'pct' | 'usd'
    dir: 'decrease',  // 'decrease' | 'increase'
    value: 15
  };

  const DEFAULT_DISCOUNTS = [
    { id: 'disc_7n', name: 'Estadía larga (7+ noches)', type: 'auto_nights', channel: 'all', min_nights: 7, pct: 10 },
    { id: 'disc_14n', name: 'Quincena (14+ noches)', type: 'auto_nights', channel: 'all', min_nights: 14, pct: 15 },
    { id: 'disc_cash', name: 'Pago en efectivo', type: 'manual', channel: 'direct', min_nights: 0, pct: 5 }
  ];

  const INFO_CATEGORIES = [
    { id: 'all', label: 'Todos', icon: '📂' },
    { id: 'pinned', label: 'Fijados', icon: '⭐' },
    { id: 'Wi-Fi', label: 'Wi-Fi & Accesos', icon: '📶' },
    { id: 'Técnico', label: 'Técnicos', icon: '🔧' },
    { id: 'Casa', label: 'Casa', icon: '🏠' },
    { id: 'Huéspedes', label: 'Huéspedes', icon: '🧳' },
    { id: 'Reglamento', label: 'Reglamento', icon: '📋' },
    { id: 'Archivos', label: 'PDF / Fotos', icon: '📎' }
  ];

  const v5 = {
    waCategories: DEFAULT_WA_CATEGORIES.map(c => ({ ...c })),
    personTiers: DEFAULT_PERSON_TIERS.map(t => ({ ...t })),
    directAdj: { ...DEFAULT_DIRECT_ADJ },
    discounts: DEFAULT_DISCOUNTS.map(d => ({ ...d })),
    bookingChannel: 'direct', // 'booking' | 'direct'
    selectedManualDiscounts: [],
    qmTab: 'send',
    qmCatFilter: 'all',
    qmEditingTplId: null,
    infoSearch: '',
    infoCatFilter: 'all',
    infoEditingId: null,
    infoFormOpen: false,
    infoSubtype: 'nota',
    techPhonesDraft: ['']
  };

  function flashSavedButton(btn, originalHtml) {
    if (!btn) return;
    btn.innerHTML = '✓ Guardado';
    btn.classList.add('bg-emerald-500');
    setTimeout(() => {
      if (btn && btn.isConnected) {
        btn.innerHTML = originalHtml;
        btn.classList.remove('bg-emerald-500');
      }
    }, 1400);
  }

  /* ==================== 1. SMART SELECT (SIN BUCLE INFINITO) ==================== */
  let activeSelectEl = null;
  let isEnhancing = false;
  let enhanceTimer = null;

  function ensureSmartSelectSheet() {
    if (document.getElementById('smart-select-sheet')) return;
    const sheet = document.createElement('div');
    sheet.id = 'smart-select-sheet';
    sheet.className = 'hidden';
    sheet.innerHTML = `
      <div class="ss-panel" onclick="event.stopPropagation()">
        <div class="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
          <h4 id="ss-title" class="font-extrabold text-sm truncate">Seleccionar</h4>
          <button type="button" id="ss-close" class="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400">✕</button>
        </div>
        <div id="ss-search-wrap" class="hidden px-3 pt-2.5">
          <input id="ss-search" type="text" placeholder="Buscar opción..." class="w-full px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none" />
        </div>
        <div id="ss-options" class="flex-1 overflow-y-auto p-2.5 space-y-1"></div>
      </div>
    `;
    sheet.addEventListener('click', closeSmartSelect);
    document.body.appendChild(sheet);
    document.getElementById('ss-close').addEventListener('click', closeSmartSelect);
    document.getElementById('ss-search').addEventListener('input', () => renderSmartSelectOptions());
  }

  function closeSmartSelect() {
    const sheet = document.getElementById('smart-select-sheet');
    if (sheet) sheet.classList.add('hidden');
    activeSelectEl = null;
  }

  function getSelectLabel(sel) {
    const opt = sel.options[sel.selectedIndex];
    return opt ? opt.textContent.trim() : 'Seleccionar...';
  }

  function getSelectTitle(sel) {
    const prev = sel.previousElementSibling;
    if (prev && prev.tagName === 'LABEL') return prev.textContent.trim();
    const parentLabel = sel.closest('div')?.querySelector('label');
    if (parentLabel) return parentLabel.textContent.trim();
    return 'Seleccionar opción';
  }

  function openSmartSelect(sel) {
    ensureSmartSelectSheet();
    activeSelectEl = sel;
    document.getElementById('ss-title').textContent = getSelectTitle(sel);
    const searchWrap = document.getElementById('ss-search-wrap');
    const searchInp = document.getElementById('ss-search');
    searchInp.value = '';
    searchWrap.classList.toggle('hidden', sel.options.length <= 6);
    renderSmartSelectOptions();
    document.getElementById('smart-select-sheet').classList.remove('hidden');
  }

  function renderSmartSelectOptions() {
    if (!activeSelectEl) return;
    const q = (document.getElementById('ss-search')?.value || '').trim().toLowerCase();
    const optsBox = document.getElementById('ss-options');
    const opts = Array.from(activeSelectEl.options).filter(o => !q || o.textContent.toLowerCase().includes(q));
    if (!opts.length) {
      optsBox.innerHTML = `<p class="text-center text-xs text-slate-400 py-4">Sin coincidencias</p>`;
      return;
    }
    optsBox.innerHTML = opts.map(o => {
      const isSel = o.value === activeSelectEl.value;
      return `
        <button type="button" data-val="${esc(o.value)}" class="ss-option ${isSel ? 'ss-active' : 'text-slate-700 dark:text-slate-200'}">
          <span class="truncate">${esc(o.textContent.trim())}</span>
          ${isSel ? '<span class="text-sky-500 font-black shrink-0">✓</span>' : ''}
        </button>`;
    }).join('');
    optsBox.querySelectorAll('.ss-option').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!activeSelectEl) return;
        activeSelectEl.value = btn.getAttribute('data-val');
        activeSelectEl.dispatchEvent(new Event('change', { bubbles: true }));
        syncSingleSmartSelect(activeSelectEl);
        closeSmartSelect();
      });
    });
  }

  function syncSingleSmartSelect(sel) {
    const trig = sel._smartTrigger;
    if (!trig) return;
    const labelEl = trig.querySelector('.ss-label');
    const nextLabel = getSelectLabel(sel);
    if (labelEl && labelEl.textContent !== nextLabel) {
      labelEl.textContent = nextLabel;
    }
  }

  function enhanceSelect(sel) {
    if (!sel || sel.dataset.smartEnhanced === '1') {
      if (sel) syncSingleSmartSelect(sel);
      return;
    }
    sel.dataset.smartEnhanced = '1';
    sel.classList.add('smart-select-hidden');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'smart-select-trigger';
    btn.innerHTML = `
      <span class="ss-label">${esc(getSelectLabel(sel))}</span>
      <svg class="ss-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    `;
    btn.addEventListener('click', () => openSmartSelect(sel));
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    sel._smartTrigger = btn;

    const mo = new MutationObserver(() => syncSingleSmartSelect(sel));
    mo.observe(sel, { childList: true, subtree: true, characterData: true });
    sel.addEventListener('change', () => syncSingleSmartSelect(sel));
  }

  function enhanceAllSelects() {
    if (isEnhancing) return;
    isEnhancing = true;
    try {
      document.querySelectorAll('select').forEach(enhanceSelect);
    } finally {
      isEnhancing = false;
    }
  }

  const globalObserver = new MutationObserver(() => {
    if (isEnhancing) return;
    clearTimeout(enhanceTimer);
    enhanceTimer = setTimeout(enhanceAllSelects, 100);
  });

  /* ==================== 2. RUTINAS COLAPSABLES ==================== */
  function declutterRoutinesView() {
    const view = document.getElementById('tasks-routines-view');
    if (!view || view.dataset.decluttered === '1') return;
    const cards = view.children;
    const editorCard = cards[cards.length - 1];
    if (!editorCard || editorCard.tagName !== 'DIV') return;

    const details = document.createElement('details');
    details.className = 'clean-accordion';
    const summary = document.createElement('summary');
    summary.innerHTML = `
      <span class="flex items-center gap-2">
        <span>⚙️</span>
        <span>Administrar y editar plantillas de rutina</span>
      </span>
      <svg class="acc-chevron w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>
    `;
    const body = document.createElement('div');
    body.className = 'p-3.5 pt-1 space-y-3';
    while (editorCard.firstChild) body.appendChild(editorCard.firstChild);
    details.appendChild(summary);
    details.appendChild(body);
    editorCard.replaceWith(details);
    view.dataset.decluttered = '1';
  }

  /* ==================== 3. TARIFAS USD: BOOKING vs POR FUERA + DESCUENTOS ==================== */
  function injectRatesShortcutButton() {
    const agendaBar = document.querySelector('#view-agenda button[onclick="copyFreeDatesWhatsApp()"]')?.parentElement;
    if (agendaBar && !document.getElementById('btn-open-rates-modal')) {
      const btn = document.createElement('button');
      btn.id = 'btn-open-rates-modal';
      btn.type = 'button';
      btn.className = 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-sky-500/12 text-sky-500 border border-sky-500/25 flex items-center gap-1';
      btn.innerHTML = '<span>💲</span><span>Tarifas USD</span>';
      btn.onclick = () => window.openSettingsModal('pricing');
      agendaBar.appendChild(btn);
    }
  }

  function calcDirectPriceFromBooking(bookingUsd) {
    const base = Number(bookingUsd || 0);
    const val = Math.max(0, Number(v5.directAdj.value || 0));
    const sign = v5.directAdj.dir === 'increase' ? 1 : -1;
    let res = v5.directAdj.mode === 'usd'
      ? base + sign * val
      : base * (1 + sign * (val / 100));
    return Math.max(0, Math.round(res));
  }

  function getUsdRateForGuests(totalGuests, channel = 'direct') {
    const sorted = [...v5.personTiers].sort((a, b) => Number(a.guests) - Number(b.guests));
    if (!sorted.length) return 0;
    let bookingUsd = 0;
    const exact = sorted.find(t => Number(t.guests) === Number(totalGuests));
    if (exact) bookingUsd = Number(exact.usd_per_night || 0);
    else if (totalGuests <= sorted[0].guests) bookingUsd = Number(sorted[0].usd_per_night || 0);
    else {
      const below = sorted.filter(t => Number(t.guests) < totalGuests);
      bookingUsd = Number((below[below.length - 1] || sorted[sorted.length - 1]).usd_per_night || 0);
    }
    return channel === 'booking' ? bookingUsd : calcDirectPriceFromBooking(bookingUsd);
  }

  function discountAppliesToChannel(d, channel) {
    const ch = d.channel || 'all';
    return ch === 'all' || ch === channel;
  }

  function getBestAutoDiscount(nights, channel) {
    const autos = v5.discounts
      .filter(d => d.type === 'auto_nights' && discountAppliesToChannel(d, channel) && nights >= Number(d.min_nights || 0))
      .sort((a, b) => Number(b.min_nights) - Number(a.min_nights));
    return autos[0] || null;
  }

  async function saveRatesConfig() {
    const btn = document.getElementById('v5-save-rates-btn');
    state.pricing.usd_rate = Number(document.getElementById('v5-usd-rate')?.value || state.pricing.usd_rate || 1200);
    state.pricing.default_cleaning_usd = Number(document.getElementById('v5-cleaning-usd')?.value || 0);
    state.pricing.person_tiers = v5.personTiers;
    state.pricing.direct_adj = v5.directAdj;
    state.pricing.discounts = v5.discounts;
    await saveAppSetting('pricing_config', state.pricing);
    flashSavedButton(btn, '💾 Guardar Tarifas y Descuentos');
    showToast('💾 Tarifas y descuentos guardados ✓', 'success');
  }

  function renderEnhancedPricingSettings() {
    const spane = document.getElementById('spane-pricing');
    if (!spane) return;
    v5.personTiers = [...v5.personTiers].sort((a, b) => Number(a.guests) - Number(b.guests));

    spane.innerHTML = `
      <div class="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/25 space-y-2.5">
        <div>
          <h4 class="text-xs font-extrabold text-sky-500">Tipo de cambio (USD → ARS)</h4>
          <p class="text-[10px] text-slate-400">Tarifas en USD · Ingresos y gastos en Caja siempre en Pesos (ARS).</p>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="text-[10px] font-bold text-slate-400 block mb-1">1 USD = $ ARS</label>
            <input id="v5-usd-rate" type="number" value="${Number(state.pricing.usd_rate || 1200)}" class="w-full px-3 py-2 rounded-xl text-sm font-extrabold tabular-nums border" />
          </div>
          <div>
            <label class="text-[10px] font-bold text-slate-400 block mb-1">Limpieza opc. (USD)</label>
            <input id="v5-cleaning-usd" type="number" value="${Number(state.pricing.default_cleaning_usd || 0)}" class="w-full px-3 py-2 rounded-xl text-sm font-bold tabular-nums border" />
          </div>
        </div>
      </div>

      <div class="p-3 rounded-2xl bg-emerald-500/8 border border-emerald-500/25 space-y-2.5">
        <div>
          <h4 class="text-xs font-extrabold text-emerald-500">Ajuste para reservas "Por Fuera" (vs. Booking)</h4>
          <p class="text-[10px] text-slate-400">Se calcula automático a partir del precio Booking.</p>
        </div>
        <div class="grid grid-cols-3 gap-1.5">
          <select id="v5-adj-dir" class="w-full">
            <option value="decrease" ${v5.directAdj.dir === 'decrease' ? 'selected' : ''}>Disminuir (-)</option>
            <option value="increase" ${v5.directAdj.dir === 'increase' ? 'selected' : ''}>Aumentar (+)</option>
          </select>
          <select id="v5-adj-mode" class="w-full">
            <option value="pct" ${v5.directAdj.mode === 'pct' ? 'selected' : ''}>Porcentaje (%)</option>
            <option value="usd" ${v5.directAdj.mode === 'usd' ? 'selected' : ''}>Monto (USD)</option>
          </select>
          <input id="v5-adj-val" type="number" min="0" value="${Number(v5.directAdj.value || 0)}" class="px-2.5 py-2 rounded-xl text-xs font-extrabold tabular-nums border" />
        </div>
      </div>

      <div class="p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
        <div class="flex items-center justify-between">
          <div>
            <h4 class="text-xs font-extrabold">Precio Booking por noche (USD)</h4>
            <p class="text-[10px] text-slate-400">A la derecha ves el precio resultante Por Fuera.</p>
          </div>
          <button type="button" id="v5-add-tier" class="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-[11px] font-extrabold">+ Fila</button>
        </div>
        <div class="space-y-1.5">
          ${v5.personTiers.map((t, idx) => {
            const directUsd = calcDirectPriceFromBooking(t.usd_per_night);
            return `
              <div class="grid grid-cols-12 gap-1.5 items-center">
                <div class="col-span-3 flex items-center gap-1">
                  <input type="number" min="1" value="${t.guests}" data-tg="${idx}" class="w-full px-2 py-1.5 rounded-lg text-xs font-extrabold tabular-nums border" />
                  <span class="text-[10px] text-slate-400 shrink-0">p.</span>
                </div>
                <div class="col-span-4 flex items-center gap-1">
                  <span class="text-[10px] font-bold text-sky-500">US$</span>
                  <input type="number" min="0" value="${t.usd_per_night}" data-tu="${idx}" class="w-full px-2 py-1.5 rounded-lg text-xs font-extrabold tabular-nums border" />
                </div>
                <div class="col-span-3 text-right">
                  <span class="text-[10px] font-extrabold text-emerald-500 tabular-nums block">Fuera: US$${directUsd}</span>
                </div>
                <button type="button" data-td="${idx}" class="col-span-2 py-1.5 rounded-lg bg-rose-500/12 text-rose-500 text-xs font-bold">✕</button>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
        <div class="flex items-center justify-between">
          <div>
            <h4 class="text-xs font-extrabold">Descuentos (Booking / Por Fuera)</h4>
            <p class="text-[10px] text-slate-400">Elegí si aplican a ambos canales o solo a uno.</p>
          </div>
          <button type="button" id="v5-add-disc" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-extrabold">+ Descuento</button>
        </div>
        <div class="space-y-2">
          ${v5.discounts.map((d, idx) => `
            <div class="p-2 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
              <div class="flex items-center gap-1.5">
                <input type="text" value="${esc(d.name)}" data-dn="${idx}" placeholder="Nombre del descuento" class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-bold border" />
                <button type="button" data-dd="${idx}" class="px-2 py-1.5 rounded-lg bg-rose-500/12 text-rose-500 text-xs font-bold">✕</button>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <select data-dc="${idx}" class="w-full">
                  <option value="all" ${(d.channel || 'all') === 'all' ? 'selected' : ''}>Ambos canales</option>
                  <option value="booking" ${d.channel === 'booking' ? 'selected' : ''}>Solo Booking</option>
                  <option value="direct" ${d.channel === 'direct' ? 'selected' : ''}>Solo Por fuera</option>
                </select>
                <select data-dt="${idx}" class="w-full">
                  <option value="auto_nights" ${d.type === 'auto_nights' ? 'selected' : ''}>Auto por noches</option>
                  <option value="manual" ${d.type === 'manual' ? 'selected' : ''}>Manual (tildar)</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <input type="number" min="0" value="${d.min_nights || 0}" data-dm="${idx}" ${d.type === 'manual' ? 'disabled' : ''} placeholder="Desde N noches" class="px-2.5 py-1.5 rounded-lg text-xs font-bold tabular-nums border ${d.type === 'manual' ? 'opacity-40' : ''}" />
                <div class="flex items-center gap-1">
                  <input type="number" min="0" max="100" value="${d.pct || 0}" data-dp="${idx}" class="w-full px-2.5 py-1.5 rounded-lg text-xs font-extrabold tabular-nums border" />
                  <span class="text-xs font-extrabold text-emerald-500">%</span>
                </div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <button type="button" id="v5-save-rates-btn" class="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5">
        💾 Guardar Tarifas y Descuentos
      </button>
    `;

    document.getElementById('v5-adj-dir').onchange = e => { v5.directAdj.dir = e.target.value; renderEnhancedPricingSettings(); };
    document.getElementById('v5-adj-mode').onchange = e => { v5.directAdj.mode = e.target.value; renderEnhancedPricingSettings(); };
    document.getElementById('v5-adj-val').oninput = e => { v5.directAdj.value = Math.max(0, Number(e.target.value || 0)); };
    document.getElementById('v5-adj-val').onchange = () => renderEnhancedPricingSettings();

    spane.querySelectorAll('[data-tg]').forEach(i => i.onchange = () => { v5.personTiers[i.dataset.tg].guests = Math.max(1, Number(i.value || 1)); });
    spane.querySelectorAll('[data-tu]').forEach(i => i.onchange = () => { v5.personTiers[i.dataset.tu].usd_per_night = Math.max(0, Number(i.value || 0)); renderEnhancedPricingSettings(); });
    spane.querySelectorAll('[data-td]').forEach(b => b.onclick = () => {
      if (v5.personTiers.length <= 1) return showToast('Dejá al menos 1 tarifa', 'warn');
      v5.personTiers.splice(Number(b.dataset.td), 1);
      renderEnhancedPricingSettings();
    });
    document.getElementById('v5-add-tier').onclick = () => {
      const last = v5.personTiers[v5.personTiers.length - 1] || { guests: 1, usd_per_night: 80 };
      v5.personTiers.push({ guests: Number(last.guests) + 1, usd_per_night: Number(last.usd_per_night) + 15 });
      renderEnhancedPricingSettings();
    };

    spane.querySelectorAll('[data-dn]').forEach(i => i.onchange = () => { v5.discounts[i.dataset.dn].name = i.value.trim(); });
    spane.querySelectorAll('[data-dc]').forEach(s => s.onchange = () => { v5.discounts[s.dataset.dc].channel = s.value; });
    spane.querySelectorAll('[data-dt]').forEach(s => s.onchange = () => { v5.discounts[s.dataset.dt].type = s.value; renderEnhancedPricingSettings(); });
    spane.querySelectorAll('[data-dm]').forEach(i => i.onchange = () => { v5.discounts[i.dataset.dm].min_nights = Math.max(0, Number(i.value || 0)); });
    spane.querySelectorAll('[data-dp]').forEach(i => i.onchange = () => { v5.discounts[i.dataset.dp].pct = Math.min(100, Math.max(0, Number(i.value || 0))); });
    spane.querySelectorAll('[data-dd]').forEach(b => b.onclick = () => { v5.discounts.splice(Number(b.dataset.dd), 1); renderEnhancedPricingSettings(); });
    document.getElementById('v5-add-disc').onclick = () => {
      v5.discounts.push({ id: 'disc_' + Date.now(), name: 'Nuevo descuento', type: 'manual', channel: 'all', min_nights: 0, pct: 10 });
      renderEnhancedPricingSettings();
    };

    document.getElementById('v5-save-rates-btn').onclick = saveRatesConfig;
    enhanceAllSelects();
  }

  /* FIX CRÍTICO: Reemplaza openSettingsModal sin depender de los inputs viejos borrados */
  window.openSettingsModal = function (tab = 'pricing') {
    if (typeof window.refreshTemplatesSelector === 'function') {
      window.refreshTemplatesSelector();
    }
    renderEnhancedPricingSettings();
    if (typeof window.setSettingsTab === 'function') {
      window.setSettingsTab(tab);
    }
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
    enhanceAllSelects();
  };

  /* CALCULADORA EN MODAL DE RESERVA (BOOKING vs POR FUERA -> ARS) */
  function injectBookingUsdCalculator() {
    const nightsBadge = document.getElementById('bk-nights-badge');
    const calcBox = nightsBadge?.closest('.p-3.rounded-2xl');
    if (!calcBox) return;

    const oldPresets = calcBox.querySelector('.grid.grid-cols-4.gap-1');
    if (oldPresets) oldPresets.classList.add('hidden');

    if (!document.getElementById('bk-usd-panel')) {
      const panel = document.createElement('div');
      panel.id = 'bk-usd-panel';
      panel.className = 'space-y-2 p-2.5 rounded-xl bg-sky-500/8 border border-sky-500/20';
      panel.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-extrabold uppercase text-sky-500">Canal y Tarifa (USD → ARS)</span>
          <button type="button" onclick="openSettingsModal('pricing')" class="text-[10px] font-bold text-sky-500 underline">Editar tarifas</button>
        </div>
        <div class="grid grid-cols-2 p-0.5 rounded-xl bg-slate-200/70 dark:bg-slate-900 gap-0.5">
          <button type="button" id="bk-ch-booking" class="py-1.5 rounded-lg text-[11px] font-extrabold transition">🔵 Booking</button>
          <button type="button" id="bk-ch-direct" class="py-1.5 rounded-lg text-[11px] font-extrabold transition">🟢 Por fuera</button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="text-[10px] font-bold text-slate-400 block mb-0.5">Tarifa/noche (USD)</label>
            <input id="bk-usd-night" type="number" class="w-full px-2.5 py-1.5 rounded-lg text-xs font-extrabold tabular-nums border" />
          </div>
          <div>
            <label class="text-[10px] font-bold text-slate-400 block mb-0.5">Tipo cambio (1 USD = $)</label>
            <input id="bk-usd-fx" type="number" class="w-full px-2.5 py-1.5 rounded-lg text-xs font-extrabold tabular-nums border" />
          </div>
        </div>
        <div id="bk-discounts-chips" class="flex flex-wrap gap-1"></div>
        <div id="bk-usd-summary" class="text-[11px] font-bold text-emerald-500 tabular-nums"></div>
      `;
      calcBox.insertBefore(panel, calcBox.children[1]);

      document.getElementById('bk-ch-booking').onclick = () => setBookingChannel('booking', true);
      document.getElementById('bk-ch-direct').onclick = () => setBookingChannel('direct', true);
      document.getElementById('bk-usd-night').addEventListener('input', () => recalcFromUsd(false));
      document.getElementById('bk-usd-fx').addEventListener('input', () => recalcFromUsd(false));
      ['bk-adults', 'bk-kids'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => recalcFromUsd(true));
      });
    }
  }

  function setBookingChannel(ch, autoPick) {
    v5.bookingChannel = ch;
    const bBk = document.getElementById('bk-ch-booking');
    const bDr = document.getElementById('bk-ch-direct');
    const act = 'py-1.5 rounded-lg text-[11px] font-extrabold bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm';
    const idl = 'py-1.5 rounded-lg text-[11px] font-bold text-slate-500';
    if (bBk) bBk.className = ch === 'booking' ? act : idl;
    if (bDr) bDr.className = ch === 'direct' ? act : idl;
    v5.selectedManualDiscounts = [];
    recalcFromUsd(autoPick);
  }

  function renderBookingDiscountChips(nights) {
    const box = document.getElementById('bk-discounts-chips');
    if (!box) return;
    const autoBest = getBestAutoDiscount(nights, v5.bookingChannel);
    const manuals = v5.discounts.filter(d => d.type === 'manual' && discountAppliesToChannel(d, v5.bookingChannel));
    let html = '';
    if (autoBest) {
      html += `<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 text-[10px] font-extrabold">✓ ${esc(autoBest.name)} (-${autoBest.pct}%)</span>`;
    }
    manuals.forEach(d => {
      const on = v5.selectedManualDiscounts.includes(d.id);
      html += `<button type="button" data-mdisc="${esc(d.id)}" class="px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${on ? 'bg-sky-500 text-white border-sky-500' : 'border-slate-500/30 text-slate-400'}">${on ? '✓ ' : '+ '}${esc(d.name)} (-${d.pct}%)</button>`;
    });
    box.innerHTML = html;
    box.querySelectorAll('[data-mdisc]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.mdisc;
        if (v5.selectedManualDiscounts.includes(id)) v5.selectedManualDiscounts = v5.selectedManualDiscounts.filter(x => x !== id);
        else v5.selectedManualDiscounts.push(id);
        recalcFromUsd(false);
      };
    });
  }

  function recalcFromUsd(autoPickTier) {
    const nights = window.updateNightsBadge();
    const adults = Math.max(1, Number(document.getElementById('bk-adults')?.value || 1));
    const kids = Math.max(0, Number(document.getElementById('bk-kids')?.value || 0));
    const totalGuests = adults + kids;

    const usdInp = document.getElementById('bk-usd-night');
    const fxInp = document.getElementById('bk-usd-fx');
    if (!usdInp || !fxInp) return;

    if (autoPickTier) {
      usdInp.value = getUsdRateForGuests(totalGuests, v5.bookingChannel);
    }

    const usdNight = Number(usdInp.value || 0);
    const fx = Math.max(1, Number(fxInp.value || state.pricing.usd_rate || 1200));

    renderBookingDiscountChips(nights);

    const autoBest = getBestAutoDiscount(nights, v5.bookingChannel);
    const manualPct = v5.discounts
      .filter(d => d.type === 'manual' && discountAppliesToChannel(d, v5.bookingChannel) && v5.selectedManualDiscounts.includes(d.id))
      .reduce((acc, d) => acc + Number(d.pct || 0), 0);
    const totalDiscPct = Math.min(100, (autoBest ? Number(autoBest.pct || 0) : 0) + manualPct);

    document.getElementById('bk-discount').value = totalDiscPct;
    document.getElementById('bk-currency').value = 'ARS';
    document.getElementById('bk-fx-rate').value = fx;
    document.getElementById('bk-rate').value = Math.round(usdNight * fx);

    const cleanArs = Number(document.getElementById('bk-cleaning')?.value || 0);
    const subtotalUsd = usdNight * nights;
    const netUsd = subtotalUsd * (1 - totalDiscPct / 100);
    const totalArs = Math.round(netUsd * fx + cleanArs);

    if (usdNight > 0 && nights > 0) {
      document.getElementById('bk-total').value = totalArs;
      if (!state.editingBookingId) {
        document.getElementById('bk-deposit').value = Math.round(totalArs * 0.3);
      }
      const sumEl = document.getElementById('bk-usd-summary');
      if (sumEl) {
        const chLbl = v5.bookingChannel === 'booking' ? 'Booking' : 'Por fuera';
        sumEl.textContent = `${chLbl} · ${totalGuests} pers · ${nights} n. × US$${usdNight}${totalDiscPct ? ` (-${totalDiscPct}%)` : ''} = US$${Math.round(netUsd)} → ${formatMoney(totalArs)} ARS`;
      }
    }
  }

  const origOpenBooking = window.openBookingModal;
  window.openBookingModal = function (id, defaultCheckIn, initialTab, defaultCheckOut) {
    origOpenBooking.apply(this, arguments);
    injectBookingUsdCalculator();
    const b = id ? state.bookings.find(x => x.id === id) : null;
    const fx = Number(b?.exchange_rate || state.pricing.usd_rate || 1200);
    const fxInp = document.getElementById('bk-usd-fx');
    const usdInp = document.getElementById('bk-usd-night');
    if (fxInp) fxInp.value = fx;

    const initialCh = b?.channel === 'Booking' ? 'booking' : 'direct';
    setBookingChannel(initialCh, !b);
    if (b && usdInp && Number(b.nightly_rate) > 0) {
      usdInp.value = b.currency === 'USD' ? Number(b.nightly_rate) : Math.round(Number(b.nightly_rate) / fx);
      recalcFromUsd(false);
    }

    const saveBkBtn = document.querySelector('#booking-modal button[onclick="saveBooking()"]');
    if (saveBkBtn && !saveBkBtn.textContent.includes('💾')) {
      saveBkBtn.textContent = '💾 Guardar Reserva';
    }
    enhanceAllSelects();
  };

  const origSaveBooking = window.saveBooking;
  window.saveBooking = async function () {
    const existing = state.editingBookingId ? state.bookings.find(x => x.id === state.editingBookingId) : null;
    if (existing) existing.channel = v5.bookingChannel === 'booking' ? 'Booking' : 'Por fuera';
    await origSaveBooking.apply(this, arguments);
  };

  window.recalcBookingPricing = function (datesChanged) {
    recalcFromUsd(datesChanged && !state.editingBookingId);
  };

  /* ==================== 4. WHATSAPP RÁPIDOS ==================== */
  function ensureWaCategoriesLoaded() {
    state.messageTemplates.forEach(t => {
      if (!t.categoryId) {
        if (/seña|confirm/i.test(t.name)) t.categoryId = 'wcat_conf';
        else if (/bienvenida|24/i.test(t.name)) t.categoryId = 'wcat_pre';
        else if (/salida|check-out|reseña/i.test(t.name)) t.categoryId = 'wcat_out';
        else t.categoryId = v5.waCategories[0]?.id || 'wcat_conf';
      }
    });
  }

  async function saveWaConfig() {
    await Promise.all([
      saveAppSetting('message_categories', { list: v5.waCategories }),
      saveAppSetting('message_templates', { list: state.messageTemplates })
    ]);
  }

  window.openQuickMessageModal = function () {
    ensureWaCategoriesLoaded();
    const modal = document.getElementById('quick-msg-modal');
    const box = modal.querySelector('.animate-sheet');
    box.innerHTML = `
      <div class="px-4 pt-3.5 pb-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0 space-y-2.5">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-base">WhatsApp Rápido</h3>
          <button type="button" onclick="closeModal('quick-msg-modal')" class="p-1.5 rounded-lg text-slate-400">✕</button>
        </div>
        <div class="grid grid-cols-2 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 gap-0.5">
          <button type="button" id="qmtab-send" class="py-1.5 rounded-lg text-xs font-extrabold">Enviar</button>
          <button type="button" id="qmtab-edit" class="py-1.5 rounded-lg text-xs font-extrabold">Editar mensajes y tipos</button>
        </div>
      </div>
      <div id="qm-body" class="flex-1 overflow-y-auto p-4 space-y-3"></div>
    `;
    document.getElementById('qmtab-send').onclick = () => { v5.qmTab = 'send'; renderQuickMsgBody(); };
    document.getElementById('qmtab-edit').onclick = () => { v5.qmTab = 'edit'; renderQuickMsgBody(); };
    v5.qmTab = 'send';
    renderQuickMsgBody();
    modal.classList.remove('hidden');
  };

  function renderQuickMsgBody() {
    const body = document.getElementById('qm-body');
    const bSend = document.getElementById('qmtab-send');
    const bEdit = document.getElementById('qmtab-edit');
    const act = 'py-1.5 rounded-lg text-xs font-extrabold bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm';
    const idl = 'py-1.5 rounded-lg text-xs font-bold text-slate-500';
    bSend.className = v5.qmTab === 'send' ? act : idl;
    bEdit.className = v5.qmTab === 'edit' ? act : idl;

    if (v5.qmTab === 'send') {
      const upcoming = state.bookings.filter(b => isBookingRental(b)).sort((a, b) => a.check_in.localeCompare(b.check_in));
      const filteredTpls = v5.qmCatFilter === 'all'
        ? state.messageTemplates
        : state.messageTemplates.filter(t => t.categoryId === v5.qmCatFilter);

      body.innerHTML = `
        <button type="button" onclick="closeModal('quick-msg-modal'); copyFreeDatesWhatsApp();" class="w-full p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-left flex items-center justify-between">
          <div>
            <span class="text-xs font-extrabold text-emerald-500 block">Copiar fechas libres del mes</span>
            <span class="text-[10px] text-slate-400">Listo para responder consultas</span>
          </div>
          <span class="text-xs font-extrabold text-emerald-500">Copiar</span>
        </button>

        <div>
          <label class="text-[10px] font-bold uppercase text-slate-400 block mb-1">Reserva</label>
          <select id="qm-booking" class="w-full">
            ${upcoming.length
              ? upcoming.map(b => `<option value="${b.id}">${esc(b.guest_name)} (${formatShortDate(b.check_in)})</option>`).join('')
              : `<option value="">Sin reservas cargadas</option>`}
          </select>
        </div>

        <div class="space-y-1.5">
          <span class="text-[10px] font-bold uppercase text-slate-400 block">Tipo de mensaje</span>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-qcat="all" class="chip-pill ${v5.qmCatFilter === 'all' ? 'active' : 'text-slate-500'}">Todos</button>
            ${v5.waCategories.map(c => `<button type="button" data-qcat="${esc(c.id)}" class="chip-pill ${v5.qmCatFilter === c.id ? 'active' : 'text-slate-500'}">${esc(c.emoji)} ${esc(c.name)}</button>`).join('')}
          </div>
        </div>

        <div>
          <label class="text-[10px] font-bold uppercase text-slate-400 block mb-1">Mensaje</label>
          <select id="qm-template" class="w-full">
            ${filteredTpls.length
              ? filteredTpls.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')
              : `<option value="">Sin mensajes en esta categoría</option>`}
          </select>
        </div>

        <div>
          <label class="text-[10px] font-bold uppercase text-slate-400 block mb-1">Vista previa (editable antes de enviar)</label>
          <textarea id="qm-preview-edit" rows="6" class="w-full p-3 rounded-xl text-xs leading-relaxed border border-emerald-500/25 bg-emerald-500/5"></textarea>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="qm-copy-btn" class="py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold">Copiar</button>
          <button type="button" id="qm-send-btn" class="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Enviar WhatsApp</button>
        </div>
      `;

      body.querySelectorAll('[data-qcat]').forEach(btn => {
        btn.onclick = () => { v5.qmCatFilter = btn.getAttribute('data-qcat'); renderQuickMsgBody(); };
      });
      const refreshPreview = () => {
        const b = state.bookings.find(x => x.id === document.getElementById('qm-booking').value) || { guest_name: 'Huésped', check_in: toLocalISO(new Date()), check_out: addDaysISO(toLocalISO(new Date()), 2) };
        const tpl = state.messageTemplates.find(t => t.id === document.getElementById('qm-template').value);
        const att = state.infoFiles.filter(f => f.include_in_welcome).map(f => f.id);
        document.getElementById('qm-preview-edit').value = tpl ? buildBookingMessage(tpl.text, b, att) : '';
      };
      document.getElementById('qm-booking').onchange = refreshPreview;
      document.getElementById('qm-template').onchange = refreshPreview;
      document.getElementById('qm-copy-btn').onclick = () => {
        navigator.clipboard.writeText(document.getElementById('qm-preview-edit').value).then(() => showToast('Mensaje copiado ✓', 'success'));
      };
      document.getElementById('qm-send-btn').onclick = () => {
        const b = state.bookings.find(x => x.id === document.getElementById('qm-booking').value);
        const phone = String(b?.phone || '').replace(/\D/g, '');
        const text = document.getElementById('qm-preview-edit').value;
        window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
      };
      refreshPreview();
      enhanceAllSelects();
    } else {
      if (!v5.qmEditingTplId || !state.messageTemplates.some(t => t.id === v5.qmEditingTplId)) {
        v5.qmEditingTplId = state.messageTemplates[0]?.id || null;
      }
      const curTpl = state.messageTemplates.find(t => t.id === v5.qmEditingTplId);
      const vars = ['{huesped}', '{checkin}', '{checkout}', '{personas}', '{noches}', '{total}', '{seña}', '{saldo}', '{garantia}'];

      body.innerHTML = `
        <div class="p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-900/70 space-y-2.5">
          <h4 class="text-xs font-extrabold">Tipos / Categorías de mensajes</h4>
          <div class="space-y-1.5">
            ${v5.waCategories.map((c, idx) => `
              <div class="flex items-center gap-1.5">
                <input type="text" maxlength="2" value="${esc(c.emoji)}" data-wce="${idx}" class="w-10 text-center py-1.5 rounded-lg text-xs border" />
                <input type="text" value="${esc(c.name)}" data-wcn="${idx}" class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-bold border" />
                <button type="button" data-wcd="${idx}" class="p-1.5 text-rose-500 text-xs font-bold">✕</button>
              </div>`).join('')}
          </div>
          <div class="flex gap-1.5 pt-1">
            <input id="new-wcat-emoji" type="text" value="💬" maxlength="2" class="w-10 text-center py-1.5 rounded-lg text-xs border" />
            <input id="new-wcat-name" type="text" placeholder="Nueva categoría (ej. Pagos)" class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-bold border" />
            <button type="button" id="add-wcat-btn" class="px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-extrabold">+ Tipo</button>
          </div>
        </div>

        <div class="p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-900/70 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-xs font-extrabold">Editar Mensajes</h4>
            <button type="button" id="qm-new-tpl-btn" class="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-[11px] font-extrabold">+ Nuevo mensaje</button>
          </div>
          <select id="qm-edit-tpl-select" class="w-full">
            ${state.messageTemplates.map(t => `<option value="${esc(t.id)}" ${t.id === v5.qmEditingTplId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
          </select>
          ${curTpl ? `
            <div class="grid grid-cols-2 gap-2">
              <input id="qm-edit-name" type="text" value="${esc(curTpl.name)}" placeholder="Nombre" class="px-2.5 py-2 rounded-xl text-xs font-bold border" />
              <select id="qm-edit-cat" class="w-full">
                ${v5.waCategories.map(c => `<option value="${esc(c.id)}" ${curTpl.categoryId === c.id ? 'selected' : ''}>${esc(c.emoji)} ${esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="flex flex-wrap gap-1">
              ${vars.map(v => `<button type="button" data-insvar="${v}" class="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-500 text-[10px] font-bold">${v}</button>`).join('')}
            </div>
            <textarea id="qm-edit-text" rows="5" class="w-full p-2.5 rounded-xl text-xs leading-relaxed border">${esc(curTpl.text)}</textarea>
            <div class="flex gap-2">
              <button type="button" id="qm-del-tpl-btn" class="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold">Borrar</button>
              <button type="button" id="qm-save-tpl-btn" class="flex-1 py-2 rounded-xl bg-emerald-500 text-white text-xs font-extrabold">💾 Guardar cambios</button>
            </div>
          ` : ''}
        </div>
      `;

      body.querySelectorAll('[data-wce]').forEach(inp => {
        inp.onchange = async () => { v5.waCategories[inp.dataset.wce].emoji = inp.value.trim() || '💬'; await saveWaConfig(); showToast('💾 Categoría guardada ✓', 'success'); };
      });
      body.querySelectorAll('[data-wcn]').forEach(inp => {
        inp.onchange = async () => { if (!inp.value.trim()) return; v5.waCategories[inp.dataset.wcn].name = inp.value.trim(); await saveWaConfig(); renderQuickMsgBody(); };
      });
      body.querySelectorAll('[data-wcd]').forEach(btn => {
        btn.onclick = async () => {
          if (v5.waCategories.length <= 1) return showToast('Dejá al menos 1 categoría', 'warn');
          const removed = v5.waCategories.splice(Number(btn.dataset.wcd), 1)[0];
          const fb = v5.waCategories[0].id;
          state.messageTemplates.forEach(t => { if (t.categoryId === removed.id) t.categoryId = fb; });
          await saveWaConfig();
          renderQuickMsgBody();
        };
      });
      document.getElementById('add-wcat-btn').onclick = async () => {
        const name = document.getElementById('new-wcat-name').value.trim();
        const emoji = document.getElementById('new-wcat-emoji').value.trim() || '💬';
        if (!name) return;
        v5.waCategories.push({ id: 'wcat_' + Date.now(), name, emoji });
        await saveWaConfig();
        renderQuickMsgBody();
      };
      document.getElementById('qm-edit-tpl-select').onchange = e => { v5.qmEditingTplId = e.target.value; renderQuickMsgBody(); };
      document.getElementById('qm-new-tpl-btn').onclick = async () => {
        const id = 'tpl_' + Date.now();
        state.messageTemplates.push({ id, name: 'Nuevo mensaje', categoryId: v5.waCategories[0].id, text: '¡Hola {huesped}! ' });
        v5.qmEditingTplId = id;
        await saveWaConfig();
        renderQuickMsgBody();
      };
      body.querySelectorAll('[data-insvar]').forEach(btn => {
        btn.onclick = () => {
          const ta = document.getElementById('qm-edit-text');
          if (!ta) return;
          const pos = ta.selectionStart || ta.value.length;
          ta.value = ta.value.slice(0, pos) + btn.dataset.insvar + ta.value.slice(pos);
          ta.focus();
        };
      });
      const saveBtn = document.getElementById('qm-save-tpl-btn');
      if (saveBtn) saveBtn.onclick = async () => {
        curTpl.name = document.getElementById('qm-edit-name').value.trim() || curTpl.name;
        curTpl.categoryId = document.getElementById('qm-edit-cat').value;
        curTpl.text = document.getElementById('qm-edit-text').value;
        await saveWaConfig();
        flashSavedButton(saveBtn, '💾 Guardar cambios');
        showToast('💾 Mensaje guardado ✓', 'success');
      };
      const delBtn = document.getElementById('qm-del-tpl-btn');
      if (delBtn) delBtn.onclick = async () => {
        if (state.messageTemplates.length <= 1) return showToast('Dejá al menos 1 mensaje', 'warn');
        state.messageTemplates = state.messageTemplates.filter(t => t.id !== curTpl.id);
        v5.qmEditingTplId = state.messageTemplates[0].id;
        await saveWaConfig();
        renderQuickMsgBody();
      };
      enhanceAllSelects();
    }
  }

  /* ==================== 5. INFO ÚTIL & ARCHIVOS (MÚLTIPLES TELÉFONOS + SIN LÍMITES) ==================== */
  window.openInfoModal = function () {
    const modal = document.getElementById('info-modal');
    const box = modal.querySelector('.animate-sheet');
    v5.infoFormOpen = false;
    v5.infoEditingId = null;

    box.innerHTML = `
      <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div class="min-w-0">
          <h3 class="font-extrabold text-base truncate">Info Útil &amp; Archivos</h3>
          <p class="text-[11px] text-slate-400 truncate">Wi-Fi, técnicos, accesos, links y PDFs</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" id="info-toggle-form-btn" class="px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-extrabold">+ Nuevo</button>
          <button type="button" onclick="closeModal('info-modal')" class="p-1.5 rounded-lg text-slate-400">✕</button>
        </div>
      </div>
      <div id="info-modal-scroll" class="flex-1 overflow-y-auto p-4 space-y-3">
        <div id="info-editor-drawer" class="hidden p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-900/80 border border-sky-500/25 space-y-2.5"></div>
        <input id="info-search-input" type="text" placeholder="🔍 Buscar Wi-Fi, plomero, reglamento, PDF..." class="w-full px-3 py-2 rounded-xl text-xs font-semibold border" />
        <div id="info-cat-pills" class="flex flex-wrap gap-1.5"></div>
        <div id="info-files-list" class="space-y-2.5"></div>
      </div>
    `;

    document.getElementById('info-toggle-form-btn').onclick = () => {
      v5.infoEditingId = null;
      v5.techPhonesDraft = [''];
      v5.infoFormOpen = !v5.infoFormOpen;
      renderInfoEditorDrawer();
      if (v5.infoFormOpen) document.getElementById('info-modal-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
    };
    document.getElementById('info-search-input').oninput = e => {
      v5.infoSearch = e.target.value.trim().toLowerCase();
      renderEnhancedInfoList();
    };

    renderInfoPills();
    renderEnhancedInfoList();
    modal.classList.remove('hidden');
  };

  function renderInfoPills() {
    const el = document.getElementById('info-cat-pills');
    if (!el) return;
    el.innerHTML = INFO_CATEGORIES.map(c => `
      <button type="button" data-icat="${c.id}" class="chip-pill ${v5.infoCatFilter === c.id ? 'active' : 'text-slate-500'}">${c.icon} ${c.label}</button>
    `).join('');
    el.querySelectorAll('[data-icat]').forEach(btn => {
      btn.onclick = () => { v5.infoCatFilter = btn.dataset.icat; renderInfoPills(); renderEnhancedInfoList(); };
    });
  }

  function renderInfoEditorDrawer() {
    const drawer = document.getElementById('info-editor-drawer');
    if (!drawer) return;
    drawer.classList.toggle('hidden', !v5.infoFormOpen);
    if (!v5.infoFormOpen) return;

    const item = v5.infoEditingId ? state.infoFiles.find(x => x.id === v5.infoEditingId) : null;
    const meta = (state.extFields.info_files && item && state.extFields.info_files[item.id]) || {};
    const st = item ? (item.item_type === 'file' ? 'file' : (meta.subtype || 'nota')) : v5.infoSubtype;
    v5.infoSubtype = st;

    if (st === 'tecnico' && (!v5.techPhonesDraft || !v5.techPhonesDraft.length)) {
      v5.techPhonesDraft = Array.isArray(meta.contact_phones) && meta.contact_phones.length
        ? [...meta.contact_phones]
        : [meta.contact_phone || ''];
    }

    drawer.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="text-xs font-extrabold text-sky-500">${item ? 'Editar ficha' : 'Nueva ficha / archivo'}</span>
        <button type="button" id="info-cancel-edit" class="text-[11px] font-bold text-slate-400">Cerrar</button>
      </div>
      <div class="grid grid-cols-4 gap-1">
        <button type="button" data-ist="nota" class="py-1.5 rounded-lg text-[10px] font-extrabold ${st === 'nota' ? 'bg-sky-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-500'}">📝 Nota</button>
        <button type="button" data-ist="wifi" class="py-1.5 rounded-lg text-[10px] font-extrabold ${st === 'wifi' ? 'bg-sky-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-500'}">📶 Wi-Fi</button>
        <button type="button" data-ist="tecnico" class="py-1.5 rounded-lg text-[10px] font-extrabold ${st === 'tecnico' ? 'bg-sky-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-500'}">🔧 Técnico</button>
        <button type="button" data-ist="file" class="py-1.5 rounded-lg text-[10px] font-extrabold ${st === 'file' ? 'bg-sky-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-500'}">📎 Archivo</button>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <input id="inf3-title" type="text" value="${esc(item?.title || '')}" placeholder="${st === 'wifi' ? 'Ej. Wi-Fi Principal' : st === 'tecnico' ? 'Ej. Plomero Carlos' : 'Título'}" class="col-span-2 px-3 py-2 rounded-xl text-xs font-bold border" />
        <select id="inf3-tag" class="w-full">
          ${['Casa', 'Wi-Fi', 'Técnico', 'Huéspedes', 'Reglamento'].map(t => `<option value="${t}" ${(item?.tag || (st === 'wifi' ? 'Wi-Fi' : st === 'tecnico' ? 'Técnico' : 'Casa')) === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      ${st === 'wifi' ? `
        <div class="grid grid-cols-2 gap-2">
          <input id="inf3-wifi-net" type="text" value="${esc(meta.wifi_network || '')}" placeholder="Nombre red Wi-Fi" class="px-3 py-2 rounded-xl text-xs font-bold border" />
          <input id="inf3-wifi-pass" type="text" value="${esc(meta.wifi_pass || '')}" placeholder="Clave / Contraseña" class="px-3 py-2 rounded-xl text-xs font-bold border" />
        </div>
      ` : st === 'tecnico' ? `
        <input id="inf3-role" type="text" value="${esc(meta.contact_role || '')}" placeholder="Rubro (Electricista, Piletero, Gasista...)" class="w-full px-3 py-2 rounded-xl text-xs border" />
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-slate-400">Teléfonos / WhatsApp</span>
            <button type="button" id="inf3-add-phone" class="text-[10px] font-extrabold text-sky-500">+ Agregar teléfono</button>
          </div>
          ${v5.techPhonesDraft.map((ph, idx) => `
            <div class="flex items-center gap-1.5">
              <input type="tel" data-tph="${idx}" value="${esc(ph)}" placeholder="Ej. 351..." class="flex-1 min-w-0 px-3 py-1.5 rounded-xl text-xs font-bold border" />
              ${v5.techPhonesDraft.length > 1 ? `<button type="button" data-tphd="${idx}" class="px-2 py-1.5 rounded-lg bg-rose-500/12 text-rose-500 text-xs font-bold">✕</button>` : ''}
            </div>`).join('')}
        </div>
        <textarea id="inf3-content" rows="2" placeholder="Horarios, notas o dirección..." class="w-full px-3 py-2 rounded-xl text-xs border">${esc(meta.contact_notes ?? item?.content ?? '')}</textarea>
      ` : st === 'file' ? `
        <input id="inf3-file" type="file" accept=".pdf,image/*,.doc,.docx" class="w-full text-xs text-slate-400" />
        ${item?.file_name ? `<p class="text-[10px] text-sky-500">Actual: ${esc(item.file_name)}</p>` : ''}
      ` : `
        <textarea id="inf3-content" rows="3" placeholder="Detalle, instrucciones o link https://..." class="w-full px-3 py-2 rounded-xl text-xs border">${esc(item?.content || '')}</textarea>
      `}
      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div class="flex items-center gap-3 text-[11px] font-semibold">
          <label class="flex items-center gap-1.5 cursor-pointer"><input id="inf3-pin" type="checkbox" ${meta.pinned ? 'checked' : ''} class="w-3.5 h-3.5 accent-amber-500" /><span>⭐ Fijar</span></label>
          <label class="flex items-center gap-1.5 cursor-pointer"><input id="inf3-welcome" type="checkbox" ${item?.include_in_welcome ? 'checked' : ''} class="w-3.5 h-3.5 accent-sky-500" /><span>En WhatsApp</span></label>
        </div>
        <button type="button" id="inf3-save-btn" class="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-extrabold">💾 Guardar</button>
      </div>
    `;

    drawer.querySelectorAll('[data-ist]').forEach(btn => {
      btn.onclick = () => {
        v5.infoSubtype = btn.dataset.ist;
        if (v5.infoSubtype === 'tecnico' && !v5.techPhonesDraft.length) v5.techPhonesDraft = [''];
        renderInfoEditorDrawer();
      };
    });
    drawer.querySelectorAll('[data-tph]').forEach(inp => {
      inp.oninput = () => { v5.techPhonesDraft[inp.dataset.tph] = inp.value; };
    });
    drawer.querySelectorAll('[data-tphd]').forEach(btn => {
      btn.onclick = () => { v5.techPhonesDraft.splice(Number(btn.dataset.tphd), 1); renderInfoEditorDrawer(); };
    });
    const addPh = document.getElementById('inf3-add-phone');
    if (addPh) addPh.onclick = () => { v5.techPhonesDraft.push(''); renderInfoEditorDrawer(); };

    document.getElementById('info-cancel-edit').onclick = () => { v5.infoFormOpen = false; v5.infoEditingId = null; renderInfoEditorDrawer(); };
    document.getElementById('inf3-save-btn').onclick = saveEnhancedInfoItem;
    enhanceAllSelects();
  }

  async function saveEnhancedInfoItem() {
    const title = document.getElementById('inf3-title').value.trim();
    const tag = document.getElementById('inf3-tag').value;
    const pinned = document.getElementById('inf3-pin').checked;
    const inWelcome = document.getElementById('inf3-welcome').checked;
    if (!title) return showToast('Escribí un título', 'error');

    const existing = v5.infoEditingId ? state.infoFiles.find(x => x.id === v5.infoEditingId) : null;
    const id = existing ? existing.id : ('inf_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
    let content = '', fileData = existing?.file_data || '', fileName = existing?.file_name || '';
    const extraMeta = { subtype: v5.infoSubtype, pinned };

    if (v5.infoSubtype === 'wifi') {
      const net = document.getElementById('inf3-wifi-net').value.trim();
      const pass = document.getElementById('inf3-wifi-pass').value.trim();
      extraMeta.wifi_network = net;
      extraMeta.wifi_pass = pass;
      content = `Red: ${net || '-'} | Clave: ${pass || '-'}`;
    } else if (v5.infoSubtype === 'tecnico') {
      const phones = v5.techPhonesDraft.map(p => p.trim()).filter(Boolean);
      const role = document.getElementById('inf3-role').value.trim();
      const notes = document.getElementById('inf3-content').value.trim();
      extraMeta.contact_phones = phones;
      extraMeta.contact_phone = phones[0] || '';
      extraMeta.contact_role = role;
      extraMeta.contact_notes = notes;
      content = [role, phones.join(' / '), notes].filter(Boolean).join(' · ') || title;
    } else if (v5.infoSubtype === 'file') {
      const file = document.getElementById('inf3-file')?.files?.[0];
      if (!file && !existing) return showToast('Elegí un PDF o imagen', 'error');
      if (file) {
        fileName = file.name;
        if (file.type.startsWith('image/')) fileData = await compressImage(file, 900, 0.78);
        else {
          if (file.size > 4 * 1024 * 1024) return showToast('Máximo 4 MB por PDF', 'error');
          fileData = await new Promise(res => { const r = new FileReader(); r.onload = e => res(e.target.result); r.readAsDataURL(file); });
        }
      }
    } else {
      content = document.getElementById('inf3-content').value.trim();
      if (!content) return showToast('Completá el contenido', 'error');
    }

    const payload = {
      id, title, item_type: v5.infoSubtype === 'file' ? 'file' : 'info',
      content, file_data: fileData, file_name: fileName,
      include_in_welcome: inWelcome, tag
    };
    const { error } = await safeUpsert('info_files', payload, ['tag']);
    if (error) return showToast('Error al guardar: ' + error.message, 'error');

    if (!state.extFields.info_files) state.extFields.info_files = {};
    state.extFields.info_files[id] = { ...(state.extFields.info_files[id] || {}), ...extraMeta };
    await saveAppSetting('v2_ext_fields', state.extFields);

    if (existing) Object.assign(existing, payload);
    else state.infoFiles.unshift(payload);

    v5.infoFormOpen = false;
    v5.infoEditingId = null;
    v5.techPhonesDraft = [''];
    renderInfoEditorDrawer();
    renderEnhancedInfoList();
    renderInfoBadge();
    showToast('💾 Guardado ✓', 'success');
  }

  function renderEnhancedInfoList() {
    const el = document.getElementById('info-files-list');
    if (!el) return;
    const extMap = state.extFields.info_files || {};

    let list = [...state.infoFiles].filter(f => {
      const m = extMap[f.id] || {};
      if (v5.infoCatFilter === 'pinned' && !m.pinned) return false;
      if (v5.infoCatFilter === 'Archivos' && f.item_type !== 'file') return false;
      if (!['all', 'pinned', 'Archivos'].includes(v5.infoCatFilter) && f.tag !== v5.infoCatFilter) return false;
      if (v5.infoSearch) {
        const hay = `${f.title} ${f.content} ${f.tag} ${f.file_name}`.toLowerCase();
        if (!hay.includes(v5.infoSearch)) return false;
      }
      return true;
    });

    list.sort((a, b) => Number(!!extMap[b.id]?.pinned) - Number(!!extMap[a.id]?.pinned));

    if (!list.length) {
      el.innerHTML = `<p class="text-center text-xs text-slate-400 py-6">Sin resultados. Tocá <strong>+ Nuevo</strong> para agregar.</p>`;
      return;
    }

    el.innerHTML = list.map(f => {
      const m = extMap[f.id] || {};
      const phones = Array.isArray(m.contact_phones) && m.contact_phones.length
        ? m.contact_phones
        : (m.contact_phone ? [m.contact_phone] : ((f.content || '').match(/\+?\d[\d\s\-]{6,}/g) || []));
      const isImg = f.item_type === 'file' && String(f.file_data || '').startsWith('data:image/');
      const shareText = f.item_type === 'info' ? `*${f.title}*\n${f.content}` : `*${f.title}* (${f.file_name})`;

      return `
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border ${m.pinned ? 'border-amber-500/40' : 'border-slate-200/70 dark:border-slate-800'} space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-extrabold truncate">${m.pinned ? '⭐ ' : ''}${f.item_type === 'file' ? '📎' : m.subtype === 'wifi' ? '📶' : m.subtype === 'tecnico' ? '🔧' : '📝'} ${esc(f.title)}</span>
                ${f.tag ? `<span class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[9px] font-bold">${esc(f.tag)}</span>` : ''}
                ${f.include_in_welcome ? `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[9px] font-bold">WA</span>` : ''}
              </div>
              ${f.item_type === 'info'
                ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 break-words whitespace-pre-wrap">${esc(f.content)}</p>`
                : `<p class="text-[11px] text-sky-500 font-semibold mt-1 truncate">${esc(f.file_name)}</p>`}
              ${isImg ? `<img src="${esc(f.file_data)}" onclick="openLightbox('${esc(f.file_data)}')" class="mt-2 h-24 rounded-xl object-cover cursor-pointer" />` : ''}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-pin="${f.id}" title="Fijar" class="p-1 text-xs ${m.pinned ? 'text-amber-500' : 'text-slate-400'}">★</button>
              <button type="button" data-edit="${f.id}" title="Editar" class="p-1 text-xs text-slate-400 hover:text-sky-500">✎</button>
              <button type="button" onclick="deleteInfoItem('${f.id}')" title="Borrar" class="p-1 text-xs text-slate-400 hover:text-rose-500">✕</button>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${m.wifi_pass ? `<button type="button" data-copy="${esc(m.wifi_pass)}" class="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-500 text-[10px] font-extrabold">Copiar clave</button>` : ''}
            ${f.item_type === 'info' ? `<button type="button" data-copy="${esc(f.content)}" class="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[10px] font-bold border border-slate-200 dark:border-slate-700">Copiar</button>` : ''}
            ${phones.map((ph, i) => {
              const clean = ph.replace(/[^\d+]/g, '');
              return `<a href="tel:${esc(clean)}" class="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-500 text-[10px] font-bold">📞 ${phones.length > 1 ? `Tel ${i + 1}` : 'Llamar'}</a>
                      <a href="https://wa.me/${esc(clean.replace(/\D/g, ''))}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">WA ${phones.length > 1 ? i + 1 : ''}</a>`;
            }).join('')}
            <a href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-500 text-[10px] font-bold">Compartir WA</a>
            ${f.item_type === 'file' ? `<a href="${esc(f.file_data)}" download="${esc(f.file_name || 'archivo')}" class="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-500 text-[10px] font-bold">Descargar</a>` : ''}
          </div>
        </div>`;
    }).join('');

    el.querySelectorAll('[data-copy]').forEach(btn => {
      btn.onclick = () => navigator.clipboard.writeText(btn.dataset.copy).then(() => showToast('Copiado ✓', 'success'));
    });
    el.querySelectorAll('[data-pin]').forEach(btn => {
      btn.onclick = async () => {
        const fid = btn.dataset.pin;
        if (!state.extFields.info_files) state.extFields.info_files = {};
        const cur = state.extFields.info_files[fid] || {};
        cur.pinned = !cur.pinned;
        state.extFields.info_files[fid] = cur;
        await saveAppSetting('v2_ext_fields', state.extFields);
        renderEnhancedInfoList();
      };
    });
    el.querySelectorAll('[data-edit]').forEach(btn => {
      btn.onclick = () => {
        const fid = btn.dataset.edit;
        const m = (state.extFields.info_files && state.extFields.info_files[fid]) || {};
        v5.infoEditingId = fid;
        v5.techPhonesDraft = Array.isArray(m.contact_phones) && m.contact_phones.length ? [...m.contact_phones] : [m.contact_phone || ''];
        v5.infoFormOpen = true;
        renderInfoEditorDrawer();
        document.getElementById('info-modal-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
  }

  /* ==================== ARRANQUE SEGURO ==================== */
  async function bootEnhancements() {
    ensureSmartSelectSheet();
    declutterRoutinesView();
    injectRatesShortcutButton();
    enhanceAllSelects();
    globalObserver.observe(document.body, { childList: true, subtree: true });

    try {
      const { data } = await sb.from('app_settings').select('*').in('id', ['message_categories', 'pricing_config']);
      if (Array.isArray(data)) {
        const mc = data.find(r => r.id === 'message_categories')?.value;
        if (Array.isArray(mc?.list) && mc.list.length) v5.waCategories = mc.list;

        const pc = data.find(r => r.id === 'pricing_config')?.value;
        if (Array.isArray(pc?.person_tiers) && pc.person_tiers.length) v5.personTiers = pc.person_tiers;
        if (pc?.direct_adj && typeof pc.direct_adj === 'object') v5.directAdj = { ...DEFAULT_DIRECT_ADJ, ...pc.direct_adj };
        if (Array.isArray(pc?.discounts) && pc.discounts.length) v5.discounts = pc.discounts;
      }
      ensureWaCategoriesLoaded();
    } catch (e) {
      console.warn('v5 load warn:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(bootEnhancements, 250));
  } else {
    setTimeout(bootEnhancements, 250);
  }
})();
