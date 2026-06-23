/* ============================================================
   Krepling Pay demo — storefront + navigation
   ============================================================ */
(function () {
  var KP = window.KP;

  // shared session state
  var state = window.KPState = {
    product: null,
    size: null,
    shippingPence: 0,        // free shipping
    loggedIn: false,
    bag: [],                 // [{ product, size, qty }]
    checkoutItems: [],       // what the open sheet is paying for
    checkoutSource: null,    // 'buynow' | 'bag'
  };

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- screens ---------- */
  var screens = ['screen-store', 'screen-product', 'screen-success', 'screen-portal'];
  function show(id) {
    screens.forEach(function (s) { $(s).hidden = (s !== id); });
    var el = $(id);
    if (el) el.scrollTop = 0;
  }
  window.KPShow = show;

  /* ---------- demo note (optional; absent in test-ready builds) ---------- */
  (function () {
    var note = $('demoNote'), head = $('dnHead'), toggle = $('dnToggle');
    if (!note || !head) return;
    function setNote(collapsed) {
      note.classList.toggle('collapsed', collapsed);
      if (toggle) toggle.textContent = collapsed ? '+' : '–';
    }
    setNote(window.innerWidth < 900);
    head.addEventListener('click', function () {
      setNote(!note.classList.contains('collapsed'));
    });
  })();

  /* ---------- build storefront grid ---------- */
  function shotMarkup(p) {
    return '<div class="ph-shot"><div class="glyph">' + p.glyph + '</div>product shot</div>';
  }

  function buildGrid() {
    var grid = $('productGrid');
    grid.innerHTML = '';
    KP.products.forEach(function (p, i) {
      var tile = document.createElement('div');
      tile.className = 'tile';
      var skClass = ['sk', 'sk--b', 'sk--c', 'sk'][i % 4];
      tile.innerHTML =
        '<div class="shot ' + skClass + '">' + shotMarkup(p) + '</div>' +
        '<div class="name">' + p.name + '</div>' +
        '<div class="meta"><span class="price">' + KP.fmt(p.price) + '</span>' +
        '<span class="stars">' + p.rating + '</span></div>';
      tile.addEventListener('click', function () { openProduct(p.id); });
      grid.appendChild(tile);
    });
  }

  /* ---------- product page ---------- */
  function openProduct(id) {
    var p = KP.findProduct(id);
    state.product = p;
    state.size = null;

    $('prodShot').innerHTML = shotMarkup(p);
    $('prodName').textContent = p.name;
    $('prodSub').textContent = p.sub;
    $('prodPrice').textContent = KP.fmt(p.price);
    $('prodDesc').textContent = p.desc;

    var row = $('sizeRow');
    row.innerHTML = '';
    p.sizes.forEach(function (sz, i) {
      var c = document.createElement('div');
      var skClass = ['sk', 'sk--b', 'sk--c'][i % 3];
      c.className = 'chip ' + skClass;
      c.textContent = sz;
      if (p.soldOut.indexOf(sz) !== -1) {
        c.setAttribute('aria-disabled', 'true');
      } else {
        c.addEventListener('click', function () {
          row.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('selected'); });
          c.classList.add('selected');
          state.size = sz;
        });
      }
      row.appendChild(c);
    });

    show('screen-product');
  }

  $('prodBack').addEventListener('click', function () { show('screen-store'); });

  /* ---------- bag ---------- */
  function ensureSize() {
    if (state.size) return state.size;
    var firstFree = state.product.sizes.find(function (s) {
      return state.product.soldOut.indexOf(s) === -1;
    });
    state.size = firstFree;
    $('sizeRow').querySelectorAll('.chip').forEach(function (c) {
      if (c.textContent === firstFree) c.classList.add('selected');
    });
    return firstFree;
  }

  function updatePip() {
    var qty = state.bag.reduce(function (n, r) { return n + r.qty; }, 0);
    var b = $('cartCount');
    b.textContent = qty;
    b.style.display = qty ? '' : 'none';
  }
  updatePip();

  function addToBag(product, size) {
    var existing = state.bag.find(function (r) { return r.product.id === product.id && r.size === size; });
    if (existing) existing.qty += 1;
    else state.bag.push({ product: product, size: size, qty: 1 });
    updatePip();
  }

  $('addBag').addEventListener('click', function () {
    var sz = ensureSize();
    addToBag(state.product, sz);
    var btn = $('addBag');
    btn.textContent = 'Added to bag ✓';
    setTimeout(function () { btn.textContent = 'Add to bag'; }, 1200);
  });

  // tap the bag icon → checkout the whole bag
  $('cartBtn').addEventListener('click', function () {
    if (!state.bag.length) return;
    state.checkoutItems = state.bag.slice();
    state.checkoutSource = 'bag';
    window.KPOpenSheet();
  });

  /* ---------- buy now → open checkout ---------- */
  $('buyNow').addEventListener('click', function () {
    var sz = ensureSize();
    state.checkoutItems = [{ product: state.product, size: sz, qty: 1 }];
    state.checkoutSource = 'buynow';
    window.KPOpenSheet();
  });

  /* ---------- success ---------- */
  function goStore() { show('screen-store'); buildGrid(); }
  $('backToStore').addEventListener('click', goStore);
  var successHome = $('successHome'); if (successHome) successHome.addEventListener('click', goStore);
  var successShopTop = $('successShopTop'); if (successShopTop) successShopTop.addEventListener('click', goStore);

  // expose for checkout.js to render receipt
  window.KPShowSuccess = function (detail) {
    var its = state.checkoutItems || [];
    var qty = its.reduce(function (n, r) { return n + r.qty; }, 0);
    var itemLabel = its.length === 1
      ? its[0].product.name + ' · size ' + its[0].size + (its[0].qty > 1 ? '  ×' + its[0].qty : '')
      : qty + ' items';
    var r = $('receipt');
    r.innerHTML =
      '<div class="rrow"><span class="rlab">' + (its.length === 1 ? 'Item' : 'Items') + '</span><span>' + itemLabel + '</span></div>' +
      '<div class="rrow"><span class="rlab">Paid with</span><span>' + detail.method + '</span></div>' +
      '<div class="rrow"><span class="rlab">Deliver to</span><span>' + detail.address + '</span></div>' +
      '<div class="rrow b"><span>Total</span><span>' + KP.fmt(detail.total) + '</span></div>';
    if (window.KPAfterSuccess) window.KPAfterSuccess(detail);
    if (state.checkoutSource === 'bag') { state.bag = []; updatePip(); }
    show('screen-success');
  };

  /* ---------- init ---------- */
  buildGrid();
  show('screen-store');
})();
