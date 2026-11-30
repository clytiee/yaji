// preview-host.js —— 预览页宿主：从 storage 取出完整预览 HTML 并替换当前文档
// 预览页本身就是扩展页，同源的 preview.js 才能被 CSP（script-src 'self'）放行。
(async function () {
  let html = '';
  try {
    const r = await chrome.storage.local.get(['yajiPreviewHtml']);
    html = String((r && r.yajiPreviewHtml) || '');
  } catch (e) { html = ''; }

  if (!html) {
    document.body.innerHTML = '<div style="height:100vh;display:flex;align-items:center;justify-content:center;color:#9aa3af;font-family:system-ui,sans-serif;font-size:15px;">没有可预览的内容，请回到雅集浮层重新点打印。</div>';
    return;
  }

  document.open();
  document.write(html);
  document.close();
})();
