(function () {
  const { BRAND_PRESETS, SERVICE_TEMPLATES } = window.MITRIXO_TEMPLATES;
  const { escapeHtml, formatMoney, calcTotals, renderQuoteDocHtml, downloadQuotePDF } = window.MITRIXO_PDF;

  let customTemplates = [];
  let savedQuotesCache = [];
  let dashFilterStatus = 'all';
  let dashSearchQuery = '';
  let autoSaveTimer = null;
  let toastTimer = null;
  let isDirty = false;
  let isSaving = false;

  const state = createFreshState('mitrixo', 'web72');

  function createFreshState(presetKey = 'mitrixo', serviceKey = 'web72') {
    const preset = BRAND_PRESETS[presetKey] || BRAND_PRESETS.mitrixo;
    const tpl = SERVICE_TEMPLATES[serviceKey] || SERVICE_TEMPLATES.web72;
    return {
      id: null,
      shareToken: null,
      isPublic: true,
      status: 'draft',
      brandPreset: preset.key,
      brandName: preset.brandName,
      brandSubtitle: preset.brandSubtitle,
      brandWebsite: preset.brandWebsite,
      brandEmail: preset.brandEmail,
      brandPhone: preset.brandPhone,
      serviceKey,
      serviceLabel: tpl.name,
      currency: tpl.currency || 'EGP',
      clientName: '',
      clientCompany: '',
      clientEmail: '',
      projectName: '',
      projectDesc: '',
      quoteNumber: '',
      quoteDate: new Date().toISOString().slice(0, 10),
      validUntil: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      items: (tpl.items || []).map((it) => ({ ...it })),
      discount: 0,
      tax: 0,
      timeline: tpl.timeline || '',
      paymentTerms: '50/50 — 50% upfront, 50% on delivery',
      closingNote: tpl.closing || '',
      clientResponseNote: '',
      respondedAt: null,
      viewCount: 0,
      lastViewedAt: null
    };
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function setCloudStatus(mode, text) {
    const pill = document.getElementById('cloud-status');
    const label = document.getElementById('cloud-status-text');
    pill.className = 'cloud-pill ' + mode;
    label.textContent = text;
  }

  function markDirty() {
    isDirty = true;
    setCloudStatus('dirty', state.id ? 'Unsaved edits…' : 'Draft (not in cloud yet)');
    if (state.id) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => {
        saveQuote({ silent: true });
      }, 2200);
    }
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !url.startsWith('/api/auth')) {
      showAuthScreen('Session expired. Please sign in again.');
      throw new Error('Unauthorized');
    }
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showAuthScreen(errMsg = '') {
    document.getElementById('studio-shell').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    const errEl = document.getElementById('auth-error');
    if (errMsg) {
      errEl.textContent = errMsg;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }
  }

  function showStudio() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('studio-shell').classList.remove('hidden');
  }

  async function fetchNextQuoteNumber(prefix) {
    try {
      const res = await apiFetch(`/api/quotes/next-number?prefix=${encodeURIComponent(prefix)}`);
      return res.quoteNumber;
    } catch {
      const year = new Date().getFullYear();
      return `${prefix}-${year}-001`;
    }
  }

  async function refreshQuotesList() {
    const data = await apiFetch('/api/quotes');
    savedQuotesCache = data.quotes || [];
    document.getElementById('saved-count').textContent = String(savedQuotesCache.length);
    return data;
  }

  async function refreshCustomTemplates() {
    const data = await apiFetch('/api/templates');
    customTemplates = data.templates || [];
    renderServicePicker();
  }

  function renderServicePicker() {
    const el = document.getElementById('service-picker');
    el.innerHTML = '';

    Object.entries(SERVICE_TEMPLATES).forEach(([key, tpl]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'service-chip' + (state.serviceKey === key ? ' active' : '');
      chip.innerHTML = `
        <div class="service-chip-name">${escapeHtml(tpl.name)}</div>
        <div class="service-chip-meta">${escapeHtml(tpl.meta)}</div>
      `;
      chip.onclick = () => applyTemplate(key, tpl, false);
      el.appendChild(chip);
    });

    customTemplates.forEach((tpl) => {
      const key = `custom:${tpl.id}`;
      const chip = document.createElement('div');
      chip.className = 'service-chip' + (state.serviceKey === key ? ' active' : '');
      chip.setAttribute('role', 'button');
      chip.tabIndex = 0;
      chip.innerHTML = `
        <div class="service-chip-name">${escapeHtml(tpl.name)}</div>
        <div class="service-chip-meta">${escapeHtml(tpl.meta || 'Custom Template')}</div>
        <button type="button" class="service-chip-del" title="Delete custom template">✕</button>
      `;
      chip.onclick = (e) => {
        if (e.target.classList.contains('service-chip-del')) return;
        applyTemplate(key, {
          name: tpl.name,
          currency: tpl.currency,
          timeline: tpl.timeline,
          paymentTerms: tpl.paymentTerms,
          closing: tpl.closingNote,
          items: tpl.items
        }, true);
      };
      chip.querySelector('.service-chip-del').onclick = async (e) => {
        e.stopPropagation();
        if (!confirm(`Delete custom template "${tpl.name}"?`)) return;
        try {
          await apiFetch(`/api/templates/${tpl.id}`, { method: 'DELETE' });
          await refreshCustomTemplates();
          showToast('Template deleted');
        } catch (err) {
          showToast(err.message);
        }
      };
      el.appendChild(chip);
    });
  }

  function applyTemplate(key, tpl, isCustom) {
    state.serviceKey = key;
    state.serviceLabel = tpl.name || 'Custom Quotation';
    state.items = (tpl.items || []).map((it) => ({ ...it }));
    if (tpl.currency) state.currency = tpl.currency;
    if (tpl.timeline !== undefined) state.timeline = tpl.timeline;
    if (isCustom && tpl.paymentTerms) state.paymentTerms = tpl.paymentTerms;
    if (tpl.closing !== undefined) state.closingNote = tpl.closing;

    syncFormFromState();
    renderServicePicker();
    renderLineItems();
    renderTotals();
    renderPreview();
    markDirty();
    showToast(`Loaded: ${state.serviceLabel}`);
  }

  async function applyBrandPreset(presetKey) {
    const preset = BRAND_PRESETS[presetKey];
    state.brandPreset = presetKey;
    if (preset) {
      state.brandName = preset.brandName;
      state.brandSubtitle = preset.brandSubtitle;
      state.brandWebsite = preset.brandWebsite;
      state.brandEmail = preset.brandEmail;
      state.brandPhone = preset.brandPhone;
      if (!state.id) {
        state.quoteNumber = await fetchNextQuoteNumber(preset.prefix);
      }
    }
    syncFormFromState();
    renderPreview();
    markDirty();
  }

  function renderLineItems() {
    const el = document.getElementById('line-items');
    el.innerHTML = '';
    state.items.forEach((item, i) => {
      const row = document.createElement('div');
      row.className = 'line-item';
      row.innerHTML = `
        <textarea data-i="${i}" data-k="desc" placeholder="Description">${escapeHtml(item.desc || '')}</textarea>
        <input class="li-qty" data-i="${i}" data-k="qty" type="number" min="0" step="0.5" value="${item.qty}">
        <input class="li-rate" data-i="${i}" data-k="rate" type="number" min="0" step="0.01" value="${item.rate}">
        <button type="button" class="li-remove" data-i="${i}" title="Remove">✕</button>
      `;
      el.appendChild(row);
    });

    el.querySelectorAll('textarea').forEach((t) => {
      autoSize(t);
      t.addEventListener('input', () => autoSize(t));
    });

    el.querySelectorAll('input, textarea').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const i = parseInt(e.target.dataset.i, 10);
        const k = e.target.dataset.k;
        let val = e.target.value;
        if (k === 'qty' || k === 'rate') val = parseFloat(val) || 0;
        state.items[i][k] = val;
        renderTotals();
        renderPreview();
        markDirty();
      });
    });

    el.querySelectorAll('.li-remove').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const i = parseInt(e.target.dataset.i, 10);
        state.items.splice(i, 1);
        renderLineItems();
        renderTotals();
        renderPreview();
        markDirty();
      });
    });
  }

  function autoSize(t) {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  }

  function renderTotals() {
    const t = calcTotals(state.items, state.discount, state.tax);
    document.getElementById('t-subtotal').textContent = formatMoney(t.subtotal, state.currency);
    document.getElementById('t-grand').textContent = formatMoney(t.grand, state.currency);
    const rowD = document.getElementById('row-discount');
    const rowT = document.getElementById('row-tax');
    if (Number(state.discount) > 0) {
      rowD.style.display = 'flex';
      document.getElementById('t-discount').textContent = '− ' + formatMoney(t.discount, state.currency);
    } else {
      rowD.style.display = 'none';
    }
    if (Number(state.tax) > 0) {
      rowT.style.display = 'flex';
      document.getElementById('t-tax').textContent = formatMoney(t.tax, state.currency);
    } else {
      rowT.style.display = 'none';
    }
  }

  function renderClientActivityBar() {
    const bar = document.getElementById('client-activity-bar');
    if (!state.id) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const pill = document.getElementById('activity-status-pill');
    pill.className = `status-badge status-${state.status}`;
    pill.textContent = state.status.toUpperCase();
    document.getElementById('activity-views').textContent = `${state.viewCount || 0} client view${state.viewCount === 1 ? '' : 's'}`;
    document.getElementById('activity-responded').textContent = state.respondedAt
      ? `Responded ${new Date(state.respondedAt).toLocaleDateString()}`
      : '';
    const noteEl = document.getElementById('activity-note');
    if (state.clientResponseNote) {
      noteEl.textContent = `Client note: "${state.clientResponseNote}"`;
      noteEl.classList.remove('hidden');
    } else {
      noteEl.classList.add('hidden');
    }
  }

  function renderPreview() {
    const doc = document.getElementById('quote-doc');
    doc.innerHTML = renderQuoteDocHtml(state);
    requestAnimationFrame(scalePreview);
  }

  function scalePreview() {
    const frame = document.querySelector('.preview-frame');
    const doc = document.getElementById('quote-doc');
    if (!frame || !doc) return;
    doc.style.transform = '';
    const docNaturalH = doc.offsetHeight || 842;
    const docW = 595;
    const pane = frame.parentElement;
    const paneInnerW = pane.clientWidth - 48;
    const scale = Math.min(1, paneInnerW / docW);
    if (scale < 1) {
      doc.style.transform = `scale(${scale})`;
      frame.style.height = Math.round(docNaturalH * scale) + 'px';
    } else {
      doc.style.transform = '';
      frame.style.height = '';
    }
    frame.style.width = Math.min(paneInnerW, docW) + 'px';
    frame.style.maxWidth = '595px';
  }

  function syncFormFromState() {
    document.getElementById('app-brand-mark').textContent = state.brandName || 'MITRIXO';
    document.getElementById('f-brand-name').value = state.brandName;
    document.getElementById('f-brand-sub').value = state.brandSubtitle;
    document.getElementById('f-brand-email').value = state.brandEmail;
    document.getElementById('f-brand-phone').value = state.brandPhone;
    document.getElementById('f-brand-website').value = state.brandWebsite;
    document.getElementById('f-project-name').value = state.projectName;
    document.getElementById('f-project-desc').value = state.projectDesc;
    document.getElementById('f-client-name').value = state.clientName;
    document.getElementById('f-client-company').value = state.clientCompany;
    document.getElementById('f-client-email').value = state.clientEmail;
    document.getElementById('f-quote-num').value = state.quoteNumber;
    document.getElementById('f-date').value = state.quoteDate;
    document.getElementById('f-valid').value = state.validUntil;
    document.getElementById('f-status').value = state.status;
    document.getElementById('f-discount').value = state.discount;
    document.getElementById('f-tax').value = state.tax;
    document.getElementById('f-timeline').value = state.timeline;
    document.getElementById('f-payment').value = state.paymentTerms;
    document.getElementById('f-closing').value = state.closingNote;

    document.querySelectorAll('#brand-preset-toggle button').forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === state.brandPreset);
    });
    document.querySelectorAll('#currency-toggle button').forEach((b) => {
      b.classList.toggle('active', b.dataset.cur === state.currency);
    });
    renderClientActivityBar();
  }

  function applyDtoToState(dto) {
    Object.assign(state, {
      id: dto.id,
      shareToken: dto.shareToken,
      isPublic: dto.isPublic,
      status: dto.status,
      brandPreset: dto.brandPreset,
      brandName: dto.brandName,
      brandSubtitle: dto.brandSubtitle,
      brandWebsite: dto.brandWebsite,
      brandEmail: dto.brandEmail,
      brandPhone: dto.brandPhone,
      serviceKey: dto.serviceKey,
      serviceLabel: dto.serviceLabel,
      currency: dto.currency,
      clientName: dto.clientName,
      clientCompany: dto.clientCompany,
      clientEmail: dto.clientEmail,
      projectName: dto.projectName,
      projectDesc: dto.projectDesc,
      quoteNumber: dto.quoteNumber,
      quoteDate: dto.quoteDate,
      validUntil: dto.validUntil,
      items: (dto.items || []).map((i) => ({ ...i })),
      discount: dto.discount || 0,
      tax: dto.tax || 0,
      timeline: dto.timeline || '',
      paymentTerms: dto.paymentTerms || '50/50 — 50% upfront, 50% on delivery',
      closingNote: dto.closingNote || '',
      clientResponseNote: dto.clientResponseNote || '',
      respondedAt: dto.respondedAt || null,
      viewCount: dto.viewCount || 0,
      lastViewedAt: dto.lastViewedAt || null
    });
    isDirty = false;
    setCloudStatus('saved', 'Saved in Cloud');
    syncFormFromState();
    renderServicePicker();
    renderLineItems();
    renderTotals();
    renderPreview();
  }

  function buildPayloadFromState() {
    return {
      quoteNumber: state.quoteNumber,
      isPublic: state.isPublic,
      status: state.status,
      brandPreset: state.brandPreset,
      brandName: state.brandName,
      brandSubtitle: state.brandSubtitle,
      brandWebsite: state.brandWebsite,
      brandEmail: state.brandEmail,
      brandPhone: state.brandPhone,
      serviceKey: state.serviceKey,
      serviceLabel: state.serviceLabel,
      currency: state.currency,
      clientName: state.clientName,
      clientCompany: state.clientCompany,
      clientEmail: state.clientEmail,
      projectName: state.projectName,
      projectDesc: state.projectDesc,
      quoteDate: state.quoteDate,
      validUntil: state.validUntil,
      items: state.items,
      discount: Number(state.discount) || 0,
      tax: Number(state.tax) || 0,
      timeline: state.timeline,
      paymentTerms: state.paymentTerms,
      closingNote: state.closingNote
    };
  }

  async function saveQuote({ silent = false } = {}) {
    if (isSaving) return null;
    isSaving = true;
    clearTimeout(autoSaveTimer);
    setCloudStatus('saving', 'Saving…');

    try {
      const payload = buildPayloadFromState();
      let res;
      if (state.id) {
        res = await apiFetch(`/api/quotes/${state.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        res = await apiFetch('/api/quotes', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      if (res.quote) {
        applyDtoToState(res.quote);
      }
      await refreshQuotesList();
      if (!silent) showToast(`Saved to Cloud · ${state.quoteNumber}`);
      return res.quote;
    } catch (err) {
      setCloudStatus('dirty', 'Save failed');
      showToast(err.message);
      return null;
    } finally {
      isSaving = false;
    }
  }

  function getLegacyLocalQuotes() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('quote:')) {
          const parsed = JSON.parse(localStorage.getItem(k) || 'null');
          if (parsed) out.push({ key: k, data: parsed });
        }
      }
    } catch { /* ignore */ }
    return out;
  }

  async function openDashboard() {
    document.getElementById('dlg-saved').classList.add('open');
    const list = document.getElementById('saved-list');
    list.innerHTML = '<div class="saved-empty">Loading cloud quotations…</div>';

    const legacy = getLegacyLocalQuotes();
    const banner = document.getElementById('import-banner');
    if (legacy.length > 0) {
      document.getElementById('import-count').textContent = String(legacy.length);
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }

    try {
      const data = await refreshQuotesList();
      const stats = data.stats || {};
      document.getElementById('kpi-total').textContent = String(stats.total || 0);
      document.getElementById('kpi-accepted').textContent = String(stats.byStatus?.accepted || 0);
      document.getElementById('kpi-pending').textContent = String(
        (stats.byStatus?.draft || 0) + (stats.byStatus?.sent || 0)
      );
      document.getElementById('kpi-views').textContent = String(stats.totalViews || 0);
      renderDashboardRows();
    } catch (err) {
      list.innerHTML = `<div class="saved-empty">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderDashboardRows() {
    const list = document.getElementById('saved-list');
    const qLower = dashSearchQuery.trim().toLowerCase();
    const rows = savedQuotesCache.filter((q) => {
      if (dashFilterStatus !== 'all' && q.status !== dashFilterStatus) return false;
      if (!qLower) return true;
      return (
        q.quoteNumber.toLowerCase().includes(qLower) ||
        q.clientName.toLowerCase().includes(qLower) ||
        q.clientCompany.toLowerCase().includes(qLower) ||
        q.projectName.toLowerCase().includes(qLower) ||
        q.serviceLabel.toLowerCase().includes(qLower)
      );
    });

    if (rows.length === 0) {
      list.innerHTML = '<div class="saved-empty">No matching quotations found.</div>';
      return;
    }

    list.innerHTML = '';
    rows.forEach((q) => {
      const row = document.createElement('div');
      row.className = 'saved-row';
      const title = `${q.clientName || 'Client'} · ${q.projectName || 'Untitled'}`;
      const meta = `${q.quoteNumber} · ${q.serviceLabel} · ${formatMoney(q.grandTotal, q.currency)} · ${q.viewCount} view${q.viewCount === 1 ? '' : 's'}`;
      row.innerHTML = `
        <div class="saved-row-info">
          <div class="saved-row-top">
            <span class="status-badge status-${escapeHtml(q.status)}">${escapeHtml(q.status)}</span>
            <div class="saved-row-name">${escapeHtml(title)}</div>
          </div>
          <div class="saved-row-meta">${escapeHtml(meta)}</div>
          ${q.clientResponseNote ? `<div class="saved-row-note">Client: "${escapeHtml(q.clientResponseNote)}"</div>` : ''}
        </div>
        <div class="saved-row-actions">
          <button type="button" class="btn-sm btn-primary btn-load-q">Open</button>
          <button type="button" class="btn-sm btn-copy-q" title="Copy Share Link">Link</button>
          <button type="button" class="btn-sm btn-dup-q" title="Duplicate">Copy</button>
          <button type="button" class="btn-icon btn-del-q" title="Delete">✕</button>
        </div>
      `;
      row.querySelector('.btn-load-q').onclick = () => {
        applyDtoToState(q);
        document.getElementById('dlg-saved').classList.remove('open');
        showToast(`Loaded · ${q.quoteNumber}`);
      };
      row.querySelector('.btn-copy-q').onclick = async () => {
        const shareUrl = `${window.location.origin}/q/${q.shareToken}`;
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
        showToast('Client link copied');
      };
      row.querySelector('.btn-dup-q').onclick = async () => {
        const prefix = q.brandPreset === 'mitry_visuals' ? 'MV' : 'MTX';
        const nextNum = await fetchNextQuoteNumber(prefix);
        applyDtoToState({
          ...q,
          id: null,
          shareToken: null,
          status: 'draft',
          quoteNumber: nextNum,
          quoteDate: new Date().toISOString().slice(0, 10),
          validUntil: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          clientResponseNote: '',
          respondedAt: null,
          viewCount: 0
        });
        document.getElementById('dlg-saved').classList.remove('open');
        markDirty();
        showToast(`Duplicated as ${nextNum} — save to persist`);
      };
      row.querySelector('.btn-del-q').onclick = async () => {
        if (!confirm(`Delete quotation ${q.quoteNumber} from the cloud?`)) return;
        try {
          await apiFetch(`/api/quotes/${q.id}`, { method: 'DELETE' });
          if (state.id === q.id) {
            state.id = null;
            state.shareToken = null;
            markDirty();
          }
          await openDashboard();
          showToast('Deleted from cloud');
        } catch (err) {
          showToast(err.message);
        }
      };
      list.appendChild(row);
    });
  }

  async function openShareDialog() {
    if (!state.id || isDirty) {
      const saved = await saveQuote({ silent: true });
      if (!saved) return;
    }
    const shareUrl = `${window.location.origin}/q/${state.shareToken}`;
    document.getElementById('share-url-input').value = shareUrl;
    document.getElementById('btn-open-share').href = shareUrl;
    const pubBtn = document.getElementById('btn-toggle-public');
    pubBtn.textContent = state.isPublic ? 'Enabled' : 'Disabled';
    pubBtn.className = state.isPublic ? 'btn-sm btn-accent' : 'btn-sm btn-danger';
    document.getElementById('dlg-share').classList.add('open');
  }

  async function importLegacyQuotes() {
    const legacy = getLegacyLocalQuotes();
    if (legacy.length === 0) return;
    let imported = 0;
    for (const entry of legacy) {
      const d = entry.data;
      try {
        await apiFetch('/api/quotes', {
          method: 'POST',
          body: JSON.stringify({
            brandPreset: (d.brandName || '').toLowerCase().includes('mitry') ? 'mitry_visuals' : 'mitrixo',
            brandName: d.brandName || 'Mitry Visuals',
            brandSubtitle: d.brandSubtitle || 'Visual Artist · Cairo',
            brandWebsite: (d.brandName || '').toLowerCase().includes('mitry') ? 'mi5a.com' : 'mitrixo.com',
            brandEmail: 'michaelmitry13@gmail.com',
            brandPhone: '+20 100 068 0580',
            serviceKey: d.service || 'web72',
            serviceLabel: SERVICE_TEMPLATES[d.service]?.name || 'Imported Quote',
            currency: d.currency || 'EGP',
            clientName: d.client?.name || '',
            clientCompany: d.client?.company || '',
            clientEmail: d.client?.email || '',
            projectName: d.project?.name || '',
            projectDesc: d.project?.desc || '',
            quoteNumber: d.quote?.number || undefined,
            quoteDate: d.quote?.date,
            validUntil: d.quote?.valid,
            items: d.items || [],
            discount: d.discount || 0,
            tax: d.tax || 0,
            timeline: d.timeline || '',
            paymentTerms: d.payment || '50/50 — 50% upfront, 50% on delivery',
            closingNote: d.closing || ''
          })
        });
        localStorage.removeItem(entry.key);
        imported++;
      } catch {
        // Ignore duplicates if already migrated
      }
    }
    showToast(`Imported ${imported} quote(s) to cloud`);
    await openDashboard();
  }

  function wireInputs() {
    const bindText = (id, key, onExtra) => {
      document.getElementById(id).addEventListener('input', (e) => {
        state[key] = e.target.value;
        if (onExtra) onExtra(e.target.value);
        renderPreview();
        markDirty();
      });
    };

    bindText('f-brand-name', 'brandName', (val) => {
      document.getElementById('app-brand-mark').textContent = val || 'MITRIXO';
      state.brandPreset = 'custom';
      document.querySelectorAll('#brand-preset-toggle button').forEach((b) => {
        b.classList.toggle('active', b.dataset.preset === 'custom');
      });
    });
    bindText('f-brand-sub', 'brandSubtitle');
    bindText('f-brand-email', 'brandEmail');
    bindText('f-brand-phone', 'brandPhone');
    bindText('f-brand-website', 'brandWebsite');
    bindText('f-project-name', 'projectName');
    bindText('f-project-desc', 'projectDesc');
    bindText('f-client-name', 'clientName');
    bindText('f-client-company', 'clientCompany');
    bindText('f-client-email', 'clientEmail');
    bindText('f-quote-num', 'quoteNumber');
    bindText('f-date', 'quoteDate');
    bindText('f-valid', 'validUntil');
    bindText('f-timeline', 'timeline');
    bindText('f-closing', 'closingNote');

    document.getElementById('f-payment').addEventListener('change', (e) => {
      state.paymentTerms = e.target.value;
      renderPreview();
      markDirty();
    });

    document.getElementById('f-status').addEventListener('change', (e) => {
      state.status = e.target.value;
      renderClientActivityBar();
      markDirty();
    });

    document.getElementById('f-discount').addEventListener('input', (e) => {
      state.discount = parseFloat(e.target.value) || 0;
      renderTotals();
      renderPreview();
      markDirty();
    });

    document.getElementById('f-tax').addEventListener('input', (e) => {
      state.tax = parseFloat(e.target.value) || 0;
      renderTotals();
      renderPreview();
      markDirty();
    });

    document.querySelectorAll('#currency-toggle button').forEach((b) => {
      b.addEventListener('click', () => {
        state.currency = b.dataset.cur;
        document.querySelectorAll('#currency-toggle button').forEach((x) => x.classList.toggle('active', x === b));
        renderTotals();
        renderPreview();
        markDirty();
      });
    });

    document.querySelectorAll('#brand-preset-toggle button').forEach((b) => {
      b.addEventListener('click', () => applyBrandPreset(b.dataset.preset));
    });

    document.getElementById('btn-add-line').onclick = () => {
      state.items.push({ desc: '', qty: 1, rate: 0 });
      renderLineItems();
      renderTotals();
      renderPreview();
      markDirty();
    };

    document.getElementById('btn-save').onclick = () => saveQuote({ silent: false });
    document.getElementById('btn-load').onclick = openDashboard;
    document.getElementById('btn-share').onclick = openShareDialog;
    document.getElementById('btn-pdf').onclick = () => {
      downloadQuotePDF(state, document.getElementById('btn-pdf'), showToast);
    };

    document.getElementById('btn-new').onclick = async () => {
      if (isDirty && !confirm('Start a new quote? Unsaved edits on the current draft will be discarded.')) return;
      const presetKey = state.brandPreset === 'mitry_visuals' ? 'mitry_visuals' : 'mitrixo';
      const fresh = createFreshState(presetKey, 'web72');
      Object.assign(state, fresh);
      const prefix = BRAND_PRESETS[presetKey].prefix;
      state.quoteNumber = await fetchNextQuoteNumber(prefix);
      isDirty = false;
      setCloudStatus('dirty', 'New draft');
      syncFormFromState();
      renderServicePicker();
      renderLineItems();
      renderTotals();
      renderPreview();
      showToast(`New quote · ${state.quoteNumber}`);
    };

    document.getElementById('btn-logout').onclick = async () => {
      await fetch('/api/auth', { method: 'DELETE', credentials: 'same-origin' });
      showAuthScreen('');
    };

    // Dashboard controls
    document.getElementById('dlg-close').onclick = () => document.getElementById('dlg-saved').classList.remove('open');
    document.getElementById('dlg-saved').onclick = (e) => {
      if (e.target.id === 'dlg-saved') e.target.classList.remove('open');
    };
    document.getElementById('dash-search').addEventListener('input', (e) => {
      dashSearchQuery = e.target.value;
      renderDashboardRows();
    });
    document.querySelectorAll('#dash-filters .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        dashFilterStatus = chip.dataset.status;
        document.querySelectorAll('#dash-filters .filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderDashboardRows();
      });
    });
    document.getElementById('btn-import-local').onclick = importLegacyQuotes;

    // Share modal controls
    document.getElementById('dlg-share-close').onclick = () => document.getElementById('dlg-share').classList.remove('open');
    document.getElementById('dlg-share').onclick = (e) => {
      if (e.target.id === 'dlg-share') e.target.classList.remove('open');
    };
    document.getElementById('btn-copy-share').onclick = async () => {
      const val = document.getElementById('share-url-input').value;
      await navigator.clipboard.writeText(val).catch(() => {});
      showToast('Share link copied');
    };
    document.getElementById('btn-toggle-public').onclick = async () => {
      state.isPublic = !state.isPublic;
      await saveQuote({ silent: true });
      await openShareDialog();
      showToast(state.isPublic ? 'Client access enabled' : 'Client access disabled');
    };
    document.getElementById('btn-mark-sent').onclick = async () => {
      state.status = 'sent';
      syncFormFromState();
      await saveQuote({ silent: true });
      showToast('Marked as Sent');
    };
    document.getElementById('btn-regen-link').onclick = async () => {
      if (!confirm('Regenerating the link will invalidate the old client URL. Continue?')) return;
      try {
        const res = await apiFetch(`/api/quotes/${state.id}/regenerate-link`, { method: 'POST' });
        state.shareToken = res.shareToken;
        await openShareDialog();
        showToast('Share link regenerated');
      } catch (err) {
        showToast(err.message);
      }
    };

    // Custom template modal
    document.getElementById('btn-save-template').onclick = () => {
      document.getElementById('tpl-name').value = state.projectName || '';
      document.getElementById('tpl-meta').value = '';
      document.getElementById('dlg-template').classList.add('open');
    };
    document.getElementById('dlg-tpl-close').onclick = () => document.getElementById('dlg-template').classList.remove('open');
    document.getElementById('dlg-template').onclick = (e) => {
      if (e.target.id === 'dlg-template') e.target.classList.remove('open');
    };
    document.getElementById('tpl-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/templates', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('tpl-name').value,
            meta: document.getElementById('tpl-meta').value,
            currency: state.currency,
            timeline: state.timeline,
            paymentTerms: state.paymentTerms,
            closingNote: state.closingNote,
            items: state.items
          })
        });
        document.getElementById('dlg-template').classList.remove('open');
        await refreshCustomTemplates();
        showToast('Template saved to cloud');
      } catch (err) {
        showToast(err.message);
      }
    };

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveQuote({ silent: false });
      }
    });
    window.addEventListener('resize', scalePreview);
  }

  async function initStudio() {
    showStudio();
    setCloudStatus('saving', 'Syncing…');
    try {
      const [listRes] = await Promise.all([refreshQuotesList(), refreshCustomTemplates()]);
      const quotes = listRes.quotes || [];
      if (quotes.length > 0) {
        applyDtoToState(quotes[0]);
      } else {
        state.quoteNumber = await fetchNextQuoteNumber('MTX');
        syncFormFromState();
        renderServicePicker();
        renderLineItems();
        renderTotals();
        renderPreview();
        setCloudStatus('dirty', 'Ready (unsaved draft)');
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function boot() {
    wireInputs();

    document.getElementById('auth-form').onsubmit = async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btn-login');
      const errEl = document.getElementById('auth-error');
      errEl.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Signing In…';

      try {
        await apiFetch('/api/auth', {
          method: 'POST',
          body: JSON.stringify({
            username: document.getElementById('auth-user').value,
            password: document.getElementById('auth-pass').value
          })
        });
        document.getElementById('auth-pass').value = '';
        await initStudio();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    };

    try {
      const auth = await fetch('/api/auth', { credentials: 'same-origin' }).then((r) => r.json());
      if (auth.authenticated) {
        await initStudio();
      } else {
        showAuthScreen(auth.authConfigured === false ? 'Server authentication secrets are not configured yet.' : '');
      }
    } catch {
      showAuthScreen('Unable to connect to authentication service.');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
