// preview.js —— 打印预览页（由 content.js 生成的 blob 页面加载）
// 配置从页面内的 #yaji-preview-config（application/json）读取。
// 注意：脚本必须外链，扩展页 origin 下的 blob 文档会继承扩展 CSP（script-src 'self'），内联脚本会被拦截。
(function () {
  var cfg = {};
  try {
    var cfgEl = document.getElementById('yaji-preview-config');
    cfg = JSON.parse((cfgEl && cfgEl.textContent) || '{}') || {};
  } catch (e) { cfg = {}; }

  var contentDiv = document.getElementById('print-content');
  var valueDisplay = document.getElementById('opacity-value-display');
  var currentOpacity = Number(cfg.bgOpacity) || 0.7;

  var vContent = document.getElementById('vertical-content');
  var fontsizeDisplay = document.getElementById('fontsize-value-display');
  var title = document.getElementById('title');
  var subtitle = document.getElementById('subtitle');
  var epigraphs = document.querySelectorAll('.vertical-paragraph.epigraph');
  var newFontSize = cfg.fontSize || '14pt';
  var newTitleFontSize = cfg.titleFontSize || '14pt';
  var newSubtitleFontSize = cfg.subtitleFontSize || '12pt';
  var newEpiFontSize = cfg.epiFontSize || '10pt';

  // ===== 随机背景图去重：避免与最近用过的图/当前图重复 =====
  var bgHistory = Array.isArray(cfg.bgHistory) ? cfg.bgHistory.slice() : [];
  var lastBgIdx = Number(cfg.lastBgIdx) || -1;
  var bgTotal = Number(cfg.bgTotal) || 1;
  var imageBase = String(cfg.imageBase || '');

  function getRandomBackgroundImage() {
    var banned = bgHistory.slice();
    if (lastBgIdx > 0) banned.push(lastBgIdx);
    var candidates = [];
    for (var i = 1; i <= bgTotal; i++) {
      if (banned.indexOf(i) === -1) candidates.push(i);
    }
    if (candidates.length === 0) {
      for (var k = 1; k <= bgTotal; k++) { if (k !== lastBgIdx) candidates.push(k); }
    }
    var randomNum = candidates[Math.floor(Math.random() * candidates.length)];
    lastBgIdx = randomNum;
    var imgName = randomNum.toString().padStart(2, '0') + '.jpg';
    return imageBase + imgName;
  }

  function updateBackgroundImage() {
    var newBgUrl = getRandomBackgroundImage();
    pushNewBackground(newBgUrl);
    // 把新选中的背景图序号写回去重记忆：预览页里直接用 storage，兼容老的 opener 场景
    var written = false;
    try {
      if (window.chrome && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['randomBgHistory'], function (r) {
          var h = Array.isArray(r && r.randomBgHistory) ? r.randomBgHistory : [];
          var next = [lastBgIdx].concat(h.filter(function (n) { return n !== lastBgIdx; })).slice(0, 50);
          chrome.storage.local.set({ randomBgHistory: next });
        });
        written = true;
      }
    } catch (e) { written = false; }
    if (!written && window.opener) {
      try {
        window.opener.postMessage({ type: 'yaji-bg-used', index: lastBgIdx }, '*');
      } catch (e) {}
    }
  }

  function updateOpacity() {
    if (contentDiv) {
      contentDiv.style.background = 'rgba(255, 255, 255, ' + currentOpacity + ')';
    }
    if (valueDisplay) {
      valueDisplay.textContent = Math.round(currentOpacity * 100) + '%';
    }
  }

  function updateFontsize() {
    if (vContent) {
      vContent.style.fontSize = newFontSize;
      if (title) title.style.fontSize = newTitleFontSize;
      if (subtitle) subtitle.style.fontSize = newSubtitleFontSize;
      epigraphs.forEach(function (el) { el.style.fontSize = newEpiFontSize; });
    }
    if (fontsizeDisplay) fontsizeDisplay.textContent = newFontSize;
  }

  // 绑定按钮事件
  var plusBtn = document.getElementById('opacity-plus');
  var minusBtn = document.getElementById('opacity-minus');
  var randomBgBtn = document.getElementById('random-bg-btn');
  var plusFzBtn = document.getElementById('fontsize-plus');
  var minusFzBtn = document.getElementById('fontsize-minus');
  var vAlignCenter = document.getElementById('valign-center');
  var printBtn = document.getElementById('print-btn');

  if (plusBtn) {
    plusBtn.onclick = function () {
      currentOpacity = Math.min(1.0, currentOpacity + 0.05);
      updateOpacity();
    };
  }

  if (minusBtn) {
    minusBtn.onclick = function () {
      currentOpacity = Math.max(0.3, currentOpacity - 0.05);
      updateOpacity();
    };
  }

  if (randomBgBtn) {
    randomBgBtn.onclick = function () {
      updateBackgroundImage();
    };
  }

  if (plusFzBtn) {
    plusFzBtn.onclick = function () {
      newFontSize = (parseInt(newFontSize) + 1) + 'pt';
      newTitleFontSize = (parseInt(newTitleFontSize) + 1) + 'pt';
      newSubtitleFontSize = (parseInt(newSubtitleFontSize) + 1) + 'pt';
      newEpiFontSize = (parseInt(newEpiFontSize) + 1) + 'pt';
      updateFontsize();
    };
  }
  if (minusFzBtn) {
    minusFzBtn.onclick = function () {
      newFontSize = (parseInt(newFontSize) - 1) + 'pt';
      newTitleFontSize = (parseInt(newTitleFontSize) - 1) + 'pt';
      newSubtitleFontSize = (parseInt(newSubtitleFontSize) - 1) + 'pt';
      newEpiFontSize = (parseInt(newEpiFontSize) - 1) + 'pt';
      updateFontsize();
    };
  }

  // 文字垂直居中
  if (vAlignCenter) {
    vAlignCenter.onclick = function () {
      if (vContent) vContent.style.alignItems = 'center';
    };
  }

  // 打印（打印时背景铺满页面由 @media print 规则处理，此处保持缩放态）
  if (printBtn) {
    printBtn.onclick = function () {
      window.print();
    };
  }

  // ===== 背景图缩放到页面尺寸（A4/A5/手机） =====
  var bgImageUrl = String(cfg.bgImageUrl || '');
  var bgFitBtn = document.getElementById('bg-fit-btn');
  var bgSheet = document.getElementById('bg-sheet');
  var fitWrap = document.getElementById('fit-wrap');
  var bodyEl = document.body;
  var bgFitted = false;
  var paperSize = String(cfg.paperSize || 'A5 portrait');

  function getSheetSize() {
    var s = paperSize;
    if (s.indexOf('A4') === 0) {
      return s.indexOf('landscape') > -1 ? { w: '297mm', h: '210mm' } : { w: '210mm', h: '297mm' };
    } else if (s.indexOf('A5') === 0) {
      return s.indexOf('landscape') > -1 ? { w: '210mm', h: '148mm' } : { w: '148mm', h: '210mm' };
    }
    return { w: '70mm', h: '120mm' }; // 手机
  }
  function isA4() {
    return paperSize.indexOf('A4') === 0;
  }
  function applyFit(fitted) {
    if (fitted) {
      var size = getSheetSize();
      bgSheet.style.width = size.w;
      bgSheet.style.height = size.h;
      if (bgImageUrl) {
        bgSheet.style.backgroundImage = "url('" + bgImageUrl + "')";
      } else {
        bgSheet.style.backgroundColor = 'white';
      }
      bgSheet.style.display = 'block';
      bodyEl.style.backgroundImage = 'none';
      bodyEl.style.backgroundColor = '#9aa3af';
      if (contentDiv) { contentDiv.style.position = 'relative'; contentDiv.style.zIndex = '2'; }
      // 容器高度撑到纸张高度，使纸张在容器内占满、内容在纸上居中
      if (fitWrap) fitWrap.style.height = size.h;
      // 仅 A4 时把页面高度缩放到视口高度，并对齐到顶部；A5/手机保持 100%
      var zoom = 1;
      if (isA4()) zoom = window.innerHeight / fitWrap.offsetHeight;
      if (fitWrap) {
        fitWrap.style.transform = zoom === 1 ? '' : 'scale(' + zoom + ')';
        fitWrap.style.transformOrigin = 'top center';
      }
      bodyEl.style.alignItems = zoom === 1 ? '' : 'flex-start';
      if (bgFitBtn) bgFitBtn.style.color = '#ffd700';
    } else {
      bgSheet.style.display = 'none';
      bgSheet.style.backgroundImage = '';
      bgSheet.style.backgroundColor = '';
      bodyEl.style.backgroundImage = bgImageUrl ? "url('" + bgImageUrl + "')" : 'none';
      bodyEl.style.backgroundColor = '';
      if (contentDiv) { contentDiv.style.position = ''; contentDiv.style.zIndex = ''; }
      if (fitWrap) {
        fitWrap.style.height = '';
        fitWrap.style.transform = '';
        fitWrap.style.transformOrigin = '';
      }
      bodyEl.style.alignItems = '';
      if (bgFitBtn) bgFitBtn.style.color = '';
    }
  }
  if (bgFitBtn) {
    bgFitBtn.onclick = function () { bgFitted = !bgFitted; applyFit(bgFitted); };
  }
  // 默认以缩放态打开：背景图缩小到页面尺寸
  bgFitted = true;
  applyFit(true);

  // 动态打印背景规则：跟随当前背景图，覆盖静态初始图，保证随机换背景后打印输出一致
  var dynPrintStyle = document.createElement('style');
  dynPrintStyle.id = 'dyn-print-bg';
  dynPrintStyle.textContent = "@media print { body { background-image: url('" + bgImageUrl + "') !important; } }";
  document.head.appendChild(dynPrintStyle);

  // ===== 背景图历史回溯（最多 N 个），"上一个"按钮 =====
  var bgStack = [bgImageUrl];
  var bgIdx = 0;
  var bgPrevBtn = document.getElementById('bg-prev-btn');
  var bgHistorySize = Number(cfg.bgHistorySize) || 5;

  function applyBackgroundUrl(url) {
    bgImageUrl = url;
    if (bgSheet) bgSheet.style.backgroundImage = "url('" + url + "')";
    if (!bgFitted) document.body.style.backgroundImage = "url('" + url + "')";
    var dynS = document.getElementById('dyn-print-bg');
    if (dynS) dynS.textContent = "@media print { body { background-image: url('" + url + "') !important; } }";
    updatePrevBtn();
  }
  function updatePrevBtn() {
    if (bgPrevBtn) bgPrevBtn.disabled = bgIdx <= 0;
  }
  function pushNewBackground(url) {
    bgStack = bgStack.slice(0, bgIdx + 1);  // 丢弃当前之后的回溯分支
    bgStack.push(url);
    if (bgStack.length > bgHistorySize) bgStack.shift(); // 最多保留 N 个
    bgIdx = bgStack.length - 1;
    applyBackgroundUrl(url);
  }
  if (bgPrevBtn) {
    bgPrevBtn.onclick = function () {
      if (bgIdx > 0) {
        bgIdx--;
        applyBackgroundUrl(bgStack[bgIdx]);
      }
    };
  }
  updatePrevBtn();

  // 初始化
  updateOpacity();

  // 自动弹打印：浮层里勾了「弹」时，预览加载完直接唤起系统打印
  if (cfg.autoPrint) {
    setTimeout(function () {
      try { window.print(); } catch (e) {}
    }, 350);
  }
})();
