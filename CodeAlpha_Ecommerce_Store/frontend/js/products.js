document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, escapeHtml, formatCurrency, showMessage, clearMessage, renderNavbar, getToken, updateCartBadge } =
    window.EcomApp;

  renderNavbar("products");

  const filterForm = document.getElementById("filter-form");
  const searchInput = document.getElementById("search-input");
  const categorySelect = document.getElementById("category-select");
  const resetBtn = document.getElementById("reset-filter-btn");
  const productsGrid = document.getElementById("products-grid");

  const params = new URLSearchParams(window.location.search);
  let initialCategory = params.get("category") || "";
  if (params.get("search")) {
    searchInput.value = params.get("search");
  }

  function syncCategoryOptions(serverCategories) {
    if (!Array.isArray(serverCategories) || !serverCategories.length) return;
    const currentSelection = categorySelect.value || initialCategory || "All";
    const defaultCats = ["Electronics", "Accessories", "Home & Kitchen", "Fashion", "General"];
    const merged = Array.from(new Set([...defaultCats, ...serverCategories])).sort((a, b) =>
      a.localeCompare(b)
    );

    categorySelect.innerHTML =
      `<option value="All">All Categories</option>` +
      merged.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join("");

    if (merged.includes(currentSelection)) {
      categorySelect.value = currentSelection;
    } else {
      categorySelect.value = "All";
    }
    initialCategory = "";
  }

  async function loadProducts() {
    clearMessage("products-alert");
    productsGrid.innerHTML = `<div class="loading-box" style="grid-column:1/-1;"><div class="spinner"></div><p>Loading products...</p></div>`;

    const query = new URLSearchParams();
    if (searchInput.value.trim()) query.set("search", searchInput.value.trim());
    const selectedCategory = initialCategory || categorySelect.value;
    if (selectedCategory && selectedCategory !== "All") {
      query.set("category", selectedCategory);
    }

    try {
      const qs = query.toString() ? `?${query.toString()}` : "";
      const data = await apiRequest(`/products${qs}`);
      syncCategoryOptions(data.categories);
      const products = data.products || [];

      if (!products.length) {
        productsGrid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No matching products found</h3>
            <p>Try clearing your search filter or checking another category.</p>
          </div>
        `;
        return;
      }

      productsGrid.innerHTML = products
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

      productsGrid.querySelectorAll(".add-cart-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!getToken()) {
            window.location.href = "login.html?redirect=products.html";
            return;
          }
          const productId = btn.getAttribute("data-id");
          btn.disabled = true;
          try {
            await apiRequest("/cart", {
              method: "POST",
              body: JSON.stringify({ productId, quantity: 1 }),
            });
            showMessage("products-alert", "Added to cart.", "success");
            updateCartBadge();
          } catch (error) {
            showMessage("products-alert", error.message, "error");
          } finally {
            btn.disabled = false;
          }
        });
      });
    } catch (error) {
      productsGrid.innerHTML = "";
      showMessage("products-alert", error.message, "error");
    }
  }

  filterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loadProducts();
  });

  categorySelect.addEventListener("change", loadProducts);

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    categorySelect.value = "All";
    initialCategory = "";
    loadProducts();
  });

  loadProducts();
});
