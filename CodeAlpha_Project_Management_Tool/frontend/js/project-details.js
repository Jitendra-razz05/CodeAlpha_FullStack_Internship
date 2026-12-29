document.addEventListener("DOMContentLoaded", () => {
  const {
    apiRequest,
    escapeHtml,
    showMessage,
    clearMessage,
    renderNavbar,
    priorityBadgeClass,
    formatDate,
    getToken,
    getUser,
  } = window.PmApp;

  renderNavbar("projects");

  if (!getToken()) {
    window.location.href = "login.html";
    return;
  }

  const currentUser = getUser();
  const params = new URLSearchParams(window.location.search);
  const projectId = params.get("id");

  if (!projectId) {
    window.location.href = "projects.html";
    return;
  }

  const projectTitleEl = document.getElementById("project-title");
  const projectDescEl = document.getElementById("project-description");
  const addMemberForm = document.getElementById("add-member-form");
  const membersListEl = document.getElementById("members-list");

  const taskForm = document.getElementById("task-form");
  const taskFormTitle = document.getElementById("task-form-title");
  const editTaskIdInput = document.getElementById("edit-task-id");
  const taskAssigneeSelect = document.getElementById("task-assignee");
  const saveTaskBtn = document.getElementById("save-task-btn");
  const cancelTaskEditBtn = document.getElementById("cancel-task-edit");

  const commentsModal = document.getElementById("comments-modal");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const modalTaskTitle = document.getElementById("modal-task-title");
  const modalTaskMeta = document.getElementById("modal-task-meta");
  const modalCommentsList = document.getElementById("modal-comments-list");
  const modalCommentForm = document.getElementById("modal-comment-form");
  const modalCommentInput = document.getElementById("modal-comment-input");

  let activeProject = null;
  let activeTasks = [];
  let activeCommentTaskId = null;

  function resetTaskForm() {
    taskForm.reset();
    editTaskIdInput.value = "";
    document.getElementById("task-priority").value = "Medium";
    document.getElementById("task-status").value = "To Do";
    taskFormTitle.textContent = "Create Task";
    saveTaskBtn.textContent = "Add Task";
    cancelTaskEditBtn.classList.add("hidden");
  }

  cancelTaskEditBtn.addEventListener("click", resetTaskForm);

  function renderMembers(project) {
    const isOwner = currentUser && project.owner && project.owner._id === currentUser._id;
    if (isOwner) {
      addMemberForm.classList.remove("hidden");
    } else {
      addMemberForm.classList.add("hidden");
    }

    const members = project.members || [];
    taskAssigneeSelect.innerHTML = `<option value="">Unassigned</option>` +
      members
        .map((m) => `<option value="${escapeHtml(m._id)}">${escapeHtml(m.name)} (${escapeHtml(m.email)})</option>`)
        .join("");

    membersListEl.innerHTML = members
      .map((m) => {
        const isProjOwner = project.owner && m._id === project.owner._id;
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);">
            <div>
              <strong>${escapeHtml(m.name)}</strong> ${isProjOwner ? '<span class="badge badge-inprogress">Owner</span>' : ""}
              <div style="font-size:0.82rem;color:var(--muted);">${escapeHtml(m.email)} &bull; ${escapeHtml(
          m.roleTitle || "Member"
        )}</div>
            </div>
            ${
              isOwner && !isProjOwner
                ? `<button type="button" class="btn btn-danger btn-sm remove-member-btn" data-user-id="${escapeHtml(
                    m._id
                  )}">Remove</button>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    membersListEl.querySelectorAll(".remove-member-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = btn.getAttribute("data-user-id");
        if (!window.confirm("Remove this member from the project?")) return;
        try {
          await apiRequest(`/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(uid)}`, {
            method: "DELETE",
          });
          showMessage("board-alert", "Member removed.", "success");
          loadProjectBoard();
        } catch (error) {
          showMessage("board-alert", error.message, "error");
        }
      });
    });
  }

  function renderBoard(tasks) {
    const groups = {
      "To Do": tasks.filter((t) => t.status === "To Do"),
      "In Progress": tasks.filter((t) => t.status === "In Progress"),
      Completed: tasks.filter((t) => t.status === "Completed"),
    };

    document.getElementById("count-todo").textContent = String(groups["To Do"].length);
    document.getElementById("count-inprogress").textContent = String(groups["In Progress"].length);
    document.getElementById("count-completed").textContent = String(groups["Completed"].length);

    const colMap = {
      "To Do": document.getElementById("col-todo"),
      "In Progress": document.getElementById("col-inprogress"),
      Completed: document.getElementById("col-completed"),
    };

    const statuses = ["To Do", "In Progress", "Completed"];

    for (const statusKey of statuses) {
      const colEl = colMap[statusKey];
      const list = groups[statusKey];

      if (!list.length) {
        colEl.innerHTML = `<div class="empty-state" style="padding:20px;">No tasks in ${escapeHtml(statusKey)}</div>`;
        continue;
      }

      colEl.innerHTML = list
        .map(
          (t) => `
          <div class="task-card">
            <h4>${escapeHtml(t.title)}</h4>
            ${
              t.description
                ? `<p style="font-size:0.86rem;color:var(--muted);">${escapeHtml(t.description)}</p>`
                : ""
            }
            <div class="task-meta">
              <span class="${priorityBadgeClass(t.priority)}">${escapeHtml(t.priority)}</span>
              <span class="badge badge-todo">Due: ${formatDate(t.dueDate)}</span>
            </div>
            <div style="font-size:0.82rem;color:var(--muted);margin-bottom:8px;">
              Assigned: <strong>${escapeHtml(t.assignee ? t.assignee.name : "Unassigned")}</strong>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <select class="task-status-select" data-id="${escapeHtml(
                t._id
              )}" style="padding:4px 6px;border:1px solid var(--border);border-radius:6px;font-size:0.82rem;">
                ${statuses
                  .map((s) => `<option value="${s}" ${s === t.status ? "selected" : ""}>${s}</option>`)
                  .join("")}
              </select>
              <button type="button" class="btn btn-secondary btn-sm open-comments-btn" data-id="${escapeHtml(
                t._id
              )}">Comments</button>
              <button type="button" class="btn btn-secondary btn-sm edit-task-btn" data-id="${escapeHtml(
                t._id
              )}">Edit</button>
              <button type="button" class="btn btn-danger btn-sm del-task-btn" data-id="${escapeHtml(
                t._id
              )}">Del</button>
            </div>
          </div>
        `
        )
        .join("");
    }

    document.querySelectorAll(".task-status-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const taskId = sel.getAttribute("data-id");
        try {
          await apiRequest(`/tasks/${encodeURIComponent(taskId)}`, {
            method: "PUT",
            body: JSON.stringify({ status: sel.value }),
          });
          loadProjectBoard();
        } catch (error) {
          showMessage("board-alert", error.message, "error");
        }
      });
    });

    document.querySelectorAll(".edit-task-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = activeTasks.find((item) => item._id === btn.getAttribute("data-id"));
        if (!task) return;
        editTaskIdInput.value = task._id;
        document.getElementById("task-title").value = task.title;
        document.getElementById("task-desc").value = task.description || "";
        document.getElementById("task-status").value = task.status;
        document.getElementById("task-priority").value = task.priority;
        document.getElementById("task-due").value = task.dueDate
          ? new Date(task.dueDate).toISOString().split("T")[0]
          : "";
        taskAssigneeSelect.value = task.assignee ? task.assignee._id : "";
        taskFormTitle.textContent = "Edit Task";
        saveTaskBtn.textContent = "Update Task";
        cancelTaskEditBtn.classList.remove("hidden");
      });
    });

    document.querySelectorAll(".del-task-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const taskId = btn.getAttribute("data-id");
        if (!window.confirm("Delete this task?")) return;
        try {
          await apiRequest(`/tasks/${encodeURIComponent(taskId)}`, { method: "DELETE" });
          showMessage("board-alert", "Task deleted.", "success");
          loadProjectBoard();
        } catch (error) {
          showMessage("board-alert", error.message, "error");
        }
      });
    });

    document.querySelectorAll(".open-comments-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = activeTasks.find((item) => item._id === btn.getAttribute("data-id"));
        if (task) openCommentsModal(task);
      });
    });
  }

  async function loadModalComments(taskId) {
    modalCommentsList.innerHTML = `<p style="color:var(--muted);">Loading comments...</p>`;
    try {
      const data = await apiRequest(`/comments/task/${encodeURIComponent(taskId)}`);
      const comments = data.comments || [];
      if (!comments.length) {
        modalCommentsList.innerHTML = `<p style="color:var(--muted);">No comments yet. Add the first update below.</p>`;
        return;
      }

      modalCommentsList.innerHTML = comments
        .map(
          (c) => `
          <div class="comment-item">
            <div>
              <strong>${escapeHtml(c.author ? c.author.name : "User")}</strong>
              <span style="font-size:0.78rem;color:var(--muted);"> &bull; ${new Date(
                c.createdAt
              ).toLocaleString()}</span>
              <div>${escapeHtml(c.text)}</div>
            </div>
            ${
              currentUser && c.author && c.author._id === currentUser._id
                ? `<button type="button" class="btn btn-secondary btn-sm del-comment-btn" data-id="${escapeHtml(
                    c._id
                  )}">&times;</button>`
                : ""
            }
          </div>
        `
        )
        .join("");

      modalCommentsList.querySelectorAll(".del-comment-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await apiRequest(`/comments/${encodeURIComponent(btn.getAttribute("data-id"))}`, {
              method: "DELETE",
            });
            loadModalComments(taskId);
          } catch (error) {
            showMessage("board-alert", error.message, "error");
          }
        });
      });
    } catch (error) {
      modalCommentsList.innerHTML = `<p style="color:var(--danger);">${escapeHtml(error.message)}</p>`;
    }
  }

  function openCommentsModal(task) {
    activeCommentTaskId = task._id;
    modalTaskTitle.textContent = task.title;
    modalTaskMeta.textContent = `Status: ${task.status} | Priority: ${task.priority} | Assignee: ${
      task.assignee ? task.assignee.name : "Unassigned"
    }`;
    commentsModal.classList.remove("hidden");
    loadModalComments(task._id);
  }

  closeModalBtn.addEventListener("click", () => {
    commentsModal.classList.add("hidden");
    activeCommentTaskId = null;
  });

  modalCommentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeCommentTaskId) return;
    const text = modalCommentInput.value.trim();
    if (!text) return;

    try {
      await apiRequest(`/comments/task/${encodeURIComponent(activeCommentTaskId)}`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      modalCommentInput.value = "";
      loadModalComments(activeCommentTaskId);
    } catch (error) {
      showMessage("board-alert", error.message, "error");
    }
  });

  addMemberForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage("board-alert");
    const email = document.getElementById("member-email").value.trim();
    if (!email) return;

    try {
      const data = await apiRequest(`/projects/${encodeURIComponent(projectId)}/members`, {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      document.getElementById("member-email").value = "";
      showMessage("board-alert", data.message || "Member added.", "success");
      loadProjectBoard();
    } catch (error) {
      showMessage("board-alert", error.message, "error");
    }
  });

  taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage("board-alert");

    const payload = {
      title: document.getElementById("task-title").value.trim(),
      description: document.getElementById("task-desc").value.trim(),
      status: document.getElementById("task-status").value,
      priority: document.getElementById("task-priority").value,
      dueDate: document.getElementById("task-due").value || null,
      assignee: taskAssigneeSelect.value || null,
    };

    if (!payload.title) {
      showMessage("board-alert", "Task title is required.", "error");
      return;
    }

    const editId = editTaskIdInput.value;
    saveTaskBtn.disabled = true;

    try {
      if (editId) {
        await apiRequest(`/tasks/${encodeURIComponent(editId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showMessage("board-alert", "Task updated.", "success");
      } else {
        await apiRequest(`/tasks/project/${encodeURIComponent(projectId)}`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showMessage("board-alert", "Task created.", "success");
      }
      resetTaskForm();
      loadProjectBoard();
    } catch (error) {
      showMessage("board-alert", error.message, "error");
    } finally {
      saveTaskBtn.disabled = false;
    }
  });

  async function loadProjectBoard() {
    try {
      const data = await apiRequest(`/projects/${encodeURIComponent(projectId)}`);
      activeProject = data.project;
      activeTasks = data.tasks || [];

      projectTitleEl.textContent = activeProject.name;
      projectDescEl.textContent = activeProject.description || "Manage team members and tasks on the board below.";

      renderMembers(activeProject);
      renderBoard(activeTasks);
    } catch (error) {
      showMessage("board-alert", error.message, "error");
    }
  }

  loadProjectBoard();
});
