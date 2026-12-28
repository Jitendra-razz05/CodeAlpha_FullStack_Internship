document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, escapeHtml, formatCurrency, showMessage, clearMessage, renderNavbar, getToken, getUser, setAuth } =
    window.EcomApp;

  renderNavbar("orders");

  const ordersList = document.getElementById("orders-list");
  const adminSection = document.getElementById("admin-section");

  if (!getToken()) {
    ordersList.innerHTML = `
      <div class="empty-state">
        <h3>Please login to view your orders</h3>
        <p style="margin-bottom:16px;">Sign in to track your Cash on Delivery orders.</p>
        <a href="login.html?redirect=orders.html" class="btn btn-primary">Login</a>
      </div>
    `;
    return;
  }

  function statusBadgeClass(status) {
    return `badge badge-${String(status || "pending").toLowerCase()}`;
  }

  async function loadMyOrders() {
    try {
      const data = await apiRequest("/orders/my");
      const orders = data.orders || [];

      if (!orders.length) {
        ordersList.innerHTML = `
          <div class="empty-state">
            <h3>No orders placed yet</h3>
            <p style="margin-bottom:16px;">Once you place an order, it will appear here.</p>
            <a href="products.html" class="btn btn-primary">Start Shopping</a>
          </div>
        `;
        return;
      }

      ordersList.innerHTML = orders
        .map(
          (order) => `
          <div class="order-card">
            <div class="order-header">
              <div>
                <strong>Order #${escapeHtml(order._id.slice(-8).toUpperCase())}</strong>
                <div style="font-size:0.85rem;color:var(--muted);">
                  Placed on ${new Date(order.createdAt).toLocaleString()} &bull; ${escapeHtml(order.paymentMethod)}
                </div>
              </div>
              <div style="text-align:right;">
                <span class="${statusBadgeClass(order.status)}">${escapeHtml(order.status)}</span>
                <div style="font-weight:700;margin-top:4px;">${formatCurrency(order.totalPrice)}</div>
              </div>
            </div>
            <div style="margin-bottom:10px;font-size:0.9rem;color:var(--muted);">
              Ship to: ${escapeHtml(order.shippingAddress.fullName)}, ${escapeHtml(order.shippingAddress.address)},
              ${escapeHtml(order.shippingAddress.city)} (${escapeHtml(order.shippingAddress.postalCode)}) &bull;
              ${escapeHtml(order.shippingAddress.phone)}
            </div>
            <ul style="list-style:none;display:grid;gap:6px;font-size:0.93rem;">
              ${order.items
                .map(
                  (item) => `
                <li style="display:flex;justify-content:space-between;">
                  <span>${escapeHtml(item.name)} &times; ${item.quantity}</span>
                  <span>${formatCurrency(item.price * item.quantity)}</span>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>
        `
        )
        .join("");
    } catch (error) {
      ordersList.innerHTML = "";
      showMessage("orders-alert", error.message, "error");
    }
  }

  async function initAdminPanel() {
    let user = getUser();
    try {
      const me = await apiRequest("/auth/me");
      if (me && me.user) {
        user = me.user;
        setAuth(getToken(), user);
        renderNavbar("orders");
      }
    } catch {
      return;
    }

    if (!user || user.role !== "admin") return;

    adminSection.classList.remove("hidden");

    const productForm = document.getElementById("admin-product-form");
    const formTitle = document.getElementById("product-form-title");
    const editIdInput = document.getElementById("edit-product-id");
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    const adminProductsList = document.getElementById("admin-products-list");
    const adminOrdersList = document.getElementById("admin-orders-list");

    function resetProductForm() {
      productForm.reset();
      editIdInput.value = "";
      document.getElementById("prod-stock").value = "10";
      formTitle.textContent = "Add New Product";
      cancelEditBtn.classList.add("hidden");
    }

    cancelEditBtn.addEventListener("click", resetProductForm);

    async function loadAdminProducts() {
      try {
        const data = await apiRequest("/products");
        const products = data.products || [];

        if (!products.length) {
          adminProductsList.innerHTML = `<p style="color:var(--muted);">No products in catalog.</p>`;
          return;
        }

        adminProductsList.innerHTML = `
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${products
                .map(
                  (p) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(p.name)}</strong>
                    <div style="font-size:0.8rem;color:var(--muted);">${escapeHtml(p.category)}</div>
                  </td>
                  <td>${formatCurrency(p.price)}</td>
                  <td>${p.stock}</td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-secondary btn-sm admin-edit-prod" data-id="${escapeHtml(p._id)}">Edit</button>
                      <button type="button" class="btn btn-danger btn-sm admin-del-prod" data-id="${escapeHtml(p._id)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        `;

        adminProductsList.querySelectorAll(".admin-edit-prod").forEach((btn) => {
          btn.addEventListener("click", () => {
            const prod = products.find((item) => item._id === btn.getAttribute("data-id"));
            if (!prod) return;
            editIdInput.value = prod._id;
            document.getElementById("prod-name").value = prod.name;
            document.getElementById("prod-price").value = prod.price;
            document.getElementById("prod-stock").value = prod.stock;
            document.getElementById("prod-category").value = prod.category;
            document.getElementById("prod-image").value = prod.image || "";
            document.getElementById("prod-desc").value = prod.description;
            formTitle.textContent = `Edit Product: ${prod.name}`;
            cancelEditBtn.classList.remove("hidden");
          });
        });

        adminProductsList.querySelectorAll(".admin-del-prod").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const id = btn.getAttribute("data-id");
            if (!window.confirm("Delete this product?")) return;
            try {
              await apiRequest(`/products/${encodeURIComponent(id)}`, { method: "DELETE" });
              if (editIdInput.value === id) {
                resetProductForm();
              }
              showMessage("admin-alert", "Product deleted.", "success");
              loadAdminProducts();
            } catch (error) {
              showMessage("admin-alert", error.message, "error");
            }
          });
        });
      } catch (error) {
        showMessage("admin-alert", error.message, "error");
      }
    }

    async function loadAdminOrders() {
      try {
        const data = await apiRequest("/orders");
        const orders = data.orders || [];

        if (!orders.length) {
          adminOrdersList.innerHTML = `<p style="color:var(--muted);">No customer orders yet.</p>`;
          return;
        }

        const statuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

        adminOrdersList.innerHTML = `
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items &amp; Shipping</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              ${orders
                .map(
                  (order) => `
                <tr>
                  <td>#${escapeHtml(order._id.slice(-8).toUpperCase())}</td>
                  <td>
                    ${escapeHtml(order.user ? order.user.name : "Unknown")}<br/>
                    <small style="color:var(--muted);">${escapeHtml(order.user ? order.user.email : "")}</small>
                  </td>
                  <td>
                    <div style="font-size:0.86rem;">
                      ${order.items
                        .map((item) => `${escapeHtml(item.name)} &times; ${item.quantity}`)
                        .join(", ")}
                    </div>
                    <small style="color:var(--muted);">
                      ${escapeHtml(order.shippingAddress.fullName)}, ${escapeHtml(order.shippingAddress.city)} (${escapeHtml(order.shippingAddress.phone)})
                    </small>
                  </td>
                  <td>${formatCurrency(order.totalPrice)}</td>
                  <td><span class="${statusBadgeClass(order.status)}">${escapeHtml(order.status)}</span></td>
                  <td>
                    <select class="admin-status-select" data-id="${escapeHtml(order._id)}" style="padding:6px;border-radius:6px;border:1px solid var(--border);">
                      ${statuses
                        .map(
                          (st) =>
                            `<option value="${st}" ${st === order.status ? "selected" : ""}>${st}</option>`
                        )
                        .join("")}
                    </select>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        `;

        adminOrdersList.querySelectorAll(".admin-status-select").forEach((sel) => {
          sel.addEventListener("change", async () => {
            const orderId = sel.getAttribute("data-id");
            const status = sel.value;
            try {
              await apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
                method: "PUT",
                body: JSON.stringify({ status }),
              });
              showMessage("admin-alert", "Order status updated.", "success");
              loadAdminOrders();
              loadAdminProducts();
              loadMyOrders();
            } catch (error) {
              showMessage("admin-alert", error.message, "error");
              loadAdminOrders();
            }
          });
        });
      } catch (error) {
        showMessage("admin-alert", error.message, "error");
      }
    }

    productForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearMessage("admin-alert");

      const payload = {
        name: document.getElementById("prod-name").value.trim(),
        price: Number(document.getElementById("prod-price").value),
        stock: Number(document.getElementById("prod-stock").value),
        category: document.getElementById("prod-category").value.trim(),
        image: document.getElementById("prod-image").value.trim(),
        description: document.getElementById("prod-desc").value.trim(),
      };

      const editId = editIdInput.value;

      try {
        if (editId) {
          await apiRequest(`/products/${encodeURIComponent(editId)}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });
          showMessage("admin-alert", "Product updated successfully.", "success");
        } else {
          await apiRequest("/products", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          showMessage("admin-alert", "Product created successfully.", "success");
        }
        resetProductForm();
        loadAdminProducts();
      } catch (error) {
        showMessage("admin-alert", error.message, "error");
      }
    });

    loadAdminProducts();
    loadAdminOrders();
  }

  loadMyOrders();
  initAdminPanel();
});
