// ---- Settings ----
const WHATSAPP = '2348000000000';                 // country code first, no +
const PAYSTACK_PUBLIC_KEY = 'YOUR_PAYSTACK_PUBLIC_KEY'; // pk_test_... or pk_live_...
const FREE_LAGOS_OVER = 75000;

const STATES = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT (Abuja)','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];

const $ = s => document.querySelector(s);
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let cart = [];
try { cart = (JSON.parse(localStorage.getItem('cart')) || []).filter(i => i.name && i.price); } catch (e) {}
const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
const paystackReady = !!PAYSTACK_PUBLIC_KEY && !PAYSTACK_PUBLIC_KEY.startsWith('YOUR_') && window.PaystackPop;

function deliveryFee(state) {
  if (!state) return null;
  if (state === 'Lagos') return subtotal >= FREE_LAGOS_OVER ? 0 : 2500;
  if (state === 'FCT (Abuja)') return 3500;
  return 5000;
}
const codAllowed = state => state === 'Lagos' || state === 'FCT (Abuja)';

// ---- Render ----
function render() {
  if (!cart.length) { $('#empty').hidden = false; return; }
  $('#checkout').hidden = false;
  $('#state').innerHTML = '<option value="">Select state</option>' + STATES.map(s => `<option>${s}</option>`).join('');
  $('#lines').innerHTML = cart.map(i => `
    <div class="line"><img src="${esc(i.img)}" alt="" onerror="this.style.visibility='hidden'">
    <div><b>${esc(i.name)}</b><small>Qty ${i.qty}</small></div><span>${naira(i.price * i.qty)}</span></div>`).join('');
  $('#sub').textContent = naira(subtotal);
  update();
}
function update() {
  const state = $('#state').value, fee = deliveryFee(state), total = subtotal + (fee || 0);
  $('#ship').textContent = fee === null ? 'Choose a state' : fee === 0 ? 'Free' : naira(fee);
  $('#total').textContent = naira(total);

  const cod = document.querySelector('input[value=cod]'), online = document.querySelector('input[value=online]');
  cod.disabled = !!state && !codAllowed(state);
  online.disabled = !paystackReady;
  $('#cod-note').textContent = cod.disabled ? 'Not available in your state' : 'Lagos and Abuja only';
  document.querySelector('input[value=online]').closest('.pay').querySelector('small').textContent =
    paystackReady ? 'Card, bank transfer or USSD' : 'Coming soon';
  const checked = document.querySelector('input[name=pay]:checked');
  if (!checked || checked.disabled) (online.disabled ? document.querySelector('input[value=whatsapp]') : online).checked = true;
  const m = document.querySelector('input[name=pay]:checked').value;
  $('#submit').textContent = m === 'online' ? `Pay ${naira(total)} securely` : m === 'cod' ? 'Place order' : 'Send order on WhatsApp';
}

// ---- Validation ----
function field(id, msg) {
  $('#' + id + '-err').textContent = msg || '';
  $('#' + id).setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}
function validate() {
  const v = id => $('#' + id).value.trim();
  const phone = v('phone').replace(/[\s-]/g, '');
  return [
    field('name', v('name').length < 3 ? 'Enter your full name.' : ''),
    field('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email')) ? '' : 'Enter a valid email.'),
    field('phone', /^(\+234|0)[789][01]\d{8}$/.test(phone) ? '' : 'Enter a valid Nigerian phone number.'),
    field('address', v('address').length < 5 ? 'Enter your street address.' : ''),
    field('city', v('city') ? '' : 'Enter your city or area.'),
    field('state', $('#state').value ? '' : 'Select your state.')
  ].every(Boolean);
}

// ---- Place order ----
function buildOrder(method) {
  const v = id => $('#' + id).value.trim(), fee = deliveryFee($('#state').value);
  return {
    ref: 'DL' + Date.now().toString(36).toUpperCase(),
    method, items: cart, subtotal, delivery: fee, total: subtotal + fee,
    customer: { name: v('name'), email: v('email'), phone: v('phone'), address: v('address'), city: v('city'), state: $('#state').value, notes: v('notes') }
  };
}
function finish(o, text) {
  try { localStorage.setItem('lastOrder', JSON.stringify(o)); localStorage.removeItem('cart'); } catch (e) {}
  $('#checkout').hidden = true; $('#done').hidden = false;
  $('#done-name').textContent = o.customer.name.split(' ')[0];
  $('#done-ref').textContent = o.ref; $('#done-text').textContent = text;
  scrollTo({ top: 0 });
}
function whatsappText(o) {
  const c = o.customer;
  return `Hello DijaahLizzy, new order ${o.ref}\n` +
    o.items.map(i => `• ${i.name} x${i.qty} – ${naira(i.price * i.qty)}`).join('\n') +
    `\nSubtotal: ${naira(o.subtotal)}\nDelivery: ${o.delivery ? naira(o.delivery) : 'Free'}\nTotal: ${naira(o.total)}\n` +
    `Payment: ${o.method === 'cod' ? 'Pay on delivery' : o.method === 'online' ? 'Paid online' : 'To be arranged'}\n\n` +
    `${c.name}, ${c.phone}\n${c.address}, ${c.city}, ${c.state}` + (c.notes ? `\nNote: ${c.notes}` : '');
}
function sendWhatsapp(o) {
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(whatsappText(o))}`, '_blank', 'noopener');
}

$('#form').addEventListener('submit', e => {
  e.preventDefault(); $('#msg').textContent = '';
  if (!validate()) { $('#msg').textContent = 'Please fix the highlighted fields.'; return; }
  const method = document.querySelector('input[name=pay]:checked').value, o = buildOrder(method), btn = $('#submit');

  if (method === 'whatsapp') { sendWhatsapp(o); finish(o, 'We opened WhatsApp with your order. Send the message and we will confirm shortly.'); }
  else if (method === 'cod') { sendWhatsapp(o); finish(o, 'Your order is placed. Send the WhatsApp message so we can confirm your delivery time. You pay when it arrives.'); }
  else {
    btn.disabled = true;
    PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY, email: o.customer.email, amount: Math.round(o.total * 100), currency: 'NGN', ref: o.ref,
      metadata: { name: o.customer.name, phone: o.customer.phone },
      callback: () => { // NOTE: confirm this reference on a server (Paystack verify API) before shipping.
        sendWhatsapp(o); finish(o, 'Payment received. Send the WhatsApp message so we can arrange delivery.'); },
      onClose: () => { btn.disabled = false; $('#msg').textContent = 'Payment was cancelled. You can try again.'; }
    }).openIframe();
  }
});
$('#state').addEventListener('change', update);
document.querySelectorAll('input[name=pay]').forEach(r => r.addEventListener('change', update));

// Prefill from the logged-in account, if any
(async () => {
  const cfg = window.SUPABASE_CONFIG;
  if (!cfg || cfg.url.startsWith('YOUR_') || !window.supabase) return;
  const { data: { session } } = await window.supabase.createClient(cfg.url, cfg.key).auth.getSession();
  if (!session) return;
  if (!$('#email').value) $('#email').value = session.user.email;
  if (!$('#name').value) $('#name').value = session.user.user_metadata?.username || '';
})();

render();