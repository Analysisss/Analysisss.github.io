/* global JournalMarkdown */
(() => {
  let active;
  const defaultName = () => 'algorithm-promlem-notes-' + JournalCore.today();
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
    active?.close(); active?.remove();
    const preview = document.createElement('dialog'); active = preview;
    preview.className = 'pdf-preview-dialog';
    preview.style.cssText = 'width:96vw;max-width:1400px;height:94vh;max-height:94vh;padding:12px;';
    preview.innerHTML = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><strong>打印预览</strong><label style="display:flex;align-items:center;gap:5px">文件名<input class="pdf-name" aria-label="PDF 文件名" style="width:320px;max-width:60vw"></label><select class="pdf-layout" aria-label="预览栏数"><option value="1">A4 紧凑单栏</option><option value="2">A4 紧凑双栏</option></select><button type="button" class="pdf-confirm">打印 / 另存为 PDF</button><button type="button" class="pdf-close">关闭</button></div><p style="font-size:12px;margin:4px 0 8px">先查看目录、公式和代码，再点击打印；准确分页以浏览器打印预览为准。</p><div class="pdf-loading" role="status">正在准备预览…</div>';
    const name = preview.querySelector('.pdf-name'), layout = preview.querySelector('.pdf-layout'), confirm = preview.querySelector('.pdf-confirm');
    name.value = defaultName(); layout.value = String(columns); confirm.disabled = true;
    const frame = document.createElement('iframe');
    frame.title = '打印用完整笔记';
    frame.style.cssText = 'display:block;width:100%;height:calc(100% - 100px);border:1px solid #ccc;background:#ddd';
    const css = new URL('./journal-print.css', location.href).href;
    const katex = new URL('./vendor/katex/katex.min.css', location.href).href;
    const prism = new URL('./vendor/prism/prism.min.js', location.href).href;
    const ready = new Promise(resolve => { frame.onload = resolve; });
    frame.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(name.value) + '</title><link rel="stylesheet" href="' + esc(katex) + '"><link rel="stylesheet" href="' + esc(css) + '"><script src="' + esc(prism) + '"></script></head><body class="' + (Number(columns) === 2 ? 'two-columns' : '') + '"><article>' + JournalMarkdown.render(markdown) + '</article></body></html>';
    preview.append(frame); document.body.append(preview); preview.showModal();
    const oldTitle = document.title;
    const restoreTitle = () => { document.title = oldTitle; };
    preview.querySelector('.pdf-close').onclick = () => preview.close();
    preview.addEventListener('close', () => { restoreTitle(); preview.remove(); if (active === preview) active = null; });
    layout.onchange = () => { frame.contentDocument.body.classList.toggle('two-columns', layout.value === '2'); };
    name.oninput = () => { frame.contentDocument.title = name.value.trim() || defaultName(); };
    confirm.onclick = () => {
      const filename = (name.value.trim() || defaultName()).replace(/[<>:"/\\|?*]/g, '-').replace(/\.pdf$/i, '');
      frame.contentDocument.title = filename; document.title = filename;
      frame.contentWindow.addEventListener('afterprint', restoreTitle, { once: true });
      frame.contentWindow.focus(); frame.contentWindow.print();
    };
    await ready;
    if (active !== preview) return;
    prepareDocument(frame.contentDocument, frame.contentWindow.Prism);
    await frame.contentDocument.fonts.ready;
    await Promise.all([...frame.contentDocument.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = img.onerror = resolve; setTimeout(resolve, 5000); })));
    if (active !== preview) return;
    preview.querySelector('.pdf-loading').hidden = true; confirm.disabled = false;
  }
  window.JournalPrint = { printMarkdown, prepareDocument };
})();
