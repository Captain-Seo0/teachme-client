// HTML page that renders a PDF with pdf.js inside a WebView (iOS and Android behave the same,
// unlike the built-in viewers). Pages are drawn lazily as they scroll into view, and the page
// counter is reported back with `postMessage`: {type:'pages', total} / {type:'page', page} / {type:'error'}.

const PDFJS_VERSION = '4.10.38';
const PDFJS_BASE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/legacy/build`;

export function pdfViewerHtml(url: string, colors: { bg: string; page: string; text: string }): string {
  return `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=4">
<style>
  html, body { margin: 0; background: ${colors.bg}; -webkit-text-size-adjust: 100%; }
  #pages { padding: 12px 12px 56px; display: flex; flex-direction: column; gap: 12px; }
  .page { position: relative; width: 100%; background: ${colors.page}; border-radius: 4px;
          box-shadow: 0 1px 3px rgba(27, 38, 32, 0.12); overflow: hidden; }
  .page canvas { display: block; width: 100%; height: 100%; }
  .msg { font: 14px -apple-system, sans-serif; color: ${colors.text}; text-align: center; padding: 48px 16px; }
</style>
</head><body>
<div id="pages"><div class="msg">자료를 불러오는 중이에요…</div></div>
<script type="module">
  const post = (m) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m));
  const root = document.getElementById('pages');
  try {
    const pdfjs = await import('${PDFJS_BASE}/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '${PDFJS_BASE}/pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument(${JSON.stringify(url)}).promise;
    post({ type: 'pages', total: pdf.numPages });
    root.innerHTML = '';

    const width = root.clientWidth - 24;
    const ratio = Math.min(window.devicePixelRatio || 2, 3);
    const first = await pdf.getPage(1);
    const base = first.getViewport({ scale: 1 });
    const holders = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const div = document.createElement('div');
      div.className = 'page';
      div.dataset.page = String(i);
      div.style.aspectRatio = base.width + ' / ' + base.height; // corrected per page when drawn
      root.appendChild(div);
      holders.push(div);
    }

    const drawn = new Set();
    async function draw(div) {
      const n = Number(div.dataset.page);
      if (drawn.has(n)) return;
      drawn.add(n);
      const page = n === 1 ? first : await pdf.getPage(n);
      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: (width / vp1.width) * ratio });
      div.style.aspectRatio = vp1.width + ' / ' + vp1.height;
      const canvas = document.createElement('canvas');
      canvas.width = vp.width;
      canvas.height = vp.height;
      div.appendChild(canvas);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    }

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) draw(e.target);
    }, { rootMargin: '600px 0px' });
    holders.forEach((h) => io.observe(h));

    let current = 0;
    const report = () => {
      const mid = window.scrollY + window.innerHeight / 3;
      let page = 1;
      for (const h of holders) if (h.offsetTop <= mid) page = Number(h.dataset.page);
      if (page !== current) { current = page; post({ type: 'page', page }); }
    };
    window.addEventListener('scroll', report, { passive: true });
    report();
  } catch (e) {
    root.innerHTML = '<div class="msg">PDF를 열지 못했어요.</div>';
    post({ type: 'error', message: String(e && e.message || e) });
  }
</script>
</body></html>`;
}
