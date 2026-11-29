window.MITRIXO_PDF = (function () {
  const CURRENCY_SYMBOL = { EGP: 'EGP', USD: '$', EUR: '€' };

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatMoney(n, currency = 'EGP') {
    const cur = CURRENCY_SYMBOL[currency] ? currency : 'EGP';
    const sym = CURRENCY_SYMBOL[cur];
    const formatted = Number(n || 0).toLocaleString('en-US', {
      minimumFractionDigits: cur === 'EGP' ? 0 : 2,
      maximumFractionDigits: 2
    });
    return cur === 'EGP' ? `${formatted} ${sym}` : `${sym}${formatted}`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function calcTotals(items, discountPct, taxPct) {
    const subtotal = (items || []).reduce(
      (s, i) => s + (parseFloat(i.qty) || 0) * (parseFloat(i.rate) || 0),
      0
    );
    const discount = subtotal * ((parseFloat(discountPct) || 0) / 100);
    const afterDiscount = subtotal - discount;
    const tax = afterDiscount * ((parseFloat(taxPct) || 0) / 100);
    const grand = afterDiscount + tax;
    return { subtotal, discount, tax, grand };
  }

  function renderQuoteDocHtml(q) {
    const brandName = q.brandName || 'MITRIXO';
    const brandSubtitle = q.brandSubtitle || 'Enterprise Software & SaaS Studio · Cairo';
    const brandWebsite = q.brandWebsite || 'mitrixo.com';
    const brandEmail = q.brandEmail || 'hello@mitrixo.com';
    const brandPhone = q.brandPhone || '+20 100 068 0580';
    const currency = q.currency || 'EGP';
    const items = Array.isArray(q.items) ? q.items : [];
    const t = calcTotals(items, q.discount, q.tax);
    const projectName = q.projectName || 'Untitled Project';
    const projectDesc = q.projectDesc || '';
    const dateFmt = formatDate(q.quoteDate);
    const validFmt = formatDate(q.validUntil);
    const closing = q.closingNote || '';
    const serviceLabel = q.serviceLabel || 'Custom Quotation';

    const itemsHtml = items
      .map(
        (it) => `
      <div class="qd-item">
        <div class="qd-item-desc">${escapeHtml(it.desc)}</div>
        <div class="qd-item-qty">${it.qty}</div>
        <div class="qd-item-amt">${formatMoney((it.qty || 0) * (it.rate || 0), currency)}</div>
      </div>`
      )
      .join('');

    const totalsHtml = `
      <div class="qd-totals-row"><span>Subtotal</span><span class="val">${formatMoney(t.subtotal, currency)}</span></div>
      ${Number(q.discount) > 0 ? `<div class="qd-totals-row"><span>Discount (${q.discount}%)</span><span class="val">− ${formatMoney(t.discount, currency)}</span></div>` : ''}
      ${Number(q.tax) > 0 ? `<div class="qd-totals-row"><span>Tax / VAT (${q.tax}%)</span><span class="val">${formatMoney(t.tax, currency)}</span></div>` : ''}
      <div class="qd-totals-row grand"><span>Total</span><span class="val">${formatMoney(t.grand, currency)}</span></div>
    `;

    return `
      <div class="qd-top">
        <div class="qd-wordmark">
          ${escapeHtml(brandName)}
          <span>${escapeHtml(brandSubtitle)}</span>
        </div>
        <div class="qd-meta">
          <div class="qd-num">${escapeHtml(q.quoteNumber || 'MTX-2026-—')}</div>
          <div>Issued · ${dateFmt}</div>
          <div>Valid until · ${validFmt}</div>
        </div>
      </div>

      <h1 class="qd-title">Quotation</h1>
      <div class="qd-subtitle">${escapeHtml(serviceLabel)}</div>

      <div class="qd-parties">
        <div>
          <div class="qd-party-label">Prepared For</div>
          <div class="qd-party-name">${escapeHtml(q.clientName || 'Client Name')}</div>
          <div class="qd-party-detail">
            ${q.clientCompany ? escapeHtml(q.clientCompany) + '<br>' : ''}
            ${q.clientEmail ? escapeHtml(q.clientEmail) : ''}
          </div>
        </div>
        <div>
          <div class="qd-party-label">Prepared By</div>
          <div class="qd-party-name">Michael Mitry</div>
          <div class="qd-party-detail">
            ${escapeHtml(brandName)}<br>
            ${escapeHtml(brandEmail)}<br>
            ${escapeHtml(brandPhone)}
          </div>
        </div>
      </div>

      <div class="qd-project-block">
        <div class="qd-project-label">Project</div>
        <div class="qd-project-name">${escapeHtml(projectName)}</div>
        ${projectDesc ? `<div class="qd-project-desc">${escapeHtml(projectDesc)}</div>` : ''}
      </div>

      <div class="qd-items">
        <div class="qd-items-head">
          <div>Description</div>
          <div>Qty</div>
          <div>Amount</div>
        </div>
        ${itemsHtml || '<div class="qd-item"><div class="qd-item-desc" style="color:#6b6b6b;font-style:italic;">No line items yet</div><div></div><div></div></div>'}
      </div>

      <div class="qd-totals">
        <div class="qd-totals-box">${totalsHtml}</div>
      </div>

      <div class="qd-terms">
        <div class="qd-terms-block">
          <div class="qd-terms-label">Timeline</div>
          <div class="qd-terms-val">${escapeHtml(q.timeline || 'To be confirmed at kickoff')}</div>
        </div>
        <div class="qd-terms-block">
          <div class="qd-terms-label">Payment Terms</div>
          <div class="qd-terms-val">${escapeHtml(q.paymentTerms || '50/50 — 50% upfront, 50% on delivery')}</div>
        </div>
      </div>

      ${closing ? `<div class="qd-closing">"${escapeHtml(closing)}"</div>` : ''}

      <div class="qd-footer">
        <div>${escapeHtml(brandName)} · <span>${escapeHtml(brandWebsite)}</span></div>
        <div>Cairo · Egypt</div>
      </div>
    `;
  }

  function drawQuotePDF(pdf, q) {
    const C = {
      bg: [10, 10, 10],
      panel: [17, 17, 17],
      text: [245, 245, 240],
      soft: [168, 168, 163],
      muted: [107, 107, 107],
      accent: [212, 165, 116],
      line: [38, 38, 38],
      lineStrong: [55, 55, 55]
    };

    const brandName = q.brandName || 'MITRIXO';
    const brandSubtitle = q.brandSubtitle || 'Enterprise Software & SaaS Studio · Cairo';
    const brandWebsite = q.brandWebsite || 'mitrixo.com';
    const brandEmail = q.brandEmail || 'hello@mitrixo.com';
    const brandPhone = q.brandPhone || '+20 100 068 0580';
    const currency = q.currency || 'EGP';
    const items = Array.isArray(q.items) ? q.items : [];
    const serviceLabel = q.serviceLabel || 'Custom Quotation';

    const W = pdf.internal.pageSize.getWidth();
    const H = pdf.internal.pageSize.getHeight();
    const M = { l: 48, r: 48, t: 50, b: 60 };

    const paintBg = () => {
      pdf.setFillColor(C.bg[0], C.bg[1], C.bg[2]);
      pdf.rect(0, 0, W, H, 'F');
    };

    const ensureSpace = (currentY, needed) => {
      if (currentY + needed > H - M.b - 40) {
        pdf.addPage();
        paintBg();
        return M.t;
      }
      return currentY;
    };

    paintBg();
    let y = M.t;

    // Header
    pdf.setFont('times', 'italic');
    pdf.setFontSize(22);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    pdf.text(brandName, M.l, y + 14);

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    pdf.text(brandSubtitle.toUpperCase(), M.l, y + 26);

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(C.accent[0], C.accent[1], C.accent[2]);
    pdf.text(q.quoteNumber || 'MTX-2026-—', W - M.r, y + 8, { align: 'right' });

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
    pdf.text(`ISSUED  ·  ${formatDate(q.quoteDate).toUpperCase()}`, W - M.r, y + 20, { align: 'right' });
    pdf.text(`VALID UNTIL  ·  ${formatDate(q.validUntil).toUpperCase()}`, W - M.r, y + 31, { align: 'right' });

    y += 44;
    pdf.setDrawColor(C.line[0], C.line[1], C.line[2]);
    pdf.setLineWidth(0.5);
    pdf.line(M.l, y, W - M.r, y);

    y += 38;

    // Title
    pdf.setFont('times', 'italic');
    pdf.setFontSize(52);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    pdf.text('Quotation', M.l, y);

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    pdf.text(serviceLabel.toUpperCase(), M.l, y + 16);

    y += 42;

    // Parties
    const colGap = 32;
    const colW = (W - M.l - M.r - colGap) / 2;
    const col1X = M.l;
    const col2X = M.l + colW + colGap;

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    pdf.text('PREPARED FOR', col1X, y);
    pdf.text('PREPARED BY', col2X, y);

    y += 6;
    pdf.setDrawColor(C.line[0], C.line[1], C.line[2]);
    pdf.line(col1X, y, col1X + colW, y);
    pdf.line(col2X, y, col2X + colW, y);

    y += 18;
    pdf.setFont('times', 'italic');
    pdf.setFontSize(16);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    pdf.text(q.clientName || 'Client Name', col1X, y);
    pdf.text('Michael Mitry', col2X, y);

    y += 14;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);

    let cy1 = y;
    if (q.clientCompany) { pdf.text(q.clientCompany, col1X, cy1); cy1 += 12; }
    if (q.clientEmail) { pdf.text(q.clientEmail, col1X, cy1); cy1 += 12; }

    let cy2 = y;
    pdf.text(brandName, col2X, cy2); cy2 += 12;
    if (brandEmail) { pdf.text(brandEmail, col2X, cy2); cy2 += 12; }
    if (brandPhone) { pdf.text(brandPhone, col2X, cy2); cy2 += 12; }

    y = Math.max(cy1, cy2) + 14;

    // Project block (with wrapped title!)
    pdf.setFont('times', 'italic');
    pdf.setFontSize(18);
    const projTitleLines = pdf.splitTextToSize(q.projectName || 'Untitled Project', W - M.l - M.r - 32);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    const projDesc = q.projectDesc || '';
    const projDescLines = projDesc ? pdf.splitTextToSize(projDesc, W - M.l - M.r - 32) : [];

    const titleH = projTitleLines.length * 20;
    const descH = projDesc ? 8 + projDescLines.length * 12 : 0;
    const projBlockH = 24 + titleH + descH + 14;

    y = ensureSpace(y, projBlockH + 20);

    pdf.setFillColor(C.panel[0], C.panel[1], C.panel[2]);
    pdf.rect(M.l, y, W - M.l - M.r, projBlockH, 'F');
    pdf.setFillColor(C.accent[0], C.accent[1], C.accent[2]);
    pdf.rect(M.l, y, 2, projBlockH, 'F');

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    pdf.text('PROJECT', M.l + 14, y + 16);

    pdf.setFont('times', 'italic');
    pdf.setFontSize(18);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    pdf.text(projTitleLines, M.l + 14, y + 36);

    if (projDesc) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
      pdf.text(projDescLines, M.l + 14, y + 36 + titleH + 2);
    }

    y += projBlockH + 24;

    // Items table
    const qtyX = W - M.r - 150;
    const amtX = W - M.r;

    y = ensureSpace(y, 30);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    pdf.text('DESCRIPTION', M.l, y);
    pdf.text('QTY', qtyX, y, { align: 'right' });
    pdf.text('AMOUNT', amtX, y, { align: 'right' });

    y += 6;
    pdf.setDrawColor(C.lineStrong[0], C.lineStrong[1], C.lineStrong[2]);
    pdf.line(M.l, y, W - M.r, y);
    y += 12;

    items.forEach((item) => {
      const descLines = pdf.splitTextToSize(item.desc || '—', qtyX - M.l - 20);
      const rowH = Math.max(descLines.length * 12, 14) + 10;

      y = ensureSpace(y, rowH);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
      pdf.text(descLines, M.l, y);

      pdf.setFont('courier', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
      pdf.text(String(item.qty || 0), qtyX, y, { align: 'right' });

      pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
      pdf.text(formatMoney((item.qty || 0) * (item.rate || 0), currency), amtX, y, { align: 'right' });

      y += rowH - 4;
      pdf.setDrawColor(C.line[0], C.line[1], C.line[2]);
      pdf.line(M.l, y, W - M.r, y);
      y += 8;
    });

    y += 18;

    // Totals
    const t = calcTotals(items, q.discount, q.tax);
    const tbW = 240;
    const tbX = W - M.r - tbW;
    const totalsNeeded = 30 + (q.discount > 0 ? 16 : 0) + (q.tax > 0 ? 16 : 0) + 40;

    y = ensureSpace(y, totalsNeeded);

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
    pdf.text('Subtotal', tbX, y);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    pdf.text(formatMoney(t.subtotal, currency), tbX + tbW, y, { align: 'right' });
    y += 16;

    if (Number(q.discount) > 0) {
      pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
      pdf.text(`Discount (${q.discount}%)`, tbX, y);
      pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
      pdf.text('- ' + formatMoney(t.discount, currency), tbX + tbW, y, { align: 'right' });
      y += 16;
    }

    if (Number(q.tax) > 0) {
      pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
      pdf.text(`Tax / VAT (${q.tax}%)`, tbX, y);
      pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
      pdf.text(formatMoney(t.tax, currency), tbX + tbW, y, { align: 'right' });
      y += 16;
    }

    y += 4;
    pdf.setDrawColor(C.lineStrong[0], C.lineStrong[1], C.lineStrong[2]);
    pdf.line(tbX, y, tbX + tbW, y);
    y += 22;

    pdf.setFont('times', 'italic');
    pdf.setFontSize(22);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    pdf.text('Total', tbX, y);
    pdf.setTextColor(C.accent[0], C.accent[1], C.accent[2]);
    pdf.text(formatMoney(t.grand, currency), tbX + tbW, y, { align: 'right' });

    y += 28;

    // Terms
    y = ensureSpace(y, 80);

    pdf.setDrawColor(C.line[0], C.line[1], C.line[2]);
    pdf.line(M.l, y, W - M.r, y);
    y += 18;

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    pdf.text('TIMELINE', col1X, y);
    pdf.text('PAYMENT TERMS', col2X, y);
    y += 14;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(C.text[0], C.text[1], C.text[2]);
    const timelineLines = pdf.splitTextToSize(q.timeline || 'To be confirmed at kickoff', colW);
    const paymentLines = pdf.splitTextToSize(q.paymentTerms || '', colW);
    pdf.text(timelineLines, col1X, y);
    pdf.text(paymentLines, col2X, y);
    y += Math.max(timelineLines.length, paymentLines.length) * 12 + 18;

    // Closing note
    const closing = q.closingNote || '';
    if (closing) {
      const closingLines = pdf.splitTextToSize(`"${closing}"`, W - M.l - M.r - 16);
      const closingH = closingLines.length * 14 + 8;
      y = ensureSpace(y, closingH);

      pdf.setDrawColor(C.lineStrong[0], C.lineStrong[1], C.lineStrong[2]);
      pdf.setLineWidth(1.5);
      pdf.line(M.l, y - 4, M.l, y + closingLines.length * 14 - 2);
      pdf.setLineWidth(0.5);

      pdf.setFont('times', 'italic');
      pdf.setFontSize(12);
      pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
      pdf.text(closingLines, M.l + 12, y + 6);
    }

    // Footer
    const pageCount = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i);
      pdf.setDrawColor(C.line[0], C.line[1], C.line[2]);
      pdf.setLineWidth(0.5);
      pdf.line(M.l, H - M.b + 14, W - M.r, H - M.b + 14);

      pdf.setFont('courier', 'normal');
      pdf.setFontSize(7);
      pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
      const brandText = brandName.toUpperCase() + '  ·  ';
      pdf.text(brandText, M.l, H - M.b + 28);
      const prefixW = pdf.getTextWidth(brandText);
      pdf.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
      pdf.text(brandWebsite.toUpperCase(), M.l + prefixW, H - M.b + 28);

      pdf.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
      pdf.text('CAIRO  ·  EGYPT', W - M.r, H - M.b + 28, { align: 'right' });

      if (pageCount > 1) {
        pdf.text(`PAGE ${i} / ${pageCount}`, W / 2, H - M.b + 28, { align: 'center' });
      }
    }
  }

  async function downloadQuotePDF(q, btnEl, toastFn) {
    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) {
      btnEl.textContent = 'Generating…';
      btnEl.disabled = true;
    }
    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        throw new Error('PDF library failed to load');
      }
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
      drawQuotePDF(pdf, q);

      const safeBrand = (q.brandName || 'MITRIXO').replace(/[^a-z0-9]+/gi, '') || 'MITRIXO';
      const safeName = (q.clientName || 'client').replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'client';
      const num = (q.quoteNumber || 'quote').replace(/[^a-z0-9-]+/gi, '') || 'quote';
      pdf.save(`${safeBrand}_${num}_${safeName}.pdf`);
      if (toastFn) toastFn('PDF Downloaded');
    } catch (err) {
      console.error(err);
      if (toastFn) toastFn('Error: ' + (err.message || 'see console'));
    } finally {
      if (btnEl) {
        btnEl.textContent = origText;
        btnEl.disabled = false;
      }
    }
  }

  return {
    escapeHtml,
    formatMoney,
    formatDate,
    calcTotals,
    renderQuoteDocHtml,
    drawQuotePDF,
    downloadQuotePDF
  };
})();
