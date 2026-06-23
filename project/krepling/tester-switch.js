/* ============================================================
   Tester-only view switcher  (NOT client-facing)
   Flips between the full-width hosted checkout and the drawer/store
   build. Hidden by default — a client never sees it. Reveal it with
   the backtick (`) key, or by opening the page with ?test in the URL.
   ============================================================ */
(function () {
  var FILES = [
    { label: 'Full width', file: 'Krepling Pay Checkout - Full Page.html' },
    { label: 'Drawer', file: 'Krepling Pay Checkout - Hi-Fi.html' }
  ];
  var KEY = 'kp-tester-visible';

  function urlFlag() { return /[?&#](test|dev|qa)\b/i.test(location.search + location.hash); }
  function visible() {
    if (urlFlag()) return true;
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  var cur = '';
  try { cur = decodeURIComponent((location.pathname.split('/').pop() || '')); } catch (e) {}

  var css =
    "#kp-tester-switch{position:fixed;left:16px;bottom:16px;z-index:9999;display:none;align-items:center;gap:3px;" +
    "padding:5px;border-radius:11px;background:#1b1b1f;box-shadow:0 10px 30px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.06);" +
    "font-family:ui-monospace,'SF Mono',Menlo,Consolas,monospace;}" +
    "#kp-tester-switch.show{display:flex;}" +
    "#kp-tester-switch .kts-tag{color:#7e7e88;font-size:9px;letter-spacing:.1em;text-transform:uppercase;padding:0 7px 0 5px;}" +
    "#kp-tester-switch .kts-btn{color:#c9c9d2;font-size:11.5px;font-weight:600;padding:6px 11px;border-radius:7px;" +
    "text-decoration:none;white-space:nowrap;transition:background .12s ease,color .12s ease;}" +
    "#kp-tester-switch .kts-btn:hover{background:#2b2b32;color:#fff;}" +
    "#kp-tester-switch .kts-btn.active{background:#8e00e9;color:#fff;}" +
    "#kp-tester-switch .kts-x{color:#6a6a74;font-size:13px;line-height:1;padding:0 7px 0 4px;cursor:pointer;background:none;border:0;}" +
    "#kp-tester-switch .kts-x:hover{color:#c9c9d2;}" +
    "#kp-tester-switch .kts-sep{width:1px;height:20px;background:rgba(255,255,255,.12);margin:0 5px;}" +
    "#kp-tester-switch .kts-sub{color:#c9c9d2;font-size:11px;font-weight:600;padding:6px 11px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:none;cursor:pointer;white-space:nowrap;transition:background .12s ease,color .12s ease,border-color .12s ease;}" +
    "#kp-tester-switch .kts-sub:hover{background:#2b2b32;color:#fff;}" +
    "#kp-tester-switch .kts-sub.on{background:#8e00e9;color:#fff;border-color:transparent;}";
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var bar = document.createElement('div');
  bar.id = 'kp-tester-switch';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML =
    '<span class="kts-tag">QA&nbsp;·&nbsp;view</span>' +
    FILES.map(function (f) {
      var active = cur === f.file;
      return '<a class="kts-btn' + (active ? ' active' : '') + '" href="' + encodeURI(f.file) + '">' + f.label + '</a>';
    }).join('') +
    '<span class="kts-sep"></span>' +
    '<button class="kts-sub" id="ktsSub" type="button"></button>' +
    '<button class="kts-x" type="button" title="Hide (press ` to reopen)" aria-label="Hide">✕</button>';

  function mount() {
    document.body.appendChild(bar);
    apply();
    bar.querySelector('.kts-x').addEventListener('click', function () {
      try { localStorage.setItem(KEY, '0'); } catch (e) {}
      apply();
    });
    var subBtn = bar.querySelector('#ktsSub');
    function subOn() { try { return localStorage.getItem('kp-subs') === '1'; } catch (e) { return false; } }
    function paintSub() { subBtn.textContent = 'Subscriptions: ' + (subOn() ? 'On' : 'Off'); subBtn.classList.toggle('on', subOn()); }
    paintSub();
    subBtn.addEventListener('click', function () {
      try { localStorage.setItem('kp-subs', subOn() ? '0' : '1'); } catch (e) {}
      paintSub();
      if (window.KPSubsApply) window.KPSubsApply();
    });
  }
  function apply() { bar.classList.toggle('show', visible()); }

  document.addEventListener('keydown', function (e) {
    if (e.key !== '`' || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    e.preventDefault();
    try { localStorage.setItem(KEY, visible() ? '0' : '1'); } catch (err) {}
    apply();
  });

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
