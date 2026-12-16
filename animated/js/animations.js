/* =========================================================================
   Speer Custom Homes — "Watch it rise" animated edition
   Needs gsap, ScrollTrigger, SplitText (loaded before this file).
   Easing: power3.out (reveals) · none (scrub) · power2.inOut (UI moves).
   Only transform, opacity and clip-path are animated.
   Sections: 1 Setup · 2 Header · 3 Hero build · 4 Trust counters · 5 Intro
             6 Featured homes · 7 Process · 8 Craft · 9 CTA band
             10 Remodels + before/after · 11 Reviews, area · 12 FAQ · 13 Contact
   ========================================================================= */
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;

  /* ---------------------------------------------------------------- 1 Setup */
  gsap.registerPlugin(ScrollTrigger, window.SplitText);
  gsap.defaults({ ease: 'power3.out' });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var mm = gsap.matchMedia();

  /* ---------------------------------------------------------- 3 Hero build */
  /* The hero is a 24 s film of the house being built. Scroll position sets the film's
     playhead (forward and back), eased so it glides; stats, stage nav, floor plan and
     headlines all follow the same smoothed playhead. */
  var STAGES = ['Foundation', 'Structure', 'Exterior', 'Interior', 'Living'];
  var STOPS = [0, 0.045, 0.15, 0.47, 0.79]; /* film progress (0-1) where each stage begins */
  var heroST = null, introPlayed = false;

  if (!reduce) {
    var sec = $('.build');
    var items = $$('.b-item', sec), N = items.length;
    var film = $('.b-film video', sec);
    var dayEl = $('#bDay'), pctEl = $('#bPct'), stEl = $('#bStage');
    var navBtns = $$('.b-nav button', sec), ul = $('.b-ul', sec), bar = $('.b-progress', sec);
    var zones = $$('.b-plan .z', sec), lines = $$('.b-plan .ln', sec), cue = $('.b-cue', sec);
    var heads = [], subs = [];
    var DUR = 24, target = 0, cur = 0, curStage = 0, lastT = -1;

    /* film source: smaller encode on phones */
    var filmUrl = matchMedia('(max-width: 800px)').matches ? 'video/film-sm.mp4' : 'video/film-hd.mp4';
    /* download the whole (small) film once, then scrub it from memory: seeking a blob is instant,
       seeking over the network makes the browser re-request ranges on every scroll tick */
    if (window.fetch && window.URL && URL.createObjectURL) {
      fetch(filmUrl).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (b) { film.src = URL.createObjectURL(b); })
        .catch(function () { film.src = filmUrl; });
    } else { film.src = filmUrl; }
    film.addEventListener('loadedmetadata', function () { DUR = film.duration || DUR; ScrollTrigger.refresh(); });
    film.addEventListener('loadeddata', function () { try { var p = film.play(); if (p && p.then) p.then(function () { film.pause(); film.currentTime = cur; }); } catch (e) {} });

    var stageFor = function (q) { var s = 0; for (var i = 0; i < STOPS.length; i++) if (q >= STOPS[i]) s = i; return s; };

    var splitHeads = function () {
      items.forEach(function (it, i) {
        var h = $('.b-h', it), sp = window.SplitText ? SplitText.create(h, { type: 'words', wordsClass: 'b-w' }) : null;
        heads[i] = sp ? sp.words : [h];
        subs[i] = $('.b-sub', it);
        if (i > 0) { gsap.set(heads[i], { opacity: 0 }); gsap.set(subs[i], { opacity: 0 }); gsap.set(it, { autoAlpha: 0 }); }
      });
    };

    var moveUnderline = function (animate) {
      var b = navBtns[curStage];
      if (!b || getComputedStyle(ul).display === 'none') return;
      gsap.to(ul, { x: b.offsetLeft, width: b.offsetWidth, duration: animate ? 0.3 : 0, ease: 'power2.inOut', overwrite: true });
    };

    var setStage = function (i, first) {
      if (i === curStage && !first) return;
      var prev = curStage; curStage = i;
      if (!first) {
        gsap.to(heads[prev], { opacity: 0, duration: 0.25, overwrite: true });
        gsap.to(subs[prev], { opacity: 0, duration: 0.25, overwrite: true });
        gsap.to(items[prev], { autoAlpha: 0, duration: 0.01, delay: 0.26, overwrite: 'auto' });
        gsap.set(items[i], { autoAlpha: 1 });
        gsap.fromTo(heads[i], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.04, delay: 0.12, overwrite: true });
        gsap.fromTo(subs[i], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, delay: 0.3, overwrite: true });
        gsap.fromTo(stEl, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 });
      }
      stEl.textContent = STAGES[i];
      navBtns.forEach(function (b, j) { b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      zones.forEach(function (z) { z.classList.toggle('on', +z.dataset.s === i); });
      moveUnderline(!first);
    };

    /* one shared ticker: ease the playhead toward the scroll target, then draw everything from it */
    gsap.ticker.add(function () {
      var d = target - cur;
      if (Math.abs(d) < 0.0005) return;
      cur += d * 0.16;
      if (Math.abs(target - cur) < 0.004) cur = target;
      if (film.readyState > 1 && (Math.abs(film.currentTime - cur) > 0.02 || cur === target) && Math.abs(lastT - cur) > 0.001) { film.currentTime = cur; lastT = cur; }
      var q = Math.min(1, Math.max(0, cur / DUR));
      dayEl.textContent = Math.round(q * 240);
      pctEl.textContent = Math.round(q * 100) + '%';
      bar.style.transform = 'scaleX(' + q + ')';
      setStage(stageFor(q));
      if (cue) cue.classList.toggle('gone', q > 0.01);
    });

    var buildHero = function (pct) {
      splitHeads();
      heroST = ScrollTrigger.create({
        trigger: sec, start: 'top top', end: '+=' + pct + '%', pin: true, anticipatePin: 1,
        onUpdate: function (self) { target = self.progress * DUR; },
        onRefresh: function (self) { target = self.progress * DUR; }
      });
      if (!introPlayed) {
        introPlayed = true;
        var intro = gsap.timeline();
        intro.from('header .nav', { y: -20, opacity: 0, duration: 0.6 }, 0)
          .fromTo(heads[0], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.04 }, 0.1)
          .from(['.b-item[data-stage="0"] .eyebrow', subs[0]], { y: 20, opacity: 0, duration: 0.6, stagger: 0.1 }, 0.3)
          .from('.b-hud', { y: 20, opacity: 0, duration: 0.6 }, 0.4)
          .from('.b-cue', { opacity: 0, duration: 0.5 }, 0.7);
        gsap.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, stagger: 0.08, ease: 'power2.inOut', delay: 0.3 });
      }
      curStage = 0; setStage(stageFor(cur / DUR), true);
      return function () { heroST = null; };
    };

    mm.add({ desk: '(min-width: 801px)', mob: '(max-width: 800px)' }, function (ctx) {
      var undo = buildHero(ctx.conditions.mob ? 500 : 800);
      requestAnimationFrame(function () { moveUnderline(false); });
      return undo;
    });

    /* stage nav: click glides the film to that stage */
    navBtns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        if (!heroST) return;
        window.scrollTo({ top: heroST.start + (heroST.end - heroST.start) * (STOPS[i] + 0.015), behavior: 'smooth' });
      });
    });
  }

  /* --------------------------------------------------------------- 2b Header (created after the hero pin so its start includes the pin spacing) */
  /* Transparent over the dark hero, paper with a hairline once the trust strip arrives. */
  var hdr = $('header');
  var syncHdr = function (self) { hdr.classList.toggle('on-dark', !self.isActive); };
  ScrollTrigger.create({
    trigger: '#trust', start: 'top 78px', end: 'max',
    onToggle: syncHdr, onRefresh: syncHdr
  });

  /* ----------------------------------------------------- 4 Trust counters */
  $$('#trust [data-to]').forEach(function (el) {
    if (reduce) return;
    var end = +el.dataset.to, suf = el.dataset.suffix || '', o = { v: 0 };
    el.textContent = '0' + suf;
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: function () {
        gsap.to(o, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v) + suf; } });
      }
    });
  });

  /* --------------------------------------------------------------- 5 Intro */
  if (!reduce && window.SplitText) {
    var introH = $('.intro h2');
    SplitText.create(introH, {
      type: 'lines', autoSplit: true,
      onSplit: function (self) {
        return gsap.from(self.lines, { y: 30, opacity: 0, duration: 0.8, stagger: 0.08, scrollTrigger: { trigger: introH, start: 'top 86%', once: true } });
      }
    });
  }

  /* ------------------------------------------------ 6 Featured homes (x-scroll) */
  mm.add('(min-width: 801px) and (prefers-reduced-motion: no-preference)', function () {
    var projects = $('.projects'), pin = $('.proj-pin'), track = $('.proj-grid');
    projects.classList.add('is-pinned');
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    return function () { projects.classList.remove('is-pinned'); };
  });

  /* ------------------------------------------------------------ 7 Process */
  if (!reduce) {
    gsap.fromTo('.t-line', { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '.steps', start: 'top 68%', end: 'bottom 62%', scrub: 0.5 }
    });
    $$('.step').forEach(function (s) {
      gsap.from(s, { y: 30, opacity: 0, duration: 0.8, scrollTrigger: { trigger: s, start: 'top 72%', once: true } });
      ScrollTrigger.create({ trigger: s, start: 'top 68%', toggleClass: { targets: s, className: 'on' } });
    });
  } else {
    $$('.step').forEach(function (s) { s.classList.add('on'); });
  }

  /* -------------------------------------------------------------- 8 Craft */
  if (!reduce) {
    [['.cr-a', 4], ['.cr-b', 11]].forEach(function (p) {
      var fig = $(p[0]);
      gsap.fromTo($$('img', fig), { yPercent: -p[1] }, {
        yPercent: p[1], ease: 'none',
        scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
    /* finished room wipes away to show the framing underneath */
    var wipe = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.cr-b', start: 'top 70%', end: 'bottom 40%', scrub: true } });
    wipe.fromTo('.cr-over', { clipPath: 'inset(0% 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)', duration: 1 }, 0)
      .to('.cr-cap .c1', { opacity: 0, duration: 0.2 }, 0.3)
      .to('.cr-cap .c2', { opacity: 1, duration: 0.2 }, 0.55);
  }

  /* ---------------------------------------------------------- 9 CTA band */
  if (!reduce) {
    gsap.fromTo('.cta-bg img', { scale: 1 }, {
      scale: 1.14, ease: 'none',
      scrollTrigger: { trigger: '.cta-band', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    if (window.SplitText) {
      var cta = $('.cta-band h2');
      var csp = SplitText.create(cta, { type: 'words', wordsClass: 'b-w' });
      gsap.from(csp.words, { y: 30, opacity: 0, duration: 0.9, stagger: 0.08, scrollTrigger: { trigger: cta, start: 'top 85%', once: true } });
    }
  }

  /* ---------------------------------------- 10 Remodels + before/after sweep */
  if (!reduce) {
    gsap.from('.rm-tile', { y: 30, opacity: 0, duration: 0.8, stagger: 0.08, scrollTrigger: { trigger: '.rm-tiles', start: 'top 85%', once: true } });
    var frame = $('#baFrame'), range = $('#baRange'), sweep = null;
    ScrollTrigger.create({
      trigger: frame, start: 'top 70%', once: true,
      onEnter: function () {
        var o = { v: 50 };
        var apply = function () { frame.style.setProperty('--pos', o.v + '%'); range.value = o.v; };
        sweep = gsap.timeline({ onUpdate: apply })
          .to(o, { v: 85, duration: 0.9, ease: 'power2.inOut' })
          .to(o, { v: 50, duration: 0.9, ease: 'power2.inOut' });
      }
    });
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
      frame.addEventListener(ev, function () { if (sweep) sweep.kill(); }, { once: true, passive: true });
    });
  }

  /* ------------------------------------------------------ 11 Reviews, area */
  if (!reduce) {
    gsap.from('.rev', { y: 30, opacity: 0, duration: 0.8, stagger: 0.1, scrollTrigger: { trigger: '.rev-grid', start: 'top 82%', once: true } });
    gsap.from('.cities li', { y: 16, opacity: 0, duration: 0.7, stagger: 0.06, scrollTrigger: { trigger: '.cities', start: 'top 85%', once: true } });
  }

  /* ----------------------------------------------------------- 12 FAQ */
  $$('.faq details').forEach(function (d) {
    var sum = $('summary', d);
    sum.addEventListener('click', function (e) {
      e.preventDefault();
      if (reduce) { d.open = !d.open; return; }
      gsap.killTweensOf(d);
      if (d.open) {
        gsap.to(d, { height: sum.offsetHeight + 1, duration: 0.3, ease: 'power2.inOut', onComplete: function () { d.open = false; d.style.height = ''; } });
      } else {
        var from = d.offsetHeight;
        d.open = true; d.style.height = 'auto';
        var to = d.offsetHeight;
        gsap.fromTo(d, { height: from }, { height: to, duration: 0.3, ease: 'power2.inOut', onComplete: function () { d.style.height = ''; } });
      }
    });
  });

  /* ------------------------------------------------------------ 13 Contact */
  /* CTA buttons carry data-type so the form opens on the right project type. */
  $$('[data-type]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = $('#t'); if (sel) sel.value = a.getAttribute('data-type');
    });
  });

  /* Images change page height: refresh trigger positions once everything is in. */
  var refresh = function () { ScrollTrigger.refresh(); };
  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
