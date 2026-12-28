document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, escapeHtml, formatCurrency, showMessage, renderNavbar, getToken, updateCartBadge } =
    window.EcomApp;

  renderNavbar("products");

  const container = document.getElementById("product-details-container");
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  if (!productId) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Product ID is missing</h3>
        <p>Please select a product from the catalog.</p>
      </div>
    `;
    return;
  }

  async function loadProductDetails() {
    try {
      const data = await apiRequest(`/products/${encodeURIComponent(productId)}`);
      const product = data.product;

      container.innerHTML = `
        <div class="details-layout">
          <div>
            <img
              class="details-img"
              src="${escapeHtml(product.image || "assets/placeholder-product.svg")}"
              alt="${escapeHtml(product.name)}"
              onerror="this.src='assets/placeholder-product.svg'"
            />
          </div>
          <div class="details-info">
            <span class="category-tag">${escapeHtml(product.category)}</span>
            <h1>${escapeHtml(product.name)}</h1>
            <div class="price">${formatCurrency(product.price)}</div>
            <p class="stock-text ${product.stock <= 0 ? "out" : ""}">
              ${product.stock > 0 ? `In Stock (${product.stock} available)` : "Out of Stock"}
            </p>
            <p style="color:var(--text);">${escapeHtml(product.description)}</p>
            <div class="qty-row">
              <label for="detail-qty"><strong>Quantity:</strong></label>
              <input
                type="number"
                id="detail-qty"
                class="qty-input"
                value="1"
                min="1"
                max="${Math.max(1, product.stock)}"
                ${product.stock <= 0 ? "disabled" : ""}
              />
              <button
                type="button"
                id="detail-add-btn"
                class="btn btn-primary"
                ${product.stock <= 0 ? "disabled" : ""}
              >
                ${product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
              </button>
            </div>
          </div>
        </div>
      `;

      const addBtn = document.getElementById("detail-add-btn");
      const qtyInput = document.getElementById("detail-qty");

      if (addBtn) {
        addBtn.addEventListener("click", async () => {
          if (!getToken()) {
            window.location.href = "login.html";
            return;
          }
          const quantity = Math.floor(Number(qtyInput.value));
          if (!quantity || quantity < 1) {
            showMessage("details-alert", "Please enter a valid quantity of at least 1.", "error");
            return;
          }
          addBtn.disabled = true;
          try {
            await apiRequest("/cart", {
              method: "POST",
              body: JSON.stringify({ productId: product._id, quantity }),
            });
            showMessage("details-alert", "Product added to cart successfully.", "success");
            updateCartBadge();
          } catch (error) {
            showMessage("details-alert", error.message, "error");
          } finally {
            addBtn.disabled = false;
          }
        });
      }
    } catch (error) {
      container.innerHTML = "";
      showMessage("details-alert", error.message, "error");
    }
  }

  loadProductDetails();
});
