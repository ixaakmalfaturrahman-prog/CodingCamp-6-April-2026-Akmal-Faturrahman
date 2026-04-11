// app.js - Personal Dashboard logic

// ─── Storage Layer ───────────────────────────────────────────────────────────
const KEYS = { todos: 'pd_todos', links: 'pd_links', theme: 'pd_theme', timerDuration: 'pd_timer_duration' };

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? [];
  } catch {
    return [];
  }
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── Theme (Light / Dark) ────────────────────────────────────────────────────

function initTheme() {
  const btn = document.getElementById('theme-toggle');
  const saved = localStorage.getItem(KEYS.theme) || 'dark';

  function apply(theme) {
    document.body.dataset.theme = theme;
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem(KEYS.theme, theme);
  }

  apply(saved);

  btn.addEventListener('click', () => {
    const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(next);
  });
}

// ─── Greeting Widget ─────────────────────────────────────────────────────────

/**
 * Pure function — returns the greeting string for a given hour (0–23).
 * Exported for unit/property testing.
 */
function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 21) return 'Good Evening';
  return 'Good Night'; // 22–23, 0–4
}

function initGreeting() {
  function update() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();

    const timeStr = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    const dateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    document.getElementById('greeting-time').textContent = timeStr;
    document.getElementById('greeting-date').textContent = dateStr;
    document.getElementById('greeting-msg').textContent = getGreeting(h);
  }

  update();
  setInterval(update, 60000);
}

// ─── Focus Timer Widget ───────────────────────────────────────────────────────

/**
 * Pure factory — no DOM dependency.
 * Returns { tick, start, stop, reset, getState } for testability.
 */
function createTimer(initialSeconds = 1500) {
  const state = { remaining: initialSeconds, intervalId: null, state: 'idle', initial: initialSeconds };

  function getState() {
    return { ...state };
  }

  function tick(onTick, onDone) {
    if (state.remaining > 0) {
      state.remaining -= 1;
      if (onTick) onTick(state.remaining);
    }
    if (state.remaining === 0) {
      clearInterval(state.intervalId);
      state.intervalId = null;
      state.state = 'idle';
      if (onDone) onDone();
    }
  }

  function start(onTick, onDone) {
    if (state.state === 'running') return;
    if (state.remaining === 0) return;
    state.state = 'running';
    state.intervalId = setInterval(() => tick(onTick, onDone), 1000);
  }

  function stop() {
    if (state.state !== 'running') return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.state = 'paused';
  }

  function reset() {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.remaining = state.initial;
    state.state = 'idle';
  }

  function setDuration(seconds) {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.initial = seconds;
    state.remaining = seconds;
    state.state = 'idle';
  }

  return { tick, start, stop, reset, setDuration, getState };
}

/**
 * Formats seconds as MM:SS.
 */
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function initTimer() {
  const display = document.getElementById('timer-display');
  const btnStart = document.getElementById('timer-start');
  const btnStop = document.getElementById('timer-stop');
  const btnReset = document.getElementById('timer-reset');
  const durationInput = document.getElementById('timer-duration');
  const btnSet = document.getElementById('timer-set');

  const savedMinutes = parseInt(localStorage.getItem(KEYS.timerDuration), 10) || 25;
  durationInput.value = savedMinutes;
  const timer = createTimer(savedMinutes * 60);

  function updateDisplay(remaining) {
    display.textContent = formatTime(remaining);
  }

  function onDone() {
    display.classList.add('timer-done');
    updateDisplay(0);
  }

  function onTick(remaining) {
    display.classList.remove('timer-done');
    updateDisplay(remaining);
  }

  // Initialise display
  updateDisplay(timer.getState().remaining);

  btnStart.addEventListener('click', () => {
    display.classList.remove('timer-done');
    timer.start(onTick, onDone);
  });

  btnStop.addEventListener('click', () => {
    timer.stop();
  });

  btnReset.addEventListener('click', () => {
    timer.reset();
    display.classList.remove('timer-done');
    updateDisplay(timer.getState().remaining);
  });

  btnSet.addEventListener('click', () => {
    const mins = Math.max(1, Math.min(120, parseInt(durationInput.value, 10) || 25));
    durationInput.value = mins;
    localStorage.setItem(KEYS.timerDuration, mins);
    timer.setDuration(mins * 60);
    display.classList.remove('timer-done');
    updateDisplay(timer.getState().remaining);
  });
}

// ─── To-Do List Widget ───────────────────────────────────────────────────────

/**
 * Pure function — adds a new task to the array.
 * Returns a new array (does not mutate the original).
 * Exported for unit/property testing.
 */
function addTask(tasks, text, time = undefined) {
  if (text.trim() === '') return tasks;
  const normalized = text.trim().toLowerCase();
  if (tasks.some(t => t.text.trim().toLowerCase() === normalized)) return tasks;
  const task = { id: Date.now().toString(), text: text.trim(), done: false };
  if (time) task.time = time;
  return [...tasks, task];
}

/**
 * Pure function — maps an HH:MM time string (or falsy) to a column name.
 * Exported for unit/property testing.
 */
function getTaskColumn(time) {
  if (!time) return 'unscheduled';
  const [h, m] = time.split(':').map(Number);
  const minutes = h * 60 + m;
  if (minutes >= 180 && minutes <= 720) return 'morning';    // 03:00–12:00
  if (minutes >= 721 && minutes <= 1080) return 'afternoon'; // 12:01–18:00
  return 'evening'; // 18:01–23:59 and 00:00–02:59
}

