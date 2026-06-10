import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Plus, Trash2, CheckCircle2, Circle, CalendarDays, Flame, Target, BarChart3 } from 'lucide-react';
import './styles.css';

const STORAGE_KEY = 'daily-habit-tracker-v1';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}

  return {
    habits: [
      { id: crypto.randomUUID(), name: 'Drink water', goal: '2L', color: 'blue' },
      { id: crypto.randomUUID(), name: 'Exercise', goal: '20 min', color: 'green' },
      { id: crypto.randomUUID(), name: 'Study / Learn', goal: '30 min', color: 'purple' }
    ],
    logs: {},
    notes: {}
  };
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getLastNDays(n) {
  const days = [];
  const date = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(date);
    d.setDate(date.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function formatDay(dateKey) {
  return new Date(dateKey + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function calculateStreak(habitId, logs) {
  let streak = 0;
  const date = new Date();

  for (let i = 0; i < 365; i++) {
    const key = date.toISOString().slice(0, 10);
    if (logs[key]?.[habitId]) {
      streak++;
      date.setDate(date.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

function App() {
  const [data, setData] = useState(loadData);
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [newHabit, setNewHabit] = useState('');
  const [newGoal, setNewGoal] = useState('');

  const updateData = (nextData) => {
    setData(nextData);
    saveData(nextData);
  };

  const selectedLogs = data.logs[selectedDate] || {};
  const completedToday = data.habits.filter((habit) => selectedLogs[habit.id]).length;
  const completionRate = data.habits.length ? Math.round((completedToday / data.habits.length) * 100) : 0;
  const lastSevenDays = getLastNDays(7);

  const bestStreak = useMemo(() => {
    if (!data.habits.length) return 0;
    return Math.max(...data.habits.map((habit) => calculateStreak(habit.id, data.logs)));
  }, [data]);

  function toggleHabit(habitId) {
    const currentDay = data.logs[selectedDate] || {};
    const nextData = {
      ...data,
      logs: {
        ...data.logs,
        [selectedDate]: {
          ...currentDay,
          [habitId]: !currentDay[habitId]
        }
      }
    };
    updateData(nextData);
  }

  function addHabit(event) {
    event.preventDefault();
    if (!newHabit.trim()) return;

    const habit = {
      id: crypto.randomUUID(),
      name: newHabit.trim(),
      goal: newGoal.trim() || 'Daily',
      color: 'default'
    };

    updateData({ ...data, habits: [...data.habits, habit] });
    setNewHabit('');
    setNewGoal('');
  }

  function deleteHabit(habitId) {
    const nextLogs = {};
    Object.entries(data.logs).forEach(([date, dayLog]) => {
      const copy = { ...dayLog };
      delete copy[habitId];
      nextLogs[date] = copy;
    });

    updateData({
      ...data,
      habits: data.habits.filter((habit) => habit.id !== habitId),
      logs: nextLogs
    });
  }

  function updateNote(value) {
    updateData({
      ...data,
      notes: {
        ...data.notes,
        [selectedDate]: value
      }
    });
  }

  return (
    <main className="app">
      <section className="hero">
        <div>
          <p className="eyebrow">Daily Habit Tracker</p>
          <h1>Build your routine one day at a time.</h1>
          <p className="subtitle">Log habits, track streaks, and see your weekly consistency.</p>
        </div>

        <div className="date-card">
          <CalendarDays size={20} />
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
      </section>

      <section className="stats-grid">
        <StatCard icon={<Target />} label="Completion" value={`${completionRate}%`} />
        <StatCard icon={<CheckCircle2 />} label="Done" value={`${completedToday}/${data.habits.length}`} />
        <StatCard icon={<Flame />} label="Best streak" value={`${bestStreak} days`} />
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>Today’s habits</h2>
              <p>{formatDay(selectedDate)}</p>
            </div>
          </div>

          <div className="habit-list">
            {data.habits.map((habit) => {
              const done = Boolean(selectedLogs[habit.id]);
              const streak = calculateStreak(habit.id, data.logs);

              return (
                <div className={`habit-card ${done ? 'done' : ''}`} key={habit.id}>
                  <button className="check-button" onClick={() => toggleHabit(habit.id)}>
                    {done ? <CheckCircle2 /> : <Circle />}
                  </button>

                  <div className="habit-info">
                    <h3>{habit.name}</h3>
                    <p>Goal: {habit.goal}</p>
                  </div>

                  <div className="streak-pill">
                    <Flame size={15} /> {streak}
                  </div>

                  <button className="delete-button" onClick={() => deleteHabit(habit.id)} aria-label="Delete habit">
                    <Trash2 size={18} />
                  </button>
                </div>
              );
            })}
          </div>

          <form className="add-form" onSubmit={addHabit}>
            <input value={newHabit} onChange={(e) => setNewHabit(e.target.value)} placeholder="New habit, e.g. Walk" />
            <input value={newGoal} onChange={(e) => setNewGoal(e.target.value)} placeholder="Goal, e.g. 20 min" />
            <button type="submit"><Plus size={18} /> Add</button>
          </form>
        </div>

        <aside className="panel side-panel">
          <div className="panel-header">
            <div>
              <h2>Weekly view</h2>
              <p>Last 7 days</p>
            </div>
            <BarChart3 />
          </div>

          <div className="week-grid">
            {lastSevenDays.map((day) => {
              const dayLog = data.logs[day] || {};
              const doneCount = data.habits.filter((habit) => dayLog[habit.id]).length;
              const percent = data.habits.length ? Math.round((doneCount / data.habits.length) * 100) : 0;

              return (
                <div className="week-row" key={day}>
                  <span>{formatDay(day)}</span>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${percent}%` }} />
                  </div>
                  <strong>{percent}%</strong>
                </div>
              );
            })}
          </div>

          <div className="notes-box">
            <h2>Daily note</h2>
            <textarea
              value={data.notes[selectedDate] || ''}
              onChange={(e) => updateNote(e.target.value)}
              placeholder="How did the day go? What helped or blocked you?"
            />
          </div>
        </aside>
      </section>
    </main>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
