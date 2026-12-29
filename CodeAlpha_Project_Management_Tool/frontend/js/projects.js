document.addEventListener("DOMContentLoaded", () => {
  const { apiRequest, escapeHtml, showMessage, clearMessage, renderNavbar, getToken, getUser } = window.PmApp;

  renderNavbar("projects");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  const currentUser = getUser();
  const projectForm = document.getElementById("project-form");
  const formTitle = document.getElementById("project-form-title");
  const editIdInput = document.getElementById("edit-project-id");
  const nameInput = document.getElementById("project-name");
  const descInput = document.getElementById("project-desc");
  const saveBtn = document.getElementById("save-project-btn");
  const cancelBtn = document.getElementById("cancel-project-edit");
  const projectsList = document.getElementById("projects-list");

  function resetForm() {
    projectForm.reset();
    editIdInput.value = "";
    formTitle.textContent = "Create New Project";
    saveBtn.textContent = "Create Project";
    cancelBtn.classList.add("hidden");
  }

  cancelBtn.addEventListener("click", resetForm);

  async function loadProjects() {
    try {
      const data = await apiRequest("/projects");
      const projects = data.projects || [];

      if (!projects.length) {
        projectsList.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No projects created yet</h3>
            <p>Use the form on the left to create your first group project.</p>
          </div>
        `;
        return;
      }

      projectsList.innerHTML = projects
        .map((p) => {
          const isOwner = currentUser && p.owner && p.owner._id === currentUser._id;
          return `
            <article class="panel" style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:start;gap:8px;">
                <h3 style="font-size:1.12rem;">${escapeHtml(p.name)}</h3>
                <span class="badge badge-todo">${isOwner ? "Owner" : "Member"}</span>
              </div>
              <p style="color:var(--muted);font-size:0.92rem;">${escapeHtml(p.description || "No description provided.")}</p>
              <div style="font-size:0.84rem;color:var(--muted);">
                Team: ${p.members.length} member(s) &bull; Tasks: ${p.taskStats.completed}/${p.taskStats.total} done
              </div>
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;flex-wrap:wrap;">
                <a href="project-details.html?id=${encodeURIComponent(p._id)}" class="btn btn-primary btn-sm">Open Board</a>
                ${
                  isOwner
                    ? `
                      <button type="button" class="btn btn-secondary btn-sm edit-proj-btn" data-id="${escapeHtml(p._id)}">Edit</button>
                      <button type="button" class="btn btn-danger btn-sm del-proj-btn" data-id="${escapeHtml(p._id)}">Delete</button>
                    `
                    : ""
                }
              </div>
            </article>
          `;
        })
        .join("");

      projectsList.querySelectorAll(".edit-proj-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const proj = projects.find((item) => item._id === btn.getAttribute("data-id"));
          if (!proj) return;
          editIdInput.value = proj._id;
          nameInput.value = proj.name;
          descInput.value = proj.description || "";
          formTitle.textContent = "Edit Project";
          saveBtn.textContent = "Update Project";
          cancelBtn.classList.remove("hidden");
        });
      });

      projectsList.querySelectorAll(".del-proj-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm("Delete this project and all its tasks?")) return;
          try {
            await apiRequest(`/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
            showMessage("projects-alert", "Project deleted.", "success");
            loadProjects();
          } catch (error) {
            showMessage("projects-alert", error.message, "error");
          }
        });
      });
    } catch (error) {
      projectsList.innerHTML = "";
      showMessage("projects-alert", error.message, "error");
    }
  }

  projectForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage("projects-alert");

    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const editId = editIdInput.value;

    if (!name) {
      showMessage("projects-alert", "Project name is required.", "error");
      return;
    }

    saveBtn.disabled = true;

    try {
      if (editId) {
        await apiRequest(`/projects/${encodeURIComponent(editId)}`, {
          method: "PUT",
          body: JSON.stringify({ name, description }),
        });
        showMessage("projects-alert", "Project updated successfully.", "success");
      } else {
        await apiRequest("/projects", {
          method: "POST",
          body: JSON.stringify({ name, description }),
        });
        showMessage("projects-alert", "Project created successfully.", "success");
      }
      resetForm();
      loadProjects();
    } catch (error) {
      showMessage("projects-alert", error.message, "error");
    } finally {
      saveBtn.disabled = false;
    }
  });

  loadProjects();
});
