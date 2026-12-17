/* =====================================================================
   离网光伏选型计算器 · Lucian 交互层（行为部分）
   素材：Lucian UX/UI Prompt · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/
   移植元素与许可行：
     #447 · Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447
     #039 · Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
     #031 · Lucian UX/UI Prompt #031 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#031
     #044 · Lucian UX/UI Prompt #044 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#044
     #435 · Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435
   原则：本层不改状态与口径。开关写回 data-theme（app.js 原有处理），分段药丸读 aria-pressed（app.js 原有写入），
         列表框镜像原生 select 并派发原生 change（app.js 的 document 委托照旧接收），
         折叠保留 <details open> 语义，反馈条接管的正是 flash() 的原提示位。脚本缺席时页面原样可用。
   ===================================================================== */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nextFrame(fn) { requestAnimationFrame(function () { requestAnimationFrame(fn); }); }

  /* ---- #447 Day–night dark mode toggle ----
     素材里开关自持状态；本项目已有 data-theme + localStorage + renderAll 链路，故这里只把开关状态
     从 data-theme 单向同步过来（点击仍由 app.js 处理），避免两处状态打架。 */
  function themeSwitch() {
    var b = doc.getElementById('btnTheme');
    if (!b || b.getAttribute('role') !== 'switch') return;
    function sync() { b.setAttribute('aria-checked', html.getAttribute('data-theme') === 'light' ? 'false' : 'true'); }
    sync();
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  }

  /* ---- #039 Sliding pill tabs（只取分段条：药丸拉伸位移 + 键盘 roving 由 app.js 承担） ---- */
  function segment(g) {
    if (!g || g.classList.contains('lx039')) return;
    g.classList.add('lx039');
    var pill = doc.createElement('span');
    pill.className = 'lx039-pill'; pill.setAttribute('aria-hidden', 'true');
    g.insertBefore(pill, g.firstChild);
    var track = new MutationObserver(function () { move(false); });
    var FILTER = ['aria-pressed', 'aria-checked', 'class', 'style'];
    function chips() { return Array.prototype.slice.call(g.querySelectorAll('.chip')); }
    function watch() { chips().forEach(function (c) { track.observe(c, { attributes: true, attributeFilter: FILTER }); }); }
    function move(instant) {
      var t = g.querySelector('.chip[aria-pressed="true"]') || chips()[0];
      if (!t || !t.offsetWidth) return;
      if (instant) pill.style.transition = 'none';
      pill.style.setProperty('--x', t.offsetLeft + 'px');
      pill.style.setProperty('--w', t.offsetWidth + 'px');
      if (instant) { void pill.offsetWidth; pill.style.transition = ''; }
    }
    new MutationObserver(function () { watch(); move(false); }).observe(g, { childList: true });
    watch();
    window.addEventListener('resize', function () { move(true); });
    nextFrame(function () { move(true); });
  }

  /* ---- #031 Custom select listbox（镜像原生 select） ---- */
  var CAR = '<svg class="lx031-car" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 7l4.5 4.5L13.5 7"/></svg>';
  var CHK = '<svg class="lx031-ck" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.5 3.5L14 6"/></svg>';
  function parseText(txt) {
    var s = String(txt || '').trim(), cut = s.indexOf('（');
    if (cut < 0) cut = s.indexOf(' · ');
    if (cut < 0) return { t: s, m: '' };
    return { t: s.slice(0, cut).trim(), m: s.slice(cut).replace(/^（|[）]$|\s*·\s*$/g, '').trim() };
  }
  function tagOf(txt) {
    var m = String(txt || '').match(/\d+(?:\.\d+)?/); // 取名称里的数字段做角标：550 / 30 / 48
    return m ? m[0].replace('.', '').slice(0, 3) : (String(txt || '').trim().charAt(0) || '·');
  }
  function picker(sel) {
    if (!sel || sel.dataset.lx031) return;
    sel.dataset.lx031 = '1';
    var wrap = doc.createElement('div');
    wrap.className = 'ux lx031';
    if (sel.parentNode) sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    var btn = doc.createElement('button');
    btn.type = 'button'; btn.className = 'lx031-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="lx031-tag" aria-hidden="true"></span><span class="lx031-v"></span>' + CAR;
    var tagEl = btn.querySelector('.lx031-tag'), vEl = btn.querySelector('.lx031-v');
    var list = doc.createElement('ul');
    list.className = 'lx031-list'; list.setAttribute('role', 'listbox'); list.tabIndex = -1;
    list.innerHTML = '<li class="lx031-hl" role="presentation" aria-hidden="true"></li>';
    var hl = list.querySelector('.lx031-hl');
    wrap.appendChild(btn); wrap.appendChild(list);
    var uid = 'lx031-' + Math.random().toString(36).slice(2, 7);
    list.id = uid; btn.setAttribute('aria-controls', uid);
    var phOpt = (function () { var o = sel.querySelector('option[value=""]'); return o ? o.textContent : (sel.getAttribute('aria-label') || '请选择'); })();
    var items = [], act = 0, typed = '', tt = 0, open = false;
    function opts() {
      return Array.prototype.slice.call(sel.options).filter(function (o) { return o.value !== ''; });
    }
    function rows() {
      items.forEach(function (li) { li.parentNode && li.parentNode.removeChild(li); });
      items = opts().map(function (o, i) {
        var p = parseText(o.textContent);
        var li = doc.createElement('li');
        li.className = 'lx031-o'; li.id = uid + '-' + i; li.setAttribute('role', 'option');
        li.innerHTML = '<span class="lx031-tag" aria-hidden="true">' + esc(tagOf(p.t)) + '</span>'
          + '<span>' + esc(p.t) + '</span>' + (p.m ? '<small>' + esc(p.m) + '</small>' : '') + CHK;
        li.dataset.v = o.value;
        li.addEventListener('pointermove', function () { act = i; mark(); });
        li.addEventListener('click', function () { choose(i); });
        list.appendChild(li);
        return li;
      });
      sel.setAttribute('aria-label', sel.getAttribute('aria-label') || phOpt);
      btn.setAttribute('aria-label', phOpt);
      label();
    }
    function vis() { return items.filter(function (li) { return !li.hidden; }); }
    function mark(scroll) {
      var v = vis(), i = Math.max(0, v.indexOf(items[act]));
      hl.style.setProperty('--i', i);
      if (items[act]) { list.setAttribute('aria-activedescendant', items[act].id); if (scroll) items[act].scrollIntoView({ block: 'nearest' }); }
    }
    function label() {
      var cur = null;
      opts().forEach(function (o) { if (o.value === sel.value) cur = o; });
      var p = cur ? parseText(cur.textContent) : { t: phOpt, m: '' };
      tagEl.textContent = cur ? tagOf(parseText(cur.textContent).t) : '—';
      tagEl.style.background = cur ? '' : 'var(--ux-surface-3)';
      vEl.innerHTML = '<b>' + esc(p.t) + '</b>' + (p.m ? '<small>' + esc(p.m) + '</small>' : '');
      items.forEach(function (li) { li.setAttribute('aria-selected', String(li.dataset.v === sel.value)); });
    }
    function show(i) {
      act = i; filter(true);
    }
    function filter(keepAct) {
      var v = vis();
      if (!keepAct && v.length) { var cur = v.filter(function (li) { return li.dataset.v === sel.value; })[0]; act = cur ? items.indexOf(cur) : items.indexOf(v[0]); }
      mark(true);
    }
    function openList() {
      open = true; wrap.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); list.classList.add('is-open');
      typed = ''; items.forEach(function (li) { li.hidden = false; });
      filter(false); list.focus({ preventScroll: true });
    }
    function close(refocus) {
      open = false; wrap.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); list.classList.remove('is-open');
      if (refocus) btn.focus({ preventScroll: true });
    }
    function choose(i) {
      var li = items[i]; if (!li) return;
      sel.value = li.dataset.v;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      label(); close(true);
      /* devPick 选完即清空（app.js 原逻辑），故下一帧再同步一次标签 */
      setTimeout(label, 0);
    }
    btn.addEventListener('click', function () { open ? close(true) : openList(); });
    btn.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openList(); }
    });
    list.addEventListener('keydown', function (ev) {
      var v = vis(); if (!v.length) return;
      var at = v.indexOf(items[act]);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); show(items.indexOf(v[Math.min(v.length - 1, at + 1)])); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); show(items.indexOf(v[Math.max(0, at - 1)])); }
      else if (ev.key === 'Home') { ev.preventDefault(); show(items.indexOf(v[0])); }
      else if (ev.key === 'End') { ev.preventDefault(); show(items.indexOf(v[v.length - 1])); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(items.indexOf(v[Math.max(0, at)])); }
      else if (ev.key === 'Escape') { ev.preventDefault(); close(true); }
      else if (ev.key === 'Tab') { close(false); }
      else if (ev.key.length === 1) {
        typed += ev.key.toLowerCase();
        clearTimeout(tt); tt = setTimeout(function () { typed = ''; items.forEach(function (li) { li.hidden = false; }); filter(false); }, 900);
        items.forEach(function (li) {
          var t = li.textContent.toLowerCase();
          li.hidden = typed ? (t.indexOf(typed) < 0 && String(li.dataset.v).toLowerCase().indexOf(typed) !== 0) : false;
        });
        filter(true);
      }
    });
    list.addEventListener('blur', function () { setTimeout(function () { if (!wrap.contains(doc.activeElement)) close(false); }, 0); });
    doc.addEventListener('pointerdown', function (ev) {
      if (open && wrap.isConnected && !wrap.contains(ev.target)) close(false);
    });
    new MutationObserver(function () { rows(); }).observe(sel, { childList: true });
    rows();
    lx031syncers.push(label);
  }
  var lx031syncers = [];
  function syncPickers() { lx031syncers.forEach(function (f) { try { f(); } catch (e) {} }); }

  /* ---- #044 FAQ accordion（落到既有 <details class="adv">，保留 open 语义） ---- */
  function accordion(d) {
    if (!d || d.classList.contains('lx044')) return;
    var sum = d.querySelector('summary');
    if (!sum) return;
    d.classList.add('lx044');
    var pm = doc.createElement('span');
    pm.className = 'lx044-pm'; pm.setAttribute('aria-hidden', 'true');
    sum.appendChild(pm);
    var kids = Array.prototype.slice.call(d.children).filter(function (c) { return c !== sum && !c.classList.contains('lx044-wrap'); });
    if (!kids.length) return;
    var wrap = doc.createElement('div');
    wrap.className = 'lx044-wrap';
    d.insertBefore(wrap, kids[0]);
    kids.forEach(function (k) { wrap.appendChild(k); });
    sum.setAttribute('aria-expanded', d.open ? 'true' : 'false');
    var busy = false;
    function run(from, to, done) {
      if (reduced() || !wrap.animate) { wrap.style.height = ''; busy = false; done && done(); return; }
      busy = true;
      wrap.style.height = from + 'px';
      var a = wrap.animate([{ height: from + 'px', opacity: .3 }, { height: to + 'px', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
      var end = function () { wrap.style.height = ''; busy = false; done && done(); };
      a.onfinish = end; a.oncancel = end;
    }
    sum.addEventListener('click', function (ev) {
      if (busy) { ev.preventDefault(); return; }
      ev.preventDefault();
      if (!d.open) { d.open = true; sum.setAttribute('aria-expanded', 'true'); run(0, wrap.scrollHeight); }
      else { run(wrap.offsetHeight, 0, function () { d.open = false; sum.setAttribute('aria-expanded', 'false'); }); }
    });
    new MutationObserver(function () {
      if (!busy) sum.setAttribute('aria-expanded', d.open ? 'true' : 'false');
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
  }

  /* ---- #435 Toast notifications（接管 app.js 的 flash 提示位 #toast） ----
     素材含 Undo；本项目的提示是动作回执（已复制 / 已导出 / 口径已切），没有可撤销语义，
     故去掉撤销按钮，保留弹起、自绘勾、时间条、叠放、悬停摊开暂停与横甩 dismiss。 */
  var rg = null, toasts = [], spread = false, paused = false, leaveT = 0;
  var LIFE = 4600, BAD = 7000, MAXSTACK = 4, GAP = 8;
  var ICON = {
    info: '<span class="ok"><svg viewBox="0 0 24 24"><path class="draw" d="m6 12.5 4 4 8-9"/></svg></span>',
    warn: '<span class="wn"><svg viewBox="0 0 24 24"><path d="M12 6v8"/><path d="M12 17.6v.4"/></svg></span>',
    error: '<span class="er"><svg viewBox="0 0 24 24"><path d="M8 8l8 8M16 8l-8 8"/></svg></span>'
  };
  function initToast() {
    rg = doc.getElementById('toast');
    if (!rg) return;
    rg.className = 'ux lx435';
    rg.setAttribute('role', 'status');
    rg.setAttribute('aria-live', 'polite');
    rg.addEventListener('pointerenter', function () { clearTimeout(leaveT); setSpread(true); });
    rg.addEventListener('pointerleave', function () {
      clearTimeout(leaveT);
      leaveT = setTimeout(function () { if (!rg.contains(doc.activeElement)) setSpread(false); }, 120);
    });
    rg.addEventListener('focusin', function () { setSpread(true); });
    rg.addEventListener('focusout', function (ev) { if (!rg.contains(ev.relatedTarget)) setSpread(false); });
    rg.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var el = ev.target.closest && ev.target.closest('.lx435-t');
      var t = toasts.filter(function (x) { return x.el === el; })[0];
      if (t) { ev.preventDefault(); dismiss(t); }
    });
  }
  function live() { return toasts.filter(function (t) { return !t.gone; }); }
  function layout() {
    if (!rg) return;
    var a = live(), n = a.length, y = 0;
    for (var k = n - 1; k >= 0; k--) {
      var t = a[k], i = n - 1 - k, h = t.el.offsetHeight || 56;
      t.el.style.setProperty('--y', (spread ? -y : -i * 10) + 'px');
      t.el.style.setProperty('--s', spread ? '1' : String(1 - i * 0.055));
      t.el.style.setProperty('--o', i < MAXSTACK ? 1 : 0);
      t.el.style.zIndex = String(30 - i);
      t.el.classList.toggle('is-back', !spread && i > 0);
      if (spread) y += h + GAP;
    }
    rg.style.height = (spread && n ? y + GAP : 64) + 'px';
  }
  function timer(t) {
    clearTimeout(t.tm);
    t.t0 = Date.now();
    if (!paused) t.tm = setTimeout(function () { dismiss(t); }, t.left);
  }
  function bar(t, ms) {
    var pb = t.el.querySelector('.lx435-pb');
    pb.innerHTML = '<i style="animation-duration:' + ms + 'ms"></i>';
    t.left = ms; timer(t);
  }
  function toast(msg, tone) {
    if (!rg) initToast();
    if (!rg) return;
    tone = tone === 'warn' || tone === 'error' ? tone : 'info';
    var el = doc.createElement('div');
    el.className = 'lx435-t'; el.dataset.tone = tone;
    el.innerHTML = '<span class="lx435-ic" aria-hidden="true">' + ICON[tone] + '</span>'
      + '<span class="lx435-tx"></span>'
      + '<button type="button" class="lx435-x" aria-label="关闭提示"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
      + '<span class="lx435-pb" aria-hidden="true"></span>';
    el.querySelector('.lx435-tx').textContent = String(msg == null ? '' : msg);
    var t = { el: el };
    el.querySelector('.lx435-x').addEventListener('click', function () { dismiss(t); });
    swipe(t);
    toasts.push(t);
    if (!reduced()) {
      el.classList.add('is-in');
      el.style.transition = 'none';
      el.style.setProperty('--y', '84px'); el.style.setProperty('--s', '.9'); el.style.setProperty('--o', '0');
      rg.appendChild(el); void el.offsetWidth; el.style.transition = '';
    } else rg.appendChild(el);
    bar(t, tone === 'info' ? LIFE : BAD);
    var a = live();
    if (a.length > MAXSTACK) dismiss(a[0], 0, true);
    layout();
  }
  function dismiss(t, dir, quiet) {
    if (t.gone) return;
    t.gone = true; clearTimeout(t.tm);
    var el = t.el;
    el.style.pointerEvents = 'none';
    var done = function () { if (el.parentNode) el.parentNode.removeChild(el); var i = toasts.indexOf(t); if (i >= 0) toasts.splice(i, 1); layout(); };
    layout();
    if (reduced() || !el.animate) { done(); return; }
    var y = el.style.getPropertyValue('--y') || '0px', s = parseFloat(el.style.getPropertyValue('--s') || '1');
    if (dir) {
      var dist = 380, v = Math.max(1.2, Math.abs(t.v || 0)), dur = Math.max(160, Math.min(320, dist / v));
      el.classList.add('is-drag');
      el.animate([{ transform: 'translate3d(' + (t.dx || 0) + 'px,' + y + ',0) scale(' + s + ')', opacity: 1 },
        { transform: 'translate3d(' + dir * dist + 'px,' + y + ',0) scale(' + s + ') rotate(' + dir * 6 + 'deg)', opacity: 0 }],
        { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = done;
    } else {
      el.animate([{ opacity: quiet ? 0 : 1 }, { transform: 'translate3d(0,calc(' + y + ' + 14px),0) scale(' + (s * 0.94) + ')', opacity: 0 }],
        { duration: 260, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = done;
    }
  }
  function swipe(t) {
    var el = t.el, on = false, x0 = 0, last = [];
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || (ev.target.closest && ev.target.closest('button')) || t.gone) return;
      on = true; x0 = ev.clientX; t.dx = 0; t.v = 0; last = [[ev.clientX, ev.timeStamp]];
      el.classList.add('is-drag');
      try { el.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    el.addEventListener('pointermove', function (ev) {
      if (!on) return;
      t.dx = ev.clientX - x0;
      last.push([ev.clientX, ev.timeStamp]); if (last.length > 5) last.shift();
      el.style.setProperty('--x', t.dx.toFixed(1) + 'px');
      el.style.opacity = String(Math.max(.35, 1 - Math.abs(t.dx) / 320));
    });
    var end = function () {
      if (!on) return;
      on = false;
      var a = last[0], b = last[last.length - 1];
      t.v = b && a && b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
      el.style.opacity = '';
      if (Math.abs(t.dx) > 80 || Math.abs(t.v) > .6) { dismiss(t, (Math.abs(t.v) > .6 ? t.v : t.dx) > 0 ? 1 : -1); return; }
      el.classList.remove('is-drag'); el.style.setProperty('--x', '0px'); t.dx = 0;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  function setSpread(v) {
    if (spread === v) return;
    spread = v; paused = v;
    if (rg) rg.classList.toggle('is-paused', v);
    toasts.forEach(function (t) {
      if (t.gone) return;
      if (v) { clearTimeout(t.tm); t.left = Math.max(600, t.left - (Date.now() - t.t0)); } else timer(t);
    });
    layout();
  }

  /* ---- 装配 ---- */
  function boot() {
    themeSwitch();
    each(doc.querySelectorAll('.chips[role=radiogroup]'), function (g) {
      if (g.querySelector('[data-mode], [data-tmode]')) segment(g);
    });
    ['citySel', 'devPick', 'modSel'].forEach(function (id) { var s = doc.getElementById(id); if (s) picker(s); });
    each(doc.querySelectorAll('details.adv'), accordion);
    initToast();
    /* 预设 / 恢复默认 / 手改值都不会派发事件，故在交互后一帧同步按钮文案 */
    ['click', 'keyup', 'change'].forEach(function (ev) {
      doc.addEventListener(ev, function () { nextFrame(syncPickers); }, true);
    });
    window.addEventListener('resize', function () { syncPickers(); });
  }
  window.LucianUI = { toast: toast, version: '1.0.0', sync: syncPickers };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
