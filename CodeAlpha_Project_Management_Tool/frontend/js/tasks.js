document.addEventListener("DOMContentLoaded", () => {
  const {
    apiRequest,
    escapeHtml,
    showMessage,
    clearMessage,
    renderNavbar,
    priorityBadgeClass,
    statusBadgeClass,
    formatDate,
    getToken,
  } = window.PmApp;

  renderNavbar("tasks");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  const filterForm = document.getElementById("tasks-filter-form");
  const filterProject = document.getElementById("filter-project");
  const filterStatus = document.getElementById("filter-status");
  const filterPriority = document.getElementById("filter-priority");
  const tableContainer = document.getElementById("tasks-table-container");

  async function loadProjectOptions() {
    try {
      const data = await apiRequest("/projects");
      const projects = data.projects || [];
      filterProject.innerHTML =
        `<option value="">All Projects</option>` +
        projects
          .map((p) => `<option value="${escapeHtml(p._id)}">${escapeHtml(p.name)}</option>`)
          .join("");
    } catch {
      // handled when loading tasks
    }
  }

  async function loadTasks() {
    clearMessage("tasks-alert");
    tableContainer.innerHTML = `<div class="loading-box"><div class="spinner"></div><p>Loading tasks...</p></div>`;

    const query = new URLSearchParams();
    if (filterProject.value) query.set("projectId", filterProject.value);
    if (filterStatus.value) query.set("status", filterStatus.value);
    if (filterPriority.value) query.set("priority", filterPriority.value);

    try {
      const qs = query.toString() ? `?${query.toString()}` : "";
      const data = await apiRequest(`/tasks${qs}`);
      const tasks = data.tasks || [];

      if (!tasks.length) {
        tableContainer.innerHTML = `
          <div class="empty-state">
            <h3>No tasks found</h3>
            <p>Create tasks inside a project board or adjust your filters.</p>
          </div>
        `;
        return;
      }

      const statuses = ["To Do", "In Progress", "Completed"];

      tableContainer.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Project</th>
              <th>Assignee</th>
              <th>Priority</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Board</th>
            </tr>
          </thead>
          <tbody>
            ${tasks
              .map(
                (t) => `
              <tr>
                <td><strong>${escapeHtml(t.title)}</strong></td>
                <td>${escapeHtml(t.project ? t.project.name : "Unknown")}</td>
                <td>${escapeHtml(t.assignee ? t.assignee.name : "Unassigned")}</td>
                <td><span class="${priorityBadgeClass(t.priority)}">${escapeHtml(t.priority)}</span></td>
                <td>${formatDate(t.dueDate)}</td>
                <td>
                  <select class="quick-status-select" data-id="${escapeHtml(
                    t._id
                  )}" style="padding:5px 8px;border:1px solid var(--border);border-radius:6px;">
                    ${statuses
                      .map((s) => `<option value="${s}" ${s === t.status ? "selected" : ""}>${s}</option>`)
                      .join("")}
                  </select>
                </td>
                <td>
                  <a href="project-details.html?id=${encodeURIComponent(
                    t.project ? t.project._id : ""
                  )}" class="btn btn-secondary btn-sm">Open</a>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      `;

      tableContainer.querySelectorAll(".quick-status-select").forEach((sel) => {
        sel.addEventListener("change", async () => {
          const id = sel.getAttribute("data-id");
          try {
            await apiRequest(`/tasks/${encodeURIComponent(id)}`, {
              method: "PUT",
              body: JSON.stringify({ status: sel.value }),
            });
            showMessage("tasks-alert", "Task status updated.", "success");
          } catch (error) {
            showMessage("tasks-alert", error.message, "error");
            loadTasks();
          }
        });
      });
    } catch (error) {
      tableContainer.innerHTML = "";
      showMessage("tasks-alert", error.message, "error");
    }
  }

  filterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loadTasks();
  });

  loadProjectOptions().then(loadTasks);
});
