document.addEventListener("DOMContentLoaded", () => {
  const {
    apiRequest,
    escapeHtml,
    showMessage,
    clearMessage,
    renderNavbar,
    renderPostCard,
    bindPostInteractions,
    getToken,
    getUser,
    setAuth,
  } = window.SocialApp;

  renderNavbar("feed");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  let currentFeedMode = "all";
  let currentUser = getUser();

  const postsFeed = document.getElementById("posts-feed");
  const tabAll = document.getElementById("tab-all");
  const tabFollowing = document.getElementById("tab-following");
  const discoverList = document.getElementById("discover-users-list");
  const userSearchForm = document.getElementById("user-search-form");
  const userSearchInput = document.getElementById("user-search-input");

  async function syncCurrentUser() {
    try {
      const data = await apiRequest("/auth/me");
      currentUser = data.user;
      setAuth(getToken(), currentUser);
    } catch {
      // handled by apiRequest if unauthorized
    }
  }

  async function loadPosts() {
    clearMessage("feed-alert");
    postsFeed.innerHTML = `<div class="loading-box"><div class="spinner"></div><p>Loading posts...</p></div>`;

    try {
      const query = currentFeedMode === "following" ? "?feed=following" : "";
      const data = await apiRequest(`/posts${query}`);
      const posts = data.posts || [];

      if (!posts.length) {
        postsFeed.innerHTML = `
          <div class="empty-state">
            <h3>No posts yet</h3>
            <p style="margin-bottom:14px;">
              ${
                currentFeedMode === "following"
                  ? "Follow people on the right or switch to All Posts."
                  : "Be the first to share an update!"
              }
            </p>
            <a href="create-post.html" class="btn btn-primary btn-sm">Create Post</a>
          </div>
        `;
        return;
      }

      postsFeed.innerHTML = posts.map((post) => renderPostCard(post, currentUser)).join("");
      bindPostInteractions(postsFeed, "feed-alert", loadPosts);
    } catch (error) {
      postsFeed.innerHTML = "";
      showMessage("feed-alert", error.message, "error");
    }
  }

  async function loadUsers(search = "") {
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : "";
      const data = await apiRequest(`/users${qs}`);
      const users = (data.users || []).filter((u) => !currentUser || u._id !== currentUser._id);

      if (!users.length) {
        discoverList.innerHTML = `<p style="color:var(--muted);font-size:0.9rem;">No other users found.</p>`;
        return;
      }

      const followingIds = (currentUser && currentUser.following ? currentUser.following : []).map(String);

      discoverList.innerHTML = users
        .map((u) => {
          const isFollowing = followingIds.includes(String(u._id));
          return `
            <div class="user-row">
              <a href="profile.html?id=${encodeURIComponent(u._id)}" class="author-meta">
                <img
                  class="avatar"
                  style="width:36px;height:36px;"
                  src="${escapeHtml(u.avatarUrl || "assets/default-avatar.svg")}"
                  alt="${escapeHtml(u.name)}"
                  onerror="this.src='assets/default-avatar.svg'"
                />
                <div>
                  <div style="font-weight:600;font-size:0.92rem;">${escapeHtml(u.name)}</div>
                  <div style="font-size:0.8rem;color:var(--muted);">@${escapeHtml(u.username)}</div>
                </div>
              </a>
              <button
                type="button"
                class="btn ${isFollowing ? "btn-secondary" : "btn-primary"} btn-sm follow-toggle-btn"
                data-id="${escapeHtml(u._id)}"
                data-following="${isFollowing ? "true" : "false"}"
              >
                ${isFollowing ? "Unfollow" : "Follow"}
              </button>
            </div>
          `;
        })
        .join("");

      discoverList.querySelectorAll(".follow-toggle-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const targetId = btn.getAttribute("data-id");
          const isFollowing = btn.getAttribute("data-following") === "true";
          const endpoint = isFollowing
            ? `/users/${encodeURIComponent(targetId)}/unfollow`
            : `/users/${encodeURIComponent(targetId)}/follow`;

          btn.disabled = true;
          try {
            await apiRequest(endpoint, { method: "POST" });
            await syncCurrentUser();
            await loadUsers(userSearchInput.value.trim());
            if (currentFeedMode === "following") loadPosts();
          } catch (error) {
            showMessage("feed-alert", error.message, "error");
            btn.disabled = false;
          }
        });
      });
    } catch (error) {
      discoverList.innerHTML = `<p style="color:var(--danger);font-size:0.9rem;">${escapeHtml(error.message)}</p>`;
    }
  }

  tabAll.addEventListener("click", () => {
    currentFeedMode = "all";
    tabAll.className = "btn btn-primary btn-sm";
    tabFollowing.className = "btn btn-secondary btn-sm";
    loadPosts();
  });

  tabFollowing.addEventListener("click", () => {
    currentFeedMode = "following";
    tabFollowing.className = "btn btn-primary btn-sm";
    tabAll.className = "btn btn-secondary btn-sm";
    loadPosts();
  });

  userSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loadUsers(userSearchInput.value.trim());
  });

  syncCurrentUser().then(() => {
    loadPosts();
    loadUsers();
  });
});
