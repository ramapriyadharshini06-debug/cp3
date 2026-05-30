const STORAGE_KEY = "todo-list.tasks";

const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#task-list");
const template = document.querySelector("#task-template");
const filters = document.querySelector(".toolbar");
const taskCount = document.querySelector("#task-count");
const summary = document.querySelector("#summary");
const clearCompleted = document.querySelector("#clear-completed");

let tasks = loadTasks();
let activeFilter = "all";

render();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = input.value.trim();

  if (!title) {
    return;
  }

  tasks = [
    ...tasks,
    {
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: Date.now(),
    },
  ];

  input.value = "";
  persistAndRender();
});

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");

  if (!button) {
    return;
  }

  activeFilter = button.dataset.filter;
  render();
});

list.addEventListener("click", (event) => {
  const taskItem = event.target.closest(".task-item");

  if (!taskItem) {
    return;
  }

  const id = taskItem.dataset.id;

  if (event.target.matches(".delete-button")) {
    tasks = tasks.filter((task) => task.id !== id);
    persistAndRender();
    return;
  }

  if (event.target.matches(".edit-button")) {
    startEditing(taskItem);
  }
});

list.addEventListener("change", (event) => {
  if (!event.target.matches(".task-toggle")) {
    return;
  }

  const id = event.target.closest(".task-item").dataset.id;
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: event.target.checked } : task,
  );
  persistAndRender();
});

list.addEventListener("submit", (event) => {
  if (!event.target.matches(".edit-form")) {
    return;
  }

  event.preventDefault();
  finishEditing(event.target.closest(".task-item"));
});

list.addEventListener("keydown", (event) => {
  if (!event.target.matches(".edit-input")) {
    return;
  }

  if (event.key === "Escape") {
    render();
  }
});

list.addEventListener(
  "blur",
  (event) => {
    if (event.target.matches(".edit-input")) {
      finishEditing(event.target.closest(".task-item"));
    }
  },
  true,
);

clearCompleted.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  persistAndRender();
});

function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(savedTasks) ? savedTasks : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function persistAndRender() {
  saveTasks();
  render();
}

function render() {
  list.replaceChildren();

  getFilteredTasks().forEach((task) => {
    const item = template.content.firstElementChild.cloneNode(true);
    const checkbox = item.querySelector(".task-toggle");
    const title = item.querySelector(".task-title");
    const editInput = item.querySelector(".edit-input");

    item.dataset.id = task.id;
    item.classList.toggle("is-completed", task.completed);
    checkbox.checked = task.completed;
    title.textContent = task.title;
    editInput.value = task.title;

    list.append(item);
  });

  updateStats();
  updateFilterButtons();
}

function getFilteredTasks() {
  if (activeFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }

  if (activeFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }

  return tasks;
}

function updateStats() {
  const activeCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.length - activeCount;
  const taskWord = activeCount === 1 ? "task" : "tasks";

  taskCount.textContent = `${activeCount} active`;
  summary.textContent = tasks.length
    ? `${tasks.length} total, ${completedCount} completed`
    : "No tasks yet";
  clearCompleted.disabled = completedCount === 0;
  clearCompleted.hidden = tasks.length === 0;

  list.setAttribute(
    "aria-label",
    `${activeCount} active ${taskWord}, ${completedCount} completed`,
  );
}

function updateFilterButtons() {
  document.querySelectorAll("[data-filter]").forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function startEditing(taskItem) {
  const title = taskItem.querySelector(".task-title");
  const editForm = taskItem.querySelector(".edit-form");
  const editInput = taskItem.querySelector(".edit-input");

  title.hidden = true;
  editForm.hidden = false;
  editInput.focus();
  editInput.select();
}

function finishEditing(taskItem) {
  const id = taskItem.dataset.id;
  const editInput = taskItem.querySelector(".edit-input");
  const nextTitle = editInput.value.trim();

  if (!nextTitle) {
    tasks = tasks.filter((task) => task.id !== id);
  } else {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, title: nextTitle } : task,
    );
  }

  persistAndRender();
}
