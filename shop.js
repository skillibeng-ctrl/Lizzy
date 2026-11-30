const priceRange = document.getElementById('priceRange');
const minPrice = document.getElementById('minPrice');
const container = document.getElementById("product-container");
const categoryFilter = document.getElementById('categoryFilter');

let allProducts = [];
let filteredProducts = [];

// Price range change
if(priceRange && minPrice){
  priceRange.addEventListener('input', () => {
    minPrice.textContent = `$${priceRange.value}`;
    filterProducts();
  });
}

// Category filter change
if(categoryFilter){
  categoryFilter.addEventListener('change', filterProducts);
}

// Fetch products
fetch("./products.json")
.then(res => res.json())
.then(data => {
  allProducts = Array.isArray(data) ? data : data.products;
  filteredProducts = [...allProducts];
  displayProducts(filteredProducts);
  populateCategories(allProducts);
})
.catch(err => {
  console.error(err);
  container.innerHTML = '<p class="error">Error loading products</p>';
});

function displayProducts(products){
  container.innerHTML = '';
  
  if(products.length === 0){
    container.innerHTML = '<p class="no-products">No products match your filters</p>';
    return;
  }
  
  products.forEach(p => {
    const card = document.createElement('div');
    card.classList.add('card');
    
    let stockBadge = p.inStock ? '<span class="badge stock">In Stock</span>' : '<span class="badge out">Out of Stock</span>';
    let discountBadge = p.discount > 0 ? `<span class="badge discount">${p.discount}% Off</span>` : '';
    let newBadge = p.isNew ? '<span class="badge new">New</span>' : '';
    
    card.innerHTML = `
      <div class="imgBox">
        <img src="${p.image}" alt="${p.title}" loading="lazy">
        ${stockBadge}${discountBadge}${newBadge}
      </div>
      <div class="card-content">
        <h3>${p.title}</h3>
        <div class="price-rating">
          <p class="price">$${p.price}</p>
          ${p.rating ? `<span class="rating">⭐ ${p.rating}</span>` : ''}
        </div>
        <p class="description">${p.description}</p>
        <button class="add-to-cart" data-id="${p.id}">Add to Cart</button>
      </div>
    `;
    
    container.appendChild(card);
  });
  
  // Add to cart logic
  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', addToCart);
  });
}

function populateCategories(products){
  if(!categoryFilter) return;
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
  categoryFilter.innerHTML = '<option value="all">All Categories</option>';
  categories.forEach(c => {
    const option = document.createElement('option');
    option.value = c;
    option.textContent = c;
    categoryFilter.appendChild(option);
  });
}

function filterProducts(){
  const selectedCategory = categoryFilter.value || 'all';
  const maxPrice = parseInt(priceRange.value) || Infinity;
  
  filteredProducts = allProducts.filter(p => {
    const catMatch = selectedCategory === 'all' || p.category === selectedCategory;
    const priceMatch = p.price <= maxPrice;
    return catMatch && priceMatch;
  });
  
  displayProducts(filteredProducts);
}

function addToCart(event){
  const productId = event.target.dataset.id;
  const product = allProducts.find(p => p.id == productId);
  if(product){
    console.log("Added to cart:", product);
    event.target.textContent = 'Added!';
    event.target.disabled = true;
    setTimeout(() => {
      event.target.textContent = 'Add to Cart';
      event.target.disabled = false;
    },2000);
  }
}
