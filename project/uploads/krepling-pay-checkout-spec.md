# Krepling Pay — Checkout Product Spec

A mobile-first, drop-in checkout that merchants embed into their stores. The goal is the shortest possible path from "I want this" to "paid," with returning customers getting a near one-tap experience. This spec also defines the prototype to build in Claude Design: a working fake storefront so the checkout can be exercised exactly as a real shopper would.

---

## Problem statement

Most mobile checkouts lose buyers to friction: too many fields, the wrong keyboard, address forms that fight the user's country, and no memory of who they are. Cart abandonment on mobile runs higher than desktop largely because of this. Krepling Pay needs a checkout that a shopper recognizes as a checkout in milliseconds, completes in seconds, and that quietly remembers them so the second purchase is effectively one tap.

## Goals

1. A first-time guest can complete a purchase on a phone in under ~30 seconds, typing the minimum possible.
2. A returning, recognized customer can check out in one or two taps (saved card + saved address).
3. The checkout is instantly legible as a payment screen — no one should wonder what they're looking at.
4. Field-level friction is eliminated through location awareness: correct phone format, correct address fields, correct currency, by default — without asking the user to configure anything.
5. The checkout is a single embeddable surface with merchant-configurable variants (express on/off, address on/off), so one component serves digital goods and physical goods.

## Non-goals

- **Building a full storefront / cart / catalog.** Krepling Pay is the checkout. The fake store in this spec exists only to exercise it. (Out of scope for the product; in scope for the prototype.)
- **Owning fraud/risk scoring or PCI card vaulting in this spec.** Assumed handled by the payments backend; this spec covers the UX layer and its contracts.
- **Subscriptions / recurring billing UI.** Separate initiative. We design so it isn't blocked later, but it's not v1.
- **Buy-now-pay-later and alternative local methods (iDEAL, Pix, etc.).** v2. The express-method slot is designed to accommodate them later.
- **Full merchant dashboard / settings console.** Merchant configuration (express on/off, address on/off, branding) is consumed as config here, not authored here.

---

## Personas

- **Guest shopper (first time):** no account, on a phone, wants out fast. Optimize for zero memory and minimum typing.
- **Returning customer (recognized):** has bought via any Krepling Pay merchant before. Optimize for instant recognition + saved instruments.
- **Account holder (managing):** wants to manage saved cards, addresses, devices, and security.
- **Merchant (config consumer):** turns express and address collection on/off and themes the sheet.

---

## The core experience

### 1. The trigger — checkout as a slide-up sheet

The checkout is a **bottom sheet** that animates up the instant the user taps **Pay** (or "Buy now") on a product. It does not navigate to a new page. This keeps context (the product stays visible behind a scrim) and makes the action feel immediate and reversible.

- Slides up from the bottom over a dimming scrim; product/store visible behind.
- Opens at a height that shows the amount, express options, and the contact field above the fold — the "this is a checkout" cues land before any scroll.
- Dismissible by swipe-down, scrim tap, or a close affordance — abandoning is cheap and obvious, which paradoxically increases completion.
- Snap behavior: a comfortable default height that expands as the form grows (e.g., when manual address entry is revealed).

**Acceptance criteria**
- Given a product screen, when the user taps Pay, then the sheet animates up within ~200ms and the amount + primary action are visible without scrolling.
- Given the sheet is open, when the user swipes down or taps the scrim, then it dismisses without losing entered data for the session.

### 2. Instant recognizability (the "milliseconds" requirement)

Within the first glance the screen must read as *payment*. The cues, in priority order:

- The **amount**, large, at the top — and repeated **on the pay button** ("Pay $42.00").
- The **merchant name + mark** so they know who they're paying.
- A **security lock + "secured"** microcopy near the action.
- **Express wallet buttons** (Apple Pay / Google Pay) — universally recognized payment chrome.
- Card-field iconography (card glyph, brand detection).

