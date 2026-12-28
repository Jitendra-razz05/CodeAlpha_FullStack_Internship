(function (global) {
  const TOKEN_KEY = "codealpha_social_token";
  const USER_KEY = "codealpha_social_user";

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

  function renderNavbar(activePage) {
    const root = document.getElementById("navbar-root");
    if (!root) return;

    const user = getUser();
    const isLoggedIn = Boolean(user && getToken());

    root.innerHTML = `
      <nav class="navbar">
        <div class="container nav-inner">
          <a href="${isLoggedIn ? "feed.html" : "index.html"}" class="brand">Pulse<span>Connect</span></a>
          <button type="button" class="nav-toggle" id="nav-toggle-btn" aria-label="Toggle Menu">&#9776;</button>
          <ul class="nav-links" id="nav-links-list">
            ${
              isLoggedIn
                ? `
                  <li><a href="feed.html" class="${activePage === "feed" ? "active" : ""}">Feed</a></li>
                  <li><a href="create-post.html" class="${activePage === "create" ? "active" : ""}">Create Post</a></li>
                  <li><a href="profile.html" class="${activePage === "profile" ? "active" : ""}">Profile (@${escapeHtml(user.username)})</a></li>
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

  function renderPostCard(post, currentUser) {
    const author = post.author || {};
    const isOwner = currentUser && author._id === currentUser._id;
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const isLiked = currentUser && likes.some((id) => String(id) === String(currentUser._id));
    const comments = Array.isArray(post.comments) ? post.comments : [];

    return `
      <article class="post-card" data-post-id="${escapeHtml(post._id)}">
        <div class="post-header">
          <a href="profile.html?id=${encodeURIComponent(author._id || "")}" class="author-meta">
            <img
              class="avatar"
              src="${escapeHtml(author.avatarUrl || "assets/default-avatar.svg")}"
              alt="${escapeHtml(author.name || "User")}"
              onerror="this.src='assets/default-avatar.svg'"
            />
            <div>
              <div class="author-name">${escapeHtml(author.name || "Unknown")}</div>
              <div class="author-handle">@${escapeHtml(author.username || "user")} &bull; ${new Date(
                post.createdAt
              ).toLocaleString()}</div>
            </div>
          </a>
          ${
            isOwner
              ? `
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-secondary btn-sm edit-post-btn" data-id="${escapeHtml(post._id)}">Edit</button>
                  <button type="button" class="btn btn-danger btn-sm delete-post-btn" data-id="${escapeHtml(post._id)}">Delete</button>
                </div>
              `
              : ""
          }
        </div>

        <div class="post-body" id="post-body-${escapeHtml(post._id)}">
          <p class="post-content">${escapeHtml(post.content)}</p>
          ${
            post.imageUrl
              ? `<img class="post-image" src="${escapeHtml(post.imageUrl)}" alt="Post image" onerror="this.style.display='none'" />`
              : ""
          }
        </div>

        <form class="edit-post-form hidden" id="edit-form-${escapeHtml(post._id)}" data-id="${escapeHtml(post._id)}" style="margin-bottom:12px;">
          <div class="form-group">
            <textarea class="edit-content-input" rows="3" required>${escapeHtml(post.content)}</textarea>
          </div>
          <div class="form-group">
            <input type="url" class="edit-image-input" value="${escapeHtml(post.imageUrl || "")}" placeholder="Image URL (optional)" />
          </div>
          <div style="display:flex;gap:8px;">
            <button type="submit" class="btn btn-primary btn-sm">Save</button>
            <button type="button" class="btn btn-secondary btn-sm cancel-edit-post-btn" data-id="${escapeHtml(post._id)}">Cancel</button>
          </div>
        </form>

        <div class="post-actions">
          <button
            type="button"
            class="btn btn-secondary btn-sm like-btn ${isLiked ? "liked" : ""}"
            data-id="${escapeHtml(post._id)}"
            data-liked="${isLiked ? "true" : "false"}"
          >
            ${isLiked ? "&#9829; Unlike" : "&#9825; Like"} (<span class="like-count">${likes.length}</span>)
          </button>
          <span style="font-size:0.88rem;color:var(--muted);">${comments.length} comment(s)</span>
        </div>

        <div class="comments-section">
          <div class="comments-list">
            ${comments
              .map(
                (c) => `
              <div class="comment-item">
                <div>
                  <strong>@${escapeHtml(c.author ? c.author.username : "user")}:</strong>
                  <span>${escapeHtml(c.text)}</span>
                </div>
                ${
                  currentUser && c.author && c.author._id === currentUser._id
                    ? `<button type="button" class="btn btn-secondary btn-sm delete-comment-btn" data-id="${escapeHtml(c._id)}">&times;</button>`
                    : ""
                }
              </div>
            `
              )
              .join("")}
          </div>
          <form class="comment-form" data-post-id="${escapeHtml(post._id)}">
            <input type="text" placeholder="Write a comment..." required maxlength="600" />
            <button type="submit" class="btn btn-primary btn-sm">Comment</button>
          </form>
        </div>
      </article>
    `;
  }

  function bindPostInteractions(container, alertId, onRefresh) {
    container.querySelectorAll(".like-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const postId = btn.getAttribute("data-id");
        const isLiked = btn.getAttribute("data-liked") === "true";
        const endpoint = isLiked ? `/posts/${encodeURIComponent(postId)}/unlike` : `/posts/${encodeURIComponent(postId)}/like`;

        btn.disabled = true;
        try {
          await apiRequest(endpoint, { method: "POST" });
          onRefresh();
        } catch (error) {
          showMessage(alertId, error.message, "error");
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll(".edit-post-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        document.getElementById(`post-body-${id}`).classList.add("hidden");
        document.getElementById(`edit-form-${id}`).classList.remove("hidden");
      });
    });

    container.querySelectorAll(".cancel-edit-post-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        document.getElementById(`post-body-${id}`).classList.remove("hidden");
        document.getElementById(`edit-form-${id}`).classList.add("hidden");
      });
    });

    container.querySelectorAll(".edit-post-form").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = form.getAttribute("data-id");
        const content = form.querySelector(".edit-content-input").value.trim();
        const imageUrl = form.querySelector(".edit-image-input").value.trim();

        if (!content) {
          showMessage(alertId, "Post content cannot be empty.", "error");
          return;
        }

        try {
          await apiRequest(`/posts/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify({ content, imageUrl }),
          });
          showMessage(alertId, "Post updated.", "success");
          onRefresh();
        } catch (error) {
          showMessage(alertId, error.message, "error");
        }
      });
    });

    container.querySelectorAll(".delete-post-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        if (!window.confirm("Delete this post?")) return;
        try {
          await apiRequest(`/posts/${encodeURIComponent(id)}`, { method: "DELETE" });
          showMessage(alertId, "Post deleted.", "success");
          onRefresh();
        } catch (error) {
          showMessage(alertId, error.message, "error");
        }
      });
    });

    container.querySelectorAll(".comment-form").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const postId = form.getAttribute("data-post-id");
        const input = form.querySelector("input");
        const text = input.value.trim();
        if (!text) return;

        try {
          await apiRequest(`/comments/post/${encodeURIComponent(postId)}`, {
            method: "POST",
            body: JSON.stringify({ text }),
          });
          onRefresh();
        } catch (error) {
          showMessage(alertId, error.message, "error");
        }
      });
    });

    container.querySelectorAll(".delete-comment-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const commentId = btn.getAttribute("data-id");
        try {
          await apiRequest(`/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
          onRefresh();
        } catch (error) {
          showMessage(alertId, error.message, "error");
        }
      });
    });
  }

  global.SocialApp = {
    apiRequest,
    getToken,
    getUser,
    setAuth,
    clearAuth,
    escapeHtml,
    showMessage,
    clearMessage,
    renderNavbar,
    renderPostCard,
    bindPostInteractions,
  };
})(window);
