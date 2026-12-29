document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, setAuth, showMessage, clearMessage, renderNavbar, getToken } = window.PmApp;

  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  renderNavbar(loginForm ? "login" : "register");

  if (getToken()) {
    window.location.href = "dashboard.html";
    return;
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearMessage("auth-alert");

      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const btn = document.getElementById("login-btn");

      btn.disabled = true;
      btn.textContent = "Signing in...";

      try {
        const data = await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setAuth(data.token, data.user);
        window.location.href = "dashboard.html";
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
      const roleTitle = document.getElementById("roleTitle").value.trim();
      const password = document.getElementById("password").value;
      const btn = document.getElementById("register-btn");

      if (name.length < 2) {
        showMessage("auth-alert", "Name must be at least 2 characters.", "error");
        return;
      }
      if (password.length < 6) {
        showMessage("auth-alert", "Password must be at least 6 characters.", "error");
        return;
      }

      btn.disabled = true;
      btn.textContent = "Creating account...";

      try {
        const data = await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, roleTitle, password }),
        });
        setAuth(data.token, data.user);
        window.location.href = "dashboard.html";
      } catch (error) {
        showMessage("auth-alert", error.message, "error");
        btn.disabled = false;
        btn.textContent = "Create Account";
      }
    });
  }
});
