(function () {
  const { renderQuoteDocHtml, downloadQuotePDF } = window.MITRIXO_PDF;

  let currentQuote = null;
  let toastTimer = null;

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function getTokenFromPath() {
    const match = /\/q\/([^/?#]+)/.exec(window.location.pathname);
    if (match && match[1]) return decodeURIComponent(match[1]);
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || '';
  }

  function scaleDoc() {
    const frame = document.querySelector('.share-doc-wrap');
    const doc = document.getElementById('share-quote-doc');
    if (!frame || !doc) return;
    doc.style.transform = '';
    const natH = doc.offsetHeight || 842;
    const availW = Math.min(595, window.innerWidth - 32);
    const scale = Math.min(1, availW / 595);
    if (scale < 1) {
      doc.style.transform = `scale(${scale})`;
      frame.style.height = Math.round(natH * scale) + 'px';
    } else {
      doc.style.transform = '';
      frame.style.height = '';
    }
    frame.style.width = availW + 'px';
  }

  function updateStatusUI(status, respondedAt, note) {
    const badge = document.getElementById('share-status-badge');
    badge.className = `status-badge status-${status}`;
    badge.textContent = status.toUpperCase();

    const confirmed = document.getElementById('share-response-confirmed');
    if (status === 'accepted' || status === 'declined') {
      const when = respondedAt ? ` on ${new Date(respondedAt).toLocaleDateString()}` : '';
      confirmed.textContent =
        status === 'accepted'
          ? `Quotation accepted${when}.${note ? ' Note: "' + note + '"' : ''}`
          : `Changes requested / declined${when}.${note ? ' Note: "' + note + '"' : ''}`;
      confirmed.classList.remove('hidden');
      if (note) document.getElementById('share-note').value = note;
    }
  }

  async function submitResponse(token, action) {
    const note = document.getElementById('share-note').value.trim();
    const btnA = document.getElementById('btn-accept');
    const btnD = document.getElementById('btn-decline');
    btnA.disabled = true;
    btnD.disabled = true;

    try {
      const res = await fetch(`/api/public/quotes/${encodeURIComponent(token)}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit response');

      currentQuote.status = data.status;
      updateStatusUI(data.status, data.respondedAt, data.clientResponseNote);
      showToast(action === 'accepted' ? 'Quotation Accepted' : 'Feedback Sent');
    } catch (err) {
      showToast(err.message);
    } finally {
      btnA.disabled = false;
      btnD.disabled = false;
    }
  }

  async function boot() {
    const token = getTokenFromPath();
    if (!token) {
      document.getElementById('share-error').classList.remove('hidden');
      return;
    }

    try {
      const res = await fetch(`/api/public/quotes/${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok || !data.quote) {
        throw new Error(data.error || 'Quotation not found.');
      }

      currentQuote = data.quote;
      document.title = `${currentQuote.quoteNumber} — ${currentQuote.brandName}`;
      document.getElementById('share-brand-name').textContent = currentQuote.brandName;
      document.getElementById('share-quote-meta').textContent = `${currentQuote.quoteNumber} · ${currentQuote.projectName || currentQuote.serviceLabel}`;
      document.getElementById('btn-share-pdf').classList.remove('hidden');
      document.getElementById('share-content').classList.remove('hidden');

      document.getElementById('share-quote-doc').innerHTML = renderQuoteDocHtml(currentQuote);
      updateStatusUI(currentQuote.status, currentQuote.respondedAt, currentQuote.clientResponseNote);
      requestAnimationFrame(scaleDoc);

      document.getElementById('btn-share-pdf').onclick = () => {
        downloadQuotePDF(currentQuote, document.getElementById('btn-share-pdf'), showToast);
      };
      document.getElementById('btn-accept').onclick = () => submitResponse(token, 'accepted');
      document.getElementById('btn-decline').onclick = () => submitResponse(token, 'declined');
      window.addEventListener('resize', scaleDoc);
    } catch (err) {
      document.getElementById('share-error-msg').textContent = err.message;
      document.getElementById('share-error').classList.remove('hidden');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
