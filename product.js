const params = new URLSearchParams(location.search);
const pid = params.get('id'), source = params.get('s') === 'local' ? 'local' : 'api';
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const titleCase = s => s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const q = id => document.getElementById(id);
let product = null, qty = 1;

function notFound(msg) {
  q('state').innerHTML = `<p class="big" style="font-family:'Bricolage Grotesque',sans-serif;font-size:4rem;font-weight:800;color:var(--sage)">Oops</p>
    <p style="color:var(--muted);margin:8px 0 20px">${msg}</p><a class="btn" href="${SITE.home}#shop">Back to the shop</a>`;
}

async function loadProduct() {
  if (!/^\d+$/.test(pid || '')) throw new Error('bad id');
  if (source === 'api') { // same API as the store; prices are dollars so convert like eli.js does
    const r = await fetch('https://dummyjson.com/products/' + pid);
    if (!r.ok) throw new Error('not found');
    const d = await r.json();
    const price = Math.round(d.price * SITE.usdToNgn / 100) * 100;
    const old = Math.round(price / (1 - (d.discountPercentage || 0) / 100) / 100) * 100;
    return { id: d.id, name: d.title, cat: titleCase(d.category), price, old, img: d.thumbnail,
      images: d.images?.length ? d.images : [d.thumbnail], desc: d.description, rating: d.rating, stock: d.stock };
  }
  const list = await (await fetch('products.json')).json();
  const p = list.find(x => String(x.id) === pid);
  if (!p) throw new Error('not found');
  return { ...p, images: [p.img, p.alt].filter(Boolean),
    desc: `${p.name} from our ${p.cat} range. Message us on WhatsApp for sizes, colours or availability.` };
}

function show(p) {
  product = p;
  document.title = `${p.name} | ${SITE.brand}`;
  q('name').textContent = p.name; q('cat').textContent = p.cat; q('desc').textContent = p.desc || '';
  q('price').textContent = naira(p.price);
  if (p.old > p.price) {
    q('old').textContent = naira(p.old); q('old').hidden = false;
    q('off').textContent = `-${Math.round((1 - p.price / p.old) * 100)}%`; q('off').hidden = false;
  }
  if (p.rating) {
    const r = Math.round(p.rating);
    q('stars').innerHTML = '★'.repeat(r) + '☆'.repeat(5 - r) + ` <small>${p.rating.toFixed(1)} / 5</small>`; q('stars').hidden = false;
  }
  const out = p.stock === 0;
  q('stock').textContent = out ? 'Out of stock' : p.stock && p.stock < 10 ? `Only ${p.stock} left` : 'In stock';
  q('stock').className = 'stock ' + (out ? 'out' : 'in');
  q('add').disabled = q('now').disabled = out;

  const show = i => {
    q('main-img').src = p.images[i]; q('main-img').alt = p.name;
    [...q('thumbs').children].forEach((b, j) => b.setAttribute('aria-current', j === i));
  };
  q('thumbs').innerHTML = p.images.length > 1 ? p.images.map((src, i) =>
    `<button aria-label="View photo ${i + 1}"><img src="${src}" alt="" loading="lazy"></button>`).join('') : '';
  [...q('thumbs').children].forEach((b, i) => b.onclick = () => show(i));
  show(0);
  q('main-img').onerror = function () { this.onerror = null; this.style.visibility = 'hidden'; };

  q('ask').href = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hello, I'm interested in: ${p.name} (${naira(p.price)})`)}`;

  const ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images, description: p.desc,
    offers: { '@type': 'Offer', priceCurrency: 'NGN', price: p.price, availability: out ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' } });
  document.head.appendChild(ld);

  q('state').hidden = true; q('pd').hidden = false;
}

function addToCart() {
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch (e) {}
  const item = cart.find(i => i.id === product.id);
  item ? (item.qty += qty) : cart.push({ id: product.id, qty, name: product.name, price: product.price, img: product.img });
  localStorage.setItem('cart', JSON.stringify(cart));
  updateBadge();
}

q('inc').onclick = () => { qty = Math.min(qty + 1, 20); q('q').textContent = qty; };
q('dec').onclick = () => { qty = Math.max(qty - 1, 1); q('q').textContent = qty; };
q('add').onclick = () => { addToCart(); toast(`Added ${qty} to cart`); };
q('now').onclick = () => { addToCart(); location.href = 'checkout.html'; };

loadProduct().then(show).catch(() => notFound('We could not find that product.'));