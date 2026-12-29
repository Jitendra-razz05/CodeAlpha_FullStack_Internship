(function (global) {
  const TOKEN_KEY = "codealpha_pm_token";
  const USER_KEY = "codealpha_pm_user";

  function getApiBaseUrl() {
    if (!global.APP_CONFIG || !global.APP_CONFIG.API_BASE_URL) {
      throw new Error("APP_CONFIG.API_BASE_URL is missing.");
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
    if (token) global.localStorage.setItem(TOKEN_KEY, token);
    if (user) global.localStorage.setItem(USER_KEY, JSON.stringify(user));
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

  function priorityBadgeClass(priority) {
    return `badge badge-${String(priority || "medium").toLowerCase()}`;
  }

  function statusBadgeClass(status) {
    const key = String(status || "To Do").toLowerCase().replace(/\s+/g, "");
    return `badge badge-${key}`;
  }

  function formatDate(dateVal) {
    if (!dateVal) return "No due date";
    return new Date(dateVal).toLocaleDateString();
  }

  function renderNavbar(activePage) {
    const root = document.getElementById("navbar-root");
    if (!root) return;

    const user = getUser();
    const isLoggedIn = Boolean(user && getToken());

    root.innerHTML = `
      <nav class="navbar">
        <div class="container nav-inner">
          <a href="${isLoggedIn ? "dashboard.html" : "index.html"}" class="brand">Task<span>Board</span></a>
          <button type="button" class="nav-toggle" id="nav-toggle-btn" aria-label="Toggle Menu">&#9776;</button>
          <ul class="nav-links" id="nav-links-list">
            ${
              isLoggedIn
                ? `
                  <li><a href="dashboard.html" class="${activePage === "dashboard" ? "active" : ""}">Dashboard</a></li>
                  <li><a href="projects.html" class="${activePage === "projects" ? "active" : ""}">Projects</a></li>
                  <li><a href="tasks.html" class="${activePage === "tasks" ? "active" : ""}">All Tasks</a></li>
                  <li><span style="font-size:0.86rem;color:#94a3b8;">${escapeHtml(user.name)}</span></li>
                  <li><button type="button" class="nav-btn-link" id="logout-btn">Logout</button></li>
                `
                : `
                  <li><a href="index.html" class="${activePage === "home" ? "active" : ""}">Home</a></li>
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
      toggleBtn.addEventListener("click", () => linksList.classList.toggle("open"));
    }

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        clearAuth();
        global.location.href = "login.html";
      });
    }
  }

  global.PmApp = {
    apiRequest,
    getToken,
    getUser,
    setAuth,
    clearAuth,
    escapeHtml,
    showMessage,
    clearMessage,
    priorityBadgeClass,
    statusBadgeClass,
    formatDate,
    renderNavbar,
  };
})(window);
