/* ============================================================
   Krepling Pay demo — checkout sheet behaviour
   ============================================================ */
(function () {
  var KP = window.KP;
  var state = window.KPState;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- amounts ---------------- */
  function items() { return state.checkoutItems || []; }
  function totalQty() { return items().reduce(function (n, r) { return n + r.qty; }, 0); }

  function totals() {
    var sub = items().reduce(function (s, r) { return s + r.product.price * r.qty; }, 0);
    var ship = state.shippingPence || 0;
    var total = sub + ship;
    var vat = Math.round(total / 6); // 20% VAT, inclusive
    return { sub: sub, ship: ship, vat: vat, total: total };
  }

  function renderAmounts() {
    var its = items(), t = totals();
    $('amountBig').innerHTML = KP.fmtRich(t.total);
    $('amountCap').textContent = its.length === 1
      ? its[0].product.name + ' · size ' + its[0].size + (its[0].qty > 1 ? '  ×' + its[0].qty : '')
      : totalQty() + ' items in your bag';
    $('payBtn').innerHTML = '🔒 Pay ' + KP.fmt(t.total);
    renderSummary(its, t);
    window.KPBaseTotal = t.total;
    if (window.KPAfterAmounts) window.KPAfterAmounts(t.total);
  }

  /* Order summary adapts to cart shape:
     · 1 item   → no disclosure, just the line
     · 2–3      → all lines shown inline
     · 4+       → product list collapses under "N items · £x ⌄";
                  subtotal/shipping/tax/total stay visible below either way */
  function renderSummary(its, t) {
    function line(r) {
      var label = r.product.name + ' · UK ' + r.size + (r.qty > 1 ? '  ×' + r.qty : '');
      return '<div class="sline sum-item"><span>' + label + '</span><span>' + KP.fmt(r.product.price * r.qty) + '</span></div>';
    }
    var many = its.length >= 4;
    var itemsHtml;
    if (many) {
      itemsHtml =
        '<div class="sum-disclosure" id="sumDisclosure">' +
          '<span>' + totalQty() + ' items <span class="dcaret">⌄</span></span>' +
          '<span class="tot">' + KP.fmt(t.sub) + '</span>' +
        '</div>' +
        '<div class="sum-itemlist" id="sumItemList">' + its.map(line).join('') + '</div>';
    } else {
      itemsHtml = '<div class="sum-itemlist open">' + its.map(line).join('') + '</div>';
    }

    var totalsHtml = '';
    if (its.length >= 2) {
      totalsHtml += '<div class="sline"><span>Subtotal</span><span>' + KP.fmt(t.sub) + '</span></div>';
    }
    totalsHtml +=
      '<div class="sline"><span>Shipping</span><span class="free">' + (t.ship ? KP.fmt(t.ship) : 'Free') + '</span></div>' +
      '<div class="sline"><span>VAT (incl. 20%)</span><span>' + KP.fmt(t.vat) + '</span></div>' +
      '<div class="sline total"><span>Total</span><span>' + KP.fmt(t.total) + '</span></div>';

    $('summaryItems').innerHTML = itemsHtml;
    $('summaryTotals').innerHTML = totalsHtml;

    if (many) {
      var disc = $('sumDisclosure'), list = $('sumItemList');
      disc.addEventListener('click', function () {
        var open = list.classList.toggle('open');
        disc.classList.toggle('open', open);
      });
    }
  }

  /* ---------------- merchant header ---------------- */
  function renderMerchant() {
    var s = KP.store;
    $('merchantName').textContent = s.name;
    var logo = $('merchantLogo');
    if (s.logo) {
      logo.innerHTML = '<img src="' + s.logo + '" alt="' + s.name + '">';
    } else {
      // monogram fallback — first initial of the merchant name
      logo.textContent = (s.mark || s.name.charAt(0)).toUpperCase();
    }
  }

  /* ---------------- sheet open / close ---------------- */
  var sheet = $('sheet'), scrim = $('scrim');
  function isDesktop() { return window.matchMedia('(min-width: 768px)').matches; }

  window.KPOpenSheet = function () {
    renderAmounts();
    renderMerchant();
    scrim.classList.add('show');
    sheet.classList.add('show');
    // shown position works for both axes; CSS positions the hidden resting state per breakpoint
    sheet.style.transform = 'translate(0, 0)';
    sheet.setAttribute('aria-hidden', 'false');
    $('sheetScroll').scrollTop = 0;
    // pad the scroll so the overlaying frosted pay bar never hides the last content
    requestAnimationFrame(function () {
      var foot = sheet.querySelector('.sheet-foot'), sc = $('sheetScroll');
      if (foot && sc && getComputedStyle(foot).position === 'absolute') {
        sc.style.paddingBottom = (foot.offsetHeight + 28) + 'px';
      }
    });
    // returning shoppers: the explicit Sign in / Guest toggle is always available again
    if (!state.loggedIn && typeof resetAuth === 'function') resetAuth();
  };
  function closeSheet() {
    scrim.classList.remove('show');
    sheet.classList.remove('show');
    // clear inline transform → CSS slides it off-screen (down on mobile, right on desktop)
    sheet.style.transform = '';
    sheet.setAttribute('aria-hidden', 'true');
    if (typeof clearErrors === 'function') clearErrors();
  }
  $('sheetClose').addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);

  // keep the drawer pinned open across a breakpoint change
  window.addEventListener('resize', function () {
    sheet.style.transform = sheet.classList.contains('show') ? 'translate(0, 0)' : '';
  });

  /* swipe-down to dismiss (mobile bottom-sheet only) */
  (function () {
    var handle = $('sheetHandle'), startY = null, dy = 0;
    function down(e) { if (isDesktop()) return; startY = (e.touches ? e.touches[0].clientY : e.clientY); dy = 0; sheet.style.transition = 'none'; document.addEventListener('mousemove', move); document.addEventListener('mouseup', up); document.addEventListener('touchmove', move, { passive: false }); document.addEventListener('touchend', up); }
    function move(e) { if (startY === null) return; var y = (e.touches ? e.touches[0].clientY : e.clientY); dy = Math.max(0, y - startY); sheet.style.transform = 'translateY(' + dy + 'px)'; if (e.cancelable) e.preventDefault(); }
    function up() { sheet.style.transition = ''; startY = null; document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); document.removeEventListener('touchmove', move); document.removeEventListener('touchend', up); if (dy > 120) closeSheet(); else sheet.style.transform = 'translate(0, 0)'; }
    handle.addEventListener('mousedown', down);
    handle.addEventListener('touchstart', down, { passive: true });
  })();

  /* ============================================================
     CONTACT FIELD — smart email / phone + country prefix
     ============================================================ */
  var currentCountry = KP.getCountry(KP.detectedCountry);
  var contactInput = $('contactInput'), ccPrefix = $('ccPrefix'), contactHint = $('contactHint');

  function setCountry(c) {
    currentCountry = c;
    ccPrefix.querySelector('.flag').textContent = c.flag;
    ccPrefix.querySelector('.dial').textContent = c.dial;
  }

  var contactToggle = $('contactToggle');
  var contactMode = 'email';
  function isEmailMode() { return contactToggle ? contactMode === 'email' : /[a-zA-Z@]/.test(contactInput.value); }

  // toggle-driven contact mode (hi-fi build) — the +44 prefix is always visible in
  // phone mode so shoppers can see it, and the label flips so it's never ambiguous.
  function applyContactMode(mode) {
    contactMode = mode;
    if (contactToggle) {
      contactToggle.textContent = mode === 'phone' ? 'Use email instead' : 'Use phone instead';
      var lbl = $('contactLabel'); if (lbl) lbl.textContent = mode === 'phone' ? 'Mobile number' : 'Email address';
    }
    if (mode === 'phone') {
      ccPrefix.classList.add('show');
      contactInput.setAttribute('type', 'tel');
      contactInput.setAttribute('inputmode', 'tel');
      contactInput.setAttribute('placeholder', '7700 900123');
      contactInput.setAttribute('autocomplete', 'tel-national');
      contactHint.textContent = 'We\u2019ll text your receipt. Tap ' + currentCountry.flag + ' ' + currentCountry.dial + ' to change country.';
      contactHint.className = 'field-hint';
    } else {
      ccPrefix.classList.remove('show');
      contactInput.setAttribute('type', 'email');
      contactInput.setAttribute('inputmode', 'email');
      contactInput.setAttribute('placeholder', 'you@email.com');
      contactInput.setAttribute('autocomplete', 'email');
      contactHint.textContent = '';
      contactHint.className = 'field-hint';
    }
  }

  // legacy auto-detect (wireframe build with no toggle present)
  function detectContactMode() {
    if (contactToggle) return;
    var v = contactInput.value.trim();
    var isPhone = !/[a-zA-Z@]/.test(v) && /\d/.test(v);
    applyContactMode(isPhone ? 'phone' : 'email');
  }

  if (contactToggle) {
    contactToggle.addEventListener('click', function () {
      applyContactMode(contactMode === 'phone' ? 'email' : 'phone');
      contactInput.focus();
    });
  }
  // returning-customer recognition lives in the explicit Sign in tab now.
  function showLoginPrompt() {}
  function refreshLoginPrompt() {}
  // The guest email field always normalizes to lower-case so a stray capital never reads as wrong.
  contactInput.addEventListener('input', function () {
    if (isEmailMode()) {
      var p = this.selectionStart;
      var lo = this.value.toLowerCase();
      if (lo !== this.value) { this.value = lo; try { this.setSelectionRange(p, p); } catch (e) {} }
    } else {
      detectContactMode();
    }
  });

  /* ============================================================
     TOP-LEVEL AUTH TOGGLE  ·  Sign in  /  Guest checkout
     A returning shopper is never trapped in guest — the choice is explicit
     and always visible; from Sign in they can also create an account.
     ============================================================ */
  var authToggle = $('authToggle');
  var signinPanel = $('signinPanel');
  var guestFormEl = $('guestForm');

  function setAuthMode(mode) {                 // 'signin' | 'guest'
    if (!authToggle) return;
    if (typeof clearErrors === 'function') clearErrors();   // toggling is not a failed attempt — drop stale errors
    authToggle.querySelectorAll('.auth-tab').forEach(function (t) {
      var on = t.getAttribute('data-auth') === mode;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (signinPanel) signinPanel.hidden = mode !== 'signin';
    if (guestFormEl) guestFormEl.hidden = mode !== 'guest';
    // the pay button is only actionable in guest checkout — greyed out while signing in
    var pb = $('payBtn');
    if (pb) {
      pb.disabled = mode === 'signin';
      pb.setAttribute('aria-disabled', mode === 'signin' ? 'true' : 'false');
    }
    if (mode === 'signin') {
      showSigninView();
      setTimeout(function () { var i = $('signinContact'); if (i) i.focus(); }, 60);
    }
  }
  function resetAuth() {                        // on (re)open while logged out
    if (!authToggle) return;
    authToggle.hidden = false;
    $('otpBlock').hidden = true;
    var cb = $('createBanner'); if (cb) cb.hidden = true;
    setAuthMode('guest');
  }
  if (authToggle) {
    authToggle.querySelectorAll('.auth-tab').forEach(function (t) {
      t.addEventListener('click', function () { setAuthMode(t.getAttribute('data-auth')); });
    });
  }

  /* ---- sign-in panel: its own email / phone field ---- */
  var signinMode = 'email';
  var signinContact = $('signinContact');
  function signinIsEmail() { return signinMode === 'email'; }
  function applySigninMode(mode) {
    signinMode = mode;
    var tg = $('signinToggle');
    if (tg) tg.textContent = mode === 'phone' ? 'Use email instead' : 'Use phone instead';
    var pre = $('signinPrefix');
    if (mode === 'phone') {
      if (pre) { pre.classList.add('show'); pre.querySelector('.flag').textContent = currentCountry.flag; pre.querySelector('.dial').textContent = currentCountry.dial; }
      signinContact.type = 'tel'; signinContact.inputMode = 'tel';
      signinContact.placeholder = '7700 900123'; signinContact.setAttribute('autocomplete', 'tel');
      $('signinLabel').textContent = 'Mobile number';
    } else {
      if (pre) pre.classList.remove('show');
      signinContact.type = 'email'; signinContact.inputMode = 'email';
      signinContact.placeholder = 'you@email.com'; signinContact.setAttribute('autocomplete', 'email');
      $('signinLabel').textContent = 'Email address';
    }
    $('signinHint').textContent = ''; $('signinHint').className = 'field-hint';
  }
  if ($('signinToggle')) {
    $('signinToggle').addEventListener('click', function () {
      applySigninMode(signinMode === 'phone' ? 'email' : 'phone'); signinContact.focus();
    });
  }
  if (signinContact) signinContact.addEventListener('input', function () {
    if (signinIsEmail()) { var p = this.selectionStart, lo = this.value.toLowerCase(); if (lo !== this.value) { this.value = lo; try { this.setSelectionRange(p, p); } catch (e) {} } }
  });

  function showSigninView() { var s = $('signinView'), c = $('createView'); if (s) s.hidden = false; if (c) c.hidden = true; }
  function showCreateView() { var s = $('signinView'), c = $('createView'); if (s) s.hidden = true; if (c) c.hidden = false; setTimeout(function () { var i = $('createName'); if (i) i.focus(); }, 60); }

  if ($('signinContinue')) $('signinContinue').addEventListener('click', function () {
    var v = (signinContact.value || '').trim();
    if (!v) {
      signinContact.focus();
      $('signinHint').textContent = 'Enter the ' + (signinIsEmail() ? 'email' : 'mobile number') + ' on your Krepling\u00a0Pay account.';
      $('signinHint').className = 'field-hint detect';
      return;
    }
    openOtp(signinIsEmail() ? 'email' : 'sms');
  });
  if ($('toCreate')) $('toCreate').addEventListener('click', showCreateView);
  if ($('toSignin')) $('toSignin').addEventListener('click', showSigninView);
  var createEmailEl = $('createEmail');
  if (createEmailEl) createEmailEl.addEventListener('input', function () { var p = this.selectionStart, lo = this.value.toLowerCase(); if (lo !== this.value) { this.value = lo; try { this.setSelectionRange(p, p); } catch (e) {} } });
  if ($('createBtn')) $('createBtn').addEventListener('click', function () {
    var name = ($('createName').value || '').trim();
    var email = ($('createEmail').value || '').trim().toLowerCase();
    if (!email) { $('createEmail').focus(); return; }
    // a brand-new account has no saved card/address yet — finish the first order via the guest form
    setAuthMode('guest');
    if (contactInput) contactInput.value = email;
    var cb = $('createBanner');
    if (cb) { cb.hidden = false; cb.innerHTML = '✓ Account created' + (name ? ' for <b>' + name.split(' ')[0] + '</b>' : '') + ' — enter your details to finish your first order.'; }
  });

  /* country picker */
  var picker = $('countryPicker');
  function openPicker() { buildCountryList(''); picker.classList.add('show'); $('pickerSearch').value = ''; }
  function closePicker() { picker.classList.remove('show'); }
  ccPrefix.addEventListener('click', openPicker);
  $('pickerClose').addEventListener('click', closePicker);
  $('pickerSearch').addEventListener('input', function () { buildCountryList(this.value); });

  function buildCountryList(q) {
    q = (q || '').toLowerCase();
    var list = $('pickerList');
    list.innerHTML = '';
    KP.countries.filter(function (c) {
      return !q || c.name.toLowerCase().indexOf(q) !== -1 || c.dial.indexOf(q) !== -1;
    }).forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'country-item';
      row.innerHTML = '<span class="flag">' + c.flag + '</span><span class="cname">' + c.name + '</span><span class="dial">' + c.dial + '</span>';
      row.addEventListener('click', function () {
        setCountry(c);
        // also adapt the (closed) manual address shape default
        var cs = $('addrCountry') || $('manualCountry');
        if (cs) { cs.value = c.iso; }
        if (contactToggle) applyContactMode(contactMode); else detectContactMode();
        closePicker();
      });
      list.appendChild(row);
    });
  }

  /* ============================================================
     LOGIN + OTP  (+ account recovery: resend / alternate channel)
     ============================================================ */
  var otpChannel = 'email';
  function maskEmail(e) {
    e = String(e || ''); var at = e.indexOf('@'); if (at < 1) return e;
    var n = e.slice(0, at);
    return n.charAt(0) + '*'.repeat(Math.max(2, n.length - 1)) + e.slice(at);
  }
  function maskPhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.length < 5) return p;
    return '+' + d.slice(0, 2) + ' •••• ' + d.slice(-3);
  }
  function otpDest(ch) {
    return ch === 'sms' ? maskPhone(KP.knownAccount.phone) : maskEmail(KP.knownAccount.email);
  }
  // does the account have the given channel on file?
  function hasChannel(ch) { return ch === 'sms' ? !!KP.knownAccount.phone : !!KP.knownAccount.email; }

  function openOtp(channel) {
    otpChannel = channel || otpChannel;
    $('otpBlock').hidden = false;
    $('otpSub').textContent = 'Enter the code we sent to ' + otpDest(otpChannel) + ' to use your saved details.';
    // offer the OTHER channel for recovery — only if it's on file
    var alt = otpChannel === 'email' ? 'sms' : 'email';
    var altBtn = $('otpAltChannel');
    if (altBtn) {
      if (hasChannel(alt)) {
        altBtn.hidden = false;
        altBtn.textContent = alt === 'sms' ? 'Send code via SMS instead' : 'Send code via email instead';
      } else {
        altBtn.hidden = true;
      }
    }
    clearOtp();
    var first = $('otpInputs').querySelector('input');
    setTimeout(function () { if (first) first.focus(); }, 60);
  }

  var otpResendBtn = $('otpResend');
  if (otpResendBtn) otpResendBtn.addEventListener('click', function () {
    clearOtp();
    $('otpMsg').textContent = '✓ New code sent to ' + otpDest(otpChannel);
    var first = $('otpInputs').querySelector('input'); if (first) first.focus();
  });
  var otpAltBtn = $('otpAltChannel');
  if (otpAltBtn) otpAltBtn.addEventListener('click', function () {
    var alt = otpChannel === 'email' ? 'sms' : 'email';
    if (!hasChannel(alt)) return;
    openOtp(alt);
    $('otpMsg').textContent = '✓ Code sent via ' + (alt === 'sms' ? 'SMS' : 'email') + ' to ' + otpDest(alt);
  });
  $('otpCancel').addEventListener('click', function () {
    $('otpBlock').hidden = true;
    clearOtp();
    setAuthMode('guest');             // backed out of sign-in → continue as guest
  });

  var otpInputs = Array.prototype.slice.call($('otpInputs').querySelectorAll('input'));
  function clearOtp() { otpInputs.forEach(function (i) { i.value = ''; }); $('otpMsg').textContent = ''; }
  otpInputs.forEach(function (inp, idx) {
    inp.addEventListener('input', function () {
      inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
      if (inp.value && idx < otpInputs.length - 1) otpInputs[idx + 1].focus();
      var code = otpInputs.map(function (i) { return i.value; }).join('');
      if (code.length === 6) verifyOtp(code);
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace' && !inp.value && idx > 0) otpInputs[idx - 1].focus();
    });
  });
  function verifyOtp(code) {
    if (code === KP.knownAccount.otp) {
      $('otpMsg').textContent = '✓ verified';
      setTimeout(loginUser, 350);
    } else {
      $('otpMsg').textContent = '✗ Incorrect code — please try again';
      otpInputs.forEach(function (i) { i.classList.add('err'); });
      setTimeout(function () { otpInputs.forEach(function (i) { i.classList.remove('err'); }); clearOtp(); otpInputs[0].focus(); }, 700);
    }
  }

  /* ---------------- logged-in (one-tap) ---------------- */
  var selectedCard = null, selectedAddr = null;
  function loginUser() {
    state.loggedIn = true;
    selectedCard = KP.knownAccount.cards.find(function (c) { return c.default; });
    selectedAddr = KP.knownAccount.addresses.find(function (a) { return a.default; });
    $('otpBlock').hidden = true;
    $('guestForm').hidden = true;
    $('loggedInBlock').hidden = false;
    $('welcomeBar').hidden = false;
    if (authToggle) authToggle.hidden = true;
    if (signinPanel) signinPanel.hidden = true;
    $('welcomeName').textContent = KP.knownAccount.name.split(' ')[0];
    renderReviewRows();
  }
  $('logoutBtn').addEventListener('click', function () {
    state.loggedIn = false;
    $('welcomeBar').hidden = true;
    $('loggedInBlock').hidden = true;
    if (authToggle) authToggle.hidden = false;
    resetAuth();
    clearOtp();
  });

  function brandLabel(b) { return b === 'visa' ? 'Visa' : b === 'mc' ? 'Mastercard' : b === 'amex' ? 'Amex' : 'Card'; }
  function renderReviewRows() {
    $('reviewCardVal').textContent = brandLabel(selectedCard.brand) + ' •••• ' + selectedCard.last4 + '  ·  exp ' + selectedCard.exp;
    $('reviewAddrVal').textContent = selectedAddr.street + ', ' + selectedAddr.town + ' ' + selectedAddr.postcode;
  }

  /* inline pickers for saved card / address */
  function inlinePicker(rowEl, items, isSelected, render, onPick, addLabel) {
    // toggle an existing panel
    var existing = rowEl.nextElementSibling;
    if (existing && existing.classList.contains('inline-pick')) { existing.remove(); return; }
    var panel = document.createElement('div');
    panel.className = 'inline-pick fade-in';
    panel.style.margin = '0 0 10px';
    items.forEach(function (it) {
      var opt = document.createElement('div');
      opt.className = 'review-row sk';
      opt.style.margin = '6px 0';
      opt.innerHTML = '<span class="ico">' + (isSelected(it) ? '🔘' : '⚪') + '</span><div class="body"><div class="val">' + render(it) + '</div></div>';
      opt.addEventListener('click', function () { onPick(it); panel.remove(); });
      panel.appendChild(opt);
    });
    var add = document.createElement('button');
    add.type = 'button'; add.className = 'link-btn'; add.textContent = '+ ' + addLabel;
    add.style.margin = '4px 4px 2px';
    add.addEventListener('click', function () { $('otpMsg'); panel.remove(); });
    panel.appendChild(add);
    rowEl.parentNode.insertBefore(panel, rowEl.nextSibling);
  }
  $('reviewCard').addEventListener('click', function () {
    inlinePicker($('reviewCard'), KP.knownAccount.cards,
      function (c) { return c === selectedCard; },
      function (c) { return brandLabel(c.brand) + ' •••• ' + c.last4 + ' · ' + c.exp; },
      function (c) { selectedCard = c; renderReviewRows(); }, 'Add a card');
  });
  $('reviewAddr').addEventListener('click', function () {
    inlinePicker($('reviewAddr'), KP.knownAccount.addresses,
      function (a) { return a === selectedAddr; },
      function (a) { return a.label + ' — ' + a.street + ', ' + a.town; },
      function (a) { selectedAddr = a; renderReviewRows(); }, 'Add an address');
  });

  /* ============================================================
     ADDRESS — autocomplete / manual / UK postcode
     ============================================================ */
  var addrInput = $('addrInput'), suggestList = $('suggestList');
  var chosenAddress = null; // guest selected address

  addrInput.addEventListener('input', function () {
    var results = KP.searchAddress(addrInput.value);
    suggestList.innerHTML = '';
    results.forEach(function (a) {
      var row = document.createElement('div');
      row.className = 'suggest';
      row.innerHTML = '<span class="pin">📍</span><div><div class="a-line">' + a.line + '</div><div class="a-sub">' + a.sub + '</div></div>';
      row.addEventListener('click', function () { pickAddress(a); });
      suggestList.appendChild(row);
    });
  });

  function pickAddress(a) {
    chosenAddress = { street: a.street, town: a.town, county: a.county, postcode: a.postcode };
    $('addrCardVal').innerHTML = a.street + '<br>' + a.town + ', ' + a.postcode;
    $('addrCard').hidden = false;
    $('addrSearchField').hidden = true;
    $('manualBlock').hidden = true;
    suggestList.innerHTML = '';
  }
  $('addrChange').addEventListener('click', function () {
    $('addrCard').hidden = true;
    $('addrSearchField').hidden = false;
    addrInput.value = ''; addrInput.focus();
    chosenAddress = null;
  });

  /* manual entry — country is chosen first, at the top of the address section,
     and drives the shape of the fields below */
  var countrySel = $('addrCountry') || $('manualCountry');
  KP.countries.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c.iso; o.textContent = c.flag + '  ' + c.name;
    countrySel.appendChild(o);
  });
  countrySel.value = KP.detectedCountry;
  countrySel.addEventListener('change', function () {
    var c = KP.getCountry(this.value);
    if (c) setCountry(c);                        // keep phone prefix in sync with country
    if (!$('manualBlock').hidden) renderManualFields(this.value);
  });

  $('manualToggle').addEventListener('click', function () {
    $('addrSearchField').hidden = true;
    $('addrCard').hidden = true;
    $('manualBlock').hidden = false;
    renderManualFields(countrySel.value);
  });

  function field(label, id, ph, extra) {
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      '<input class="input" id="' + id + '" type="text" placeholder="' + (ph || '') + '" ' + (extra || '') + '></div>';
  }

  function renderManualFields(iso) {
    var c = KP.getCountry(iso);
    var html = '';
    if (c.shape === 'uk') {
      html += '<div class="field"><label for="mPostcode">Postcode</label>' +
        '<div style="display:flex;gap:9px;">' +
        '<input class="input" id="mPostcode" type="text" placeholder="e.g. W1K 7AA" autocomplete="shipping postal-code" style="flex:1;">' +
        '<button type="button" class="btn btn-ghost sk" id="pcLookup" style="flex:none;font-size:15px;padding:10px 14px;">Find</button>' +
        '</div><div class="field-hint" id="pcHint">Enter postcode then tap Find</div></div>';
      html += field('Address (house no. &amp; street)', 'mStreet', '12 Park Lane', 'autocomplete="shipping address-line1"');
      html += '<div class="grid-2">' + field('Town', 'mTown', 'London', 'autocomplete="shipping address-level2"') + field('County', 'mCounty', 'Greater London', 'autocomplete="shipping address-level1"') + '</div>';
    } else if (c.shape === 'us') {
      html += field('Street address', 'mStreet', '1600 Amphitheatre Pkwy', 'autocomplete="shipping address-line1"');
      html += '<div class="grid-2">' + field('City', 'mTown', 'Mountain View', 'autocomplete="shipping address-level2"') + field('State', 'mCounty', 'CA', 'autocomplete="shipping address-level1"') + '</div>';
      html += field('ZIP code', 'mPostcode', '94043', 'inputmode="numeric" autocomplete="shipping postal-code"');
    } else {
      html += field('Street address', 'mStreet', 'Street and number', 'autocomplete="shipping address-line1"');
      html += '<div class="grid-2">' + field('City', 'mTown', 'City', 'autocomplete="shipping address-level2"') + field('Postal code', 'mPostcode', 'Postal code', 'autocomplete="shipping postal-code"') + '</div>';
      html += field('Region / province', 'mCounty', 'Optional', 'autocomplete="shipping address-level1"');
    }
    $('manualFields').innerHTML = html;
    var lookup = $('pcLookup');
    if (lookup) {
      lookup.addEventListener('click', function () {
        var res = KP.postcodeLookup($('mPostcode').value);
        var hint = $('pcHint');
        if (res) {
          if (!$('mStreet').value) $('mStreet').value = '— ' + res.street;
          $('mTown').value = res.town;
          $('mCounty').value = res.county;
          hint.textContent = '✓ Found ' + res.town + ' — add your house number';
          hint.className = 'field-hint detect';
          $('mStreet').focus();
        } else {
          hint.textContent = 'Hmm, no match — type your address below';
          hint.className = 'field-hint';
        }
      });
    }
  }

  function manualAddressString() {
    var s = $('mStreet'), t = $('mTown'), p = $('mPostcode');
    if (!s) return null;
    return (s.value || '') + (t && t.value ? ', ' + t.value : '') + (p && p.value ? ' ' + p.value : '');
  }

  /* ============================================================
     CARD — brand detection + smart MM/YY expiry
     ============================================================ */
  var cardNumber = $('cardNumber'), brandGlyph = $('brandGlyph'), cardCvc = $('cardCvc'), cardExp = $('cardExp');
  var currentBrand = null;

  cardNumber.addEventListener('input', function () {
    var digits = cardNumber.value.replace(/\D/g, '');
    currentBrand = KP.detectBrand(digits);
    var isAmex = currentBrand === 'amex';
    digits = digits.slice(0, isAmex ? 15 : 16);
    // group
    var groups;
    if (isAmex) groups = [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)];
    else groups = digits.match(/.{1,4}/g) || [];
    cardNumber.value = groups.filter(Boolean).join(' ');
    cardCvc.setAttribute('maxlength', isAmex ? 4 : 3);
    // brand glyph — show the real card-network logo, not a cryptic abbreviation
    var logoMap = { visa: 'logos/visa.svg', mc: 'logos/mastercard.svg', amex: 'logos/amex.svg' };
    if (currentBrand && logoMap[currentBrand]) {
      brandGlyph.hidden = false;
      brandGlyph.innerHTML = '<img src="' + logoMap[currentBrand] + '" alt="' + brandLabel(currentBrand) + '">';
      brandGlyph.className = 'brand-glyph has-logo';
    } else { brandGlyph.hidden = true; brandGlyph.innerHTML = ''; }
  });
  cardCvc.addEventListener('input', function () { cardCvc.value = cardCvc.value.replace(/\D/g, ''); });

  // cardholder name — capitalize the start of each word as you type
  var cardName = $('cardName');
  cardName.addEventListener('input', function () {
    var pos = this.selectionStart;
    var v = this.value;
    var nv = v.replace(/(^|[\s'’.-])([a-z])/g, function (m, sep, ch) { return sep + ch.toUpperCase(); });
    if (nv !== v) { this.value = nv; try { this.setSelectionRange(pos, pos); } catch (e) {} }
  });

  /* ---- the marquee bit: smart expiry ---- */
  var mDigits = '', monthDone = false, yDigits = '';
  function renderExp() {
    cardExp.value = monthDone ? (mDigits + ' / ' + yDigits) : mDigits;
    cardExp.classList.remove('err');
  }
  function expDigit(d) {
    if (!monthDone) {
      if (mDigits === '') {
        if (d >= '2' && d <= '9') { mDigits = '0' + d; monthDone = true; }   // 9 → 09 /
        else if (d === '0' || d === '1') { mDigits = d; }                    // wait for 2nd
      } else { // first digit was 0 or 1
        var ok = (mDigits === '0' && d >= '1' && d <= '9') ||
                 (mDigits === '1' && d >= '0' && d <= '2');
        if (ok) { mDigits = mDigits + d; monthDone = true; }                 // valid month
        // else reject silently (e.g. 1 then 5)
      }
    } else if (yDigits.length < 2) {
      yDigits += d;
    }
    renderExp();
  }
  function expBackspace() {
    if (yDigits.length > 0) yDigits = yDigits.slice(0, -1);
    else if (monthDone) { monthDone = false; mDigits = mDigits.slice(0, -1); } // step back across /
    else if (mDigits.length > 0) mDigits = mDigits.slice(0, -1);
    renderExp();
  }
  cardExp.addEventListener('beforeinput', function (e) {
    if (e.inputType === 'insertText') {
      e.preventDefault();
      (e.data || '').split('').forEach(function (ch) { if (/[0-9]/.test(ch)) expDigit(ch); });
    } else if (e.inputType === 'deleteContentBackward') {
      e.preventDefault(); expBackspace();
    } else if (e.inputType && e.inputType.indexOf('insert') === 0) {
      e.preventDefault();
    }
  });
  cardExp.addEventListener('keydown', function (e) {
    // desktop fallback for browsers not firing beforeinput insertText
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); expDigit(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); expBackspace(); }
  });
  cardExp.addEventListener('blur', function () {
    if (monthDone && yDigits.length === 2) {
      var yr = 2000 + parseInt(yDigits, 10);
      var mo = parseInt(mDigits, 10);
      var exp = new Date(yr, mo, 0).getTime();
      if (exp < Date.now()) cardExp.classList.add('err');
    }
  });

  /* ============================================================
     PAY  →  processing  →  success
     ============================================================ */
  function clearErrors() {
    var sc = $('sheetScroll');
    sc.querySelectorAll('.field-error').forEach(function (e) { e.remove(); });
    sc.querySelectorAll('.err').forEach(function (e) { e.classList.remove('err'); });
    var pe = $('payError'); pe.hidden = true; pe.innerHTML = '';
  }

  // attach an inline, plain-language error under a field
  function markError(inputEl, msg) {
    inputEl.classList.add('err');
    var field = (inputEl.closest && (inputEl.closest('.field') || inputEl.closest('#manualBlock'))) || inputEl.parentElement;
    if (field.querySelector('.field-error')) return; // one per field
    var e = document.createElement('div');
    e.className = 'field-error';
    e.textContent = msg;
    field.appendChild(e);
  }

  // typing in any field clears that field's error
  $('guestForm').addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList) t.classList.remove('err');
    var f = t.closest && t.closest('.field');
    if (f) { var fe = f.querySelector('.field-error'); if (fe) fe.remove(); }
    if (t === contactInput) $('contactWrap').classList.remove('err');
  });

  function emailLooksValid(v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); }

  function guestValid() {
    clearErrors();
    var problems = [];

    // contact
    var cv = contactInput.value.trim();
    if (!cv) {
      problems.push('<b>Email or mobile number</b> is empty');
      markError(contactInput, 'Enter your email or mobile number — we send your receipt and order updates here.');
      $('contactWrap').classList.add('err');
    } else if (isEmailMode() && !emailLooksValid(cv)) {
      problems.push('<b>Email address</b> looks incomplete');
      markError(contactInput, 'That email doesn\u2019t look complete — it should look like name@email.com.');
      $('contactWrap').classList.add('err');
    } else if (!isEmailMode() && cv.replace(/\D/g, '').length < 6) {
      problems.push('<b>Mobile number</b> looks too short');
      markError(contactInput, 'Enter a valid mobile number, or switch to Email above.');
      $('contactWrap').classList.add('err');
    }

    // delivery address
    var addrOk = chosenAddress || (!$('manualBlock').hidden && manualAddressString());
    if (!addrOk) {
      problems.push('<b>Delivery address</b> is empty');
      if (!$('addrSearchField').hidden) {
        markError(addrInput, 'Start typing your address and pick it from the list — or tap \u201cEnter address manually\u201d.');
      } else if (!$('manualBlock').hidden) {
        var ms = $('mStreet');
        if (ms) markError(ms, 'Add at least your street and town so we know where to ship.');
      }
    }

    // card number
    var digits = cardNumber.value.replace(/\D/g, '');
    var need = currentBrand === 'amex' ? 15 : 16;
    if (!digits) {
      problems.push('<b>Card number</b> is empty');
      markError(cardNumber, 'Enter the long number printed across the front of your card.');
    } else if (digits.length < need) {
      problems.push('<b>Card number</b> is incomplete');
      markError(cardNumber, 'This looks unfinished — a card number is ' + need + ' digits, and you\u2019ve entered ' + digits.length + '.');
    }

    // expiry
    if (!mDigits && !yDigits.length) {
      problems.push('<b>Card expiry</b> is empty');
      markError(cardExp, 'Add the expiry date printed on your card, e.g. 09/27.');
    } else if (!(monthDone && yDigits.length === 2)) {
      problems.push('<b>Card expiry</b> is incomplete');
      markError(cardExp, 'Finish the expiry — both month and year are needed, e.g. 09/27.');
    } else {
      var yr = 2000 + parseInt(yDigits, 10), mo = parseInt(mDigits, 10);
      if (new Date(yr, mo, 0).getTime() < Date.now()) {
        problems.push('<b>Card expiry</b> is in the past');
        markError(cardExp, 'That date has already passed — double-check the expiry on your card.');
      }
    }

    // cvc
    var needCvc = currentBrand === 'amex' ? 4 : 3;
    if (!cardCvc.value) {
      problems.push('<b>Security code</b> is empty');
      markError(cardCvc, 'Enter the ' + needCvc + '-digit code ' + (currentBrand === 'amex' ? 'above the card number on the front.' : 'from the signature strip on the back.'));
    } else if (cardCvc.value.length < needCvc) {
      problems.push('<b>Security code</b> is incomplete');
      markError(cardCvc, 'The security code should be ' + needCvc + ' digits.');
    }

    // cardholder name
    if (!$('cardName').value.trim()) {
      problems.push('<b>Cardholder name</b> is empty');
      markError($('cardName'), 'Enter the name exactly as it\u2019s printed on the card.');
    }

    if (problems.length) {
      var pe = $('payError');
      pe.hidden = false;
      pe.innerHTML =
        '<div class="pe-title">We can\u2019t take payment yet \u2014 ' + problems.length +
        (problems.length === 1 ? ' thing needs' : ' things need') + ' fixing:</div>' +
        '<ul>' + problems.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>';
      // bring the first problem into view
      // in the full-page build the sheet-scroll has overflow:visible so we scroll the window instead
      var sc = $('sheetScroll');
      var first = sc.querySelector('.input.err, .contact-wrap.err') || pe;
      if (state.checkoutSource === 'woocommerce') {
        window.scrollBy(0, first.getBoundingClientRect().top - 120);
      } else {
        sc.scrollTop += first.getBoundingClientRect().top - sc.getBoundingClientRect().top - 16;
      }
      return false;
    }
    return true;
  }

  function payDetail() {
    var t = totals();
    if (state.loggedIn) {
      var fa = selectedAddr.street + ', ' + selectedAddr.town + ' ' + selectedAddr.postcode;
      return {
        method: brandLabel(selectedCard.brand) + ' •••• ' + selectedCard.last4,
        address: selectedAddr.street + ', ' + selectedAddr.town,
        addressFull: fa, total: t.total,
        email: KP.knownAccount.email, name: KP.knownAccount.name,
        cardExp: selectedCard.exp
      };
    }
    var method = currentBrand ? (brandLabel(currentBrand) + ' •••• ' + cardNumber.value.replace(/\D/g, '').slice(-4)) : 'Card';
    var address = chosenAddress ? (chosenAddress.street + ', ' + chosenAddress.town) : (manualAddressString() || '—');
    var full = chosenAddress ? (chosenAddress.street + ', ' + chosenAddress.town + ' ' + chosenAddress.postcode) : (manualAddressString() || '—');
    var cv = contactInput.value.trim();
    return {
      method: method, address: address, addressFull: full, total: t.total,
      email: emailLooksValid(cv) ? cv : (cv || 'you@email.com'),
      name: $('cardName').value.trim() || 'New customer',
      cardExp: cardExp.value.replace(/\s/g, '')
    };
  }

  function runPayment(label, detail) {
    closeSheet();
    var proc = $('processing');
    $('procTxt').textContent = label;
    proc.hidden = false;
    setTimeout(function () {
      proc.hidden = true;
      window.KPShowSuccess(detail);
    }, 1700);
  }

  $('payBtn').addEventListener('click', function () {
    if (!state.loggedIn && !guestValid()) return;
    runPayment('Securing your payment…', payDetail());
  });

  /* express wallet */
  $('applePay').addEventListener('click', function () {
    var t = totals();
    runPayment('Confirming with Apple\u00a0Pay…', { method: 'Apple Pay', address: '12 Park Lane, London', addressFull: '12 Park Lane, London W1K 7AA', total: t.total, email: 'a.carter@icloud.com', name: 'Alex Carter', cardExp: '04/27' });
  });

  /* init contact mode */
  applyContactMode('email');

  /* keep a focused field clear of the fixed pay bar on mobile (don't use
     scrollIntoView — nudge the sheet scroller manually) */
  (function () {
    var sc = $('sheetScroll'); if (!sc) return;
    sc.addEventListener('focusin', function (e) {
      var el = e.target;
      if (!el || el.tagName !== 'INPUT' && el.tagName !== 'SELECT' && el.tagName !== 'TEXTAREA') return;
      var foot = sheet.querySelector('.sheet-foot');
      setTimeout(function () {
        var r = el.getBoundingClientRect();
        var footTop = foot ? foot.getBoundingClientRect().top : window.innerHeight;
        if (r.bottom > footTop - 10) { sc.scrollTop += (r.bottom - footTop) + 28; }
      }, 90);
    });
  })();
})();
