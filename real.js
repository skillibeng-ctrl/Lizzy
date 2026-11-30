// Cart storage key
const CART_KEY = 'heh-cart';

// Load cart
function loadCart() {
  return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
}

// Save cart
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// Render cart items
function renderCart() {
  const cartList = document.getElementById('cart-list');
  const subtotalSpan = document.getElementById('subtotal-amount');
  const totalSpan = document.getElementById('total-amount');
  const emptyCart = document.getElementById('empty-cart');
  const cartContent = document.getElementById('cart-content');

  const cart = loadCart();
  cartList.innerHTML = '';

  let subtotal = 0;

  if (cart.length === 0) {
    emptyCart.classList.remove('hidden');
    cartContent.classList.add('hidden');
    return;
  } else {
    emptyCart.classList.add('hidden');
    cartContent.classList.remove('hidden');
  }

  cart.forEach((item, index) => {
    const itemTotal = item.price * (item.quantity || 1);
    subtotal += itemTotal;

    const li = document.createElement('li');
    li.className = 'cart-item';
    li.setAttribute('data-index', index);

    li.innerHTML = `
      <img src="${item.img}" alt="${item.name}">
      <div class="info">
        <h3>${item.name}</h3>
        <p>${item.description || 'Premium home essential'}</p>
        <div class="price">$${item.price.toFixed(2)}</div>

        <div class="quantity-controls">
          <button class="quantity-btn minus">-</button>
          <span class="quantity">${item.quantity || 1}</span>
          <button class="quantity-btn plus">+</button>
        </div>
      </div>
      <button class="remove">Remove</button>
    `;
    cartList.appendChild(li);
  });

  subtotalSpan.textContent = subtotal.toFixed(2);
  totalSpan.textContent = subtotal.toFixed(2);
}


// ONE event listener for all cart actions
document.addEventListener('click', (e) => {
  const cartList = document.getElementById('cart-list');

  if (!cartList.contains(e.target)) return;

  const li = e.target.closest('li.cart-item');
  if (!li) return;

  const index = parseInt(li.dataset.index);
  const cart = loadCart();

  // Remove item
  if (e.target.classList.contains('remove')) {
    cart.splice(index, 1);
    saveCart(cart);
    renderCart();
    return;
  }

  // Increase
  if (e.target.classList.contains('plus')) {
    cart[index].quantity = (cart[index].quantity || 1) + 1;
    saveCart(cart);
    renderCart();
    return;
  }

  // Decrease
  if (e.target.classList.contains('minus')) {
    const q = cart[index].quantity || 1;
    if (q > 1) {
      cart[index].quantity = q - 1;
      saveCart(cart);
      renderCart();
    }
    return;
  }
});

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  renderCart();

  document.getElementById('checkout-btn').addEventListener('click', () => {
    const cart = loadCart();
    if (cart.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    alert(`Proceeding to checkout with ${cart.length} item(s). Total: $${document.getElementById('total-amount').textContent}`);
  });
});
