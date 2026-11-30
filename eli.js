const WHATSAPP = '2348000000000'; // your number, country code first, no +
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect fill="#e6efe9" width="400" height="400"/><text x="50%" y="50%" fill="#0f3d3e" font-family="sans-serif" font-size="20" text-anchor="middle">Image coming soon</text></svg>');


const $ = s => document.querySelector(s);

const naira = n => '₦' + n.toLocaleString('en-NG');
let cat = 'All', query = '';
let cart = [];
try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch (e) {}

// Where products come from. Each URL returns a product list (API, JSON file or published Google Sheet CSV).
const SOURCES = [
  'https://dummyjson.com/products/category/furniture?limit=12',
  'https://dummyjson.com/products/category/home-decoration?limit=12',
  'https://dummyjson.com/products/category/kitchen-accessories?limit=12'
];
const USD_TO_NGN = 1600; // only used when an API returns dollar prices
// Used only if products.json can't be loaded (e.g. page opened as a file).
const FALLBACK_PRODUCTS = [{"id": 1, "name": "Noise-Cancelling Curtains", "cat": "Decor", "price": 45000, "old": 60000, "img": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZikiL6g_yWa3cyXF9Ay0M9CxtHcI3XbH5mh6rWB2KcgJrM-zK6dUqjFSAbeLYxWXoqyA&usqp=CAU", "alt": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQByEhfKQWFuVDJ6lrl9YqU4_obRghMABSKUg&s"}, {"id": 2, "name": "Knitted Throw Blanket", "cat": "Bedding", "price": 18500, "old": 25000, "img": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRZJZ2TEQDVlPDK2i0zk-jBRv_6uI6rEbSvHg&s", "alt": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpOs0sErhGXQnz4nhOp5Qdj_rVlNLyCbIodA&s"}, {"id": 3, "name": "Essential Oil Diffuser", "cat": "Appliances", "price": 12000, "old": 16500, "img": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRXpF5ppUOKXh_3LV_uC_yQspv1KvoU56OhJA&s"}, {"id": 4, "name": "Decorative Wall Mirror", "cat": "Decor", "price": 38000, "old": 52000, "img": "https://mirrorgalaxy.com/rolsygni/2022/02/DIAMOND-CRUSH-CRYSTAL-MIRROR.jpg"}, {"id": 5, "name": "Coffee Table", "cat": "Furniture", "price": 85000, "old": 110000, "img": "https://m.media-amazon.com/images/I/51vVVrBk31L._AC_US750_.jpg", "alt": "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/16/7689183/1.jpg?6971"}, {"id": 6, "name": "Decorative Cushions", "cat": "Bedding", "price": 14000, "old": 20000, "img": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSwLhyprQkTXMtk48KMXegB2RHi2Y9IPeNxDw&s", "alt": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSatssUjY51whfYPpoBlwrwUyqRdGWj1XB1Ug&s"}, {"id": 7, "name": "Remote Holder", "cat": "Decor", "price": 4500, "old": 6000, "img": "https://www.coopersofstortford.co.uk/images/products/medium/H736i.jpg", "alt": "https://i.etsystatic.com/33972328/r/il/7ea250/4984128896/il_fullxfull.4984128896_hkgs.jpg"}, {"id": 8, "name": "HEPA Air Purifier", "cat": "Appliances", "price": 95000, "old": 120000, "img": "https://img.fruugo.com/product/9/08/270086089_max.jpg"}];
let PRODUCTS = [];

const titleCase = s => s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function normalize(p) {
  if (!p.title) return { src: 'local', ...p }; // already in our shape (products.json)
  const price = Math.round(p.price * USD_TO_NGN / 100) * 100; // DummyJSON shape
  const old = Math.round(price / (1 - (p.discountPercentage || 0) / 100) / 100) * 100;
  return { id: p.id, name: p.title, cat: titleCase(p.category), price, old, img: p.thumbnail, alt: (p.images || [])[1], src: 'api' };
}
function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  const head = rows.shift().map(h => h.trim().toLowerCase());
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
function fromSheet(r) { // columns: id, name, category, price, old_price, image, image2
  const price = Number(String(r.price).replace(/[^\d.]/g, ''));
  const old = Number(String(r.old_price).replace(/[^\d.]/g, '')) || price;
  return { id: Number(r.id), name: r.name, cat: r.category, price, old, img: r.image, alt: r.image2 || undefined, src: 'local' };
}
async function loadOne(src) {
  const r = await fetch(src);
  if (!r.ok) throw new Error(src + ' returned ' + r.status);
  const text = await r.text();
  if (/\.csv$|output=csv/.test(src)) return parseCSV(text).map(fromSheet).filter(p => p.name && p.price);
  const d = JSON.parse(text);
  return (Array.isArray(d) ? d : d.products).map(normalize);
}
async function loadProducts() {
  const res = await Promise.allSettled(SOURCES.map(loadOne));
  res.forEach(r => r.status === 'rejected' && console.error('Product source failed:', r.reason));
  PRODUCTS = res.flatMap(r => r.status === 'fulfilled' ? r.value : []);
  if (!PRODUCTS.length) { // API down or blocked: use our own list
    try { PRODUCTS = await loadOne('products.json'); }
    catch (err) { console.error(err); PRODUCTS = FALLBACK_PRODUCTS; }
  }
  cart = cart.filter(i => i.name && i.price); // drop old-format items
  return true;
}

const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const imgTag = (src, alt) => `<img src="${src}" alt="${esc(alt)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK}'">`;

function renderChips() {
  const cats = ['All', ...new Set(PRODUCTS.map(p => p.cat))];
  $('#chips').innerHTML = cats.map(c =>
    `<button class="chip" role="tab" data-cat="${c}" aria-selected="${c === cat}">${c}</button>`).join('');
}

function renderGrid() {
  const q = query.trim().toLowerCase();
  const list = PRODUCTS.filter(p => (cat === 'All' || p.cat === cat) && (!q || (p.name + ' ' + p.cat).toLowerCase().includes(q)));
  $('#grid').innerHTML = list.map(p => `
    <article class="card">
      <a class="thumb" href="product.html?id=${p.id}&s=${p.src || 'local'}" aria-label="View ${esc(p.name)}">
        ${p.old > p.price ? `<span class="off">-${Math.round((1 - p.price / p.old) * 100)}%</span>` : ''}
        ${imgTag(p.img, p.name)}${p.alt ? imgTag(p.alt, p.name + ' alternate view') : ''}
      </a>
      <h3><a href="product.html?id=${p.id}&s=${p.src || 'local'}">${esc(p.name)}</a></h3>
      <span class="cat">${p.cat}</span>
      <div class="price">${naira(p.price)}${p.old > p.price ? `<s>${naira(p.old)}</s>` : ''}</div>
      <button class="add" data-add="${p.id}">Add to cart</button>
    </article>`).join('');
  $('#empty').textContent = 'No products match your search. Try another word or clear the filter.';
  $('#empty').hidden = list.length > 0;
  $('#count').textContent = `${list.length} product${list.length === 1 ? '' : 's'}`;
}

function setCat(c) { cat = c; renderChips(); renderGrid(); }

function saveCart() {
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (e) {}
  const n = cart.reduce((s, i) => s + i.qty, 0);
  $('#badge').textContent = n; $('#badge').hidden = !n;
  const total = cart.reduce((s, i) => s + i.qty * i.price, 0);
  $('#total').textContent = naira(total);
  $('#checkout').disabled = !n;
  $('#items').innerHTML = n ? cart.map(i => {
    const p = i; // cart items carry their own name, price and image
    return `<div class="line">${imgTag(p.img, p.name)}
      <div><h4>${esc(p.name)}</h4><div class="qty"><button data-dec="${p.id}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-inc="${p.id}" aria-label="Increase">+</button></div></div>
      <div><strong>${naira(p.price * i.qty)}</strong><br><button class="rm" data-rm="${p.id}">Remove</button></div></div>`;
  }).join('') : '<p class="drawer-empty">Your cart is empty.<br>Add something you like.</p>';
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1800);
}
function drawer(open) {
  $('#drawer').classList.toggle('on', open); $('#overlay').classList.toggle('on', open);
  $('#drawer').setAttribute('aria-hidden', !open);
}
function change(id, d) {
  const i = cart.find(x => x.id === id); if (!i) return;
  i.qty += d; if (i.qty < 1) cart = cart.filter(x => x !== i);
  saveCart();
}

document.addEventListener('click', e => {
  const t = e.target.closest('button, a'); if (!t) return;
  if (t.dataset.add) {
    const id = +t.dataset.add, i = cart.find(x => x.id === id);
    const p = PRODUCTS.find(x => x.id === id);
    i ? i.qty++ : cart.push({ id, qty: 1, name: p.name, price: p.price, img: p.img });
    saveCart(); toast('Added to cart');
  }
  else if (t.dataset.inc) change(+t.dataset.inc, 1);
  else if (t.dataset.dec) change(+t.dataset.dec, -1);
  else if (t.dataset.rm) { cart = cart.filter(x => x.id !== +t.dataset.rm); saveCart(); }
  else if (t.dataset.q) { cat = 'All'; query = t.dataset.q; $('#searchInput').value = query; renderChips(); renderGrid(); $('#shop').scrollIntoView(); }
  else if (t.dataset.cat) { query = ''; $('#searchInput').value = ''; setCat(t.dataset.cat); closeNav(); }
});

$('#cartBtn').onclick = () => drawer(true);
$('#closeCart').onclick = $('#overlay').onclick = () => drawer(false);
document.addEventListener('keydown', e => e.key === 'Escape' && drawer(false));
$('#searchForm').onsubmit = e => { e.preventDefault(); $('#shop').scrollIntoView(); };
$('#searchInput').oninput = e => { query = e.target.value; renderGrid(); };

$('#checkout').onclick = () => { location.href = 'checkout.html'; };

$('#year').textContent = new Date().getFullYear();
$('#grid').innerHTML = '<p class="empty">Loading products…</p>';
loadProducts().then(ok => { if (ok) { renderChips(); renderGrid(); } saveCart(); });

// ---- Navigation ----
const bar = $('#topbar'), mega = $('#mega'), megaBtn = $('#megaBtn'), sheet = $('#sheet'), burger = $('#burger');
function setMega(on) {
  mega.classList.toggle('open', on); bar.classList.toggle('mega-open', on);
  megaBtn.setAttribute('aria-expanded', on);
}
function setSheet(on) {
  sheet.classList.toggle('on', on); sheet.setAttribute('aria-hidden', !on);
  burger.setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : '';
}
function closeNav() { setMega(false); setSheet(false); }
const onScroll = () => bar.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
megaBtn.onclick = () => setMega(!mega.classList.contains('open'));
megaBtn.onmouseenter = () => matchMedia('(hover:hover)').matches && setMega(true);
bar.onmouseleave = () => setMega(false);
burger.onclick = () => setSheet(true);
$('#sheetClose').onclick = () => setSheet(false);
$('#searchBtn').onclick = () => { closeNav(); scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => $('#searchInput').focus(), 400); };
document.addEventListener('keydown', e => e.key === 'Escape' && closeNav());
document.addEventListener('click', e => { if (e.target.closest('#mega a, #sheet a')) closeNav(); });

// ---- Account (Supabase) ----
(async () => {
  const cfg = window.SUPABASE_CONFIG, btn = $('#accountBtn');
  if (!btn || !window.supabase || !cfg || cfg.url.startsWith('YOUR_')) return; // not set up: link just goes to form.html
  const sb = window.supabase.createClient(cfg.url, cfg.key);
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  const name = session.user.user_metadata?.username || session.user.email;
  btn.href = '#'; btn.title = `Logged in as ${name}. Click to log out.`;
  btn.setAttribute('aria-label', 'Log out');
  btn.innerHTML = '<i class="fa-solid fa-user-check"></i>';
  btn.onclick = async e => { e.preventDefault(); await sb.auth.signOut(); toast('Logged out'); setTimeout(() => location.reload(), 600); };
})();