**Acceptance criteria**
- Given a 5-user hallway test, when shown the opened sheet for 1 second, then ≥4 of 5 correctly identify it as a checkout/payment screen and can state the amount.

### 3. Express checkout (variant)

When the device/browser supports a wallet (Apple Pay on Safari/iOS, Google Pay on Chrome/Android), show the matching wallet button **at the top, above the card form**, because the fastest checkout is one with zero typing. Merchant config can disable express.

- Show only the wallet(s) the device actually supports — never show a dead Apple Pay button on Android.
- "or pay with card" divider sits between express and the manual form.
- Wallet flow returns contact + address from the wallet sheet, skipping the manual fields entirely.

**Variant matrix (merchant-configurable):**

| Variant | Express | Address collection | Typical use |
|---|---|---|---|
| A | On | On | Physical goods, full express |
| B | On | Off | Digital goods / services |
| C | Off | On | Merchants without wallet setup |
| D | Off | Off | Digital goods, card-only |

### 4. Contact: one smart field for email *or* phone

A single **"Email or mobile number"** field rather than two fields and a toggle. The field detects what's being typed:

- Looks like an email (contains letters / `@`) → treated as email, no country chrome shown.
- Looks like a phone number (leading `+` or mostly digits) → a **country-code prefix appears inline**, pre-filled from the user's detected location (see Location awareness). The prefix shows flag + dial code (e.g., 🇬🇧 +44) and is **tappable** to open a searchable country picker for the minority who need a different country.

**This replaces the "international toggle" idea.** A toggle adds a decision the user has to make; an inline, pre-filled, tappable country prefix is invisible until needed and self-explanatory when it is. Recommended decision: **no toggle — single smart contact field with an auto-detected, tappable country prefix that only appears for phone input.**

**Acceptance criteria**
- Given a UK-located user, when they begin typing digits, then the prefix defaults to 🇬🇧 +44 without any action.
- Given they need a different country, when they tap the prefix, then a searchable country list opens and updates the dial code.
- Given they type an email instead, then no country chrome is shown.

### 5. Location awareness (the engine behind low friction)

At sheet open, infer the user's country from coarse signals (IP geolocation + browser locale). This is *inference, not a GPS permission prompt* — frictionless and privacy-light. It drives three defaults, all overridable:

1. **Phone country code** (see above).
2. **Address field shape** (see below).
3. **Currency / formatting** in the summary.

If inference is uncertain, fall back to a sensible default and let any manual change correct it. Never block the user waiting on detection.

### 6. Delivery address

Default behavior: a single **"Start typing your delivery address"** field backed by an autocomplete/lookup service. The user types a few characters, picks from suggestions, and the structured address is filled for them.

Three paths, all required:
- **Autocomplete (default):** type → suggestions → select → done.
- **Omit entirely (variant):** for digital goods, the merchant turns address collection off and this whole block disappears.
- **Manual entry (edge-case fallback):** an "Enter address manually" affordance reveals structured fields for when lookup fails or the address isn't found.

**Adaptive manual fields by country:** the manual form reshapes to the detected/selected country.
- **UK:** postcode-first — the user enters the postcode and a lookup populates street/town; they pick the house number. Labels use "Postcode," "County," "Town."
- **US:** "ZIP code," "State," "City." ZIP can prefill city/state.
- **Other locales:** field set, order, and labels adapt (e.g., postal code position, presence of state/province).

**Acceptance criteria**
- Given the default config, when the user types 3+ characters, then ranked address suggestions appear and selecting one fills the structured address.
- Given lookup fails, when the user taps "Enter manually," then country-appropriate fields appear.
- Given a UK user in manual mode, when they enter a valid postcode, then the remaining address fields are populated from it.
- Given address collection is disabled by the merchant, then no address UI renders.

### 7. Card entry & smart expiry formatting

