/* ===========================================================
   反向图片搜索：选中图片自动上传图床 -> 跳转各搜索引擎
   =========================================================== */
(function () {
  'use strict';

  /* 图床地址写死，页面上不可修改。要换图床就改这一行。
     需要支持 POST /upload/{key} 与 GET /download/{key} 两个接口。 */
  var IMAGE_HOST = 'https://image-6eu.pages.dev';

  /* 搜索引擎按用途分类。每项：[名称, 说明, URL 前缀] */
  var ENGINE_GROUPS = [
    {
      title: '综合搜图 / General Search',
      items: [
        ['Google Images', '综合搜图 / general search', 'https://www.google.com/searchbyimage?client=app&image_url='],
        ['Google Lens', '图像识别 / visual search', 'https://lens.google.com/uploadbyurl?url='],
        ['Bing Visual Search', '微软图像搜索', 'https://www.bing.com/images/search?view=detailv2&iss=sbi&form=SBIVSP&sbisrc=UrlPaste&q=imgurl:'],
        ['TinEye', '经典反向搜图 / classic reverse search', 'https://tineye.com/search/?url='],
        ['Lenso.ai', 'AI 图像识别 / AI-powered reverse image search', 'https://lenso.ai/en/search-by-url?url=']
      ]
    },
    {
      title: '动漫 · 二次元 / Anime & Illustration',
      items: [
        ['Yandex Images RU', '动漫/人物识别强 / strong for anime & people', 'https://yandex.ru/images/search?rpt=imageview&url='],
        ['Yandex Images EU', '动漫/人物识别强 / strong for anime & people', 'https://yandex.eu/images/search?rpt=imageview&url='],
        ['SauceNAO', '动漫 / 插画 / 漫画 / anime & illustration', 'https://saucenao.com/search.php?url='],
        ['IQDB', '动漫/插画作品来源 / anime artwork source finder', 'https://iqdb.org/?url='],
        ['3D IQDB', 'Cosplay / 3D 相关', 'https://3d.iqdb.org/?url='],
        ['ascii2d', '日本二次元作品来源', 'https://ascii2d.net/search/url/'],
        ['trace.moe', '动漫截图识别 / anime scene finder', 'https://trace.moe/?url=']
      ]
    }
  ];

  var urlEl = document.getElementById('url');
  var fileEl = document.getElementById('file');
  var dropEl = document.getElementById('drop');
  var shotWrap = document.getElementById('shotWrap');
  var shotEl = document.getElementById('shot');
  var statusEl = document.getElementById('status');
  var enginesEl = document.getElementById('engines');
  var engCount = document.getElementById('engCount');

  var picked = null;      // 选中的 File
  var objectUrl = null;
  var urlTimer = null;

  /* ---------- 状态 ---------- */
  function setStatus(text, spinning) {
    statusEl.innerHTML = '';
    if (!text) return;
    if (spinning) {
      var s = document.createElement('span');
      s.className = 'spin';
      statusEl.appendChild(s);
    }
    var span = document.createElement('span');
    span.textContent = text;
    statusEl.appendChild(span);
  }

  /* ---------- 预览 ---------- */
  function showPreview(src) {
    shotEl.src = src;
    shotWrap.style.display = 'flex';
  }

  /* ---------- 引擎按钮 ---------- */
  function renderEngines() {
    var url = urlEl.value.trim();
    enginesEl.innerHTML = '';
    if (!url) {
      engCount.textContent = '等待图片链接';
      var empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = '选择图片后会自动上传，也可以直接在上面填一个图片地址';
      enginesEl.appendChild(empty);
      return;
    }
    var enc = encodeURIComponent(url);
    var total = 0;
    ENGINE_GROUPS.forEach(function (group) {
      total += group.items.length;

      var box = document.createElement('div');
      box.className = 'engine-group';

      var title = document.createElement('div');
      title.className = 'group-title';
      title.textContent = group.title;
      box.appendChild(title);

      var grid = document.createElement('div');
      grid.className = 'engine-grid';
      group.items.forEach(function (item) {
        var a = document.createElement('a');
        a.className = 'engine';
        a.href = item[2] + enc;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        var top = document.createElement('span');
        top.className = 'engine-top';
        var name = document.createElement('span');
        name.className = 'name';
        name.textContent = item[0];
        var go = document.createElement('span');
        go.className = 'go';
        go.textContent = '↗';
        top.appendChild(name);
        top.appendChild(go);

        var desc = document.createElement('span');
        desc.className = 'desc';
        desc.textContent = item[1];

        a.appendChild(top);
        a.appendChild(desc);
        grid.appendChild(a);
      });
      box.appendChild(grid);
      enginesEl.appendChild(box);
    });
    engCount.textContent = total + ' 个可用';
  }

  function setUrl(url) {
    urlEl.value = url;
    showPreview(url);
    renderEngines();
  }

  /* ---------- 选图：拿到图片立即上传 ---------- */
  function useFile(file) {
    if (!file) return;
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    picked = file;
    objectUrl = URL.createObjectURL(file);
    showPreview(objectUrl);
    Toy.hideMsg('msg');
    upload();
  }

  fileEl.addEventListener('change', function () {
    var f = fileEl.files && fileEl.files[0];
    if (f) useFile(f);
    fileEl.value = '';   // 允许再次选同一个文件时也能触发 change
  });

  /* 注意：input 在 drop 内部，click 会冒泡回来，必须排除自身否则会无限递归 */
  dropEl.addEventListener('click', function (e) {
    if (e.target === fileEl) return;
    fileEl.click();
  });
  dropEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileEl.click(); }
  });
  ['dragenter', 'dragover'].forEach(function (ev) {
    dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.remove('over'); });
  });
  dropEl.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f && /^image\//.test(f.type)) useFile(f);
    else Toy.showMsg('msg', '请拖入图片文件');
  });

  document.addEventListener('paste', function (e) {
    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        var f = items[i].getAsFile();
        if (f) { useFile(f); e.preventDefault(); }
        return;
      }
    }
    var text = e.clipboardData.getData('text/plain');
    if (text && /^https?:\/\//i.test(text.trim())) {
      e.preventDefault();
      setUrl(text.trim());
      Toy.toast('已填入图片链接');
    }
  });

  /* 手动改链接也要刷新按钮，并立刻显示图片 */
  urlEl.addEventListener('input', function () {
    renderEngines();
    clearTimeout(urlTimer);
    urlTimer = setTimeout(function () {
      var v = urlEl.value.trim();
      if (/^https?:\/\//i.test(v)) showPreview(v);
    }, 400);
  });
  urlEl.addEventListener('change', function () {
    var v = urlEl.value.trim();
    if (/^https?:\/\//i.test(v)) showPreview(v);
    renderEngines();
  });

  /* ---------- 剪贴板 ---------- */
  document.getElementById('paste').addEventListener('click', function () {
    if (!navigator.clipboard || !navigator.clipboard.read) {
      Toy.showMsg('msg', '当前浏览器不支持读取剪贴板，请用 Ctrl / Cmd + V 粘贴');
      return;
    }
    navigator.clipboard.read().then(function (items) {
      for (var i = 0; i < items.length; i++) {
        var types = items[i].types || [];
        for (var j = 0; j < types.length; j++) {
          if (types[j].indexOf('image/') === 0) {
            return items[i].getType(types[j]).then(function (blob) {
              useFile(new File([blob], 'clipboard.png', { type: blob.type }));
            });
          }
        }
      }
      return navigator.clipboard.readText().then(function (text) {
        if (text && /^https?:\/\//i.test(text.trim())) { setUrl(text.trim()); Toy.toast('已填入图片链接'); }
        else Toy.showMsg('msg', '剪贴板里没有图片，也没有链接');
      });
    }).catch(function () {
      Toy.showMsg('msg', '读取剪贴板失败，请用 Ctrl / Cmd + V 粘贴');
    });
  });

  /* ---------- 上传 ---------- */
  function randomKey() {
    var chars = 'abcdefghijklmnopqrstuvwxyz';
    var s = '';
    for (var i = 0; i < 5; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }

  function upload() {
    if (!picked) { Toy.showMsg('msg', '先选一张图片'); return; }
    var host = IMAGE_HOST.replace(/\/+$/, '');

    var stamp = String(9999999999999 - Date.now()).replace(/^-/, '0');
    var key = stamp.padStart(13, '0') + randomKey() + '-WEB';

    var form = new FormData();
    form.append('file', picked, picked.name || 'image.png');

    Toy.hideMsg('msg');
    setStatus('上传中…', true);

    fetch(host + '/upload/' + key, { method: 'POST', body: form })
      .then(function (res) {
        if (!res.ok) {
          return res.text().then(function (t) {
            throw new Error('HTTP ' + res.status + (t ? ' · ' + t.slice(0, 120) : ''));
          });
        }
        var url = host + '/download/' + key;
        setUrl(url);
        setStatus('上传完成');
        Toy.toast('链接已生成');
        Toy.reveal(enginesEl);
      })
      .catch(function (err) {
        setStatus('上传失败');
        Toy.showMsg('msg', '上传失败：' + (err && err.message ? err.message : '未知错误') +
          '。多半是图床地址不可用，换一个试试。');
      });
  }

  document.getElementById('reset').addEventListener('click', function () {
    clearTimeout(urlTimer);
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    picked = null;
    fileEl.value = '';
    urlEl.value = '';
    shotWrap.style.display = 'none';
    shotEl.removeAttribute('src');
    Toy.hideMsg('msg');
    setStatus('');
    renderEngines();
  });

  renderEngines();
})();
