document.addEventListener("DOMContentLoaded", async () => {
  const productSelect = document.getElementById("productSelect");
  const productImage = document.getElementById("productImage");
  const productPreviewName = document.getElementById("productPreviewName");
  const orderForm = document.getElementById("orderForm");

  // Fetch products list
  const products = await fetch("products.json").then(res => res.json());

  // Load all products in dropdown
  products.forEach(prod => {
    const option = document.createElement("option");
    option.value = prod.name;
    option.textContent = `${prod.name} - ₹${prod.price}`;
    productSelect.appendChild(option);
  });

  // Get selected product from localStorage (from shop)
  const selectedName = localStorage.getItem("selectedProduct");
  if (selectedName) {
    productSelect.value = selectedName;
    const prod = products.find(p => p.name === selectedName);
    if (prod) {
      productPreviewName.textContent = prod.name;
      productImage.src = prod.image || "";
    }
  }

  // Update image preview when user selects a product
  productSelect.addEventListener("change", () => {
    const selectedProd = products.find(p => p.name === productSelect.value);
    if (selectedProd) {
      productPreviewName.textContent = selectedProd.name;
      productImage.src = selectedProd.image || "";
    } else {
      productPreviewName.textContent = "";
      productImage.src = "";
    }
  });

  // Handle order submission
  orderForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const selectedProd = products.find(p => p.name === productSelect.value);
    if (!selectedProd) return alert("Please select a product!");

    const orderNumber = Math.floor(1000000000 + Math.random() * 9000000000);

    const order = {
      orderNumber,
      product: selectedProd.name,
      productImage: selectedProd.image,
      price: selectedProd.price,
      name: document.getElementById("customerName").value,
      email: document.getElementById("customerEmail").value,
      phone: document.getElementById("customerPhone").value,
      address: document.getElementById("customerAddress").value,
      date: new Date().toISOString()
    };

    // Save order locally
    let orders = JSON.parse(localStorage.getItem("orders") || "[]");
    orders.push(order);
    localStorage.setItem("orders", JSON.stringify(orders));

    // Send order to backend, but ignore any errors
    fetch("http://localhost:3000/place-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order)
    }).catch(err => console.warn("Server order error ignored:", err));

    // Always show success message
    alert(`✅ Order #${orderNumber} placed successfully!`);

    // Redirect to shop
    window.location.href = "shop.html";
  });
});