- **Card number:** numeric keyboard (`inputmode="numeric"`), live grouping (`4242 4242 …`), brand detection with inline brand glyph.
- **Expiry (MM/YY) — the formatting rule you described:**
  - The field auto-inserts the `/` separator and routes digits intelligently.
  - **First digit `2`–`9`:** impossible as the tens digit of a valid month (months are 01–12), so the system reads it as a single-digit month, **prepends a leading zero**, and advances past the slash. Typing `9` → field becomes `09 / ` and the next keystroke starts the year. (This is the behavior you were describing: a lone `9` becomes month `09`, not month `99`.)
  - **First digit `0` or `1`:** wait for the second digit, since the month could be `01`–`09`, `10`, `11`, or `12`.
  - **Second month digit:** validate the pair is `01`–`12`; reject/clamp an invalid second digit (e.g., `1` then `5`).
  - **Year:** accept two digits; optionally reject a clearly-past expiry.
  - **Backspace:** gracefully steps back across the `/` into month editing.
- **CVC:** numeric, 3–4 digits per detected brand, with a small "what's this" helper.

**Acceptance criteria**
- Given an empty expiry field, when the user types `9`, then the field shows `09 / ` and focus is on the year segment.
- Given the user types `1` then `3`, then the second digit is rejected (13 is not a valid month).
- Given a card field, when focused on mobile, then a numeric keypad is presented.

### 8. Order summary

Directly **above the pay button**, a compact, expandable summary:
- Line items (collapsible), subtotal, shipping, **tax**, and total.
- Currency and tax presentation follow the detected locale (e.g., tax-inclusive display where expected).
- The total shown here equals the amount on the pay button — never a surprise at the end.

---

## Returning customers & accounts

### 9. Recognized contact → instant OTP login

When the entered email/phone matches an existing Krepling Pay account, surface an inline, non-blocking prompt:

> "Welcome back — log in to use your saved cards & addresses." → **Log in**

Tapping it sends a **one-time passcode** (OTP) to that email/phone. On success, the checkout rehydrates with the user's saved instruments. The user can always ignore the prompt and continue as a guest.

**Acceptance criteria**
- Given an entered contact that matches an account, when the field blurs, then a login prompt appears inline (not a modal that blocks typing).
- Given the user requests a code, when they enter the correct OTP, then saved addresses and cards load into the checkout.
- Given they ignore the prompt, then guest checkout proceeds unaffected.

### 10. Logged-in checkout (toward one tap)

Once authenticated:
- **Saved delivery addresses:** list, select, add, edit, **set default**, delete.
- **Saved cards:** list, select, add, **set default**, delete (with CVC re-entry if required by config).
- With a default address + default card, checkout collapses to a **single confirm tap** ("Pay $42.00" with the chosen card/address shown and editable via a tap).

**Acceptance criteria**
- Given a logged-in user with defaults set, when the sheet opens, then it shows the default card + address and a single pay action, each editable inline.
- Given multiple saved addresses, when the user taps the address row, then a picker lets them switch or add one.

### 11. Account settings

A self-serve account area covering everything you listed plus a few worth adding:

**Must-have**
- **Addresses:** manage, set default, delete.
- **Payment methods:** manage, set default, delete.
- **Logged-in devices / sessions:** see every device with location/last-active, **log out individual devices**, and "log out everywhere."
- **Two-factor authentication:** set up / disable 2FA.
- **Delete account:** with a clear, reversible-where-possible confirmation flow and data-deletion explanation.

**Worth adding (recommended)**
- **Passkeys / biometric login:** Face ID / fingerprint as an alternative to OTP — turns "recognized → log in" into a single biometric confirm, the real unlock for one-tap.
- **Order history & receipts:** purchases across all Krepling Pay merchants in one place.
- **Login & security alerts:** notify on new-device login or suspicious activity.
- **Data export / privacy controls:** download my data; manage marketing consent per merchant (GDPR/CCPA hygiene).
- **Notification preferences:** order updates via email/SMS, channel control.
- **Connected stores:** see which merchants you've used Krepling Pay with; revoke a store's ability to recognize you.

