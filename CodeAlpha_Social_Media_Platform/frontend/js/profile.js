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

  renderNavbar("profile");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  let currentUser = getUser();
  const params = new URLSearchParams(window.location.search);
  const profileId = params.get("id") || (currentUser ? currentUser._id : "");

  const profileCard = document.getElementById("profile-card");
  const editPanel = document.getElementById("edit-profile-panel");
  const editForm = document.getElementById("edit-profile-form");
  const cancelEditBtn = document.getElementById("cancel-edit-profile");
  const profilePosts = document.getElementById("profile-posts");
  const followersList = document.getElementById("followers-list");
  const followingList = document.getElementById("following-list");
  const followersCountLabel = document.getElementById("followers-count-label");
  const followingCountLabel = document.getElementById("following-count-label");

  function renderUserMiniList(container, users, emptyText) {
    if (!users || !users.length) {
      container.innerHTML = `<p style="color:var(--muted);font-size:0.9rem;">${emptyText}</p>`;
      return;
    }
    container.innerHTML = users
      .map(
        (u) => `
        <div class="user-row">
          <a href="profile.html?id=${encodeURIComponent(u._id)}" class="author-meta">
            <img
              class="avatar"
              style="width:34px;height:34px;"
              src="${escapeHtml(u.avatarUrl || "assets/default-avatar.svg")}"
              alt="${escapeHtml(u.name)}"
              onerror="this.src='assets/default-avatar.svg'"
            />
            <div>
              <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(u.name)}</div>
              <div style="font-size:0.8rem;color:var(--muted);">@${escapeHtml(u.username)}</div>
            </div>
          </a>
        </div>
      `
      )
      .join("");
  }

  async function loadProfile() {
    clearMessage("profile-alert");
    if (!profileId) {
      window.location.href = "login.html";
      return;
    }

    try {
      const meRes = await apiRequest("/auth/me");
      currentUser = meRes.user;
      setAuth(getToken(), currentUser);

      const data = await apiRequest(`/users/${encodeURIComponent(profileId)}`);
      const user = data.user;
      const posts = data.posts || [];
      const isOwnProfile = currentUser && user._id === currentUser._id;
      const followers = user.followers || [];
      const following = user.following || [];
      const isFollowing = followers.some((f) => String(f._id) === String(currentUser._id));

      profileCard.innerHTML = `
        <div class="profile-header">
          <div class="author-meta" style="gap:16px;">
            <img
              class="avatar avatar-lg"
              src="${escapeHtml(user.avatarUrl || "assets/default-avatar.svg")}"
              alt="${escapeHtml(user.name)}"
              onerror="this.src='assets/default-avatar.svg'"
            />
            <div>
              <h1 style="font-size:1.55rem;">${escapeHtml(user.name)}</h1>
              <div style="color:var(--muted);font-size:0.95rem;">@${escapeHtml(user.username)}</div>
              <p style="margin-top:6px;">${escapeHtml(user.bio || "No bio added yet.")}</p>
              <div class="profile-stats">
                <span><strong>${posts.length}</strong> Posts</span>
                <span><strong>${followers.length}</strong> Followers</span>
                <span><strong>${following.length}</strong> Following</span>
              </div>
            </div>
          </div>
          <div>
            ${
              isOwnProfile
                ? `<button type="button" id="open-edit-profile-btn" class="btn btn-secondary">Edit Profile</button>`
                : `<button type="button" id="profile-follow-btn" class="btn ${
                    isFollowing ? "btn-secondary" : "btn-primary"
                  }">${isFollowing ? "Unfollow" : "Follow"}</button>`
            }
          </div>
        </div>
      `;

      if (isOwnProfile) {
        const openEditBtn = document.getElementById("open-edit-profile-btn");
        openEditBtn.addEventListener("click", () => {
          document.getElementById("edit-name").value = user.name || "";
          document.getElementById("edit-bio").value = user.bio || "";
          document.getElementById("edit-avatar").value = user.avatarUrl || "";
          editPanel.classList.remove("hidden");
        });
      } else {
        const followBtn = document.getElementById("profile-follow-btn");
        followBtn.addEventListener("click", async () => {
          followBtn.disabled = true;
          try {
            const endpoint = isFollowing
              ? `/users/${encodeURIComponent(user._id)}/unfollow`
              : `/users/${encodeURIComponent(user._id)}/follow`;
            await apiRequest(endpoint, { method: "POST" });
            loadProfile();
          } catch (error) {
            showMessage("profile-alert", error.message, "error");
            followBtn.disabled = false;
          }
        });
      }

      followersCountLabel.textContent = String(followers.length);
      followingCountLabel.textContent = String(following.length);
      renderUserMiniList(followersList, followers, "No followers yet.");
      renderUserMiniList(followingList, following, "Not following anyone yet.");

      if (!posts.length) {
        profilePosts.innerHTML = `
          <div class="empty-state">
            <h3>No posts yet</h3>
            <p>${isOwnProfile ? "Share your first post from Create Post." : "This user hasn't posted yet."}</p>
          </div>
        `;
      } else {
        profilePosts.innerHTML = posts.map((post) => renderPostCard(post, currentUser)).join("");
        bindPostInteractions(profilePosts, "profile-alert", loadProfile);
      }
    } catch (error) {
      profileCard.innerHTML = "";
      profilePosts.innerHTML = "";
      showMessage("profile-alert", error.message, "error");
    }
  }

  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage("profile-alert");

    const name = document.getElementById("edit-name").value.trim();
    const bio = document.getElementById("edit-bio").value.trim();
    const avatarUrl = document.getElementById("edit-avatar").value.trim();

    if (name.length < 2) {
      showMessage("profile-alert", "Name must be at least 2 characters.", "error");
      return;
    }

    try {
      const data = await apiRequest("/users/profile", {
        method: "PUT",
        body: JSON.stringify({ name, bio, avatarUrl }),
      });
      setAuth(getToken(), data.user);
      editPanel.classList.add("hidden");
      showMessage("profile-alert", "Profile updated successfully.", "success");
      loadProfile();
    } catch (error) {
      showMessage("profile-alert", error.message, "error");
    }
  });

  cancelEditBtn.addEventListener("click", () => {
    editPanel.classList.add("hidden");
  });

  loadProfile();
});
