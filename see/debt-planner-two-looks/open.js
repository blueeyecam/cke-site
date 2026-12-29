// Puts three example debts in this browser before a look opens, or clears them for an empty start. Debts the person typed are kept,
// so both looks open with them, and are only cleared after a yes. Nothing leaves the device.
const KEY = 'debt-planner-preview';
const now = new Date();
const example = {
  asOf: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  debts: [
    { id: 'a', name: 'Example store card', currency: 'USD', balance: 60000, rate: 18000, minimum: 2500 },
    { id: 'b', name: 'Example credit card', currency: 'USD', balance: 350000, rate: 22000, minimum: 9000 },
    { id: 'c', name: 'Example car loan', currency: 'USD', balance: 520000, rate: 9000, minimum: 16000 },
  ],
  budget: { USD: 37500 }, order: {}, oneOff: {}, saved: [], ticks: [], country: 'US', pack: false,
};
const line = document.querySelector('#line');
const back = document.querySelector('#back');
const ask = document.querySelector('dialog');
const plain = line.textContent;
let yes = null; // what to do when the person says to clear their debts

/** true when something in this browser was typed by the person: a debt that is not one of the examples as they came, or a half-typed one. */
function typed() {
  try {
    const { debts = [], draft } = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const mine = (d) => !example.debts.some((x) => Object.keys(x).every((k) => x[k] === d[k]) && !d.promo);
    return debts.some(mine) || (!!draft && !draft.editing && ['name', 'balance', 'rate', 'minimum', 'promoRate', 'promoMonths'].some((k) => !['', '?'].includes((draft[k] ?? '').trim())));
  } catch { return false; } // nothing saved, or storage is off
}
function put(state) {
  try { if (state) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY); } catch { /* storage is off: the look opens empty */ }
}
function show() {
  const own = typed();
  const says = own ? 'Tap one to try it. Both open with the debts you typed.' : plain;
  if (line.textContent !== says) line.textContent = says;
  back.hidden = !own;
}
function sure(then) { yes = then; ask.showModal(); }

addEventListener('click', (e) => {
  const a = e.target.closest('a[data-example], a[data-empty]');
  if (!a) return;
  const own = typed(); // looked up now, in case it changed in another tab
  if (a.hasAttribute('data-empty') && own) {
    e.preventDefault();
    sure(() => { put(null); location.href = a.href; });
    return;
  }
  try { sessionStorage.removeItem(`${KEY}-left`); } catch { /* storage is off */ } // a fresh start after Quick exit
  if (!own) put(a.hasAttribute('data-example') ? example : null);
});
back.addEventListener('click', () => sure(() => { put(example); show(); line.focus(); }));
ask.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
  ask.close();
  if (b.value !== 'clear') return;
  try { sessionStorage.removeItem(`${KEY}-left`); } catch { /* storage is off */ }
  yes();
}));
addEventListener('pageshow', show);
addEventListener('storage', show);
show();