**Acceptance criteria (sessions)**
- Given the sessions list, when the user logs out a specific device, then that device's session is invalidated and it disappears from the list.
- Given "log out everywhere," when confirmed, then all sessions except (optionally) the current one are revoked.

---

## Requirements summary

### Must-have (P0)
- Slide-up sheet triggered on Pay; dismissible; amount + primary action above the fold.
- Instant-recognition cues (amount, merchant, lock, pay button with amount).
- Express checkout variant (Apple/Google Pay), device-aware, merchant-toggleable.
- Single smart contact field (email/phone) with auto-detected, tappable country prefix.
- Location-driven defaults (phone code, address shape, currency).
- Address: autocomplete default, omit variant, manual fallback, country-adaptive fields, UK postcode lookup.
- Smart expiry formatting per the rule above; numeric keyboards; card brand detection.
- Order summary with tax above the pay button.
- Recognized-contact OTP login; saved cards & addresses; near one-tap when defaults exist.
- Account settings: addresses, cards, sessions/devices with selective logout, 2FA, delete account.

### Nice-to-have (P1)
- Passkey / biometric login.
- Order history & receipts.
- Login/security alerts; notification preferences.
- Per-merchant consent & connected-stores management.

### Future considerations (P2)
- Alternative local payment methods & BNPL in the express slot.
- Subscriptions / recurring.
- Merchant theming/branding API and merchant settings console.

---

## Prototype scope (for the Claude Design build)

To exercise the checkout "as intended," the prototype is a self-contained, mobile-first HTML build:

- **Fake storefront:** a small grid of product tiles (image, name, price). Tapping a product opens a product view with a **Pay / Buy now** button.
- **Slide-up checkout sheet** wired to that button, implementing: express buttons, smart contact field with country prefix, address autocomplete + manual + UK postcode behavior, smart expiry, order summary with tax, and the pay action.
- **Simulated state** (no real backend): hard-coded address suggestions, a fake "known account" email (e.g., `returning@demo.com`) that triggers the OTP-login path with a dummy code, and pre-seeded saved cards/addresses so the one-tap and management flows are demoable.
- **Variant switcher** (dev affordance) to flip express on/off and address on/off (variants A–D).
- Built as **one responsive HTML file** sized for a phone (~390px), so it can be opened on a real device via the share link and tested with real touch + keyboard behavior.

---

## Success metrics

**Leading (days–weeks)**
- Guest checkout completion time (target: median < 30s on mobile).
- Checkout completion rate (started sheet → paid).
- Express-method share of completed checkouts.
- Manual-entry fallback rate on address (lower is better — proxy for autocomplete quality).
- Expiry/card field error rate.

**Lagging (weeks–months)**
- Returning-customer recognition rate (% of checkouts where contact matches an account).
- One-tap checkout share among recognized users.
- Repeat purchase rate via Krepling Pay merchants.
- Support tickets related to checkout/address/login (lower).

Set a success threshold and a stretch target per metric once baseline data exists.

---

## Open questions

- **[Legal/Privacy]** Is coarse IP-based location inference acceptable in all target markets without an explicit consent step, or do some regions require a prompt?
- **[Engineering]** Which address-lookup provider(s), and what's the per-country coverage (esp. UK postcode lookup)?
- **[Engineering/Security]** OTP delivery channels and rate limits; passkey support timeline.
- **[Design]** Sheet snap-point behavior when manual address expands — single expand or multi-snap?
- **[Product]** Does the merchant config also control whether CVC is re-prompted for saved cards?
- **[Data]** Exact tax-display rules per locale (inclusive vs exclusive) — who owns the source of truth?

## Phasing

- **Phase 1:** Guest checkout — sheet, recognition, express, smart contact, location defaults, address (all three paths), smart expiry, summary. Plus the prototype storefront.
- **Phase 2:** Accounts — OTP login, saved instruments, one-tap, core account settings (addresses, cards, sessions, 2FA, delete).
- **Phase 3:** Passkeys, order history, security alerts, consent/connected stores.
