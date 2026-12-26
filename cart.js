(() => {
  const FREE_LAGOS_OVER = 75000; // keep the same as checkout.js
  const naira = n => '₦' + n.toLocaleString('en-NG');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const read = () => {
    try { return (JSON.parse(localStorage.getItem('cart')) || []).filter(i => i.name && i.price); }
    catch (e) { return []; }
  };
  const el = id => document.getElementById(id);
  let cart = read();

  function save() {
    try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (e) {}
    updateBadge(); // from site.js
    render();
  }

  function render() {
    el('cart-empty').hidden = cart.length > 0;
    el('cart-view').hidden = !cart.length;
    el('cart-list').innerHTML = cart.map(i => `
      <li class="item">
        <img src="${esc(i.img)}" alt="">
        <div>
          <h2>${esc(i.name)}</h2>
          <small>${naira(i.price)} each</small><br>
          <div class="qty">
            <button data-act="dec" data-id="${i.id}" aria-label="Decrease">−</button>
            <span>${i.qty}</span>
            <button data-act="inc" data-id="${i.id}" aria-label="Increase">+</button>
          </div>
        </div>
        <div class="item-end">
          <strong>${naira(i.price * i.qty)}</strong>
          <button class="remove" data-act="rm" data-id="${i.id}">Remove</button>
        </div>
      </li>`).join('');

    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    el('subtotal').textContent = naira(subtotal);
    el('ship-note').textContent = subtotal >= FREE_LAGOS_OVER
      ? 'You get free delivery in Lagos.'
      : `Add ${naira(FREE_LAGOS_OVER - subtotal)} more for free Lagos delivery.`;
  }

  el('cart-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const item = cart.find(i => i.id === Number(btn.dataset.id));
    if (btn.dataset.act === 'inc') item.qty++;
    if (btn.dataset.act === 'dec') item.qty--;
    if (btn.dataset.act === 'rm' || item.qty < 1) {
      cart = cart.filter(i => i !== item);
      toast(item.name + ' removed');
    }
    save();
  });

  addEventListener('storage', () => { cart = read(); updateBadge(); render(); });
  addEventListener('pageshow', () => { cart = read(); updateBadge(); render(); });
  render();
})();