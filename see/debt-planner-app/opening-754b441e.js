// Puts three Example debts in this browser before the app opens, or starts it empty. What the person typed is kept, and is only cleared
// after a yes. Nothing leaves the device. KEY and OLD are the names the app keeps entries under (src/brand.ts, src/store.ts).
const KEY = 'debt-planner';
const OLD = 'debt-planner-preview';
const now = new Date();
const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
// Balances from last month, so this month is ready to put in.
const typed = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}`;
const EXAMPLE = [
  { id: 'a', name: 'Example store card', currency: 'USD', balance: 60000, rate: 18000, minimum: 2500 },
  { id: 'b', name: 'Example credit card', currency: 'USD', balance: 350000, rate: 22000, minimum: 9000 },
  { id: 'c', name: 'Example car loan', currency: 'USD', balance: 520000, rate: 9000, minimum: 16000 },
];
const example = { debts: EXAMPLE.map((d) => ({ ...d, typed })), budget: { USD: 37500 }, budgetOn: { USD: typed }, order: { USD: 'small' }, country: 'US' };
const $ = (id) => document.querySelector(id);
const ask = $('dialog');
let yes = null; // what to do when the person says to clear it

const kept = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
/** What the app would open with: its own entries, or the ones from the earlier two-looks page. */
const here = () => kept(KEY) ?? kept(OLD);
/** true when something in this browser was typed by the person, or is behind their passcode. */
function own() {
  const s = here();
  if (!s) return false;
  if (!Array.isArray(s.debts)) return s.sealed !== undefined;
  const { debts, draft, paid = [], month = {} } = s;
  const came = (d) => EXAMPLE.some((x) => Object.keys(x).every((k) => x[k] === d[k]) && !d.promo);
  const some = (o, keys) => keys.some((k) => !['', '?'].includes(String(o?.[k] ?? '').trim()));
  return !debts.every(came) || paid.length > 0 || Object.values(month).some((t) => some(t, ['paid', 'left', 'more']))
    || (!!draft && !draft.editing && some(draft, ['name', 'balance', 'rate', 'minimum', 'promoRate', 'promoMonths']));
}
/** The Example debts are there already, with this month still to put in. Anything tried out with them stays. */
const ready = () => { const d = kept(KEY)?.debts ?? []; return d.length === EXAMPLE.length && d.every((x) => x.typed === typed); };
function put(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.removeItem(OLD); // or the app would bring it back
  } catch { /* storage is off, so the app opens empty */ }
}
function start(state) {
  try { sessionStorage.removeItem(`${KEY}-left`); } catch { /* storage is off */ } // a fresh start after Quick exit
  if (state) put(state);
}
function show() {
  const mine = own();
  $('#open').textContent = mine ? 'Open it with what you typed' : 'Open it with Example debts';
  $('#example').hidden = !mine;
}
function sure(state) { yes = () => { start(state); location.href = $('#open').href; }; ask.showModal(); }

$('#open').addEventListener('click', () => start(own() || ready() ? null : example)); // looked up now, in case it changed in another tab
$('#example').addEventListener('click', () => sure(example));
$('#empty').addEventListener('click', (e) => {
  if (own()) { e.preventDefault(); sure({ debts: [] }); } else start({ debts: [] });
});
ask.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { ask.close(); if (b.value === 'clear') yes(); }));
addEventListener('pageshow', show);
addEventListener('storage', show);
show();
// Kept for later without the internet, the same as the app does. It covers this folder and nothing outside it.
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('./offline.js').catch(() => { /* it still works, just not offline */ });
