(function (global) {
  const TOKEN_KEY = "codealpha_ecom_token";
  const USER_KEY = "codealpha_ecom_user";

  function getApiBaseUrl() {
    if (!global.APP_CONFIG || !global.APP_CONFIG.API_BASE_URL) {
      throw new Error("APP_CONFIG.API_BASE_URL is missing. Check js/config.js.");
    }
    return global.APP_CONFIG.API_BASE_URL.replace(/\/+$/, "");
  }

  function getToken() {
    return global.localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    const raw = global.localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function setAuth(token, user) {
    global.localStorage.setItem(TOKEN_KEY, token);
    global.localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearAuth() {
    global.localStorage.removeItem(TOKEN_KEY);
    global.localStorage.removeItem(USER_KEY);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(amount) {
    return `$${Number(amount || 0).toFixed(2)}`;
  }

  async function apiRequest(endpoint, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 && token) {
        clearAuth();
        const badge = document.getElementById("nav-cart-count");
        if (badge) badge.textContent = "0";
      }
      throw new Error(data.message || `Request failed (${response.status})`);
    }

    return data;
  }

  function showMessage(containerId, message, type = "info") {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.className = `alert alert-${type}`;
    box.textContent = message;
    box.classList.remove("hidden");
  }

  function clearMessage(containerId) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.textContent = "";
    box.classList.add("hidden");
  }

  async function updateCartBadge() {
    const badge = document.getElementById("nav-cart-count");
    if (!badge) return;
    if (!getToken()) {
      badge.textContent = "0";
      return;
    }
    try {
      const data = await apiRequest("/cart");
      badge.textContent = String(data.totalItems || 0);
    } catch {
      badge.textContent = "0";
    }
  }

  function renderNavbar(activePage) {
    const navContainer = document.getElementById("navbar-root");
    if (!navContainer) return;

    const user = getUser();
    const isLoggedIn = Boolean(user && getToken());

    navContainer.innerHTML = `
      <nav class="navbar">
        <div class="container nav-inner">
          <a href="index.html" class="brand">Shop<span>Sphere</span></a>
          <button type="button" class="nav-toggle" id="nav-toggle-btn" aria-label="Toggle Menu">&#9776;</button>
          <ul class="nav-links" id="nav-links-list">
            <li><a href="index.html" class="${activePage === "home" ? "active" : ""}">Home</a></li>
            <li><a href="products.html" class="${activePage === "products" ? "active" : ""}">Products</a></li>
            <li><a href="cart.html" class="${activePage === "cart" ? "active" : ""}">Cart <span class="cart-badge" id="nav-cart-count">0</span></a></li>
            ${
              isLoggedIn
                ? `
                  <li><a href="orders.html" class="${activePage === "orders" ? "active" : ""}">${user.role === "admin" ? "Orders & Admin" : "My Orders"}</a></li>
                  <li><span style="font-size:0.88rem;color:var(--muted);">Hi, ${escapeHtml(user.name)}</span></li>
                  <li><button type="button" class="nav-btn-link" id="logout-btn">Logout</button></li>
                `
                : `
                  <li><a href="login.html" class="${activePage === "login" ? "active" : ""}">Login</a></li>
                  <li><a href="register.html" class="${activePage === "register" ? "active" : ""}">Register</a></li>
                `
            }
          </ul>
        </div>
      </nav>
    `;

    const toggleBtn = document.getElementById("nav-toggle-btn");
    const linksList = document.getElementById("nav-links-list");
    if (toggleBtn && linksList) {
      toggleBtn.addEventListener("click", () => {
        linksList.classList.toggle("open");
      });
    }

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        clearAuth();
        global.location.href = "login.html";
      });
    }

    updateCartBadge();
  }

  global.EcomApp = {
    apiRequest,
    getToken,
    getUser,
    setAuth,
    clearAuth,
    escapeHtml,
    formatCurrency,
    showMessage,
    clearMessage,
    renderNavbar,
    updateCartBadge,
  };
})(window);
