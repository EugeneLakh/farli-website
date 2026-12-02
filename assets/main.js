(function () {
  'use strict';

  var calm = false;
  try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  // ---- Hero wall: tiles are laid one by one, then lean towards the pointer ----
  var wall = document.getElementById('wall');
  var gsap = window.gsap;
  if (wall && gsap && !calm) {
    var tiles = [].slice.call(wall.querySelectorAll('.tile'));
    // laid like a tiler would: row by row, each one tipping into place
    gsap.from(tiles, { rotationX: -80, y: -18, opacity: 0, transformOrigin: '50% 0%', duration: 0.5, ease: 'back.out(1.6)', stagger: { each: 0.045, from: 'start' }, clearProps: 'all' });
    gsap.from('.hero-text > *', { y: 16, opacity: 0, duration: 0.5, ease: 'power2.out', stagger: 0.07, clearProps: 'all' });
    var tiltX = gsap.quickTo(wall, 'rotationY', { duration: 0.5, ease: 'power2.out' });
    var tiltY = gsap.quickTo(wall, 'rotationX', { duration: 0.5, ease: 'power2.out' });
    var wrap = wall.parentNode;
    wrap.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var b = wrap.getBoundingClientRect();
      tiltX(((e.clientX - b.left) / b.width - 0.5) * 10);
      tiltY(-((e.clientY - b.top) / b.height - 0.5) * 10);
    });
    wrap.addEventListener('pointerleave', function () { tiltX(0); tiltY(0); });
    // a painted tile turns over when touched, just for the pleasure of it
    tiles.forEach(function (t) {
      if (t.classList.contains('tile-app')) return;
      t.addEventListener('pointerenter', function () {
        if (gsap.isTweening(t)) return;
        gsap.fromTo(t, { rotationY: 0 }, { rotationY: 180, duration: 0.5, ease: 'power2.inOut', onComplete: function () { gsap.set(t, { clearProps: 'transform' }); } });
      });
    });
  }

  // ---- Easter egg: tap the F in the footer three times ----
  var logo = document.getElementById('egg-logo');
  var egg = document.getElementById('egg');
  if (logo && egg) {
    var taps = 0, tapTimer, hideTimer;
    logo.addEventListener('mousedown', function (e) { e.preventDefault(); });
    logo.addEventListener('click', function () {
      taps += 1;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(function () { taps = 0; }, 1200);
      if (taps >= 3) {
        taps = 0;
        egg.hidden = true;
        void egg.offsetWidth;
        egg.hidden = false;
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () { egg.hidden = true; }, 5200);
        if (window.farliTrack) window.farliTrack('easter_egg_found');
      }
    });
  }
  // ---- Header line once the page has moved ----
  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  function queueScroll() {}
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', (window.pageYOffset || 0) > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---- Back to top ----
  var toTop = document.getElementById('to-top');
  if (toTop) {
    window.addEventListener('scroll', function () { toTop.hidden = (window.pageYOffset || 0) < (window.innerHeight || 800); }, { passive: true });
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  }
  // ---- Header: mark the section on screen ----
  var navLinks = [].slice.call(document.querySelectorAll('.nav .navlink'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var sec = document.getElementById(a.getAttribute('href').slice(1));
      if (sec) spy.observe(sec);
    });
  }
  var cards = [].slice.call(document.querySelectorAll('.app'));

  // ---- App filter ----
  var filters = [].slice.call(document.querySelectorAll('.filter'));
  var filterStatus = document.getElementById('filter-status');
  var search = document.getElementById('app-search');
  var empty = document.getElementById('apps-empty');
  var kindNow = 'all';
  // what the search looks through: the category, the name, the platforms and the description of each card
  var haystack = cards.map(function (card) { return (card.getAttribute('data-kind') + ' ' + card.querySelector('.app-body').textContent).toLowerCase().replace(/\s+/g, ' '); });
  function applyFilter(kind) {
    if (kind) kindNow = kind;
    var words = search ? search.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
    var shown = 0;
    cards.forEach(function (card, i) {
      var on = (kindNow === 'all' || card.getAttribute('data-kind') === kindNow) &&
        words.every(function (w) { return haystack[i].indexOf(w) !== -1; });
      card.hidden = !on;
      if (on) shown += 1;
    });
    filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === kindNow)); });
    if (empty) empty.hidden = shown > 0;
    if (filterStatus) filterStatus.textContent = shown + (shown === 1 ? ' app shown' : ' apps shown');
    queueScroll();
  }
  if (search) {
    var searchTimer;
    search.addEventListener('input', function () {
      applyFilter();
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { if (search.value && window.farliTrack) window.farliTrack('apps_search'); }, 1500);
    });
    // "/" jumps to the search, like on many sites
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      search.focus();
    });
  }
  if (empty) empty.querySelector('[data-reset]').addEventListener('click', function () {
    if (search) search.value = '';
    applyFilter('all');
    if (search) search.focus();
  });
  window.__farliFilter = applyFilter;
  filters.forEach(function (b) {
    var kind = b.getAttribute('data-filter');
    var count = b.querySelector('.n');
    if (count) count.textContent = kind === 'all' ? cards.length : cards.filter(function (c) { return c.getAttribute('data-kind') === kind; }).length;
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return;
      // cards slide to their new places where the browser supports view transitions
      if (!calm && document.startViewTransition) document.startViewTransition(function () { applyFilter(kind); });
      else applyFilter(kind);
      if (window.farliTrack) window.farliTrack('apps_filter', { kind: kind });
    });
  });
  // ---- App details: screens, description, Notify me ----
  var viewer = document.getElementById('viewer');
  if (viewer && viewer.showModal) {
    var vImg = viewer.querySelector('.viewer-stage img');
    var vIcon = viewer.querySelector('.viewer-icon');
    var vChips = viewer.querySelector('.viewer-chips');
    var vDesc = viewer.querySelector('.viewer-desc');
    var vNotify = viewer.querySelector('.viewer-notify');
    var vShare = viewer.querySelector('.viewer-share');
    var shareTimer;
    var vTitle = viewer.querySelector('.viewer-title');
    var vCap = viewer.querySelector('.viewer-cap');
    var vPrev = viewer.querySelector('[data-prev]');
    var vNext = viewer.querySelector('[data-next]');
    var shots = [], at = 0, opener = null;
    var render = function (dir) {
      var s = shots[at];
      // Load the picture first and only then show it: otherwise the previous app's screen
      // stays visible for a moment while the new one downloads.
      var want = s.src;
      vImg.style.setProperty('--dir', dir || 1);
      vImg.classList.remove('swap');
      vImg.style.visibility = 'hidden';
      var pre = new Image();
      pre.onload = pre.onerror = function () {
        if (!shots[at] || shots[at].src !== want) return; // the reader has already moved on
        vImg.src = want;
        vImg.style.visibility = '';
        if (dir) { void vImg.offsetWidth; vImg.classList.add('swap'); }
      };
      pre.src = want;
      vImg.alt = s.alt;
      vCap.textContent = '';
      if (s.concept) { // a drawn concept, not a screenshot of the running app
        var badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'Concept';
        vCap.appendChild(badge);
      }
      vCap.appendChild(document.createTextNode(s.alt + (shots.length > 1 ? ' · ' + (at + 1) + ' / ' + shots.length : '')));
      vPrev.hidden = vNext.hidden = shots.length < 2;
    };
    var step = function (d) { if (shots.length < 2) return; at = (at + d + shots.length) % shots.length; render(d); };
    [].slice.call(document.querySelectorAll('button.shot')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        try { shots = JSON.parse(btn.getAttribute('data-shots')); } catch (e) { shots = []; }
        if (!shots.length) return;
        at = 0; opener = btn;
        vTitle.textContent = btn.getAttribute('data-app');
        var card = btn.closest('.app');
        var icon = btn.querySelector('.app-icon');
        vIcon.src = icon.src;
        vIcon.style.imageRendering = icon.style.imageRendering;
        vChips.innerHTML = card.querySelector('.chips').innerHTML;
        vDesc.textContent = card.querySelector('.app-body p').textContent;
        var link = card.querySelector('.app-foot a');
        vNotify.href = link.href;
        vNotify.setAttribute('aria-label', link.getAttribute('aria-label'));
        render(0);
        viewer.showModal();
        // the address now points at this app, so it can be copied or shared
        try { history.replaceState(null, '', '#' + card.id); } catch (e) {}
        shots.slice(1).forEach(function (x) { new Image().src = x.src; }); // the other screens are ready when the arrows are used
        if (window.farliTrack) window.farliTrack('screenshot_open', { app: btn.getAttribute('data-app') });
      });
    });
    vShare.addEventListener('click', function () {
      var url = location.href, title = vTitle.textContent + ' · FARLI';
      var done = function (text) {
        vShare.textContent = text;
        clearTimeout(shareTimer);
        shareTimer = setTimeout(function () { vShare.textContent = 'Share'; }, 1800);
      };
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { done('Link copied'); }, function () { done('Copy failed'); });
      } else done('Copy the address bar');
    });
    // a link like farli.net/#app-sweeper opens that app straight away
    var openFromHash = function () {
      var m = /^#(app-[\w-]+)$/.exec(location.hash);
      var card = m && document.getElementById(m[1]);
      if (!card || viewer.open) return;
      if (card.hidden) { if (search) search.value = ''; applyFilter('all'); }
      card.scrollIntoView({ block: 'center' });
      card.classList.remove('flash');
      void card.offsetWidth;
      card.classList.add('flash');
      var b = card.querySelector('button.shot');
      if (b) b.click();
    };
    window.addEventListener('hashchange', openFromHash);
    setTimeout(openFromHash, 0);
    vPrev.addEventListener('click', function () { step(-1); });
    vNext.addEventListener('click', function () { step(1); });
    viewer.querySelector('[data-close]').addEventListener('click', function () { viewer.close(); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });
    var touchX = null;
    viewer.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX; touchX = null;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    });
    viewer.addEventListener('close', function () {
      vImg.style.visibility = 'hidden'; // nothing of this app is left for the next one to flash
      vImg.removeAttribute('src');
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (opener) opener.focus();
    });
  }
  // ---- Phone menu ----
  var menuBtn = document.getElementById('menu-btn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
  }

  try {
    console.log('%cFARLI', 'font:700 20px sans-serif;letter-spacing:.2em;color:#9FB4E8',
      '\nHello, curious one. Made in Lisbon. help@farli.net');
  } catch (e) {}})();
