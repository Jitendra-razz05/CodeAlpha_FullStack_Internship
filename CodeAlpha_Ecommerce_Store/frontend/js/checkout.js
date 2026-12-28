document.addEventListener("DOMContentLoaded", () => {
  const {
    apiRequest,
    escapeHtml,
    formatCurrency,
    showMessage,
    clearMessage,
    renderNavbar,
    updateCartBadge,
    getToken,
    getUser,
  } = window.EcomApp;

  renderNavbar("cart");

  if (!getToken()) {
    window.location.href = "login.html?redirect=checkout.html";
    return;
  }

  const checkoutLayout = document.getElementById("checkout-layout");
  const summaryBox = document.getElementById("checkout-summary");
  const checkoutForm = document.getElementById("checkout-form");
  const placeOrderBtn = document.getElementById("place-order-btn");

  const user = getUser();
  if (user && document.getElementById("fullName")) {
    document.getElementById("fullName").value = user.name || "";
  }

  async function loadSummary() {
    try {
      const data = await apiRequest("/cart");
      const items = data.items || [];

      if (!items.length) {
        checkoutLayout.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>Your cart is empty</h3>
            <p style="margin-bottom:16px;">Add some products to your cart before checking out.</p>
            <a href="products.html" class="btn btn-primary">Shop Products</a>
          </div>
        `;
        return;
      }

      summaryBox.innerHTML = `
        <h2 style="margin-bottom:14px;">Order Summary</h2>
        <div style="display:grid;gap:10px;margin-bottom:14px;">
          ${items
            .map(
              (item) => `
            <div class="summary-row">
              <span>${escapeHtml(item.product.name)} &times; ${item.quantity}</span>
              <span>${formatCurrency(item.subtotal)}</span>
            </div>
          `
            )
            .join("")}
        </div>
        <div class="summary-row">
          <span>Payment</span>
          <span>Cash on Delivery</span>
        </div>
        <div class="summary-row summary-total">
          <span>Total</span>
          <span>${formatCurrency(data.totalPrice)}</span>
        </div>
      `;
    } catch (error) {
      showMessage("checkout-alert", error.message, "error");
    }
  }

  checkoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage("checkout-alert");

    const shippingAddress = {
      fullName: document.getElementById("fullName").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      address: document.getElementById("address").value.trim(),
      city: document.getElementById("city").value.trim(),
      postalCode: document.getElementById("postalCode").value.trim(),
    };

    if (shippingAddress.fullName.length < 2) {
      showMessage("checkout-alert", "Full name must be at least 2 characters.", "error");
      return;
    }
    if (shippingAddress.phone.replace(/\D/g, "").length < 7) {
      showMessage("checkout-alert", "Please enter a valid phone number (at least 7 digits).", "error");
      return;
    }
    if (shippingAddress.address.length < 5) {
      showMessage("checkout-alert", "Street address must be at least 5 characters.", "error");
      return;
    }
    if (shippingAddress.city.length < 2 || shippingAddress.postalCode.length < 3) {
      showMessage("checkout-alert", "Please enter a valid city and postal code.", "error");
      return;
    }

    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = "Placing Order...";

    try {
      await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify({ shippingAddress }),
      });
      await updateCartBadge();
      showMessage("checkout-alert", "Order placed successfully! Redirecting to your orders...", "success");
      setTimeout(() => {
        window.location.href = "orders.html";
      }, 1200);
    } catch (error) {
      showMessage("checkout-alert", error.message, "error");
      placeOrderBtn.disabled = false;
      placeOrderBtn.textContent = "Place Order";
    }
  });

  loadSummary();
});
