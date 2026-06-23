/* ============================================================
   Krepling Pay hi-fi — Tweaks (accent / theme / radius / type)
   Vanilla, persisted to localStorage. Sets CSS vars on :root.
   ============================================================ */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var KEY = 'kp-hifi-tweaks';

  var ACCENTS = [
    { name: 'Krepling', brand: '#8e00e9', press: 'oklch(0.42 0.24 305)', tint: 'oklch(0.96 0.04 305)', tint2: 'oklch(0.92 0.07 305)' },
    { name: 'Indigo', brand: '#3A5BEE', press: '#2944CE', tint: '#E9EDFE', tint2: '#D7DEFC' },
    { name: 'Emerald', brand: '#0E9F6E', press: '#0A7D57', tint: '#E2F5EE', tint2: '#C9ECDD' },
    { name: 'Magenta', brand: '#D6308D', press: '#B01F71', tint: '#FCE7F2', tint2: '#FAD2E6' },
    { name: 'Ink', brand: '#1F1D2B', press: '#000000', tint: '#ECEBF0', tint2: '#DCDAE4' }
  ];

  var DARK_TINTS = {
    '#8e00e9': { tint: 'oklch(0.26 0.10 305)', tint2: 'oklch(0.32 0.12 305)' },
    '#3A5BEE': { tint: '#1E2547', tint2: '#2C3A6E' },
    '#0E9F6E': { tint: '#103328', tint2: '#155141' },
    '#D6308D': { tint: '#3A1730', tint2: '#5A2049' },
    '#1F1D2B': { tint: '#262533', tint2: '#34323F' }
  };

  var defaults = { accent: 0, theme: 'light', radius: 1, type: 'grotesk' };
  var st = load();

  function load() {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, defaults); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  /* ---- apply ---- */
  function applyAccent() {
    var a = ACCENTS[st.accent] || ACCENTS[0];
    root.style.setProperty('--brand', a.brand);
    root.style.setProperty('--brand-press', a.press);
    if (st.theme === 'dark') {
      var d = DARK_TINTS[a.brand] || { tint: '#2A2347', tint2: '#38306A' };
      root.style.setProperty('--brand-tint', d.tint);
      root.style.setProperty('--brand-tint-2', d.tint2);
    } else {
      root.style.setProperty('--brand-tint', a.tint);
      root.style.setProperty('--brand-tint-2', a.tint2);
    }
  }
  function applyTheme() { root.setAttribute('data-theme', st.theme); applyAccent(); }
  function applyRadius() {
    var s = st.radius;
    root.style.setProperty('--r-xl', (22 * s) + 'px');
    root.style.setProperty('--r-lg', (16 * s) + 'px');
    root.style.setProperty('--r-md', (12 * s) + 'px');
    root.style.setProperty('--r-sm', (9 * s) + 'px');
  }
  function applyType() { root.setAttribute('data-type', st.type === 'mono' ? 'mono' : ''); }
  function applyAll() { applyTheme(); applyAccent(); applyRadius(); applyType(); }

  /* ---- build accent swatches ---- */
  var wrap = $('twAccent');
  if (wrap) {
    ACCENTS.forEach(function (a, i) {
      var sw = document.createElement('div');
      sw.className = 'swatch' + (i === st.accent ? ' active' : '');
      sw.style.background = a.brand;
      sw.title = a.name;
      sw.addEventListener('click', function () {
        st.accent = i; save(); applyAccent();
        wrap.querySelectorAll('.swatch').forEach(function (x, j) { x.classList.toggle('active', j === i); });
      });
      wrap.appendChild(sw);
    });
  }

  /* ---- segmented controls ---- */
  function seg(id, key, after) {
    var el = $(id); if (!el) return;
    el.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-v') === String(st[key]));
      b.addEventListener('click', function () {
        st[key] = b.getAttribute('data-v'); save();
        el.querySelectorAll('button').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        if (after) after();
      });
    });
  }
  seg('twTheme', 'theme', applyTheme);
  seg('twType', 'type', applyType);

  /* ---- radius ---- */
  var range = $('twRadius');
  if (range) {
    range.value = st.radius;
    range.addEventListener('input', function () { st.radius = parseFloat(this.value); save(); applyRadius(); });
  }

  /* ---- panel open/close ---- */
  var fab = $('tweakFab'), panel = $('tweakPanel');
  if (fab && panel) {
    fab.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      fab.textContent = panel.hidden ? '✨' : '✕';
    });
  }

  applyAll();
})();
