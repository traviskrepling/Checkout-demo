/* ============================================================
   Krepling Pay demo — Subscription selector (tester-toggleable)
   Shows a One-time vs Subscribe choice; Subscribe opens a drawer of
   plans (radio cards), or a dropdown when there are more than 4.
   Driven by localStorage['kp-subs'] which the QA view-switcher flips.
   Reuses the same amount/pay-button elements as the rest of checkout.
   ============================================================ */
(function () {
  var KP = window.KP; if (!KP) return;
  var $ = function (id) { return document.getElementById(id); };
  var box = $('subBlock'); if (!box) return;

  /* ---- plan catalogue (≤4 → cards, >4 → dropdown) ---- */
  KP.subscription = {
    saveLabel: 'Save 15%',
    factor: 0.85,                 // subscribe-and-save vs one-time headline
    plans: [
      { id: 'starter',  name: 'Starter',  price: 1500, yr: 18000,  save: 'Save 10%' },
      { id: 'pro',      name: 'Pro',      price: 3900, yr: 46800,  save: 'Save 25%', popular: true },
      { id: 'ultimate', name: 'Ultimate', price: 9900, yr: 118800, save: 'Save 35%' }
    ]
  };

  var plans = KP.subscription.plans;
  var mode = 'onetime';                                   // 'onetime' | 'subscribe'
  var planId = (plans.filter(function (p) { return p.popular; })[0] || plans[0]).id;

  function subsOn() { try { return localStorage.getItem('kp-subs') === '1'; } catch (e) { return false; } }
  function base() { return window.KPBaseTotal || 0; }
  function plan() { return plans.filter(function (p) { return p.id === planId; })[0] || plans[0]; }
  function fmt(p) { return KP.fmt(p); }

  /* ---- pricing applied to the shared amount + pay button ---- */
  function restoreOneTime() {
    var amt = $('amountBig'), cap = $('amountCap'), pay = $('payBtn');
    if (amt) amt.innerHTML = KP.fmtRich(base());
    if (cap && window.KPBaseCap != null) cap.textContent = window.KPBaseCap;
    if (pay) pay.innerHTML = '🔒 Pay ' + fmt(base());
  }
  function applyPricing() {
    if (!subsOn() || mode !== 'subscribe') { restoreOneTime(); return; }
    var p = plan(), amt = $('amountBig'), cap = $('amountCap'), pay = $('payBtn');
    if (amt) amt.innerHTML = KP.fmtRich(p.price) + '<span class="amt-per">/mo</span>';
    if (cap) cap.textContent = p.name + ' plan · billed monthly · cancel anytime';
    if (pay) pay.innerHTML = '🔒 Subscribe · ' + fmt(p.price) + '/mo';
  }

  /* ---- markup ---- */
  function topCard(m, name, badge, priceHtml, active) {
    return '<div class="sub-card' + (active ? ' active' : '') + '" data-mode="' + m + '">' +
      '<div class="sub-row">' +
        '<span class="sub-radio"></span>' +
        '<span class="sub-name">' + name + (badge ? ' <span class="sub-badge">' + badge + '</span>' : '') + '</span>' +
        '<span class="sub-price">' + priceHtml + '</span>' +
      '</div>';
  }
  function planCard(p) {
    var active = p.id === planId;
    return '<button type="button" class="plan-card' + (active ? ' active' : '') + '" data-plan="' + p.id + '">' +
      '<span class="plan-info">' +
        '<span class="plan-name">' + p.name + '</span>' +
        '<span class="plan-price">' + fmt(p.price) + '<small>/mo</small></span>' +
        '<span class="plan-yr">Total ' + fmt(p.yr) + ' /yr</span>' +
      '</span>' +
      '<span class="plan-side"><span class="plan-radio"></span><span class="plan-save">' + p.save + '</span></span>' +
    '</button>';
  }
  function dropdown() {
    return '<select class="input sub-select" id="planSelect">' +
      plans.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === planId ? ' selected' : '') + '>' +
          p.name + ' — ' + fmt(p.price) + '/mo · ' + p.save + '</option>';
      }).join('') + '</select>';
  }

  function render() {
    var on = subsOn();
    box.hidden = !on;
    document.documentElement.setAttribute('data-subs', on ? 'on' : 'off');
    if (!on) { restoreOneTime(); return; }

    var subPrice = Math.round(base() * KP.subscription.factor);
    var many = plans.length > 4;

    var html = '';
    html += topCard('onetime', 'One-time Payment', '', '<span class="sub-now">' + fmt(base()) + '</span>', mode === 'onetime') + '</div>';
    html += topCard('subscribe', 'Subscribe', KP.subscription.saveLabel,
              '<span class="sub-now">' + fmt(subPrice) + '</span> <span class="sub-was">' + fmt(base()) + '</span>',
              mode === 'subscribe') +
            '<div class="sub-drawer"' + (mode === 'subscribe' ? '' : ' hidden') + '>' +
              '<div class="sub-plans-label"><span>Choose a plan</span></div>' +
              (many ? dropdown() : plans.map(planCard).join('')) +
            '</div></div>';
    box.innerHTML = html;
    wire();
    applyPricing();
  }

  function wire() {
    Array.prototype.forEach.call(box.querySelectorAll('.sub-card'), function (c) {
      c.querySelector('.sub-row').addEventListener('click', function () {
        mode = c.getAttribute('data-mode'); render();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll('.plan-card'), function (b) {
      b.addEventListener('click', function () { planId = b.getAttribute('data-plan'); render(); });
    });
    var sel = $('planSelect');
    if (sel) sel.addEventListener('change', function () { planId = this.value; applyPricing(); });
  }

  /* ---- hooks ---- */
  window.KPBaseCap = ($('amountCap') || {}).textContent || '';
  window.KPAfterAmounts = function () {
    // capture the freshly-rendered one-time caption, then re-apply our state
    if (mode !== 'subscribe') window.KPBaseCap = ($('amountCap') || {}).textContent || '';
    render();
  };
  window.KPSubsApply = render;   // QA toggle calls this

  render();
})();
