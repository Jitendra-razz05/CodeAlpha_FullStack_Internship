document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, showMessage, clearMessage, renderNavbar, getToken } = window.SocialApp;

  renderNavbar("create");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  const form = document.getElementById("create-post-form");
  const publishBtn = document.getElementById("publish-btn");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage("create-post-alert");

    const content = document.getElementById("post-content").value.trim();
    const imageUrl = document.getElementById("post-image").value.trim();

    if (!content) {
      showMessage("create-post-alert", "Please write some content for your post.", "error");
      return;
    }

    publishBtn.disabled = true;
    publishBtn.textContent = "Publishing...";

    try {
      await apiRequest("/posts", {
        method: "POST",
        body: JSON.stringify({ content, imageUrl }),
      });
      showMessage("create-post-alert", "Post published! Redirecting to feed...", "success");
      setTimeout(() => {
        window.location.href = "feed.html";
      }, 800);
    } catch (error) {
      showMessage("create-post-alert", error.message, "error");
      publishBtn.disabled = false;
      publishBtn.textContent = "Publish Post";
    }
  });
});
