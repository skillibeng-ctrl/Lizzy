(async () => {
  const el = id => document.getElementById(id);
  const naira = n => '₦' + n.toLocaleString('en-NG');
  const fail = msg => { el('state').innerHTML = `<p>${msg}</p><p><a class="btn" href="eli.html#shop">Back to shop</a></p>`; };

  let p;
  try {
    const list = await (await fetch('products.json')).json();
    p = list.find(x => x.id === Number(new URLSearchParams(location.search).get('id')));
  } catch (e) { return fail('This product could not load. Please refresh the page.'); }
  if (!p) return fail('We could not find that product.');

  document.title = p.name + ' | DijaahLizzy';
  el('name').textContent = p.name;
  el('cat').textContent = p.cat;
  el('price').textContent = naira(p.price);
  if (p.old > p.price) {
    el('old').textContent = naira(p.old);
    el('off').textContent = '-' + Math.round((1 - p.price / p.old) * 100) + '%';
    el('old').hidden = el('off').hidden = false;
  }
  el('desc').textContent = p.desc || 'Message us on WhatsApp for size, colour and material details.';

  const inStock = p.inStock !== false;
  el('stock').textContent = inStock ? 'In stock' : 'Out of stock';
  el('stock').className = 'stock ' + (inStock ? 'in' : 'out');
  el('add').disabled = el('now').disabled = !inStock;
  if (!inStock) el('add').style.opacity = el('now').style.opacity = 0.45;

  const main = el('main-img');
  const show = src => {
    main.src = src; main.alt = p.name;
    [...el('thumbs').children].forEach(b => b.setAttribute('aria-current', b.dataset.src === src));
  };
  const photos = [p.img, p.alt].filter(Boolean);
  if (photos.length > 1) photos.forEach((src, i) => {
    const b = document.createElement('button');
    b.dataset.src = src;
    b.setAttribute('aria-label', 'Photo ' + (i + 1));
    const img = document.createElement('img');
    img.src = src; img.alt = '';
    b.append(img);
    b.onclick = () => show(src);
    el('thumbs').append(b);
  });
  show(photos[0]);

  let qty = 1;
  const setQty = n => { qty = Math.max(1, n); el('q').textContent = qty; };
  el('dec').onclick = () => setQty(qty - 1);
  el('inc').onclick = () => setQty(qty + 1);

  function addToCart() {
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch (e) {}
    const item = cart.find(x => x.id === p.id);
    if (item) item.qty += qty;
    else cart.push({ id: p.id, qty, name: p.name, price: p.price, img: p.img });
    try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (e) {}
    updateBadge(); // from site.js
  }
  el('add').onclick = () => { addToCart(); toast('Added to cart'); };
  el('now').onclick = () => { addToCart(); location.href = 'checkout.html'; };
  el('ask').href = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent('Hello, I have a question about the ' + p.name)}`;

  el('state').hidden = true;
  el('pd').hidden = false;
})();