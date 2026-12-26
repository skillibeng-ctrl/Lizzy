document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('product-grid');
    const buttons = document.querySelectorAll('.filter-btn');
    const naira = n => '₦' + n.toLocaleString('en-NG');
    const readCart = () => { try { return JSON.parse(localStorage.getItem('cart')) || []; } catch (e) { return []; } };
    const showCount = () => { document.getElementById('cart-count').textContent = readCart().reduce((s, i) => s + i.qty, 0); };
    showCount();
    window.addEventListener('pageshow', showCount);

    let products = [];
    try {
        products = (await (await fetch('products.json')).json()).filter(p => p.best);
    } catch (e) {
        grid.textContent = 'Products could not load. Please refresh the page.';
        return;
    }

    function render(filter) {
        grid.innerHTML = products
            .filter(p => filter === 'all' || p.cat.toLowerCase() === filter)
            .map(p => `
            <div class="product-card">
                <div class="product-image-wrap">
                    ${p.old > p.price ? `<span class="discount-badge">-${Math.round((1 - p.price / p.old) * 100)}%</span>` : ''}
                    <img src="${p.img}" alt="${p.name}">
                </div>
                <div class="product-info">
                    <h3 class="product-name">${p.name}</h3>
                    <span class="product-category">${p.cat}</span>
                    <div class="price-container">
                        <span class="current-price">${naira(p.price)}</span>
                        ${p.old > p.price ? `<span class="old-price">${naira(p.old)}</span>` : ''}
                    </div>
                    <button class="add-to-cart-btn" data-id="${p.id}">Add to cart</button>
                </div>
            </div>`).join('');
    }

    grid.addEventListener('click', e => {
        const btn = e.target.closest('.add-to-cart-btn');
        if (!btn) return;
        const p = products.find(x => x.id === Number(btn.dataset.id));
        const cart = readCart();
        const item = cart.find(x => x.id === p.id);
        if (item) item.qty++;
        else cart.push({ id: p.id, qty: 1, name: p.name, price: p.price, img: p.img });
        localStorage.setItem('cart', JSON.stringify(cart));
        showCount();
        btn.textContent = 'Added ✓';
        setTimeout(() => { btn.textContent = 'Add to cart'; }, 1500);
    });

    buttons.forEach(button => button.addEventListener('click', () => {
        buttons.forEach(b => b.classList.toggle('active', b === button));
        render(button.dataset.filter);
    }));

    render('all');
});