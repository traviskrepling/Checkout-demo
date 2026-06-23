/* ============================================================
   Krepling Pay demo — fake data (no backend)
   ============================================================ */
window.KP = window.KP || {};

KP.store = {
  name: 'Meridian',
  mark: 'M',
  logo: null,          // set to an image URL/path to use a real logo; null → monogram fallback
  currency: '£',
  blurb: 'Free returns · Ships in 1–2 days',
};

/* prices in pence to avoid float noise */
KP.products = [
  {
    id: 'aero',
    name: 'Aero Runner',
    sub: "Men's road running shoe",
    price: 12800,
    glyph: '👟',
    rating: '★★★★☆',
    desc: 'A lightweight everyday trainer with a responsive foam midsole and a breathable knit upper. Built for daily miles.',
    sizes: ['7', '8', '9', '10', '11', '12'],
    soldOut: ['12'],
  },
  {
    id: 'trail',
    name: 'Trail 02',
    sub: 'All-terrain trail shoe',
    price: 14500,
    glyph: '🥾',
    rating: '★★★★★',
    desc: 'Aggressive lugs and a rock plate for grip and protection on technical ground. Water-repellent finish.',
    sizes: ['7', '8', '9', '10', '11'],
    soldOut: [],
  },
  {
    id: 'court',
    name: 'Court Classic',
    sub: 'Retro court sneaker',
    price: 9500,
    glyph: '👟',
    rating: '★★★★☆',
    desc: 'A clean leather court silhouette that goes with everything. Cushioned insole, timeless lines.',
    sizes: ['6', '7', '8', '9', '10', '11'],
    soldOut: ['6'],
  },
  {
    id: 'slip',
    name: 'Everyday Slip-On',
    sub: 'Canvas slip-on',
    price: 7800,
    glyph: '🩴',
    rating: '★★★★☆',
    desc: 'Throw-on canvas slip-ons with an elastic gore and a cushioned footbed. Machine washable.',
    sizes: ['7', '8', '9', '10', '11'],
    soldOut: [],
  },
];

KP.findProduct = function (id) {
  return KP.products.find(function (p) { return p.id === id; });
};

/* country dial codes + address shape */
KP.countries = [
  { iso: 'GB', name: 'United Kingdom', dial: '+44', flag: '🇬🇧', shape: 'uk' },
  { iso: 'US', name: 'United States', dial: '+1', flag: '🇺🇸', shape: 'us' },
  { iso: 'IE', name: 'Ireland', dial: '+353', flag: '🇮🇪', shape: 'uk' },
  { iso: 'FR', name: 'France', dial: '+33', flag: '🇫🇷', shape: 'eu' },
  { iso: 'DE', name: 'Germany', dial: '+49', flag: '🇩🇪', shape: 'eu' },
  { iso: 'ES', name: 'Spain', dial: '+34', flag: '🇪🇸', shape: 'eu' },
  { iso: 'IT', name: 'Italy', dial: '+39', flag: '🇮🇹', shape: 'eu' },
  { iso: 'NL', name: 'Netherlands', dial: '+31', flag: '🇳🇱', shape: 'eu' },
  { iso: 'AU', name: 'Australia', dial: '+61', flag: '🇦🇺', shape: 'us' },
  { iso: 'CA', name: 'Canada', dial: '+1', flag: '🇨🇦', shape: 'us' },
  { iso: 'IN', name: 'India', dial: '+91', flag: '🇮🇳', shape: 'eu' },
  { iso: 'NG', name: 'Nigeria', dial: '+234', flag: '🇳🇬', shape: 'eu' },
  { iso: 'ZA', name: 'South Africa', dial: '+27', flag: '🇿🇦', shape: 'eu' },
  { iso: 'JP', name: 'Japan', dial: '+81', flag: '🇯🇵', shape: 'eu' },
  { iso: 'BR', name: 'Brazil', dial: '+55', flag: '🇧🇷', shape: 'eu' },
  { iso: 'AE', name: 'United Arab Emirates', dial: '+971', flag: '🇦🇪', shape: 'eu' },
];

/* "detected" location for the demo */
KP.detectedCountry = 'GB';
KP.getCountry = function (iso) {
  return KP.countries.find(function (c) { return c.iso === iso; });
};

