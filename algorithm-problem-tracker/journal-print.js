/* global JournalMarkdown */
(() => {
  let active;
  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function prepareDocument(doc, prism) {
    for (const code of doc.querySelectorAll('pre code')) {
      const raw = code.className.match(/(?:lang|language)-([\w+-]+)/i)?.[1]?.toLowerCase();
      const lang = ({ 'c++': 'cpp', cc: 'cpp', cxx: 'cpp', py: 'python', js: 'javascript' })[raw] || raw || 'cpp';
      if (prism?.languages[lang]) {
        code.className = 'language-' + lang;
        prism.highlightElement(code);
      }
    }
    const article = doc.querySelector('article');
    const headings = [...article.querySelectorAll('h2,h3,h4')].filter(el => !el.closest('blockquote'));
    if (!headings.length) return;
    const toc = doc.createElement('nav'); toc.className = 'print-toc'; toc.setAttribute('aria-label', '目录');
    const title = doc.createElement('strong'); title.className = 'print-toc-title'; title.textContent = '目录'; toc.append(title);
    const list = doc.createElement('ul'); toc.append(list);
    const topLevel = Math.min(...headings.map(h => Number(h.tagName.slice(1))));
    headings.forEach((heading, i) => {
      heading.id = 'print-section-' + (i + 1);
      const li = doc.createElement('li'); li.style.paddingLeft = (Number(heading.tagName.slice(1)) - topLevel) * 8 + 'pt';
      const link = doc.createElement('a'); link.href = '#' + heading.id; link.textContent = heading.textContent;
      link.removeAttribute('target'); li.append(link); list.append(li);
    });
    const first = article.querySelector('h1');
    if (first) first.after(toc); else article.prepend(toc);
  }
  async function printMarkdown(title, markdown, columns = 1) {
    active?.remove();
    const frame = document.createElement('iframe'); active = frame;
    frame.title = '打印用完整笔记';
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1000px;height:800px;border:0';
    const css = new URL('./journal-print.css', location.href).href;
    const katex = new URL('./vendor/katex/katex.min.css', location.href).href;
    const prism = new URL('./vendor/prism/prism.min.js', location.href).href;
    const ready = new Promise(resolve => { frame.onload = resolve; });
    frame.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(title) + '</title><link rel="stylesheet" href="' + esc(katex) + '"><link rel="stylesheet" href="' + esc(css) + '"><script src="' + esc(prism) + '"></script></head><body class="' + (Number(columns) === 2 ? 'two-columns' : '') + '"><article>' + JournalMarkdown.render(markdown) + '</article></body></html>';
    document.body.append(frame);
    await ready;
    prepareDocument(frame.contentDocument, frame.contentWindow.Prism);
    await frame.contentDocument.fonts.ready;
    await Promise.all([...frame.contentDocument.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = img.onerror = resolve; setTimeout(resolve, 5000); })));
    if (active !== frame) return;
    frame.contentWindow.focus(); frame.contentWindow.print();
    // Keep the frame until the next print to accommodate browsers with asynchronous dialogs.
  }
  window.JournalPrint = { printMarkdown, prepareDocument };
})();
