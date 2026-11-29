/* ===========================================================
   SRT 编辑器
   解析成一维数组 [{ start, end, text, sel }]（时间单位：秒），
   逐条编辑，导出时按当前顺序重新编号。
   =========================================================== */
(function () {
  'use strict';

  var DEFAULT_DUR = 2;      // 新增条目的默认时长（秒）
  var MAX_SHIFT = 360000;   // 单次偏移上限（秒），防止手滑输入天文数字

  /* ---------------- 时间码 ---------------- */
  function pad(n, len) {
    var s = String(n);
    while (s.length < len) s = '0' + s;
    return s;
  }

  function fmt(t) {
    var ms = Math.max(0, Math.round(t * 1000));
    return pad(Math.floor(ms / 3600000), 2) + ':' +
           pad(Math.floor(ms % 3600000 / 60000), 2) + ':' +
           pad(Math.floor(ms % 60000 / 1000), 2) + ',' +
           pad(ms % 1000, 3);
  }

  /* 00:00:01,000 / 00:00:01.000 / 00:01,000 / 01:02 都能认 */
  function parseTime(str) {
    var m = /(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?/.exec(String(str == null ? '' : str).trim());
    if (!m) return null;
    var h = m[1] ? +m[1] : 0;
    var f = m[4] ? +(m[4] + '00').slice(0, 3) / 1000 : 0;
    return h * 3600 + (+m[2]) * 60 + (+m[3]) + f;
  }

  /* ---------------- 解析 ---------------- */
  function parseSrt(text) {
    var lines = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i].trim();
      if (!line) { i++; continue; }

      // 序号行（有些文件序号和时间行之间没有空行）
      if (/^\d+$/.test(line) && lines[i + 1] && lines[i + 1].indexOf('-->') >= 0) {
        i++;
        line = lines[i].trim();
      }
      if (line.indexOf('-->') < 0) { i++; continue; }

      var parts = line.split('-->');
      var start = parseTime(parts[0]);
      var end = parseTime(parts[1]);
      i++;

      var body = [];
      while (i < lines.length) {
        var l = lines[i];
        if (!l.trim()) break;
        // 没写空行分隔时，靠「序号 + 时间行」判断下一条开始
        if (/^\d+$/.test(l.trim()) && lines[i + 1] && lines[i + 1].indexOf('-->') >= 0) break;
        // 连序号都省了的情况：正文后面直接跟时间行
        if (l.indexOf('-->') >= 0 && parseTime(l.split('-->')[0]) != null) break;
        body.push(l);
        i++;
      }

      if (start == null) continue;
      if (end == null || end <= start) end = start + DEFAULT_DUR;
      out.push({ start: start, end: end, text: body.join('\n').trim(), sel: false });
    }
    return out;
  }

  /* ---------------- 生成 ---------------- */
  function toSrt(cues) {
    return cues.map(function (c, i) {
      var end = c.end > c.start ? c.end : c.start + 0.001;
      return (i + 1) + '\n' + fmt(c.start) + ' --> ' + fmt(end) + '\n' + (c.text || '') + '\n';
    }).join('\n');
  }

  /* ===========================================================
     页面
     =========================================================== */
  var dropEl = document.getElementById('drop');
  var fileEl = document.getElementById('file');
  var fileBar = document.getElementById('fileBar');
  var nameEl = document.getElementById('fname');
  var fileCountEl = document.getElementById('fileCount');
  var fileCard = document.getElementById('fileCard');
  var listEl = document.getElementById('list');
  var emptyEl = document.getElementById('empty');
  var selCountEl = document.getElementById('selCount');
  var shiftEl = document.getElementById('shift');

  var cues = [];

  /* ---------------- 渲染 ---------------- */
  function durText(c) {
    var d = c.end - c.start;
    return (d > 0 ? d.toFixed(2) : '0.00') + 's';
  }

  function timeInput(c, field) {
    var inp = document.createElement('input');
    inp.className = 't-in';
    inp.type = 'text';
    inp.spellcheck = false;
    inp.setAttribute('inputmode', 'numeric');
    inp.value = fmt(c[field]);
    inp.addEventListener('change', function () {
      var v = parseTime(inp.value);
      if (v == null) {
        inp.classList.add('bad');
        Toy.showMsg('msg', '时间码认不出来，写成 00:00:01,000 这样');
        return;
      }
      inp.classList.remove('bad');
      Toy.hideMsg('msg');
      c[field] = v;
      inp.value = fmt(v);
      var dur = inp.parentNode.querySelector('.cue-dur');
      if (dur) {
        dur.textContent = durText(c);
        dur.classList.toggle('err', c.end <= c.start);
      }
    });
    return inp;
  }

  function makeRow(c, i) {
    var el = document.createElement('div');
    el.className = 'cue' + (c.sel ? ' on' : '');

    var pick = document.createElement('label');
    pick.className = 'cue-pick';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!c.sel;
    cb.addEventListener('change', function () {
      c.sel = cb.checked;
      el.classList.toggle('on', cb.checked);
      syncBar();
    });
    pick.appendChild(cb);

    var no = document.createElement('span');
    no.className = 'cue-no';
    no.textContent = i + 1;

    var main = document.createElement('div');
    main.className = 'cue-main';

    var time = document.createElement('div');
    time.className = 'cue-time';
    var arrow = document.createElement('span');
    arrow.className = 'cue-arrow';
    arrow.textContent = '→';
    var dur = document.createElement('span');
    dur.className = 'cue-dur' + (c.end <= c.start ? ' err' : '');
    dur.textContent = durText(c);

    time.appendChild(timeInput(c, 'start'));
    time.appendChild(arrow);
    time.appendChild(timeInput(c, 'end'));
    time.appendChild(dur);

    var ta = document.createElement('textarea');
    ta.className = 'cue-text';
    ta.value = c.text;
    ta.spellcheck = false;
    ta.rows = 1;
    ta.addEventListener('input', function () {
      c.text = ta.value;
      Toy.autoGrow(ta);
    });

    main.appendChild(time);
    main.appendChild(ta);
    el.appendChild(pick);
    el.appendChild(no);
    el.appendChild(main);

    setTimeout(function () { Toy.autoGrow(ta); }, 0);
    return el;
  }

  function render() {
    listEl.innerHTML = '';
    cues.forEach(function (c, i) { listEl.appendChild(makeRow(c, i)); });
    emptyEl.style.display = cues.length ? 'none' : 'block';
    syncBar();
  }

  function syncBar() {
    var n = cues.filter(function (c) { return c.sel; }).length;
    selCountEl.textContent = cues.length
      ? '共 ' + cues.length + ' 条，已选 ' + n + ' 条'
      : '共 0 条';
  }

  function showFile(on) {
    dropEl.style.display = on ? 'none' : '';
    fileBar.style.display = on ? 'flex' : 'none';
  }

  /* ---------------- 操作 ---------------- */
  function loadText(text, name) {
    var list = parseSrt(text);
    if (!list.length) throw new Error('这个文件里没解析出字幕条目，确认一下是不是标准 SRT');
    cues = list;
    nameEl.value = name;
    fileCountEl.textContent = list.length + ' 条';
    showFile(true);
    render();
    Toy.toast('已载入 ' + list.length + ' 条');
  }

  function readText(file) {
    return file.arrayBuffer().then(function (buf) {
      try {
        return new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch (e) {
        try {
          return new TextDecoder('gbk').decode(buf);
        } catch (e2) {
          return new TextDecoder('utf-8').decode(buf);
        }
      }
    });
  }

  function handleFiles(files) {
    if (!files || !files.length) return;
    var f = files[0];
    if (files.length > 1) Toy.toast('一次只编辑一个文件，已取第一个');
    Toy.hideMsg('msg');
    readText(f).then(function (text) {
      try {
        loadText(text, f.name);
      } catch (e) {
        Toy.showMsg('msg', e.message);
      }
    }).catch(function () {
      Toy.showMsg('msg', '文件读不出来，可能不是文本文件');
    });
  }

  function shift(scope) {
    var d = parseFloat(shiftEl.value);
    if (!d || isNaN(d)) { Toy.showMsg('msg', '先在偏移框里填一个秒数，可以是负数'); return; }
    if (Math.abs(d) > MAX_SHIFT) { Toy.showMsg('msg', '偏移量太大了'); return; }
    var hit = 0;
    cues.forEach(function (c) {
      if (scope === 'sel' && !c.sel) return;
      hit++;
      var s = c.start + d;
      var e = c.end + d;
      if (s < 0) { e -= s; s = 0; }     // 撞到 0 就整体停住，时长不变
      c.start = s;
      c.end = e;
    });
    if (!hit) { Toy.showMsg('msg', '没有选中任何条目'); return; }
    Toy.hideMsg('msg');
    render();
    Toy.toast((d > 0 ? '推后 ' : '提前 ') + Math.abs(d) + ' 秒，' + hit + ' 条');
  }

  /* ---------------- 事件绑定 ---------------- */
  fileEl.addEventListener('change', function () {
    handleFiles(fileEl.files);
    fileEl.value = '';
  });

  dropEl.addEventListener('click', function (e) {
    if (e.target === fileEl) return;
    fileEl.click();
  });
  dropEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileEl.click(); }
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    fileCard.addEventListener(ev, function (e) {
      e.preventDefault();
      dropEl.classList.add('over');
      fileCard.classList.add('over');
    });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    fileCard.addEventListener(ev, function (e) {
      e.preventDefault();
      dropEl.classList.remove('over');
      fileCard.classList.remove('over');
    });
  });
  fileCard.addEventListener('drop', function (e) {
    var list = e.dataTransfer && e.dataTransfer.files;
    if (list && list.length) handleFiles(list);
  });

  document.getElementById('repick').addEventListener('click', function () { fileEl.click(); });

  document.getElementById('selAll').addEventListener('click', function () {
    cues.forEach(function (c) { c.sel = true; });
    render();
  });
  document.getElementById('selInv').addEventListener('click', function () {
    cues.forEach(function (c) { c.sel = !c.sel; });
    render();
  });
  document.getElementById('selNone').addEventListener('click', function () {
    cues.forEach(function (c) { c.sel = false; });
    render();
  });

  document.getElementById('delSel').addEventListener('click', function () {
    var n = cues.filter(function (c) { return c.sel; }).length;
    if (!n) { Toy.showMsg('msg', '先勾选要删除的条目'); return; }
    cues = cues.filter(function (c) { return !c.sel; });
    Toy.hideMsg('msg');
    render();
    Toy.toast('已删除 ' + n + ' 条');
  });

  document.getElementById('addCue').addEventListener('click', function () {
    var last = cues[cues.length - 1];
    var start = last ? last.end : 0;
    cues.push({ start: start, end: start + DEFAULT_DUR, text: '', sel: false });
    render();
    var row = listEl.lastElementChild;
    if (row) {
      var ta = row.querySelector('textarea');
      if (ta) { ta.focus(); ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
  });

  document.getElementById('shiftSel').addEventListener('click', function () { shift('sel'); });
  document.getElementById('shiftAll').addEventListener('click', function () { shift('all'); });

  document.getElementById('save').addEventListener('click', function () {
    if (!cues.length) { Toy.showMsg('msg', '没有条目可以导出'); return; }
    var name = (nameEl.value || '').trim() || 'subtitle';
    if (!/\.srt$/i.test(name)) name += '.srt';
    var blob = new Blob([toSrt(cues)], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    Toy.toast('已导出 ' + name);
  });

  /* 拖文件到输入框以外的地方时，别让浏览器直接打开它 */
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  showFile(false);
  render();
})();
