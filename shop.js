let products = [];
let filteredProducts = [];

// Load JSON data
fetch("products.json")
  .then(res => res.json())
  .then(data => {
    products = data;
    filteredProducts = products;
    renderProducts(products);
  });

const shopContainer = document.getElementById("shopContainer");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortSelect = document.getElementById("sortSelect");

// Render products
function renderProducts(list) {
  shopContainer.innerHTML = "";
  list.forEach(product => {
    const card = document.createElement("div");
    card.classList.add("product-card");
    card.innerHTML = `
      <img src="${product.image}" alt="${product.name}" />
      <h3>${product.name}</h3>
      <p class="category">${product.category}</p>
      <p class="price">₹${product.price}</p>
      <p class="availability">${product.availability}</p>
      <p class="desc">${product.description}</p>
      <button class="buy-btn" onclick="buyProduct('${product.name}')">Buy</button>
    `;
    shopContainer.appendChild(card);
  });
}

// Buy product function
function buyProduct(productName) {
  localStorage.setItem("selectedProduct", productName);
  window.location.href = "place-order.html";
}

// Filters
searchInput.addEventListener("input", () => applyFilters());
categoryFilter.addEventListener("change", () => applyFilters());
sortSelect.addEventListener("change", () => applyFilters());

function applyFilters() {
  let searchText = searchInput.value.toLowerCase();
  let category = categoryFilter.value;
  let sort = sortSelect.value;

  filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchText) &&
    (category === "all" || p.category === category)
  );

  if(sort === "priceLow") filteredProducts.sort((a,b)=>a.price-b.price);
  else if(sort === "priceHigh") filteredProducts.sort((a,b)=>b.price-a.price);
  else if(sort === "name") filteredProducts.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sort === "availability") filteredProducts.sort((a,b)=>{
    const order = { "In Stock": 1, "Limited": 2, "Out of Stock": 3 };
    return order[a.availability] - order[b.availability];
  });

  renderProducts(filteredProducts);
}
