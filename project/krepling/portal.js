/* ============================================================
   Krepling Pay demo — shopper portal (post-purchase account)
   ============================================================ */
(function () {
  var KP = window.KP;
  var state = window.KPState;
  var $ = function (id) { return document.getElementById(id); };

  function brandName(b) { return b === 'visa' ? 'Visa' : b === 'mc' ? 'Mastercard' : b === 'amex' ? 'Amex' : 'Card'; }
  function esc(s) { return String(s == null ? '' : s); }

  /* ---- build the (auto-created or existing) account from the purchase ---- */
  function makeOrder(detail) {
    var its = state.checkoutItems || [];
    return {
      ref: 'KP-' + String(Date.now()).slice(-6),
      items: its.map(function (r) {
        return { name: r.product.name, size: r.size, qty: r.qty, price: r.product.price * r.qty };
      }),
      total: detail.total,
      method: detail.method,
      address: detail.addressFull || detail.address,
      eta: 'Arrives Wed–Thu · free delivery',
      status: 'Confirmed'
    };
  }

  window.KPAfterSuccess = function (detail) {
    var order = makeOrder(detail);

    if (state.loggedIn) {
      state.account = {
        name: KP.knownAccount.name,
        email: KP.knownAccount.email,
        isNew: false,
        cards: KP.knownAccount.cards.map(function (c) {
          return { label: brandName(c.brand) + ' •••• ' + c.last4, sub: 'Expires ' + c.exp, def: c.default };
        }),
        addresses: KP.knownAccount.addresses.map(function (a) {
          return { label: a.label, sub: a.street + ', ' + a.town + ' ' + a.postcode, def: a.default };
        }),
        orders: [order]
      };
    } else {
      state.account = {
        name: detail.name || 'New customer',
        email: detail.email || '—',
        isNew: true,
        cards: [{ label: detail.method, sub: detail.cardExp ? 'Expires ' + detail.cardExp : 'Saved from this order', def: true }],
        addresses: [{ label: 'Home', sub: detail.addressFull || detail.address, def: true }],
        orders: [order]
      };
    }

    // success-screen messaging
    var a = state.account;
    $('acctTitle').textContent = a.isNew ? 'Krepling Pay account created' : 'Added to your Krepling Pay account';
    $('acctSub').innerHTML = a.isNew
      ? 'We set one up for <b>' + esc(a.email) + '</b> — manage this order, track delivery, and check out in one tap next time.'
      : 'This order is now in your account (<b>' + esc(a.email) + '</b>). Manage it and your saved details anytime.';
  };

  /* ---------------- render portal ---------------- */
  function orderTracker(doneCount) {
    var steps = ['Ordered', 'Packed', 'Shipped', 'Delivered'];
    return '<div class="otrack">' + steps.map(function (s, i) {
      return '<div class="ots' + (i < doneCount ? ' done' : '') + '"><div class="otdot"></div>' + s + '</div>';
    }).join('') + '</div>';
  }

  function expandRow(ico, title, count, bodyHtml) {
    return '<div class="portal-row sk' + (count === '' ? '' : '') + '">' +
      '<div class="pr-head">' +
        '<span class="pr-ico">' + ico + '</span>' +
        '<span class="pr-title">' + title + '</span>' +
        (count !== '' ? '<span class="pr-count">' + count + '</span>' : '') +
        '<span class="pr-caret">⌄</span>' +
      '</div>' +
      '<div class="pr-body">' + bodyHtml + '</div>' +
    '</div>';
  }

  function listItems(arr, addLabel) {
    return arr.map(function (it) {
      return '<div class="pr-item"><div class="pi-main">' + esc(it.label) +
        '<div class="pi-sub">' + esc(it.sub) + '</div></div>' +
        (it.def ? '<span class="badge-def">Default</span>' : '') + '</div>';
    }).join('') + '<button type="button" class="pr-add">+ ' + addLabel + '</button>';
  }

  function renderPortal() {
    var a = state.account;
    if (!a) return;
    $('pName').textContent = a.name;
    $('pEmail').textContent = a.email;
    $('pAvatar').textContent = (a.name || '?').trim().charAt(0).toUpperCase();

    // order card
    var o = a.orders[0];
    var itemsHtml = o.items.map(function (i) {
      return i.name + ' · UK ' + i.size + (i.qty > 1 ? '  ×' + i.qty : '');
    }).join('<br>');
    $('pOrder').innerHTML =
      '<div class="oc-top"><span class="oc-ref">Order ' + o.ref + '</span><span class="oc-status">' + o.status + '</span></div>' +
      '<div class="oc-items">' + itemsHtml + '</div>' +
      '<div class="oc-total"><span>Total paid</span><span>' + KP.fmt(o.total) + '</span></div>' +
      '<div class="oc-eta">🚚 ' + o.eta + '</div>' +
      orderTracker(1) +
      '<div class="oc-actions"><button type="button">Track delivery</button><button type="button">View receipt</button></div>';

    // manage rows
    var devices = '<div class="pr-item"><div class="pi-main">This phone · London<div class="pi-sub">Active now</div></div><span class="badge-def">This device</span></div>' +
      '<div class="pr-item"><div class="pi-main">MacBook · London<div class="pi-sub">Last active 2 days ago</div></div></div>' +
      '<button type="button" class="pr-add">Log out everywhere</button>';
    var security = '<div class="toggle-2fa">Two-factor authentication <span class="pill">On</span></div>' +
      '<div class="pr-note">Add a passkey (Face ID / fingerprint) to skip codes next time.</div>';
    var connected = '<div class="pr-item"><div class="pi-main">MERIDIAN<div class="pi-sub">First used today</div></div></div>' +
      '<div class="pr-note">These stores can recognise you for one-tap checkout. Revoke any anytime.</div>';
    var privacy = '<div class="pr-note">Download your data, manage marketing consent per store, or delete your account.</div>' +
      '<button type="button" class="pr-add">Delete account</button>';

    $('pManage').innerHTML =
      expandRow('📍', 'Delivery addresses', a.addresses.length, listItems(a.addresses, 'Add an address')) +
      expandRow('💳', 'Payment methods', a.cards.length, listItems(a.cards, 'Add a card')) +
      expandRow('🧾', 'Order history', a.orders.length, '<div class="pr-item"><div class="pi-main">Order ' + o.ref + '<div class="pi-sub">' + KP.fmt(o.total) + ' · ' + o.status + '</div></div></div>') +
      expandRow('💻', 'Devices & sessions', '', devices) +
      expandRow('🔒', 'Security & login', '', security) +
      expandRow('🏬', 'Connected stores', '', connected) +
      expandRow('⚙️', 'Privacy & data', '', privacy);
  }

  // single delegated toggle for all expand rows
  $('pManage').addEventListener('click', function (e) {
    var head = e.target.closest('.pr-head');
    if (!head) return;
    head.parentElement.classList.toggle('open');
  });

  $('goPortal').addEventListener('click', function () {
    renderPortal();
    window.KPShow('screen-portal');
  });
  $('portalBack').addEventListener('click', function () {
    window.KPShow('screen-store');
  });
})();
