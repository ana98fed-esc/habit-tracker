const STORAGE_KEYS = {
  habits: 'habit-tracker/habits',
  logs: 'habit-tracker/logs',
};

const app = document.querySelector('#app');
const today = new Date();
const todayKey = formatDateKey(today);

const state = {
  habits: loadHabits(),
  logs: loadLogs(),
  isFormOpen: false,
};

render();

function render() {
  const activeHabits = state.habits.filter((habit) => habit.is_active);
  const completedCount = activeHabits.filter((habit) => isHabitCompleted(habit.id)).length;
  const progressPercent = activeHabits.length === 0
    ? 0
    : Math.round((completedCount / activeHabits.length) * 100);

  app.innerHTML = `
    <main class="app-shell">
      <section class="card hero-card">
        <p class="eyebrow">Сегодня</p>
        <h1>${capitalize(formatDisplayDate(today))}</h1>
        <div class="progress-panel">
          <div>
            <p class="progress-caption">Прогресс за день</p>
            <strong>${completedCount} из ${activeHabits.length} выполнено</strong>
          </div>
          <span class="progress-badge">${progressPercent}%</span>
        </div>
        <div aria-hidden="true" class="progress-bar">
          <span style="width: ${progressPercent}%"></span>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <div>
            <p class="eyebrow">Привычки</p>
            <h2>Список на сегодня</h2>
          </div>
          <button class="primary-button" id="toggle-form-button" type="button">
            Добавить привычку
          </button>
        </div>

        ${state.isFormOpen ? `
          <form class="habit-form" id="habit-form">
            <label for="habit-title">Название привычки</label>
            <div class="habit-form-row">
              <input
                id="habit-title"
                name="habit-title"
                placeholder="Например, пройти 5 000 шагов"
                required
              />
              <button class="secondary-button" type="submit">Сохранить</button>
            </div>
          </form>
        ` : ''}

        <div class="habit-list">
          ${activeHabits.length > 0
            ? activeHabits.map((habit) => renderHabitItem(habit)).join('')
            : `
              <div class="empty-state">
                <strong>Пока нет активных привычек.</strong>
                <p>Добавьте первую привычку, чтобы начать отмечать прогресс за день.</p>
              </div>
            `}
        </div>
      </section>
    </main>
  `;

  bindEvents();
}

function bindEvents() {
  document.querySelector('#toggle-form-button')?.addEventListener('click', () => {
    state.isFormOpen = !state.isFormOpen;
    render();
  });

  document.querySelector('#habit-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('habit-title') || '').trim();

    if (!title) {
      return;
    }

    state.habits.push(createHabit(title));
    state.isFormOpen = false;
    persistHabits();
    render();
  });

  document.querySelectorAll('[data-habit-toggle]').forEach((checkbox) => {
    checkbox.addEventListener('change', (event) => {
      const habitId = event.currentTarget.dataset.habitToggle;
      toggleHabit(habitId);
    });
  });

  document.querySelectorAll('[data-habit-delete]').forEach((button) => {
    button.addEventListener('click', (event) => {
      const habitId = event.currentTarget.dataset.habitDelete;
      deleteHabit(habitId);
    });
  });
}

function renderHabitItem(habit) {
  const completed = isHabitCompleted(habit.id);

  return `
    <article class="habit-item">
      <label class="habit-checkbox">
        <input ${completed ? 'checked' : ''} data-habit-toggle="${habit.id}" type="checkbox" />
        <span class="checkmark"></span>
        <span class="habit-copy">
          <strong>${escapeHtml(habit.title)}</strong>
          <small>${completed ? 'Выполнено' : 'Еще не выполнено'}</small>
        </span>
      </label>
      <button
        aria-label="Удалить привычку ${escapeHtml(habit.title)}"
        class="icon-button"
        data-habit-delete="${habit.id}"
        type="button"
      >
        Удалить
      </button>
    </article>
  `;
}

function toggleHabit(habitId) {
  const existingLog = state.logs.find((log) => log.habit_id === habitId && log.date === todayKey);

  if (existingLog) {
    existingLog.completed = !existingLog.completed;
  } else {
    state.logs.push({
      habit_id: habitId,
      date: todayKey,
      completed: true,
    });
  }

  persistLogs();
  render();
}

function deleteHabit(habitId) {
  state.habits = state.habits.map((habit) => (
    habit.id === habitId ? { ...habit, is_active: false } : habit
  ));
  state.logs = state.logs.filter((log) => log.habit_id !== habitId);
  persistHabits();
  persistLogs();
  render();
}

function isHabitCompleted(habitId) {
  return state.logs.find((log) => log.habit_id === habitId && log.date === todayKey)?.completed ?? false;
}

function loadHabits() {
  const saved = localStorage.getItem(STORAGE_KEYS.habits);

  if (!saved) {
    const initialHabits = [
      createHabit('Выпить стакан воды'),
      createHabit('Сделать 10 минут разминки'),
      createHabit('Прочитать 5 страниц'),
    ];
    localStorage.setItem(STORAGE_KEYS.habits, JSON.stringify(initialHabits));
    return initialHabits;
  }

  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
}

function loadLogs() {
  const saved = localStorage.getItem(STORAGE_KEYS.logs);

  if (!saved) {
    return [];
  }

  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
}

function persistHabits() {
  localStorage.setItem(STORAGE_KEYS.habits, JSON.stringify(state.habits));
}

function persistLogs() {
  localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(state.logs));
}

function createHabit(title) {
  return {
    id: crypto.randomUUID(),
    title,
    created_at: new Date().toISOString(),
    is_active: true,
  };
}

function formatDateKey(date) {
  return date.toISOString().slice(0, 10);
}

function formatDisplayDate(date) {
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