/* hard-coded UK address suggestions (autocomplete) */
KP.addressBook = [
  { line: '10 Downing Street', sub: 'London, SW1A 2AA', street: '10 Downing Street', town: 'London', county: 'Greater London', postcode: 'SW1A 2AA' },
  { line: '221B Baker Street', sub: 'London, NW1 6XE', street: '221B Baker Street', town: 'London', county: 'Greater London', postcode: 'NW1 6XE' },
  { line: '12 Park Lane', sub: 'London, W1K 7AA', street: '12 Park Lane', town: 'London', county: 'Greater London', postcode: 'W1K 7AA' },
  { line: '48 Kingsway', sub: 'London, WC2B 6EX', street: '48 Kingsway', town: 'London', county: 'Greater London', postcode: 'WC2B 6EX' },
  { line: '5 Deansgate', sub: 'Manchester, M3 2AY', street: '5 Deansgate', town: 'Manchester', county: 'Greater Manchester', postcode: 'M3 2AY' },
  { line: '90 Princes Street', sub: 'Edinburgh, EH2 3AA', street: '90 Princes Street', town: 'Edinburgh', county: 'Midlothian', postcode: 'EH2 3AA' },
  { line: '14 Queen Square', sub: 'Bristol, BS1 4LJ', street: '14 Queen Square', town: 'Bristol', county: 'Bristol', postcode: 'BS1 4LJ' },
];

KP.searchAddress = function (q) {
  q = (q || '').trim().toLowerCase();
  if (q.length < 3) return [];
  var hits = KP.addressBook.filter(function (a) {
    return (a.line + ' ' + a.sub).toLowerCase().indexOf(q) !== -1;
  });
  if (hits.length < 2) {
    // synthesize plausible suggestions from typed text
    var cap = q.charAt(0).toUpperCase() + q.slice(1);
    hits = hits.concat([
      { line: cap + ' Road', sub: 'London, E1 6AN', street: cap + ' Road', town: 'London', county: 'Greater London', postcode: 'E1 6AN', synth: true },
      { line: cap + ' Street', sub: 'Leeds, LS1 4DY', street: cap + ' Street', town: 'Leeds', county: 'West Yorkshire', postcode: 'LS1 4DY', synth: true },
      { line: cap + ' Avenue', sub: 'Birmingham, B1 1BB', street: cap + ' Avenue', town: 'Birmingham', county: 'West Midlands', postcode: 'B1 1BB', synth: true },
    ]);
  }
  return hits.slice(0, 4);
};

/* UK postcode lookup → street/town/county */
KP.postcodeLookup = function (pc) {
  pc = (pc || '').trim().toUpperCase().replace(/\s+/g, ' ');
  var known = {
    'W1K 7AA': { street: 'Park Lane', town: 'London', county: 'Greater London' },
    'SW1A 2AA': { street: 'Downing Street', town: 'London', county: 'Greater London' },
    'NW1 6XE': { street: 'Baker Street', town: 'London', county: 'Greater London' },
    'EC1V 9NR': { street: 'City Road', town: 'London', county: 'Greater London' },
    'M3 2AY': { street: 'Deansgate', town: 'Manchester', county: 'Greater Manchester' },
    'EH2 3AA': { street: 'Princes Street', town: 'Edinburgh', county: 'Midlothian' },
  };
  if (known[pc]) return known[pc];
  // any reasonably-formatted postcode → generic fill
  if (/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/.test(pc)) {
    return { street: 'High Street', town: 'London', county: 'Greater London' };
  }
  return null;
};

/* known returning account (triggers OTP login) */
KP.knownAccount = {
  email: 'returning@demo.com',
  phone: '+447700900123',
  name: 'Alex Carter',
  otp: '123456',
  cards: [
    { id: 'c1', brand: 'visa', last4: '4242', exp: '04/27', name: 'Alex Carter', default: true },
    { id: 'c2', brand: 'mc', last4: '8210', exp: '11/26', name: 'Alex Carter', default: false },
  ],
  addresses: [
    { id: 'a1', label: 'Home', street: '12 Park Lane', town: 'London', county: 'Greater London', postcode: 'W1K 7AA', country: 'GB', default: true },
    { id: 'a2', label: 'Work', street: '48 Kingsway', town: 'London', county: 'Greater London', postcode: 'WC2B 6EX', country: 'GB', default: false },
  ],
};

KP.isKnownContact = function (v) {
  return (v || '').trim().toLowerCase() === KP.knownAccount.email;
};

/* card brand detection from number */
KP.detectBrand = function (digits) {
  digits = (digits || '').replace(/\D/g, '');
  if (/^4/.test(digits)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'mc';
  if (/^3[47]/.test(digits)) return 'amex';
  return null;
};

/* money formatting */
KP.fmt = function (pence) {
  return KP.store.currency + (pence / 100).toFixed(2);
};

/* same value, but the decimal point + cents wrapped so they can render smaller */
KP.fmtRich = function (pence) {
  var s = (pence / 100).toFixed(2).split('.');
  return KP.store.currency + s[0] + '<span class="amt-frac">.' + s[1] + '</span>';
};
