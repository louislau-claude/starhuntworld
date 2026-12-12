/* 星猎官网
 * 1. 首屏入场：星空 → 神瞳亮起 → 镜头穿过瞳孔 → 进入影片 → Logo 和文案落位。点一下可跳过。
 * 2. 同一次浏览里第二次进来只播短版。
 * 3. 滚动时首屏轻微推远、文案上移淡出；离开首屏后影片暂停，省电。
 * 4. 来源统计 ?src=x|tiktok|yt|fb|ig、访问记录、等待名单登记。只在正式网址发送；不记访客编号。
 * 5. 角色卡默认显示正面封面，电脑上鼠标移上去、手机上点一下才播短片。
 * 动效全部只改 transform / opacity。 */
(function () {
  var CONFIG = window.XL_CONFIG || {};
  var body = document.body;
  var hero = document.querySelector('.hero');
  var film = document.querySelector('.film');
  var filmBox = document.querySelector('.hero-film');
  var copy = document.querySelector('.hero-copy');
  var logo = document.querySelector('.logo');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 首屏封面按屏幕选：电脑横版、手机竖版（和 index.html 里两版视频对应）
  var DESK = '(min-width: 860px) and (min-aspect-ratio: 5/4)';
  if (film) film.setAttribute('poster', window.matchMedia && matchMedia(DESK).matches ? 'assets/img/poster-hero-d.jpg' : 'assets/img/poster-hero-m.jpg');

  // ---------- 入场 ----------
  var seen = false;
  try { seen = !!sessionStorage.getItem('xl-intro'); sessionStorage.setItem('xl-intro', '1'); } catch (e) {}
  if (seen) body.classList.add('intro-short');

  var started = false, doneTimer = 0;
  function play() { if (film) { var p = film.play(); if (p && p.catch) p.catch(function () {}); } }
  function finish() {
    clearTimeout(doneTimer);
    body.classList.add('intro-go', 'intro-done');
  }
  function go() {
    if (started) return;
    started = true;
    play();
    // 先让浏览器算出“隐藏”的起始状态，渐显才会生效。不加这一句，Logo 已经加载好时（缓存、网速快），
    // Logo 和文案偶尔会一开始就直接显示，叠在星空上（12-12 录屏时发现）。
    void body.offsetWidth;
    body.classList.add('intro-go');
    doneTimer = setTimeout(finish, body.classList.contains('intro-short') ? 2200 : 5600);
  }
  if (reduce) { started = true; play(); finish(); }
  else if (logo && !logo.complete) {
    logo.addEventListener('load', go); logo.addEventListener('error', go);
    setTimeout(go, 1500);
  } else go();

  // 入场时点一下 / 滑一下 / 按键：直接跳到结束
  function skip() { if (!body.classList.contains('intro-done')) { body.classList.add('intro-skip'); finish(); } }
  ['pointerdown', 'wheel', 'keydown', 'touchmove'].forEach(function (ev) {
    window.addEventListener(ev, skip, { passive: true });
  });

  // ---------- 声音 ----------
  var sound = document.querySelector('.sound');
  if (sound && film) sound.addEventListener('click', function () {
    film.muted = !film.muted;
    if (!film.muted) play();
    sound.setAttribute('aria-pressed', String(!film.muted));
    sound.querySelector('span').textContent = film.muted ? 'Sound off' : 'Sound on';
  });

  // ---------- 滚动 ----------
  var vh = hero.offsetHeight, ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY, p = Math.min(1, Math.max(0, y / vh));
      var off = y > vh * 0.9;
      if (film && off !== hero.classList.contains('off')) {
        hero.classList.toggle('off', off);
        if (off) film.pause(); else play();
      }
      if (reduce || off) return;
      filmBox.style.transform = 'scale(' + (1 + p * 0.06).toFixed(4) + ')';
      copy.style.transform = 'translate3d(0,' + (-p * 60).toFixed(1) + 'px,0)';
      copy.style.opacity = Math.max(0, 1 - p * 1.5).toFixed(3);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { vh = hero.offsetHeight; onScroll(); });
  document.addEventListener('visibilitychange', function () {
    if (!film) return;
    if (document.hidden) film.pause(); else if (!hero.classList.contains('off')) play();
  });

  // ---------- 短片（出手、禁区深处）：滚到眼前才加载和播放，离开就暂停（手机上同时只解码看得见的那一条） ----------
  var clips = document.querySelectorAll('.shot .clip, .hunted-film .clip');
  if ('IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.55) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: [0, 0.55] });
    clips.forEach(function (v) { cio.observe(v); });
    // 浮岛的漂浮动画只在看得见时运行
    var isles = document.querySelector('.isles');
    if (isles) new IntersectionObserver(function (es) { isles.classList.toggle('live', es[0].isIntersecting); }).observe(isles);
    // 等待名单背景只在看得见时缓慢推近
    var join = document.querySelector('.join');
    if (join) new IntersectionObserver(function (es) { join.classList.toggle('live', es[0].isIntersecting); }).observe(join);
  }

  // ---------- 角色卡：默认显示正面封面；电脑上鼠标移上去、手机上点一下才播，移开或滑走就停 ----------
  var cards = document.querySelectorAll('.card');
  var hover = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  function cardPlay(c, on) {
    var v = c.querySelector('.clip');
    if (!v) return;
    if (on) {
      cards.forEach(function (o) { if (o !== c && o.classList.contains('playing')) cardPlay(o, false); });
      c.classList.add('playing');
      var p = v.play();
      if (p && p.catch) p.catch(function () { c.classList.remove('playing'); });
    } else {
      c.classList.remove('playing');
      if (!v.paused) v.pause();
    }
  }
  cards.forEach(function (c) {
    if (hover) {
      c.addEventListener('mouseenter', function () { cardPlay(c, true); });
      c.addEventListener('mouseleave', function () { cardPlay(c, false); });
    } else {
      c.addEventListener('click', function () { cardPlay(c, !c.classList.contains('playing')); });
    }
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cardPlay(c, !c.classList.contains('playing')); }
    });
  });
  if ('IntersectionObserver' in window) {
    var cardIo = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) cardPlay(e.target, false); }); });
    cards.forEach(function (c) { cardIo.observe(c); });
  }

  // ---------- 往下滚时各段淡入 ----------
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  document.querySelectorAll('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  // ---------- 数据：来源、访问记录、等待名单（不记访客编号，12-12 总负责验收要求） ----------
  // 只有正式网址才发送：本机和局域网预览（file://、localhost、192.168.x.x 等、*.local）不发，免得测试数据混进表里
  var LIVE = !!CONFIG.formEndpoint && /^https?:$/.test(location.protocol) &&
    !/^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|.*\.local)$/.test(location.hostname);
  try { localStorage.removeItem('xl-visitor'); } catch (e) {} // 清掉旧版样片留下的访客编号
  // 来源标记：从 ?src=tiktok 这类链接第一次进站时记下来，之后的登记都带上
  function source() {
    try {
      var s = localStorage.getItem('xl-src');
      var m = /[?&](?:src|utm_source)=([A-Za-z0-9_-]{1,20})/.exec(location.search);
      if (m && !s) { s = m[1].toLowerCase(); localStorage.setItem('xl-src', s); }
      return s || '';
    } catch (e) { return ''; }
  }
  // 从哪个网站点过来的（只记域名）
  function refHost() {
    try {
      var h = document.referrer ? new URL(document.referrer).hostname : '';
      return h === location.hostname ? '' : h;
    } catch (e) { return ''; }
  }
  function send(data) {
    if (!LIVE) return Promise.resolve(null);
    data.site = 'starhunt';
    data.page = location.pathname;
    data.src = source();
    // 用 text/plain 发送，避免 Google 脚本不支持的跨域预检
    return fetch(CONFIG.formEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data), keepalive: true
    });
  }
  // 访问记录：每次打开记一条（同一次浏览里刷新不重复记）
  source();
  try {
    var pvKey = 'xl-pv:' + location.pathname + location.search;
    if (!sessionStorage.getItem(pvKey)) {
      sessionStorage.setItem(pvKey, '1');
      var pv = send({ type: 'visit', ref: refHost() });
      if (pv && pv.catch) pv.catch(function () {});
    }
  } catch (e) {}

  // 等待名单
  var form = document.querySelector('.join-form'), msg = document.querySelector('.join-msg');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = form.querySelector('input'), btn = form.querySelector('button');
    var email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      msg.className = 'join-msg bad';
      msg.textContent = 'Please enter a valid email. 请填写正确的邮箱。';
      input.focus();
      return;
    }
    btn.disabled = true;
    var ok = function () {
      form.classList.add('sent');
      msg.className = 'join-msg ok';
      msg.textContent = LIVE
        ? 'You are on the list. 已加入等待名单。'
        : '预览模式：本机预览不会真的发送。';
    };
    var fail = function () {
      btn.disabled = false;
      msg.className = 'join-msg bad';
      msg.textContent = 'Something went wrong. Please try again. 没有发送成功，请再试一次。';
    };
    // Google 脚本跨域读不到返回内容，只要请求发出去没报错就算成功
    send({ type: 'waitlist', email: email, lang: navigator.language || '' }).then(ok, fail);
  });

})();

