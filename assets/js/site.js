// danewatts.com v2 — page behaviour: theme, menu, header, reveals, timeline fill, card tilt, counters, copy.
(function () {
  var root = document.documentElement;
  root.classList.add('rv-ready'); // reveal animations only switch on once this script runs
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Theme toggle (same storage key as v1, so returning visitors keep their choice)
  document.getElementById('themeBtn').addEventListener('click', function () {
    var dark = root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches;
    var next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // Mobile menu
  var btn = document.getElementById('menuBtn'), drawer = document.getElementById('drawer');
  btn.addEventListener('click', function () {
    var open = drawer.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    header.classList.add('solid');
  });
  drawer.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { drawer.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  });

  // Header turns solid once you leave the top of the hero; nav highlights the current section
  var header = document.getElementById('siteHeader');
  var roles = document.getElementById('roles');
  var ticking = false;
  function onScroll() {
    ticking = false;
    header.classList.toggle('solid', window.scrollY > 40 || drawer.classList.contains('open'));
    if (roles) {
      var r = roles.getBoundingClientRect(), vh = window.innerHeight;
      var p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.7 - r.top) / r.height));
      roles.style.setProperty('--p', p.toFixed(3));
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  var links = {};
  document.querySelectorAll('nav.main a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  function clearNav() { Object.keys(links).forEach(function (k) { links[k].classList.remove('on'); links[k].removeAttribute('aria-current'); }); }

  if ('IntersectionObserver' in window) {
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        clearNav();
        var a = links[e.target.id];
        if (a) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { navObs.observe(s); });

    // Reveal on scroll
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        revObs.unobserve(e.target);
        e.target.querySelectorAll('[data-count]').forEach(countUp);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.rv').forEach(function (el) { revObs.observe(el); });
  } else {
    document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); });
  }

  // Count-up numbers (text is already correct in the HTML; this only animates it)
  function countUp(el) {
    if (reduce) return;
    var to = +el.getAttribute('data-count'), from = +(el.getAttribute('data-from') || 0);
    var suffix = el.getAttribute('data-suffix') || '', t0 = 0, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e) + suffix;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Card tilt and pointer light (mouse/trackpad only)
  if (fine && !reduce) {
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * 6).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 8).toFixed(2) + 'deg) translateZ(0)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transition = 'transform .5s cubic-bezier(.2,.7,.1,1), border-color .3s, box-shadow .3s';
        card.style.transform = '';
        setTimeout(function () { card.style.transition = ''; }, 500);
      });
    });
  }

  // Logo / "back to top": always scroll right to the top, even when the address already ends in #top.
  // Ctrl/Cmd/Shift/middle-click keep their normal browser behaviour.
  document.querySelectorAll('a[href="#top"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      drawer.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
      if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (err) {} }
      window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
      // Move keyboard focus to the name only once the scroll has finished, so nothing interrupts it.
      var done = false;
      function arrive() {
        if (done) return; done = true;
        window.removeEventListener('scrollend', arrive);
        if (window.scrollY > 2) window.scrollTo(0, 0); // belt and braces: land exactly at the top
        onScroll(); clearNav();
        var h1 = document.querySelector('.hero h1');
        if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
      }
      if ('onscrollend' in window) window.addEventListener('scrollend', arrive);
      setTimeout(arrive, reduce ? 0 : 1200);
    });
  });

  // Copy email
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy'), label = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () {
        b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = label; }, 1600);
      }, function () { window.location.href = 'mailto:' + t; });
    });
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
