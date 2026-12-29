document.addEventListener("DOMContentLoaded", () => {
  const {
    apiRequest,
    escapeHtml,
    showMessage,
    renderNavbar,
    priorityBadgeClass,
    statusBadgeClass,
    formatDate,
    getToken,
    getUser,
  } = window.PmApp;

  renderNavbar("dashboard");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  const user = getUser();
  if (user) {
    document.getElementById("welcome-subtitle").textContent = `Welcome back, ${user.name} (${
      user.roleTitle || "Team Member"
    }).`;
  }

  async function loadDashboard() {
    try {
      const [projRes, taskRes] = await Promise.all([apiRequest("/projects"), apiRequest("/tasks")]);
      const projects = projRes.projects || [];
      const tasks = taskRes.tasks || [];

      document.getElementById("stat-projects").textContent = String(projects.length);
      document.getElementById("stat-todo").textContent = String(tasks.filter((t) => t.status === "To Do").length);
      document.getElementById("stat-progress").textContent = String(
        tasks.filter((t) => t.status === "In Progress").length
      );
      document.getElementById("stat-completed").textContent = String(
        tasks.filter((t) => t.status === "Completed").length
      );

      const recentProjectsEl = document.getElementById("recent-projects");
      if (!projects.length) {
        recentProjectsEl.innerHTML = `
          <div class="empty-state">
            <p style="margin-bottom:10px;">No projects yet.</p>
            <a href="projects.html" class="btn btn-primary btn-sm">Create Your First Project</a>
          </div>
        `;
      } else {
        recentProjectsEl.innerHTML = projects
          .slice(0, 5)
          .map(
            (p) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
              <div>
                <a href="project-details.html?id=${encodeURIComponent(p._id)}" style="font-weight:700;color:var(--primary);">
                  ${escapeHtml(p.name)}
                </a>
                <div style="font-size:0.83rem;color:var(--muted);">
                  ${p.members.length} member(s) &bull; ${p.taskStats.completed}/${p.taskStats.total} tasks completed
                </div>
              </div>
              <a href="project-details.html?id=${encodeURIComponent(p._id)}" class="btn btn-secondary btn-sm">Open Board</a>
            </div>
          `
          )
          .join("");
      }

      const upcomingTasksEl = document.getElementById("upcoming-tasks");
      const openTasks = tasks.filter((t) => t.status !== "Completed").slice(0, 6);
      if (!openTasks.length) {
        upcomingTasksEl.innerHTML = `<div class="empty-state"><p>No pending tasks right now.</p></div>`;
      } else {
        upcomingTasksEl.innerHTML = openTasks
          .map(
            (t) => `
            <div style="padding:10px 0;border-bottom:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;gap:8px;">
                <strong>${escapeHtml(t.title)}</strong>
                <span class="${priorityBadgeClass(t.priority)}">${escapeHtml(t.priority)}</span>
              </div>
              <div style="font-size:0.82rem;color:var(--muted);margin-top:4px;">
                ${escapeHtml(t.project ? t.project.name : "Project")} &bull;
                <span class="${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span> &bull;
                Due: ${formatDate(t.dueDate)}
              </div>
            </div>
          `
          )
          .join("");
      }
    } catch (error) {
      showMessage("dashboard-alert", error.message, "error");
    }
  }

  loadDashboard();
});