/* 电脑上用鼠标也能横向翻：按住拖动，或点两侧箭头（Louis 2026-11-24：横向展示划不动） */
(function () {
  if (!window.matchMedia || !matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('.isles, .rail, .shots, .phones, .frames').forEach(function (el) {
    var down = false, moved = false, x0 = 0, s0 = 0;
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return; var d = e.clientX - x0;
      if (Math.abs(d) > 4) { moved = true; el.classList.add('dragging'); }
      if (moved) el.scrollLeft = s0 - d;
    });
    window.addEventListener('pointerup', function () { down = false; el.classList.remove('dragging'); });
    el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    function arrows() {
      var need = el.scrollWidth > el.clientWidth + 8, wrap = el.parentNode.querySelector(':scope > .arrows[data-for="' + cls + '"]');
      if (need && !wrap) {
        wrap = document.createElement('div'); wrap.className = 'arrows'; wrap.setAttribute('data-for', cls);
        [-1, 1].forEach(function (dir) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'arrow'; b.setAttribute('aria-label', dir < 0 ? 'Previous' : 'Next'); b.textContent = dir < 0 ? '\u2190' : '\u2192';
          b.addEventListener('click', function () { el.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: 'smooth' }); });
          wrap.appendChild(b);
        });
        el.insertAdjacentElement('afterend', wrap);
      } else if (!need && wrap) wrap.remove();
    }
    var cls = el.className.split(' ')[0];
    arrows(); window.addEventListener('resize', arrows);
  });
})();
