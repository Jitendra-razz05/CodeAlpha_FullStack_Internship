document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, escapeHtml, formatCurrency, showMessage, renderNavbar, getToken, updateCartBadge } =
    window.EcomApp;

  renderNavbar("home");

  const searchForm = document.getElementById("home-search-form");
  const searchInput = document.getElementById("home-search-input");
  const featuredContainer = document.getElementById("featured-products");

  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const query = searchInput.value.trim();
      window.location.href = query
        ? `products.html?search=${encodeURIComponent(query)}`
        : "products.html";
    });
  }

  async function loadFeaturedProducts() {
    try {
      const data = await apiRequest("/products");
      const products = (data.products || []).slice(0, 6);

      if (!products.length) {
        featuredContainer.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No products available yet</h3>
            <p>Sign in as an admin to add products or run the database seed script.</p>
          </div>
        `;
        return;
      }

      featuredContainer.innerHTML = products
        .map(
          (product) => `
          <article class="card">
            <img
              class="product-img"
              src="${escapeHtml(product.image || "assets/placeholder-product.svg")}"
              alt="${escapeHtml(product.name)}"
              onerror="this.src='assets/placeholder-product.svg'"
            />
            <div class="card-body">
              <span class="category-tag">${escapeHtml(product.category)}</span>
              <h3 class="product-title">${escapeHtml(product.name)}</h3>
              <p class="product-desc">${escapeHtml(product.description)}</p>
              <div class="product-meta">
                <span class="price">${formatCurrency(product.price)}</span>
                <span class="stock-text ${product.stock <= 0 ? "out" : ""}">
                  ${product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                </span>
              </div>
              <div class="card-actions">
                <a href="product-details.html?id=${encodeURIComponent(product._id)}" class="btn btn-secondary btn-sm">Details</a>
                <button
                  type="button"
                  class="btn btn-primary btn-sm add-cart-btn"
                  data-id="${escapeHtml(product._id)}"
                  ${product.stock <= 0 ? "disabled" : ""}
                >
                  ${product.stock <= 0 ? "Sold Out" : "Add to Cart"}
                </button>
              </div>
            </div>
          </article>
        `
        )
        .join("");

      featuredContainer.querySelectorAll(".add-cart-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!getToken()) {
            window.location.href = "login.html";
            return;
          }
          const productId = btn.getAttribute("data-id");
          btn.disabled = true;
          try {
            await apiRequest("/cart", {
              method: "POST",
              body: JSON.stringify({ productId, quantity: 1 }),
            });
            showMessage("home-alert", "Product added to your cart.", "success");
            updateCartBadge();
          } catch (error) {
            showMessage("home-alert", error.message, "error");
          } finally {
            btn.disabled = false;
          }
        });
      });
    } catch (error) {
      featuredContainer.innerHTML = "";
      showMessage("home-alert", error.message, "error");
    }
  }

  loadFeaturedProducts();
});
