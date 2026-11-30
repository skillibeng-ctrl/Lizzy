// ---- Edit your details here once; every page picks them up ----
const SITE = {
  home: 'eli.html',
  brand: 'DijaahLizzy',
  whatsapp: '2348000000000',      // country code first, no +
  phone: '0800 000 0000',
  email: 'hello@yourdomain.com',
  address: 'Your street address, Lagos, Nigeria',
  hours: 'Mon to Sat, 9am to 6pm',
  usdToNgn: 1600                   // keep the same as USD_TO_NGN in eli.js
};

const $$ = s => document.querySelector(s);
const cartCount = () => { try { return JSON.parse(localStorage.getItem('cart') || '[]').reduce((s, i) => s + i.qty, 0); } catch (e) { return 0; } };

$$('#site-header') && ($$('#site-header').innerHTML = `
<header class="sh"><div class="wrap sh-in">
  <a href="${SITE.home}" class="logo"><i class="fa-solid fa-couch"></i>${SITE.brand}</a>
  <nav class="sh-nav" aria-label="Main">
    <a href="${SITE.home}#shop">Shop</a><a href="delivery.html">Delivery</a><a href="faq.html">FAQ</a><a href="contact.html">Contact</a>
  </nav>
  <a href="checkout.html" class="cart" aria-label="Cart and checkout"><i class="fa-solid fa-bag-shopping"></i><span id="cart-badge" class="badge" hidden>0</span></a>
</div></header>`);

$$('#site-footer') && ($$('#site-footer').innerHTML = `
<footer class="sf"><div class="wrap sf-in">
  <div><h2>${SITE.brand}</h2><p>Home essentials for people who like their space to feel cared for.</p></div>
  <div><h3>Shop</h3><a href="${SITE.home}#shop">All products</a><a href="delivery.html">Delivery</a><a href="returns.html">Returns</a></div>
  <div><h3>Company</h3><a href="about.html">About us</a><a href="faq.html">FAQ</a><a href="contact.html">Contact</a></div>
  <div><h3>Legal</h3><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms of sale</a></div>
</div><p class="copy">© ${new Date().getFullYear()} ${SITE.brand}. All rights reserved.</p></footer>`);

// Fill contact details wherever a page uses data-c="phone|email|address|hours|whatsapp"
document.querySelectorAll('[data-c]').forEach(el => {
  const k = el.dataset.c, v = SITE[k];
  if (k === 'phone') { el.textContent = v; if (el.tagName === 'A') el.href = 'tel:' + v.replace(/\s/g, ''); }
  else if (k === 'email') { el.textContent = v; if (el.tagName === 'A') el.href = 'mailto:' + v; }
  else if (k === 'whatsapp') { if (el.tagName === 'A') el.href = 'https://wa.me/' + v; }
  else el.textContent = v;
});

function updateBadge() { const n = cartCount(), b = $$('#cart-badge'); if (b) { b.textContent = n; b.hidden = !n; } }
function toast(msg) {
  let t = $$('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
updateBadge();