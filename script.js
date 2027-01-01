
const STORAGE_KEY = "vybe_v01";

const difficulties = {
  easy: { xp: 20, coins: 10 },
  normal: { xp: 50, coins: 25 },
  hard: { xp: 100, coins: 50 },
  challenge: { xp: 200, coins: 100 }
};

const icons = {
  Learning: "📚",
  Sport: "⚡",
  Household: "🏠",
  Creativity: "🎨",
  Personal: "🌱",
  Other: "✦"
};

let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.warn("Could not load VYBE data:", error);
  }

  return {
    xp: 0,
    coins: 120,
    completed: 0,
    quests: [
      { id: 1, name: "20 Minuten lernen", category: "Learning", difficulty: "normal", done: false },
      { id: 2, name: "Zimmer aufräumen", category: "Household", difficulty: "easy", done: false },
      { id: 3, name: "Bewegung im Alltag", category: "Sport", difficulty: "normal", done: false }
    ]
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getLevel(xp = state.xp) {
  let level = 1;
  let remaining = xp;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level++;
    needed = Math.round(100 + (level - 1) * 30);
  }

  return { level, current: remaining, needed };
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderQuests() {
  const active = state.quests.filter(q => !q.done);
  const completed = state.quests.filter(q => q.done);

  const render = (quest) => {
    const reward = difficulties[quest.difficulty];
    return `
      <div class="quest-item">
        <div class="quest-icon">${icons[quest.category] || "✦"}</div>
        <div class="quest-info">
          <div class="quest-name">${escapeHTML(quest.name)}</div>
          <div class="quest-meta">${escapeHTML(quest.category)} · ${quest.done ? "Completed" : quest.difficulty}</div>
        </div>
        <div class="quest-reward">+${reward.xp} XP</div>
        <button class="complete-button" data-complete="${quest.id}" ${quest.done ? "disabled" : ""}>
          ${quest.done ? "✓ Done" : "Complete"}
        </button>
      </div>
    `;
  };

  document.getElementById("homeQuestList").innerHTML =
    active.length ? active.slice(0, 4).map(render).join("") :
    '<p class="muted">Alle Quests erledigt. Zeit für neue Herausforderungen!</p>';

  document.getElementById("allQuestList").innerHTML =
    state.quests.length ? [...active, ...completed].map(render).join("") :
    '<p class="muted">Noch keine Quests vorhanden.</p>';
}

function renderStats() {
  const info = getLevel();
  const percentage = info.current / info.needed * 100;

  document.getElementById("coinCount").textContent = state.coins;
  document.getElementById("totalXp").textContent = state.xp;
  document.getElementById("completedCount").textContent = state.completed;
  document.getElementById("levelProgress").style.width = percentage + "%";
  document.getElementById("xpText").textContent = `${info.current} / ${info.needed} XP`;

  document.querySelector(".level-number").textContent = String(info.level).padStart(2, "0");
  document.querySelector(".stat-caption").textContent = info.level === 1 ? "Beginner" : "Level " + info.level;

  document.getElementById("miniLevel").textContent = info.level;
  document.getElementById("miniCoins").textContent = state.coins;
  document.getElementById("progressXp").textContent = state.xp;
  document.getElementById("progressLevel").textContent = info.level;
  document.getElementById("progressCompleted").textContent = state.completed;
  document.getElementById("progressBar").style.width = percentage + "%";
  document.getElementById("progressDescription").textContent =
    `${info.current} / ${info.needed} XP bis Level ${info.level + 1}`;

  document.getElementById("profileLevel").textContent = info.level;
  document.getElementById("profileXp").textContent = state.xp;
  document.getElementById("profileCoins").textContent = state.coins;
  document.getElementById("profileCompleted").textContent = state.completed;
}

function render() {
  renderQuests();
  renderStats();
  saveState();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function showPage(page) {
  const pages = ["home", "quests", "progress", "social", "profile"];

  pages.forEach(name => {
    document.getElementById(name + "Page").classList.toggle("hidden", name !== page);
  });

  document.querySelectorAll(".nav-item[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const titles = {
    home: "Dashboard",
    quests: "Quests",
    progress: "Progress",
    social: "Social",
    profile: "Profile"
  };

  document.getElementById("pageTitle").textContent = titles[page];
}

function openQuestDialog() {
  document.getElementById("questDialog").showModal();
  document.getElementById("questName").focus();
}

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-page]");
  if (nav) showPage(nav.dataset.page);

  const completeButton = event.target.closest("[data-complete]");
  if (completeButton) completeQuest(Number(completeButton.dataset.complete));
});

function completeQuest(id) {
  const quest = state.quests.find(q => q.id === id);
  if (!quest || quest.done) return;

  const reward = difficulties[quest.difficulty];
  quest.done = true;
  state.xp += reward.xp;
  state.coins += reward.coins;
  state.completed++;

  render();
  showToast(`Quest completed! +${reward.xp} XP · +${reward.coins} Coins`);
}

document.getElementById("addQuestButton").addEventListener("click", openQuestDialog);
document.getElementById("addQuestButton2").addEventListener("click", openQuestDialog);

document.getElementById("closeDialog").addEventListener("click", () => {
  document.getElementById("questDialog").close();
});

document.getElementById("questForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("questName").value.trim();
  const category = document.getElementById("questCategory").value;
  const difficulty = document.getElementById("questDifficulty").value;

  if (!name) return;

  state.quests.unshift({
    id: Date.now(),
    name,
    category,
    difficulty,
    done: false
  });

  render();
  document.getElementById("questForm").reset();
  document.getElementById("questDialog").close();
  showPage("quests");
  showToast("New quest created!");
});

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  document.querySelector("#themeToggle span").textContent = isLight ? "Dark Mode" : "Light Mode";
  localStorage.setItem("vybe_theme", isLight ? "light" : "dark");
});

if (localStorage.getItem("vybe_theme") === "light") {
  document.body.classList.add("light");
  document.querySelector("#themeToggle span").textContent = "Dark Mode";
}

render();