/**
 * Pure function — toggles the done state of the task with the given id.
 * Returns a new array.
 * Exported for unit/property testing.
 */
function toggleTask(tasks, id) {
  return tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
}

/**
 * Pure function — removes the task with the given id.
 * Returns a new array.
 * Exported for unit/property testing.
 */
function deleteTask(tasks, id) {
  return tasks.filter(t => t.id !== id);
}

/**
 * Pure function — updates the text (and optionally time) of the task with the given id.
 * Rejects empty newText (returns original array unchanged).
 * Exported for unit/property testing.
 */
function editTask(tasks, id, newText, newTime = undefined) {
  if (newText.trim() === '') return tasks;
  return tasks.map(t => {
    if (t.id !== id) return t;
    const updated = { ...t, text: newText };
    if (newTime) {
      updated.time = newTime;
    } else {
      delete updated.time;
    }
    return updated;
  });
}

function initTodo() {
  let tasks = load(KEYS.todos);

  const form = document.getElementById('todo-form');
  const input = document.getElementById('todo-input');
  const timeInput = document.getElementById('todo-time');

  const colUls = {
    morning: document.querySelector('#col-morning .col-list'),
    afternoon: document.querySelector('#col-afternoon .col-list'),
    evening: document.querySelector('#col-evening .col-list'),
    unscheduled: document.querySelector('#todo-unscheduled .col-list'),
  };

  function persist() {
    save(KEYS.todos, tasks);
  }

  function render() {
    // Clear all column lists
    Object.values(colUls).forEach(ul => { ul.innerHTML = ''; });

    tasks.forEach(task => {
      const li = document.createElement('li');
      li.dataset.id = task.id;
      if (task.done) li.classList.add('task-done');

      // Checkbox / toggle
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => {
        tasks = toggleTask(tasks, task.id);
        persist();
        render();
      });

      // Label
      const label = document.createElement('span');
      label.className = 'task-label';
      label.textContent = task.text;

      // Edit button
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.className = 'task-btn';
      editBtn.addEventListener('click', () => {
        const newText = prompt('Edit task:', task.text);
        if (newText === null) return; // cancelled
        const newTime = prompt('Edit time (HH:MM, leave blank to clear):', task.time || '');
        if (newTime === null) return; // cancelled
        const updated = editTask(tasks, task.id, newText, newTime || undefined);
        if (updated === tasks) return; // empty label rejected
        tasks = updated;
        persist();
        render();
      });

      // Delete button
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.className = 'task-btn';
      deleteBtn.addEventListener('click', () => {
        tasks = deleteTask(tasks, task.id);
        persist();
        render();
      });

      li.appendChild(checkbox);
      li.appendChild(label);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);

      const col = getTaskColumn(task.time);
      colUls[col].appendChild(li);
    });
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value;
    const time = timeInput.value || undefined;

    // Check for duplicate before calling addTask
    const normalized = text.trim().toLowerCase();
    if (text.trim() !== '' && tasks.some(t => t.text.trim().toLowerCase() === normalized)) {
      input.classList.add('input-error');
      input.title = 'Task already exists';
      setTimeout(() => { input.classList.remove('input-error'); input.title = ''; }, 1500);
      return;
    }

    const updated = addTask(tasks, text, time);
    if (updated === tasks) return; // empty label rejected
    tasks = updated;
    input.value = '';
    timeInput.value = '';
    persist();
    render();
  });

  render();
}

// ─── Quick Links Widget ──────────────────────────────────────────────────────

/**
 * Pure function — adds a new link to the array.
 * Returns a new array (does not mutate the original).
 * Rejects if label or url is empty.
 * Exported for unit/property testing.
 */
function addLink(links, label, url) {
  if (label.trim() === '' || url.trim() === '') return links;
  return [...links, { id: Date.now().toString(), label, url }];
}

/**
 * Pure function — removes the link with the given id.
 * Returns a new array.
 * Exported for unit/property testing.
 */
function deleteLink(links, id) {
  return links.filter(l => l.id !== id);
}

function initLinks() {
  let links = load(KEYS.links);

  const container = document.getElementById('links-container');
  const form = document.getElementById('links-form');
  const labelInput = document.getElementById('link-label');
  const urlInput = document.getElementById('link-url');

  function persist() {
    save(KEYS.links, links);
  }

  function render() {
    container.innerHTML = '';
    links.forEach(link => {
      const wrapper = document.createElement('div');
      wrapper.className = 'link-item';

      const btn = document.createElement('button');
      btn.textContent = link.label;
      btn.className = 'link-btn';
      btn.addEventListener('click', () => {
        window.open(link.url, '_blank', 'noopener,noreferrer');
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.className = 'link-delete-btn';
      deleteBtn.addEventListener('click', () => {
        links = deleteLink(links, link.id);
        persist();
        render();
      });

      wrapper.appendChild(btn);
      wrapper.appendChild(deleteBtn);
      container.appendChild(wrapper);
    });
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const label = labelInput.value;
    const url = urlInput.value;
    const updated = addLink(links, label, url);
    if (updated === links) return; // empty field(s) rejected
    links = updated;
    labelInput.value = '';
    urlInput.value = '';
    persist();
    render();
  });

  render();
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initGreeting();
  initTimer();
  initTodo();
  initLinks();
});
