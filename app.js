const STORAGE_KEY = "blueHorizonData_v1";

const defaultData = {
  tasks: [],
  milestones: []
};

const categoryColors = {
  "Academics": "Academics",
  "Research": "Research",
  "Robot Dog": "Robot Dog",
  "Life": "Life"
};

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(defaultData);
  try {
    const parsed = JSON.parse(raw);
    return {
      tasks: parsed.tasks || [],
      milestones: parsed.milestones || []
    };
  } catch {
    return structuredClone(defaultData);
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function resetDailyTasksIfNeeded(data) {
  const today = todayString();
  const lastReset = localStorage.getItem("lastDailyReset");

  if (lastReset === today) return data;

  data.tasks = data.tasks.map(task => {
    if (task.recurring) {
      return {
        ...task,
        completed: false,
        completedDate: null
      };
    }
    return task;
  });

  localStorage.setItem("lastDailyReset", today);
  saveData(data);
  return data;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function todayString() {
  return new Date().toISOString().split("T")[0];
}

function formatDate(dateStr) {
  if (!dateStr) return "No date";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function isSameDate(a, b) {
  return a === b;
}

function daysFromNow(dateStr) {
  if (!dateStr) return Infinity;
  const today = new Date(todayString() + "T00:00:00");
  const due = new Date(dateStr + "T00:00:00");
  return Math.round((due - today) / (1000 * 60 * 60 * 24));
}

function getCategoryStats(data) {
  const categories = ["Academics", "Research", "Robot Dog", "Life"];
  return categories.map(cat => {
    const tasks = data.tasks.filter(t => t.category === cat);
    const milestones = data.milestones.filter(m => m.category === cat);
    const completedTasks = tasks.filter(t => t.completed).length;
    const avgMilestone = milestones.length
      ? Math.round(milestones.reduce((sum, m) => sum + Number(m.progress || 0), 0) / milestones.length)
      : 0;
    return {
      category: cat,
      taskCount: tasks.length,
      completedTasks,
      milestoneCount: milestones.length,
      milestoneProgress: avgMilestone
    };
  });
}

function overallCompletion(data) {
  const taskCompletion = data.tasks.length ? (data.tasks.filter(t => t.completed).length / data.tasks.length) * 100 : 0;
  const milestoneCompletion = data.milestones.length
    ? data.milestones.reduce((sum, m) => sum + Number(m.progress || 0), 0) / data.milestones.length
    : 0;

  if (!data.tasks.length && !data.milestones.length) return 0;
  if (!data.tasks.length) return Math.round(milestoneCompletion);
  if (!data.milestones.length) return Math.round(taskCompletion);
  return Math.round((taskCompletion + milestoneCompletion) / 2);
}

function seedDemoData() {
  const data = {
    tasks: [
      { id: uid(), title: "Finish dynamics problem set", category: "Academics", priority: "High", dueDate: todayString(), notes: "Focus on the last two problems first.", recurring: false, completed: false, completedDate: null, linkedMilestoneId: "" },
      { id: uid(), title: "Meet research mentor and outline first tasks", category: "Research", priority: "High", dueDate: todayString(), notes: "", recurring: false, completed: false, completedDate: null, linkedMilestoneId: "" },
      { id: uid(), title: "Print revised front leg bracket for robot dog", category: "Robot Dog", priority: "Medium", dueDate: new Date(Date.now()+86400000).toISOString().split("T")[0], notes: "Check tolerance around servo mount.", recurring: false, completed: false, completedDate: null, linkedMilestoneId: "" },
      { id: uid(), title: "30 minute workout", category: "Life", priority: "Low", dueDate: todayString(), notes: "", recurring: true, completed: true, completedDate: todayString(), linkedMilestoneId: "" }
    ],
    milestones: [
      { id: uid(), title: "Maintain 3.75 GPA this semester", category: "Academics", targetDate: "2026-12-15", progress: 55, notes: "Stay on top of exams and weekly homework." },
      { id: uid(), title: "Become independently useful in research", category: "Research", targetDate: "2026-09-30", progress: 15, notes: "Learn project background and own one small subsystem." },
      { id: uid(), title: "Get robot dog frame assembled and one leg moving", category: "Robot Dog", targetDate: "2026-08-20", progress: 30, notes: "3D printing parts and planning leg actuation." },
      { id: uid(), title: "Get sleep schedule under control", category: "Life", targetDate: "2026-07-30", progress: 40, notes: "Aim for a consistent bedtime." }
    ]
  };
  saveData(data);
  location.reload();
}

function renderTaskCard(task, {showActions = true} = {}) {
  const due = task.dueDate ? `Due ${formatDate(task.dueDate)}` : "No due date";
  return `
    <div class="item-card">
      <div class="item-top">
        <div>
          <p class="item-title">${task.title}</p>
          <div class="item-actions">
            <span class="pill">${task.category}</span>
            <span class="pill ${task.priority.toLowerCase()}">${task.priority}</span>
            ${task.completed ? '<span class="pill complete">Completed</span>' : ''}
          </div>
        </div>
        <div class="muted">${due}</div>
      </div>
      ${task.notes ? `<div class="item-notes">${task.notes}</div>` : ""}
      ${showActions ? `
      <div class="item-actions">
        <button class="btn btn-secondary toggle-task" data-id="${task.id}">
          ${task.completed ? "Mark open" : "Mark complete"}
        </button>
        <button class="btn btn-secondary delete-task" data-id="${task.id}">Delete</button>
      </div>` : ""}
    </div>
  `;
}

function renderMilestoneCard(milestone, {showActions = true} = {}) {
  return `
    <div class="item-card">
      <div class="item-top">
        <div>
          <p class="item-title">${milestone.title}</p>
          <div class="item-actions">
            <span class="pill">${milestone.category}</span>
            ${milestone.targetDate ? `<span class="pill">Target ${formatDate(milestone.targetDate)}</span>` : ""}
          </div>
        </div>
        <div><strong>${milestone.progress}%</strong></div>
      </div>
      ${milestone.notes ? `<div class="item-notes">${milestone.notes}</div>` : ""}
      <div class="progress-bar"><div class="progress-fill" style="width:${milestone.progress}%"></div></div>
      ${showActions ? `
      <div class="item-actions">
        <button class="btn btn-secondary edit-milestone-progress" data-id="${milestone.id}">Update progress</button>
        <button class="btn btn-secondary delete-milestone" data-id="${milestone.id}">Delete</button>
      </div>` : ""}
    </div>
  `;
}

function attachTaskActionHandlers(data) {
  document.querySelectorAll(".toggle-task").forEach(btn => {
    btn.addEventListener("click", () => {
      const task = data.tasks.find(t => t.id === btn.dataset.id);
      if (!task) return;
      task.completed = !task.completed;
      task.completedDate = task.completed ? todayString() : null;
      saveData(data);
      location.reload();
    });
  });

  document.querySelectorAll(".delete-task").forEach(btn => {
    btn.addEventListener("click", () => {
      data.tasks = data.tasks.filter(t => t.id !== btn.dataset.id);
      saveData(data);
      location.reload();
    });
  });
}

function attachMilestoneActionHandlers(data) {
  document.querySelectorAll(".delete-milestone").forEach(btn => {
    btn.addEventListener("click", () => {
      data.milestones = data.milestones.filter(m => m.id !== btn.dataset.id);
      saveData(data);
      location.reload();
    });
  });

  document.querySelectorAll(".edit-milestone-progress").forEach(btn => {
    btn.addEventListener("click", () => {
      const milestone = data.milestones.find(m => m.id === btn.dataset.id);
      if (!milestone) return;
      const next = prompt("Enter new progress percentage (0-100):", milestone.progress);
      if (next === null) return;
      const value = Math.max(0, Math.min(100, Number(next)));
      if (Number.isNaN(value)) return;
      milestone.progress = value;
      saveData(data);
      location.reload();
    });
  });
}

function initDashboard(data) {
  const today = todayString();
  const todayTasks = data.tasks.filter(t => t.dueDate && isSameDate(t.dueDate, today) && !t.completed);
  const upcomingTasks = data.tasks
    .filter(t => !t.completed && t.dueDate && daysFromNow(t.dueDate) >= 0)
    .sort((a,b) => daysFromNow(a.dueDate) - daysFromNow(b.dueDate))
    .slice(0, 6);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoStr = weekAgo.toISOString().split("T")[0];
  const completedThisWeek = data.tasks.filter(t => t.completed && t.completedDate && t.completedDate >= weekAgoStr).length;
  const upcomingMilestones = data.milestones.filter(m => m.progress < 100).slice(0,4);

  document.getElementById("todayDate").textContent = new Date().toLocaleDateString(undefined, { weekday:"long", month:"long", day:"numeric" });
  document.getElementById("todayTasksCount").textContent = todayTasks.length;
  document.getElementById("todayCompletedCount").textContent = data.tasks.filter(t => t.completed && t.completedDate === today).length;

  document.getElementById("heroTasks").textContent = `${todayTasks.length} task${todayTasks.length===1?"":"s"} due today`;
  document.getElementById("heroTasksSub").textContent = todayTasks.length ? "Stay on top of the small things so the bigger goals keep moving." : "You’ve got room to plan the day.";
  document.getElementById("heroWeekCompleted").textContent = `${completedThisWeek} task${completedThisWeek===1?"":"s"} completed`;
  document.getElementById("heroUpcoming").textContent = `${upcomingMilestones.length} active milestone${upcomingMilestones.length===1?"":"s"}`;
  document.getElementById("heroCompletion").textContent = `${overallCompletion(data)}%`;

  const todayList = document.getElementById("todayTaskList");
  todayList.classList.remove("empty-state");
  todayList.innerHTML = todayTasks.length ? todayTasks.map(t => renderTaskCard(t, {showActions:false})).join("") : "No tasks due today yet.";
  if (!todayTasks.length) todayList.classList.add("empty-state");

  const upcomingList = document.getElementById("upcomingTaskList");
  upcomingList.classList.remove("empty-state");
  upcomingList.innerHTML = upcomingTasks.length ? upcomingTasks.map(t => renderTaskCard(t, {showActions:false})).join("") : "No upcoming tasks yet.";
  if (!upcomingTasks.length) upcomingList.classList.add("empty-state");

  const milestoneList = document.getElementById("dashboardMilestones");
  milestoneList.classList.remove("empty-state");
  milestoneList.innerHTML = upcomingMilestones.length ? upcomingMilestones.map(m => renderMilestoneCard(m, {showActions:false})).join("") : "No milestones added yet.";
  if (!upcomingMilestones.length) milestoneList.classList.add("empty-state");

  const categoryWrap = document.getElementById("categoryProgressCards");
  categoryWrap.innerHTML = getCategoryStats(data).map(stat => `
    <div class="category-card">
      <h4>${stat.category}</h4>
      <div class="progress-bar"><div class="progress-fill" style="width:${stat.milestoneProgress}%"></div></div>
      <div class="stat-row"><span>Milestone progress</span><strong>${stat.milestoneProgress}%</strong></div>
      <div class="stat-row"><span>Tasks done</span><strong>${stat.completedTasks}/${stat.taskCount}</strong></div>
    </div>
  `).join("");

  document.getElementById("seedDemoBtn").addEventListener("click", seedDemoData);
}

function initTasks(data) {
  const milestoneSelect = document.getElementById("taskMilestoneLink");
  milestoneSelect.innerHTML = `<option value="">None</option>` + data.milestones.map(m => `<option value="${m.id}">${m.title}</option>`).join("");

  document.getElementById("taskForm").addEventListener("submit", e => {
    e.preventDefault();
    data.tasks.unshift({
      id: uid(),
      title: document.getElementById("taskTitle").value.trim(),
      category: document.getElementById("taskCategory").value,
      priority: document.getElementById("taskPriority").value,
      dueDate: document.getElementById("taskDueDate").value,
      notes: document.getElementById("taskNotes").value.trim(),
      recurring: document.getElementById("taskRecurring").checked,
      completed: false,
      completedDate: null,
      linkedMilestoneId: document.getElementById("taskMilestoneLink").value
    });
    saveData(data);
    e.target.reset();
    location.reload();
  });

  const render = () => {
    const cat = document.getElementById("taskFilterCategory").value;
    const status = document.getElementById("taskFilterStatus").value;
    let tasks = [...data.tasks];

    if (cat !== "All") tasks = tasks.filter(t => t.category === cat);
    if (status === "Open") tasks = tasks.filter(t => !t.completed);
    if (status === "Completed") tasks = tasks.filter(t => t.completed);

    tasks.sort((a,b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });

    const list = document.getElementById("taskList");
    list.classList.remove("empty-state");
    list.innerHTML = tasks.length ? tasks.map(t => renderTaskCard(t)).join("") : "No tasks match this filter.";
    if (!tasks.length) list.classList.add("empty-state");
    attachTaskActionHandlers(data);
  };

  document.getElementById("taskFilterCategory").addEventListener("change", render);
  document.getElementById("taskFilterStatus").addEventListener("change", render);
  render();
}

function initMilestones(data) {
  const range = document.getElementById("milestoneProgress");
  const readout = document.getElementById("milestoneProgressValue");
  range.addEventListener("input", () => readout.textContent = `${range.value}%`);

  document.getElementById("milestoneForm").addEventListener("submit", e => {
    e.preventDefault();
    data.milestones.unshift({
      id: uid(),
      title: document.getElementById("milestoneTitle").value.trim(),
      category: document.getElementById("milestoneCategory").value,
      targetDate: document.getElementById("milestoneTargetDate").value,
      progress: Number(document.getElementById("milestoneProgress").value),
      notes: document.getElementById("milestoneNotes").value.trim()
    });
    saveData(data);
    e.target.reset();
    readout.textContent = "0%";
    location.reload();
  });

  const render = () => {
    const cat = document.getElementById("milestoneFilterCategory").value;
    let milestones = [...data.milestones];
    if (cat !== "All") milestones = milestones.filter(m => m.category === cat);

    milestones.sort((a,b) => (a.targetDate || "9999").localeCompare(b.targetDate || "9999"));

    const list = document.getElementById("milestoneList");
    list.classList.remove("empty-state");
    list.innerHTML = milestones.length ? milestones.map(m => renderMilestoneCard(m)).join("") : "No milestones match this filter.";
    if (!milestones.length) list.classList.add("empty-state");
    attachMilestoneActionHandlers(data);
  };

  document.getElementById("milestoneFilterCategory").addEventListener("change", render);
  render();
}

function initProgress(data) {
  document.getElementById("progressTotalTasks").textContent = `${data.tasks.length} total`;
  document.getElementById("progressCompletedTasks").textContent = `${data.tasks.filter(t => t.completed).length} done`;
  document.getElementById("progressMilestoneCount").textContent = `${data.milestones.length} active`;
  document.getElementById("progressOverallCompletion").textContent = `${overallCompletion(data)}%`;

  document.getElementById("progressCategoryOverview").innerHTML = getCategoryStats(data).map(stat => `
    <div class="category-card">
      <h4>${stat.category}</h4>
      <div class="progress-bar"><div class="progress-fill" style="width:${stat.milestoneProgress}%"></div></div>
      <div class="stat-row"><span>Milestone progress</span><strong>${stat.milestoneProgress}%</strong></div>
      <div class="stat-row"><span>Tasks complete</span><strong>${stat.completedTasks}/${stat.taskCount}</strong></div>
      <div class="stat-row"><span>Milestones</span><strong>${stat.milestoneCount}</strong></div>
    </div>
  `).join("");

  const milestoneWrap = document.getElementById("progressMilestoneOverview");
  milestoneWrap.classList.remove("empty-state");
  milestoneWrap.innerHTML = data.milestones.length ? data.milestones.map(m => renderMilestoneCard(m, {showActions:false})).join("") : "No milestones yet.";
  if (!data.milestones.length) milestoneWrap.classList.add("empty-state");
}

(function init() {
  const data = loadData();
  const page = document.body.dataset.page;

  if (page === "dashboard") initDashboard(data);
  if (page === "tasks") initTasks(data);
  if (page === "milestones") initMilestones(data);
  if (page === "progress") initProgress(data);
})();
