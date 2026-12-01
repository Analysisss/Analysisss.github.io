/* global JournalMarkdown */
(() => {
  let active;
  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function printMarkdown(title, markdown, columns = 1) {
    active?.remove();
    const frame = document.createElement('iframe'); active = frame;
    frame.title = '打印用完整笔记';
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1000px;height:800px;border:0';
    const css = new URL('./journal-print.css', location.href).href;
    const katex = new URL('./vendor/katex/katex.min.css', location.href).href;
    const ready = new Promise(resolve => { frame.onload = resolve; });
    frame.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(title) + '</title><link rel="stylesheet" href="' + esc(katex) + '"><link rel="stylesheet" href="' + esc(css) + '"></head><body class="' + (Number(columns) === 2 ? 'two-columns' : '') + '"><article>' + JournalMarkdown.render(markdown) + '</article></body></html>';
    document.body.append(frame);
    await ready;
    await frame.contentDocument.fonts.ready;
    await Promise.all([...frame.contentDocument.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = img.onerror = resolve; setTimeout(resolve, 5000); })));
    if (active !== frame) return;
    frame.contentWindow.focus(); frame.contentWindow.print();
    // Keep the frame until the next print to accommodate browsers with asynchronous dialogs.
  }
  window.JournalPrint = { printMarkdown };
})();
