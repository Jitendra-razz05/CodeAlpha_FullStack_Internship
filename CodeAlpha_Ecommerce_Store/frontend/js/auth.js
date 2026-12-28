document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, setAuth, showMessage, clearMessage, renderNavbar, getToken } = window.EcomApp;

  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  renderNavbar(loginForm ? "login" : "register");

  const ALLOWED_REDIRECTS = [
    "index.html",
    "products.html",
    "product-details.html",
    "cart.html",
    "checkout.html",
    "orders.html",
  ];

  function getSafeRedirectUrl() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("redirect");
    if (!raw) return "products.html";
    const base = raw.split("?")[0];
    if (ALLOWED_REDIRECTS.includes(base)) {
      return raw;
    }
    return "products.html";
  }

  const redirectTarget = getSafeRedirectUrl();

  if (getToken()) {
    window.location.href = redirectTarget;
    return;
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearMessage("auth-alert");

      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const btn = document.getElementById("login-btn");

      if (!email || password.length < 6) {
        showMessage("auth-alert", "Enter a valid email and password (min 6 chars).", "error");
        return;
      }

      btn.disabled = true;
      btn.textContent = "Signing in...";

      try {
        const data = await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setAuth(data.token, data.user);
        window.location.href = redirectTarget;
      } catch (error) {
        showMessage("auth-alert", error.message, "error");
        btn.disabled = false;
        btn.textContent = "Login";
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearMessage("auth-alert");

      const name = document.getElementById("name").value.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const confirmPassword = document.getElementById("confirmPassword").value;
      const btn = document.getElementById("register-btn");

      if (name.length < 2) {
        showMessage("auth-alert", "Name must be at least 2 characters.", "error");
        return;
      }
      if (password.length < 6) {
        showMessage("auth-alert", "Password must be at least 6 characters.", "error");
        return;
      }
      if (password !== confirmPassword) {
        showMessage("auth-alert", "Passwords do not match.", "error");
        return;
      }

      btn.disabled = true;
      btn.textContent = "Creating account...";

      try {
        const data = await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
        setAuth(data.token, data.user);
        window.location.href = redirectTarget;
      } catch (error) {
        showMessage("auth-alert", error.message, "error");
        btn.disabled = false;
        btn.textContent = "Create Account";
      }
    });
  }
});
