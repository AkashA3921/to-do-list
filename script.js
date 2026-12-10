/* ── State ───────────────────────────────────────────────────────────────── */
const STORAGE_KEY = 'todo_app_tasks_v1';

/** @type {{ id: string, title: string, desc: string, priority: string, due: string, completed: boolean, createdAt: number }[]} */
let tasks = [];
let currentFilter = 'all';

/* ── Persistence ─────────────────────────────────────────────────────────── */
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    tasks = stored ? JSON.parse(stored) : [];
  } catch {
    tasks = [];
  }
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return '';
  // Parse as local date to avoid timezone shift
  const [y, m, d] = iso.split('-');
  const date = new Date(+y, +m - 1, +d);
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

function isOverdue(iso) {
  if (!iso) return false;
  return iso < getTodayISO();
}

/* ── DOM refs ────────────────────────────────────────────────────────────── */
const form           = document.getElementById('task-form');
const titleInput     = document.getElementById('task-title');
const descInput      = document.getElementById('task-desc');
const prioritySelect = document.getElementById('task-priority');
const dueInput       = document.getElementById('task-due');
const taskList       = document.getElementById('task-list');
const emptyState     = document.getElementById('empty-state');
const titleError     = document.getElementById('title-error');

const totalCount     = document.getElementById('total-count');
const pendingCount   = document.getElementById('pending-count');
const completedCount = document.getElementById('completed-count');
const progressFill   = document.getElementById('progress-fill');
const progressLabel  = document.getElementById('progress-label');

const filterBtns          = document.querySelectorAll('.filter-btn');
const clearCompletedBtn    = document.getElementById('clear-completed-btn');

/* ── Validation ──────────────────────────────────────────────────────────── */
function validateForm() {
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.classList.add('invalid');
    titleError.classList.add('visible');
    titleInput.focus();
    return false;
  }
  titleInput.classList.remove('invalid');
  titleError.classList.remove('visible');
  return true;
}

titleInput.addEventListener('input', () => {
  if (titleInput.value.trim()) {
    titleInput.classList.remove('invalid');
    titleError.classList.remove('visible');
  }
});

/* ── Add task ────────────────────────────────────────────────────────────── */
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const newTask = {
    id:        generateId(),
    title:     titleInput.value.trim(),
    desc:      descInput.value.trim(),
    priority:  prioritySelect.value,
    due:       dueInput.value,
    completed: false,
    createdAt: Date.now(),
  };

  tasks.unshift(newTask);
  saveTasks();
  renderAll();

  // Reset form
  form.reset();
  prioritySelect.value = 'medium';
});

/* ── Toggle complete ─────────────────────────────────────────────────────── */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderAll();
  }
}

/* ── Delete task ─────────────────────────────────────────────────────────── */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderAll();
}

/* ── Clear completed ─────────────────────────────────────────────────────── */
clearCompletedBtn.addEventListener('click', () => {
  const count = tasks.filter(t => t.completed).length;
  if (count === 0) return;
  if (!confirm(`Remove all ${count} completed task${count > 1 ? 's' : ''}?`)) return;
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderAll();
});

/* ── Filter buttons ──────────────────────────────────────────────────────── */
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderList();
  });
});

/* ── Build a task element ────────────────────────────────────────────────── */
function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `task-item priority-${task.priority}${task.completed ? ' completed' : ''}`;
  li.setAttribute('role', 'listitem');
  li.dataset.id = task.id;

  // Checkbox
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'pending' : 'complete'}`);
  checkbox.addEventListener('change', () => toggleTask(task.id));

  // Body
  const body = document.createElement('div');
  body.className = 'task-body';

  // Title
  const titleEl = document.createElement('div');
  titleEl.className = 'task-title-text';
  titleEl.textContent = task.title;
  body.appendChild(titleEl);

  // Description
  if (task.desc) {
    const descEl = document.createElement('div');
    descEl.className = 'task-desc';
    descEl.textContent = task.desc;
    body.appendChild(descEl);
  }

  // Meta row (badges + due date)
  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const priorityBadge = document.createElement('span');
  priorityBadge.className = `badge badge-${task.priority}`;
  priorityBadge.textContent = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
  meta.appendChild(priorityBadge);

  if (task.completed) {
    const doneBadge = document.createElement('span');
    doneBadge.className = 'badge badge-done';
    doneBadge.textContent = 'Done';
    meta.appendChild(doneBadge);
  }

  if (task.due) {
    const dueEl = document.createElement('span');
    const overdue = !task.completed && isOverdue(task.due);
    dueEl.className = `task-due${overdue ? ' overdue' : ''}`;
    dueEl.textContent = (overdue ? '⚠ Overdue · ' : '📅 ') + formatDate(task.due);
    meta.appendChild(dueEl);
  }

  body.appendChild(meta);

  // Delete button
  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-icon';
  deleteBtn.setAttribute('aria-label', `Delete task "${task.title}"`);
  deleteBtn.innerHTML = '&#128465;';
  deleteBtn.addEventListener('click', () => {
    if (confirm(`Delete "${task.title}"?`)) deleteTask(task.id);
  });
  actions.appendChild(deleteBtn);

  li.append(checkbox, body, actions);
  return li;
}

/* ── Render task list ────────────────────────────────────────────────────── */
function renderList() {
  const filtered = tasks.filter(task => {
    if (currentFilter === 'pending')   return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  taskList.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.removeAttribute('hidden');
  } else {
    emptyState.setAttribute('hidden', '');
    filtered.forEach(task => taskList.appendChild(createTaskElement(task)));
  }
}

/* ── Render summary / progress ───────────────────────────────────────────── */
function renderSummary() {
  const total     = tasks.length;
  const done      = tasks.filter(t => t.completed).length;
  const pending   = total - done;
  const pct       = total === 0 ? 0 : Math.round((done / total) * 100);

  totalCount.textContent     = total;
  pendingCount.textContent   = pending;
  completedCount.textContent = done;
  progressFill.style.width   = pct + '%';
  progressLabel.textContent  = `${pct}% done`;
}

/* ── Render all ──────────────────────────────────────────────────────────── */
function renderAll() {
  renderSummary();
  renderList();
}

/* ── Bootstrap ───────────────────────────────────────────────────────────── */
loadTasks();
renderAll();
