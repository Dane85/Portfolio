// danewatts.com v2 — Three.js hero: "black belt, night sky".
// A belt tied as a knot, drawn in thousands of points (black with one red bar, like the rank),
// floating in a starfield. Scroll down and the knot comes apart into the stars; move the pointer and it leans.
// Decorative only (aria-hidden). Three.js loads after the page has painted and the browser is idle.
// Skipped with no WebGL or Save-Data; lighter on phones; one still frame with prefers-reduced-motion.
(function () {
  var stage = document.getElementById('stage');
  if (!stage) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;
  var conn = navigator.connection || {};
  if (conn.saveData) return;

  function hasWebGL() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }

  function load() {
    if (!hasWebGL()) return;
    var s = document.createElement('script');
    s.src = 'assets/js/vendor/three-r128.min.js';
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }

  var VERT = [
    'attribute vec3 aDir;',
    'attribute float aSeed;',
    'attribute float aRed;',
    'uniform float uTime;',
    'uniform float uScatter;',
    'uniform float uSize;',
    'uniform float uPR;',
    'uniform vec3 uInk;',
    'uniform vec3 uRed;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  float s = uScatter * uScatter;',
    '  vec3 p = position;',
    '  p += aDir * s * (2.5 + aSeed * 9.0);',
    '  p += 0.025 * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 31.0), sin(uTime * 0.9 + aSeed * 17.0));',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
    '  gl_Position = projectionMatrix * mv;',
    '  gl_PointSize = uSize * uPR * (0.55 + aSeed * 0.9) * (1.0 + aRed * 0.35) / -mv.z;',
    '  vColor = mix(uInk, uRed, aRed);',
    '  vAlpha = (0.55 + 0.45 * sin(uTime * 2.0 + aSeed * 60.0)) * (1.0 - s * 0.55);',
    '}'
  ].join('\n');

  var FRAG = [
    'uniform float uOpacity;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  float d = length(gl_PointCoord - 0.5);',
    '  float a = 1.0 - smoothstep(0.0, 0.5, d);',
    '  a *= a;',
    '  if (a < 0.01) discard;',
    '  gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);',
    '}'
  ].join('\n');

  function init() {
    var THREE = window.THREE; if (!THREE) return;
    var root = document.documentElement;
    var canvas = document.createElement('canvas');
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !small, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { return; }
    var PR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    renderer.setPixelRatio(PR);
    renderer.setClearColor(0x000000, 0);
    stage.appendChild(canvas);

    var narrow = false;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    camera.position.set(0, 0, 11);

    // ---- The knot: a (2,3) torus knot sampled as a thick ribbon of points ----
    var N = small ? 4200 : 11000;
    var pos = new Float32Array(N * 3), dir = new Float32Array(N * 3), seed = new Float32Array(N), red = new Float32Array(N);
    function knot(t, out) {
      var r = 2 + Math.cos(3 * t);
      out.x = r * Math.cos(2 * t); out.y = r * Math.sin(2 * t); out.z = -Math.sin(3 * t) * 1.15;
      return out;
    }
    var a = new THREE.Vector3(), b = new THREE.Vector3(), T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
    for (var i = 0; i < N; i++) {
      var u = Math.random();
      var t = u * Math.PI * 2;
      knot(t, a); knot(t + 0.002, b);
      T.subVectors(b, a).normalize();
      Nn.crossVectors(T, up).normalize(); B.crossVectors(T, Nn).normalize();
      // flat belt cross-section: wide in one direction, thin in the other
      var w = (Math.random() - 0.5) * 0.62, h = (Math.random() - 0.5) * 0.16;
      var x = a.x + Nn.x * w + B.x * h, y = a.y + Nn.y * w + B.y * h, z = a.z + Nn.z * w + B.z * h;
      pos[i * 3] = x * 0.62; pos[i * 3 + 1] = y * 0.62; pos[i * 3 + 2] = z * 0.62;
      // scatter direction: outward and a little random
      var len = Math.sqrt(x * x + y * y + z * z) || 1;
      dir[i * 3] = x / len + (Math.random() - 0.5) * 1.2;
      dir[i * 3 + 1] = y / len + (Math.random() - 0.5) * 1.2;
      dir[i * 3 + 2] = z / len + (Math.random() - 0.5) * 1.2 + 0.6;
      seed[i] = Math.random();
      // The rank bar: one red section of the belt, with a thin white-ish stripe gap in it, plus a few red sparks.
      var bar = (u > 0.06 && u < 0.17) && !(u > 0.085 && u < 0.093);
      red[i] = bar ? 1 : (Math.random() < 0.035 ? 1 : 0);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aRed', new THREE.BufferAttribute(red, 1));
    var uni = {
      uTime: { value: 0 }, uScatter: { value: 0 }, uSize: { value: small ? 70 : 62 }, uPR: { value: PR },
      uInk: { value: new THREE.Color() }, uRed: { value: new THREE.Color() }, uOpacity: { value: 1 }
    };
    var mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni, transparent: true, depthWrite: false });
    var knotPts = new THREE.Points(g, mat);

    // Faint guide line through the middle of the belt
    var linePts = [];
    for (var k = 0; k <= 600; k++) { knot(k / 600 * Math.PI * 2, a); linePts.push(a.clone().multiplyScalar(0.62)); }
    var lineMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.18 });
    var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), lineMat);

    var knotGroup = new THREE.Group();
    knotGroup.add(knotPts, line);
    var holder = new THREE.Group();
    holder.add(knotGroup);
    scene.add(holder);

    // ---- Starfield ----
    var S = small ? 700 : 1800;
    var sp = new Float32Array(S * 3), ss = new Float32Array(S), sr = new Float32Array(S), sd = new Float32Array(S * 3);
    for (var j = 0; j < S; j++) {
      var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), rr = 22 + Math.random() * 40;
      sp[j * 3] = rr * Math.sin(ph) * Math.cos(th); sp[j * 3 + 1] = rr * Math.sin(ph) * Math.sin(th); sp[j * 3 + 2] = rr * Math.cos(ph) - 18;
      ss[j] = Math.random(); sr[j] = Math.random() < 0.06 ? 1 : 0;
    }
    var sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sg.setAttribute('aDir', new THREE.BufferAttribute(sd, 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
    sg.setAttribute('aRed', new THREE.BufferAttribute(sr, 1));
    var suni = {
      uTime: uni.uTime, uScatter: { value: 0 }, uSize: { value: 150 }, uPR: uni.uPR,
      uInk: uni.uInk, uRed: uni.uRed, uOpacity: { value: 0.8 }
    };
    var stars = new THREE.Points(sg, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: suni, transparent: true, depthWrite: false }));
    scene.add(stars);

    // ---- Theme: additive glow at night, normal blending on the cream page ----
    function isDark() {
      var t = root.getAttribute('data-theme');
      if (t) return t === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    function applyTheme() {
      var dark = isDark();
      var blend = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      uni.uInk.value.set(dark ? 0xecebe7 : 0x17171a);
      uni.uRed.value.set(dark ? 0xff5d4f : 0xb42318);
      uni.uOpacity.value = (dark ? 0.95 : 0.85) * (narrow ? 0.6 : 1);
      suni.uOpacity.value = dark ? 0.75 : 0.35;
      lineMat.color.set(dark ? 0xff5d4f : 0xb42318); lineMat.opacity = dark ? 0.22 : 0.16;
      // Only rebuild the materials when the blend mode really changes (a rebuild recompiles shaders and stutters).
      if (mat.blending !== blend) {
        mat.blending = blend; stars.material.blending = blend;
        mat.needsUpdate = true; stars.material.needsUpdate = true;
      }
      if (reduce) draw();
    }
    applyTheme();
    new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', applyTheme);

    // ---- Layout: knot sits right of the headline on wide screens, above it on phones ----
    var lastW = 0, lastH = 0, coarse = window.matchMedia('(pointer: coarse)').matches;
    function size() {
      var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      // Phones resize the viewport when the address bar slides in and out while scrolling.
      // Ignore those small height-only changes so the scene doesn't jump.
      if (coarse && w === lastW && Math.abs(h - lastH) < 160 && lastH) return;
      lastW = w; lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      var wide = w / h > 1.1;
      var halfH = camera.position.z * Math.tan(21 * Math.PI / 180), halfW = halfH * camera.aspect;
      if (wide) { holder.position.set(Math.min(halfW * 0.48, 4.2), 0.5, 0); holder.scale.setScalar(1.1); }
      else {
        // Phones: the hero is taller than the screen, so place the knot in pixels: top-right, beside the name, clear of the intro text.
        var cy = Math.min(215, window.innerHeight * 0.26), cx = w * 0.76, rpx = w * 0.22;
        holder.position.set(halfW * (2 * cx / w - 1), halfH * (1 - 2 * cy / h), 0);
        holder.scale.setScalar((rpx / h) * 2 * halfH / 1.9);
      }
      narrow = !wide;
      applyTheme();
      if (reduce) draw();
    }
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(stage); else window.addEventListener('resize', size);
    size();

    // ---- Input ----
    var mx = 0, my = 0, hero = stage.parentNode;
    window.addEventListener('pointermove', function (e) {
      mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    var scatter = 0;
    function scrollAmount() {
      var h = hero.offsetHeight || window.innerHeight;
      return Math.min(1, Math.max(0, window.scrollY / (h * 0.85)));
    }

    function draw() { renderer.render(scene, camera); }
    stage.classList.add('live');

    if (reduce) { knotGroup.rotation.set(0.15, -0.3, 0.1); draw(); return; }

    // Intro: the knot gathers itself out of the stars on first load
    var intro = 1;
    var visible = true, raf = 0, clock = new THREE.Clock();
    function frame() {
      raf = 0;
      if (!visible || document.hidden) return;
      var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      uni.uTime.value = t;
      intro = Math.max(0, intro - dt * 0.55);
      var target = scrollAmount();
      scatter += (target - scatter) * 0.08;
      uni.uScatter.value = Math.min(1.2, scatter * 1.1 + Math.pow(intro, 2) * 1.2);
      knotGroup.rotation.x = 0.15 + Math.sin(t * 0.21) * 0.22 + scatter * 0.6;
      knotGroup.rotation.y = t * 0.16;
      knotGroup.rotation.z = Math.sin(t * 0.13) * 0.2;
      holder.rotation.y += (mx * 0.35 - holder.rotation.y) * 0.04;
      holder.rotation.x += (my * 0.22 - holder.rotation.x) * 0.04;
      stars.rotation.y = t * 0.008 + mx * 0.04;
      stars.rotation.x = my * 0.03;
      camera.position.z = 11 - scatter * 3;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && !document.hidden) { clock.getDelta(); raf = requestAnimationFrame(frame); } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(stage);
    }
    document.addEventListener('visibilitychange', kick);
    kick();
  }

  function later() {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 }); else setTimeout(load, 400);
  }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
