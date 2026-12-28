document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, escapeHtml, formatCurrency, showMessage, clearMessage, renderNavbar, getToken, updateCartBadge } =
    window.EcomApp;

  renderNavbar("cart");

  const cartContent = document.getElementById("cart-content");

  if (!getToken()) {
    cartContent.innerHTML = `
      <div class="empty-state">
        <h3>Please login to view your cart</h3>
        <p style="margin-bottom:16px;">Your shopping cart is saved securely in your account.</p>
        <a href="login.html?redirect=cart.html" class="btn btn-primary">Login Now</a>
      </div>
    `;
    return;
  }

  async function loadCart() {
    try {
      const data = await apiRequest("/cart");
      const items = data.items || [];
      updateCartBadge();

      if (!items.length) {
        cartContent.innerHTML = `
          <div class="empty-state">
            <h3>Your cart is empty</h3>
            <p style="margin-bottom:16px;">Browse our products and add items to get started.</p>
            <a href="products.html" class="btn btn-primary">Browse Products</a>
          </div>
        `;
        return;
      }

      const hasStockIssue = items.some(
        (item) => item.product.stock <= 0 || item.quantity > item.product.stock
      );

      if (hasStockIssue) {
        showMessage(
          "cart-alert",
          "One or more items in your cart exceed available stock. Please adjust quantities before checkout.",
          "error"
        );
      }

      cartContent.innerHTML = `
        <div class="two-col-layout">
          <div class="panel">
            ${items
              .map((item) => {
                const stockLeft = Number(item.product.stock || 0);
                const overStock = item.quantity > stockLeft;
                return `
              <div class="cart-item">
                <img
                  src="${escapeHtml(item.product.image || "assets/placeholder-product.svg")}"
                  alt="${escapeHtml(item.product.name)}"
                  onerror="this.src='assets/placeholder-product.svg'"
                />
                <div>
                  <a href="product-details.html?id=${encodeURIComponent(item.product._id)}" class="product-title">
                    ${escapeHtml(item.product.name)}
                  </a>
                  <p style="color:var(--muted);font-size:0.9rem;">
                    ${formatCurrency(item.product.price)} each &bull;
                    <span class="stock-text ${stockLeft <= 0 || overStock ? "out" : ""}">
                      ${stockLeft > 0 ? `${stockLeft} in stock` : "Out of stock"}
                    </span>
                  </p>
                  <p style="font-weight:600;margin-top:4px;">Subtotal: ${formatCurrency(item.subtotal)}</p>
                </div>
                <div class="cart-controls">
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm qty-dec-btn"
                    data-id="${escapeHtml(item.product._id)}"
                    data-qty="${item.quantity - 1}"
                  >-</button>
                  <span style="min-width:28px;text-align:center;font-weight:600;">${item.quantity}</span>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm qty-inc-btn"
                    data-id="${escapeHtml(item.product._id)}"
                    data-qty="${item.quantity + 1}"
                    ${item.quantity >= stockLeft ? "disabled" : ""}
                  >+</button>
                  <button
                    type="button"
                    class="btn btn-danger btn-sm remove-item-btn"
                    data-id="${escapeHtml(item.product._id)}"
                  >Remove</button>
                </div>
              </div>
            `;
              })
              .join("")}
          </div>

          <div class="panel">
            <h2 style="margin-bottom:14px;">Order Summary</h2>
            <div class="summary-row">
              <span>Total Items</span>
              <span>${data.totalItems}</span>
            </div>
            <div class="summary-row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div class="summary-row summary-total">
              <span>Total Price</span>
              <span>${formatCurrency(data.totalPrice)}</span>
            </div>
            ${
              hasStockIssue
                ? `<button type="button" class="btn btn-primary" style="width:100%;margin-top:16px;" disabled>Resolve Stock Issues First</button>`
                : `<a href="checkout.html" class="btn btn-primary" style="width:100%;margin-top:16px;">Proceed to Checkout</a>`
            }
            <button type="button" id="clear-cart-btn" class="btn btn-secondary" style="width:100%;margin-top:10px;">
              Clear Cart
            </button>
          </div>
        </div>
      `;

      cartContent.querySelectorAll(".qty-dec-btn, .qty-inc-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          clearMessage("cart-alert");
          const productId = btn.getAttribute("data-id");
          const quantity = Number(btn.getAttribute("data-qty"));
          try {
            await apiRequest(`/cart/${encodeURIComponent(productId)}`, {
              method: "PUT",
              body: JSON.stringify({ quantity }),
            });
            loadCart();
          } catch (error) {
            showMessage("cart-alert", error.message, "error");
          }
        });
      });

      cartContent.querySelectorAll(".remove-item-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          clearMessage("cart-alert");
          const productId = btn.getAttribute("data-id");
          try {
            await apiRequest(`/cart/${encodeURIComponent(productId)}`, {
              method: "DELETE",
            });
            showMessage("cart-alert", "Item removed from cart.", "success");
            loadCart();
          } catch (error) {
            showMessage("cart-alert", error.message, "error");
          }
        });
      });

      const clearBtn = document.getElementById("clear-cart-btn");
      if (clearBtn) {
        clearBtn.addEventListener("click", async () => {
          try {
            await apiRequest("/cart", { method: "DELETE" });
            showMessage("cart-alert", "Cart cleared.", "success");
            loadCart();
          } catch (error) {
            showMessage("cart-alert", error.message, "error");
          }
        });
      }
    } catch (error) {
      cartContent.innerHTML = "";
      showMessage("cart-alert", error.message, "error");
    }
  }

  loadCart();
});
