/* ==================== POTRERO ENHANCEMENTS V3 ==================== */
(function () {
  'use strict';

  const DEFAULT_WA_CATEGORIES = [
    { id: 'wcat_conf', name: 'Confirmación', emoji: '✅' },
    { id: 'wcat_pre', name: 'Pre-ingreso', emoji: '🔑' },
    { id: 'wcat_stay', name: 'Estadía', emoji: '🏡' },
    { id: 'wcat_out', name: 'Check-out', emoji: '👋' },
    { id: 'wcat_cons', name: 'Consultas', emoji: '💬' }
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

  const v3 = {
    waCategories: DEFAULT_WA_CATEGORIES.map(c => ({ ...c })),
    qmTab: 'send',
    qmCatFilter: 'all',
    qmEditingTplId: null,
    pricingMode: 'per_person', // 'per_person' | 'per_night'
    childRatePct: 100,
    infoSearch: '',
    infoCatFilter: 'all',
    infoEditingId: null,
    infoFormOpen: false,
    infoSubtype: 'nota' // 'nota' | 'wifi' | 'tecnico' | 'file'
  };

  /* ==================== 1. DESPLEGABLES MODERNOS (SMART SELECT) ==================== */
  let activeSelectEl = null;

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

   let isEnhancing = false;
  let enhanceTimer = null;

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
    enhanceTimer = setTimeout(enhanceAllSelects, 80);
  });

  /* ==================== 2. JERARQUÍA VISUAL: RUTINAS COLAPSABLES ==================== */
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

  /* ==================== 3. PRECIOS POR PERSONA + DESCUENTO 7+ NOCHES ==================== */
  function injectPerPersonPricingUI() {
    // A) En Modal de Reserva
    const nightsBadge = document.getElementById('bk-nights-badge');
    const calcBox = nightsBadge?.closest('.p-3.rounded-2xl');
    if (calcBox && !document.getElementById('bk-pricing-mode-bar')) {
      const modeBar = document.createElement('div');
      modeBar.id = 'bk-pricing-mode-bar';
      modeBar.className = 'space-y-2';
      modeBar.innerHTML = `
        <div class="grid grid-cols-2 p-0.5 rounded-xl bg-slate-200/70 dark:bg-slate-900 gap-0.5">
          <button type="button" id="bk-mode-person" class="py-1.5 rounded-lg text-[11px] font-extrabold transition">👤 Por persona</button>
          <button type="button" id="bk-mode-night" class="py-1.5 rounded-lg text-[11px] font-extrabold transition">🏠 Fijo / noche</button>
        </div>
        <div id="bk-pricing-formula" class="px-2.5 py-1.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-[11px] font-semibold text-sky-600 dark:text-sky-300 tabular-nums hidden"></div>
        <div id="bk-longstay-pill" class="hidden px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300"></div>
      `;
      calcBox.insertBefore(modeBar, calcBox.children[1]);

      document.getElementById('bk-mode-person').addEventListener('click', () => setBookingPricingMode('per_person'));
      document.getElementById('bk-mode-night').addEventListener('click', () => setBookingPricingMode('per_night'));

      // Recalcular automáticamente al cambiar adultos o niños
      ['bk-adults', 'bk-kids'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => window.recalcBookingPricing(false));
      });
    }

    // B) En Ajustes -> Tarifas
    const spane = document.getElementById('spane-pricing');
    if (spane && !document.getElementById('set-pricing-mode')) {
      const extra = document.createElement('div');
      extra.className = 'grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-sky-500/8 border border-sky-500/20';
      extra.innerHTML = `
        <div>
          <label class="text-[10px] font-bold text-sky-500 block mb-1">Modo de cobro default</label>
          <select id="set-pricing-mode" class="w-full px-2.5 py-2 rounded-xl text-xs font-bold">
            <option value="per_person">Por persona / noche</option>
            <option value="per_night">Tarifa fija / noche</option>
          </select>
        </div>
        <div>
          <label class="text-[10px] font-bold text-slate-400 block mb-1">Tarifa niños</label>
          <select id="set-child-pct" class="w-full px-2.5 py-2 rounded-xl text-xs font-bold">
            <option value="100">100% (Igual adulto)</option>
            <option value="50">50% (Media tarifa)</option>
            <option value="0">0% (No pagan)</option>
          </select>
        </div>
      `;
      spane.insertBefore(extra, spane.children[1]);
      enhanceAllSelects();
    }
  }

  function setBookingPricingMode(mode) {
    v3.pricingMode = mode;
    const bP = document.getElementById('bk-mode-person');
    const bN = document.getElementById('bk-mode-night');
    const activeCls = 'py-1.5 rounded-lg text-[11px] font-extrabold bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm';
    const idleCls = 'py-1.5 rounded-lg text-[11px] font-bold text-slate-500';
    if (bP) bP.className = mode === 'per_person' ? activeCls : idleCls;
    if (bN) bN.className = mode === 'per_night' ? activeCls : idleCls;

    const rateLabel = document.getElementById('bk-rate')?.previousElementSibling;
    if (rateLabel) {
      rateLabel.textContent = mode === 'per_person' ? 'Tarifa por persona / noche' : 'Tarifa fija por noche';
    }
    window.recalcBookingPricing(false);
  }

  function getBillablePeople() {
    const adults = Math.max(1, Number(document.getElementById('bk-adults')?.value || 1));
    const kids = Math.max(0, Number(document.getElementById('bk-kids')?.value || 0));
    const childPct = Number(state.pricing?.child_rate_pct ?? 100) / 100;
    return adults + kids * childPct;
  }

  // Sobrescribimos recalcBookingPricing para soportar Por Persona + Descuento 7+ noches automático
  const origOpenBookingModal = window.openBookingModal;
  window.openBookingModal = function (id, defaultCheckIn, initialTab, defaultCheckOut) {
    origOpenBookingModal.apply(this, arguments);
    injectPerPersonPricingUI();
    const b = id ? state.bookings.find(x => x.id === id) : null;
    const mode = b?.pricing_mode || state.pricing?.pricing_mode || 'per_person';
    setBookingPricingMode(mode);
    enhanceAllSelects();
  };

  window.recalcBookingPricing = function (datesChanged) {
    const nights = window.updateNightsBadge();
    const rate = Number(document.getElementById('bk-rate')?.value || 0);
    const minLongNights = Number(state.pricing?.long_stay_nights || 7);
    const longPct = Number(state.pricing?.long_stay_discount_pct || 10);
    const discInput = document.getElementById('bk-discount');
    const longPill = document.getElementById('bk-longstay-pill');
    const formulaEl = document.getElementById('bk-pricing-formula');

    // Auto-aplicar descuento a partir de 7 noches al cambiar fechas
    if (datesChanged && discInput) {
      if (nights >= minLongNights && longPct > 0) {
        if (Number(discInput.value || 0) === 0) discInput.value = longPct;
      } else if (Number(discInput.value || 0) === longPct) {
        discInput.value = 0;
      }
    }

    const disc = Math.min(100, Math.max(0, Number(discInput?.value || 0)));
    if (longPill) {
      if (nights >= minLongNights && disc > 0) {
        longPill.textContent = `✓ Descuento estadía larga (${nights} noches ≥ ${minLongNights}): -${disc}%`;
        longPill.classList.remove('hidden');
      } else if (nights >= minLongNights && longPct > 0) {
        longPill.textContent = `💡 Estadía de ${nights} noches: aplica ${longPct}% de descuento`;
        longPill.classList.remove('hidden');
      } else {
        longPill.classList.add('hidden');
      }
    }

    if (rate > 0 && nights > 0) {
      const people = getBillablePeople();
      const mult = v3.pricingMode === 'per_person' ? people : 1;
      const subtotal = rate * mult * nights;
      const clean = Number(document.getElementById('bk-cleaning')?.value || 0);
      const total = Math.round(subtotal * (1 - disc / 100) + clean);
      const cur = document.getElementById('bk-currency')?.value || 'ARS';

      document.getElementById('bk-total').value = total;
      if (!state.editingBookingId && !datesChanged) {
        document.getElementById('bk-deposit').value = Math.round(total * 0.3);
      }

      if (formulaEl) {
        const peopleTxt = v3.pricingMode === 'per_person' ? `${people} pers. × ` : '';
        const discTxt = disc > 0 ? ` − ${disc}%` : '';
        const cleanTxt = clean > 0 ? ` + ${formatMoney(clean, cur)} limp.` : '';
        formulaEl.textContent = `${peopleTxt}${nights} n. × ${formatMoney(rate, cur)}${discTxt}${cleanTxt} = ${formatMoney(total, cur)}`;
        formulaEl.classList.remove('hidden');
      }
    } else if (formulaEl) {
      formulaEl.classList.add('hidden');
    }
  };

  window.applySeasonRate = function (seasonKey) {
    const rate = Number(state.pricing[seasonKey] || 0);
    document.getElementById('bk-rate').value = rate;
    const nights = window.updateNightsBadge();
    const minN = Number(state.pricing.long_stay_nights || 7);
    if (nights >= minN && Number(document.getElementById('bk-discount').value || 0) === 0) {
      document.getElementById('bk-discount').value = Number(state.pricing.long_stay_discount_pct || 10);
    }
    window.recalcBookingPricing(false);
  };

  // Guardar pricing_mode y child_rate_pct en Ajustes
  const origOpenSettings = window.openSettingsModal;
  window.openSettingsModal = function (tab) {
    origOpenSettings.apply(this, arguments);
    injectPerPersonPricingUI();
    const pm = document.getElementById('set-pricing-mode');
    const cp = document.getElementById('set-child-pct');
    if (pm) pm.value = state.pricing.pricing_mode || 'per_person';
    if (cp) cp.value = String(state.pricing.child_rate_pct ?? 100);
    enhanceAllSelects();
  };

  const origSavePricing = window.savePricingSettings;
  window.savePricingSettings = async function () {
    await origSavePricing.apply(this, arguments);
    state.pricing.pricing_mode = document.getElementById('set-pricing-mode')?.value || 'per_person';
    state.pricing.child_rate_pct = Number(document.getElementById('set-child-pct')?.value ?? 100);
    await saveAppSetting('pricing_config', state.pricing);
  };

  /* ==================== 4. WHATSAPP RÁPIDOS: CATEGORÍAS Y MENSAJES EDITABLES ==================== */
  function ensureWaCategoriesLoaded() {
    state.messageTemplates.forEach(t => {
      if (!t.categoryId) {
        if (/seña|confirm/i.test(t.name)) t.categoryId = 'wcat_conf';
        else if (/bienvenida|24/i.test(t.name)) t.categoryId = 'wcat_pre';
        else if (/salida|check-out|reseña/i.test(t.name)) t.categoryId = 'wcat_out';
        else t.categoryId = v3.waCategories[0]?.id || 'wcat_conf';
      }
    });
  }

  async function saveWaConfig() {
    await Promise.all([
      saveAppSetting('message_categories', { list: v3.waCategories }),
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
    document.getElementById('qmtab-send').onclick = () => { v3.qmTab = 'send'; renderQuickMsgBody(); };
    document.getElementById('qmtab-edit').onclick = () => { v3.qmTab = 'edit'; renderQuickMsgBody(); };
    v3.qmTab = 'send';
    renderQuickMsgBody();
    modal.classList.remove('hidden');
  };

  function renderQuickMsgBody() {
    const body = document.getElementById('qm-body');
    const bSend = document.getElementById('qmtab-send');
    const bEdit = document.getElementById('qmtab-edit');
    const act = 'py-1.5 rounded-lg text-xs font-extrabold bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm';
    const idl = 'py-1.5 rounded-lg text-xs font-bold text-slate-500';
    bSend.className = v3.qmTab === 'send' ? act : idl;
    bEdit.className = v3.qmTab === 'edit' ? act : idl;

    if (v3.qmTab === 'send') {
      const upcoming = state.bookings.filter(b => isBookingRental(b)).sort((a, b) => a.check_in.localeCompare(b.check_in));
      const filteredTpls = v3.qmCatFilter === 'all'
        ? state.messageTemplates
        : state.messageTemplates.filter(t => t.categoryId === v3.qmCatFilter);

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
            <button type="button" data-qcat="all" class="chip-pill ${v3.qmCatFilter === 'all' ? 'active' : 'text-slate-500'}">Todos</button>
            ${v3.waCategories.map(c => `<button type="button" data-qcat="${esc(c.id)}" class="chip-pill ${v3.qmCatFilter === c.id ? 'active' : 'text-slate-500'}">${esc(c.emoji)} ${esc(c.name)}</button>`).join('')}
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
          <label class="text-[10px] font-bold uppercase text-slate-400 block mb-1">Vista previa (podés editar antes de enviar)</label>
          <textarea id="qm-preview-edit" rows="6" class="w-full p-3 rounded-xl text-xs leading-relaxed border border-emerald-500/25 bg-emerald-500/5"></textarea>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="qm-copy-btn" class="py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold">Copiar</button>
          <button type="button" id="qm-send-btn" class="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Enviar WhatsApp</button>
        </div>
      `;

      body.querySelectorAll('[data-qcat]').forEach(btn => {
        btn.onclick = () => { v3.qmCatFilter = btn.getAttribute('data-qcat'); renderQuickMsgBody(); };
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
      // PESTAÑA EDITAR CATEGORÍAS Y MENSAJES
      if (!v3.qmEditingTplId || !state.messageTemplates.some(t => t.id === v3.qmEditingTplId)) {
        v3.qmEditingTplId = state.messageTemplates[0]?.id || null;
      }
      const curTpl = state.messageTemplates.find(t => t.id === v3.qmEditingTplId);
      const vars = ['{huesped}', '{checkin}', '{checkout}', '{personas}', '{noches}', '{total}', '{seña}', '{saldo}', '{garantia}'];

      body.innerHTML = `
        <div class="p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-900/70 space-y-2.5">
          <h4 class="text-xs font-extrabold">Tipos / Categorías de mensajes</h4>
          <div class="space-y-1.5">
            ${v3.waCategories.map((c, idx) => `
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
            ${state.messageTemplates.map(t => `<option value="${esc(t.id)}" ${t.id === v3.qmEditingTplId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
          </select>
          ${curTpl ? `
            <div class="grid grid-cols-2 gap-2">
              <input id="qm-edit-name" type="text" value="${esc(curTpl.name)}" placeholder="Nombre" class="px-2.5 py-2 rounded-xl text-xs font-bold border" />
              <select id="qm-edit-cat" class="w-full">
                ${v3.waCategories.map(c => `<option value="${esc(c.id)}" ${curTpl.categoryId === c.id ? 'selected' : ''}>${esc(c.emoji)} ${esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="flex flex-wrap gap-1">
              ${vars.map(v => `<button type="button" data-insvar="${v}" class="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-500 text-[10px] font-bold">${v}</button>`).join('')}
            </div>
            <textarea id="qm-edit-text" rows="5" class="w-full p-2.5 rounded-xl text-xs leading-relaxed border">${esc(curTpl.text)}</textarea>
            <div class="flex gap-2">
              <button type="button" id="qm-del-tpl-btn" class="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold">Borrar</button>
              <button type="button" id="qm-save-tpl-btn" class="flex-1 py-2 rounded-xl bg-emerald-500 text-white text-xs font-extrabold">Guardar cambios</button>
            </div>
          ` : ''}
        </div>
      `;

      body.querySelectorAll('[data-wce]').forEach(inp => {
        inp.onchange = async () => { v3.waCategories[inp.dataset.wce].emoji = inp.value.trim() || '💬'; await saveWaConfig(); showToast('Categoría actualizada ✓', 'success'); };
      });
      body.querySelectorAll('[data-wcn]').forEach(inp => {
        inp.onchange = async () => { if (!inp.value.trim()) return; v3.waCategories[inp.dataset.wcn].name = inp.value.trim(); await saveWaConfig(); renderQuickMsgBody(); };
      });
      body.querySelectorAll('[data-wcd]').forEach(btn => {
        btn.onclick = async () => {
          if (v3.waCategories.length <= 1) return showToast('Dejá al menos 1 categoría', 'warn');
          const removed = v3.waCategories.splice(Number(btn.dataset.wcd), 1)[0];
          const fb = v3.waCategories[0].id;
          state.messageTemplates.forEach(t => { if (t.categoryId === removed.id) t.categoryId = fb; });
          await saveWaConfig();
          renderQuickMsgBody();
        };
      });
      document.getElementById('add-wcat-btn').onclick = async () => {
        const name = document.getElementById('new-wcat-name').value.trim();
        const emoji = document.getElementById('new-wcat-emoji').value.trim() || '💬';
        if (!name) return;
        v3.waCategories.push({ id: 'wcat_' + Date.now(), name, emoji });
        await saveWaConfig();
        renderQuickMsgBody();
      };
      document.getElementById('qm-edit-tpl-select').onchange = e => { v3.qmEditingTplId = e.target.value; renderQuickMsgBody(); };
      document.getElementById('qm-new-tpl-btn').onclick = async () => {
        const id = 'tpl_' + Date.now();
        state.messageTemplates.push({ id, name: 'Nuevo mensaje', categoryId: v3.waCategories[0].id, text: '¡Hola {huesped}! ' });
        v3.qmEditingTplId = id;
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
        showToast('Mensaje guardado ✓', 'success');
        renderQuickMsgBody();
      };
      const delBtn = document.getElementById('qm-del-tpl-btn');
      if (delBtn) delBtn.onclick = async () => {
        if (state.messageTemplates.length <= 1) return showToast('Dejá al menos 1 mensaje', 'warn');
        state.messageTemplates = state.messageTemplates.filter(t => t.id !== curTpl.id);
        v3.qmEditingTplId = state.messageTemplates[0].id;
        await saveWaConfig();
        renderQuickMsgBody();
      };
      enhanceAllSelects();
    }
  }

  /* ==================== 5. INFO ÚTIL & ARCHIVOS POTENCIADO ==================== */
  window.openInfoModal = function () {
    const modal = document.getElementById('info-modal');
    const box = modal.querySelector('.animate-sheet');
    v3.infoFormOpen = false;
    v3.infoEditingId = null;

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
      <div class="flex-1 overflow-y-auto p-4 space-y-3">
        <div id="info-editor-drawer" class="hidden p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-900/80 border border-sky-500/25 space-y-2.5"></div>
        <input id="info-search-input" type="text" placeholder="🔍 Buscar Wi-Fi, plomero, reglamento, PDF..." class="w-full px-3 py-2 rounded-xl text-xs font-semibold border" />
        <div id="info-cat-pills" class="flex flex-wrap gap-1.5"></div>
        <div id="info-files-list" class="space-y-2.5"></div>
      </div>
    `;

    document.getElementById('info-toggle-form-btn').onclick = () => {
      v3.infoEditingId = null;
      v3.infoFormOpen = !v3.infoFormOpen;
      renderInfoEditorDrawer();
    };
    document.getElementById('info-search-input').oninput = e => {
      v3.infoSearch = e.target.value.trim().toLowerCase();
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
      <button type="button" data-icat="${c.id}" class="chip-pill ${v3.infoCatFilter === c.id ? 'active' : 'text-slate-500'}">${c.icon} ${c.label}</button>
    `).join('');
    el.querySelectorAll('[data-icat]').forEach(btn => {
      btn.onclick = () => { v3.infoCatFilter = btn.dataset.icat; renderInfoPills(); renderEnhancedInfoList(); };
    });
  }

  function renderInfoEditorDrawer() {
    const drawer = document.getElementById('info-editor-drawer');
    if (!drawer) return;
    drawer.classList.toggle('hidden', !v3.infoFormOpen);
    if (!v3.infoFormOpen) return;

    const item = v3.infoEditingId ? state.infoFiles.find(x => x.id === v3.infoEditingId) : null;
    const meta = (state.extFields.info_files && item && state.extFields.info_files[item.id]) || {};
    const st = item ? (item.item_type === 'file' ? 'file' : (meta.subtype || 'nota')) : v3.infoSubtype;
    v3.infoSubtype = st;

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
        <div class="grid grid-cols-2 gap-2">
          <input id="inf3-phone" type="tel" value="${esc(meta.contact_phone || '')}" placeholder="Teléfono / WhatsApp" class="px-3 py-2 rounded-xl text-xs font-bold border" />
          <input id="inf3-role" type="text" value="${esc(meta.contact_role || '')}" placeholder="Rubro (Electricista...)" class="px-3 py-2 rounded-xl text-xs border" />
        </div>
        <textarea id="inf3-content" rows="2" placeholder="Horarios, notas o dirección..." class="w-full px-3 py-2 rounded-xl text-xs border">${esc(item?.content || '')}</textarea>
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
        <button type="button" id="inf3-save-btn" class="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-extrabold">Guardar</button>
      </div>
    `;

    drawer.querySelectorAll('[data-ist]').forEach(btn => {
      btn.onclick = () => { v3.infoSubtype = btn.dataset.ist; renderInfoEditorDrawer(); };
    });
    document.getElementById('info-cancel-edit').onclick = () => { v3.infoFormOpen = false; v3.infoEditingId = null; renderInfoEditorDrawer(); };
    document.getElementById('inf3-save-btn').onclick = saveEnhancedInfoItem;
    enhanceAllSelects();
  }

  async function saveEnhancedInfoItem() {
    const title = document.getElementById('inf3-title').value.trim();
    const tag = document.getElementById('inf3-tag').value;
    const pinned = document.getElementById('inf3-pin').checked;
    const inWelcome = document.getElementById('inf3-welcome').checked;
    if (!title) return showToast('Escribí un título', 'error');

    const existing = v3.infoEditingId ? state.infoFiles.find(x => x.id === v3.infoEditingId) : null;
    const id = existing ? existing.id : ('inf_' + Date.now());
    let content = '', fileData = existing?.file_data || '', fileName = existing?.file_name || '';
    const extraMeta = { subtype: v3.infoSubtype, pinned };

    if (v3.infoSubtype === 'wifi') {
      const net = document.getElementById('inf3-wifi-net').value.trim();
      const pass = document.getElementById('inf3-wifi-pass').value.trim();
      extraMeta.wifi_network = net;
      extraMeta.wifi_pass = pass;
      content = `Red: ${net || '-'} | Clave: ${pass || '-'}`;
    } else if (v3.infoSubtype === 'tecnico') {
      const phone = document.getElementById('inf3-phone').value.trim();
      const role = document.getElementById('inf3-role').value.trim();
      const notes = document.getElementById('inf3-content').value.trim();
      extraMeta.contact_phone = phone;
      extraMeta.contact_role = role;
      content = [role, phone, notes].filter(Boolean).join(' · ');
    } else if (v3.infoSubtype === 'file') {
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
      id, title, item_type: v3.infoSubtype === 'file' ? 'file' : 'info',
      content, file_data: fileData, file_name: fileName,
      include_in_welcome: inWelcome, tag
    };
    const { error } = await safeUpsert('info_files', payload, ['tag']);
    if (error) return showToast('Error: ' + error.message, 'error');

    if (!state.extFields.info_files) state.extFields.info_files = {};
    state.extFields.info_files[id] = { ...(state.extFields.info_files[id] || {}), ...extraMeta };
    await saveAppSetting('v2_ext_fields', state.extFields);

    if (existing) Object.assign(existing, payload);
    else state.infoFiles.unshift(payload);

    v3.infoFormOpen = false;
    v3.infoEditingId = null;
    renderInfoEditorDrawer();
    renderEnhancedInfoList();
    renderInfoBadge();
    showToast('Guardado ✓', 'success');
  }

  function renderEnhancedInfoList() {
    const el = document.getElementById('info-files-list');
    if (!el) return;
    const extMap = state.extFields.info_files || {};

    let list = [...state.infoFiles].filter(f => {
      const m = extMap[f.id] || {};
      if (v3.infoCatFilter === 'pinned' && !m.pinned) return false;
      if (v3.infoCatFilter === 'Archivos' && f.item_type !== 'file') return false;
      if (!['all', 'pinned', 'Archivos'].includes(v3.infoCatFilter) && f.tag !== v3.infoCatFilter) return false;
      if (v3.infoSearch) {
        const hay = `${f.title} ${f.content} ${f.tag} ${f.file_name}`.toLowerCase();
        if (!hay.includes(v3.infoSearch)) return false;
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
      const phoneRaw = m.contact_phone || (f.content || '').match(/\+?\d[\d\s\-]{6,}/)?.[0] || '';
      const tel = phoneRaw.replace(/[^\d+]/g, '');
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
            ${tel ? `<a href="tel:${esc(tel)}" class="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-500 text-[10px] font-bold">📞 Llamar</a>` : ''}
            ${tel ? `<a href="https://wa.me/${esc(tel.replace(/\D/g, ''))}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">WA Técnico</a>` : ''}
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
        v3.infoEditingId = btn.dataset.edit;
        v3.infoFormOpen = true;
        renderInfoEditorDrawer();
      };
    });
  }

  /* ==================== ARRANQUE SEGURO ==================== */
  async function bootEnhancements() {
    ensureSmartSelectSheet();
    declutterRoutinesView();
    injectPerPersonPricingUI();
    enhanceAllSelects();
    globalObserver.observe(document.body, { childList: true, subtree: true });

    try {
      const { data } = await sb.from('app_settings').select('*').eq('id', 'message_categories').maybeSingle();
      if (Array.isArray(data?.value?.list) && data.value.list.length) {
        v3.waCategories = data.value.list;
      }
      ensureWaCategoriesLoaded();
    } catch (e) {
      console.warn('v3 load warn:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(bootEnhancements, 250));
  } else {
    setTimeout(bootEnhancements, 250);
  }
})();
