
/* =====================================
   ZAROORAT 3.0
   COMPLETE JAVASCRIPT + HEALTH TRACKER
   WITH JSDOC TYPES
===================================== */

/**
 * @typedef {{text: string, done: boolean}} ListItem
 * @typedef {{name: string, amount: number}} Expense
 * @typedef {{type: "weight"|"temperature", value: number, date: string}} HealthRecord
 *
 * @typedef {{
 * tasks: ListItem[],
 * shopping: ListItem[],
 * expenses: Expense[],
 * plans: ListItem[],
 * health: HealthRecord[]
 * }} AppData
 *
 * @typedef {"tasks"|"shopping"|"plans"} ListKey
 * @typedef {"home"|"tasks"|"shopping"|"expenses"|"planner"|"health"} SectionKey
 */

// LOAD DATA

/** @returns {AppData} */
function loadData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("zarooratData") || "{}"
    );

    return {
      tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
      shopping: Array.isArray(saved.shopping)
        ? saved.shopping
        : Array.isArray(saved.items) ? saved.items : [],
      expenses: Array.isArray(saved.expenses) ? saved.expenses : [],
      plans: Array.isArray(saved.plans) ? saved.plans : [],
      health: Array.isArray(saved.health) ? saved.health : []
    };
  } catch (e) {
    return {
      tasks: [],
      shopping: [],
      expenses: [],
      plans: [],
      health: []
    };
  }
}

/** @type {AppData} */
let data = loadData();

let currentSection = "home";
let urdu = false;

// CLEAN DATA

/** @param {unknown} item
 * @returns {ListItem}
 */
function cleanItem(item) {
  if (typeof item === "string") {
    return { text: item, done: false };
  }

  if (!item || typeof item !== "object") {
    return { text: "", done: false };
  }

  const obj = /** @type {Record<string, unknown>} */ (item);

  return {
    text: String(obj.text || obj.name || ""),
    done: Boolean(obj.done)
  };
}

/** @type {ListKey[]} */
const listKeys = ["tasks", "shopping", "plans"];

listKeys.forEach(key => {
  data[key] = data[key].map(cleanItem);
});

data.expenses = data.expenses
  .filter(item => item && typeof item === "object")
  .map(item => ({
    name: String(item.name || ""),
    amount: Number(item.amount) || 0
  }));

data.health = data.health
  .filter(item => item && typeof item === "object")
  .map(item => ({
    type: item.type === "temperature" ? "temperature" : "weight",
    value: Number(item.value) || 0,
    date: String(item.date || new Date().toISOString())
  }));

// SAVE

function saveData() {
  try {
    localStorage.setItem("zarooratData", JSON.stringify(data));
    updateDashboard();
  } catch (error) {
    alert("Storage full. Please download a backup.");
  }
}

// HTML SECURITY

/** @param {unknown} value
 * @returns {string}
 */
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char] || char);
}

// DASHBOARD

function updateDashboard() {
  const taskCount = document.getElementById("taskCount");
  const shopCount = document.getElementById("shopCount");
  const expenseTotal = document.getElementById("expenseTotal");

  if (taskCount) {
    taskCount.textContent = String(
      data.tasks.filter(item => !item.done).length
    );
  }

  if (shopCount) {
    shopCount.textContent = String(
      data.shopping.filter(item => !item.done).length
    );
  }

  const total = data.expenses.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  if (expenseTotal) {
    expenseTotal.textContent =
      "Rs. " + total.toLocaleString("en-PK");
  }
}

// CLOCK

function updateClock() {
  const now = new Date();

  const today = document.getElementById("today");
  const clock = document.getElementById("clock");

  if (today) {
    today.textContent = now.toLocaleDateString("en-PK", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  if (clock) {
    clock.textContent = now.toLocaleTimeString("en-PK");
  }
}

// TITLES

/** @param {SectionKey} section
 * @returns {string}
 */
function getTitle(section) {
  /** @type {Record<SectionKey, [string, string]>} */
  const titles = {
    home: ["Dashboard", "ہوم"],
    tasks: ["Daily Tasks", "روزانہ کے کام"],
    shopping: ["Shopping List", "خریداری کی فہرست"],
    expenses: ["Expenses", "اخراجات"],
    planner: ["Daily Planner", "روزانہ کا منصوبہ"],
    health: ["Health Tracker", "صحت کا ریکارڈ"]
  };

  return titles[section][urdu ? 1 : 0];
}

// NAVIGATION

/** @param {SectionKey} section */
function showSection(section) {
  currentSection = section;

  const sectionTitle = document.getElementById("sectionTitle");
  const content = document.getElementById("content");

  if (!sectionTitle || !content) return;

  sectionTitle.textContent = getTitle(section);

  if (section === "home") {
    content.innerHTML = urdu
      ? '<p class="muted">شروع کرنے کے لیے کوئی سہولت منتخب کریں۔</p>'
      : '<p class="muted">Choose a service to get started.</p>';
    return;
  }

  if (section === "tasks") {
    renderList(
      "tasks",
      urdu ? "نیا کام لکھیں..." : "Write a new task...",
      urdu ? "کام شامل کریں" : "Add Task"
    );
  }

  if (section === "shopping") {
    renderList(
      "shopping",
      urdu ? "خریداری کی چیز لکھیں..." : "Enter shopping item...",
      urdu ? "چیز شامل کریں" : "Add Item"
    );
  }

  if (section === "planner") {
    renderList(
      "plans",
      urdu ? "اپنا منصوبہ لکھیں..." : "Write your daily plan...",
      urdu ? "منصوبہ شامل کریں" : "Add Plan"
    );
  }

  if (section === "expenses") renderExpenses();

  if (section === "health") renderHealth();
}

// LISTS

/**
 * @param {ListKey} key
 * @param {string} placeholder
 * @param {string} buttonText
 */
function renderList(key, placeholder, buttonText) {
  let html = `
    <input class="field" id="newEntry"
      placeholder="${escapeHTML(placeholder)}"
      onkeydown="if(event.key==='Enter') addEntry('${key}')">

    <button class="add-btn" onclick="addEntry('${key}')">
      + ${escapeHTML(buttonText)}
    </button>
  `;

  data[key].forEach((item, index) => {
    html += `
      <div class="entry ${item.done ? "done" : ""}">
        <span class="entry-text">${escapeHTML(item.text)}</span>

        <button class="small-btn"
          onclick="toggleEntry('${key}',${index})">
          ${item.done ? "↶" : "✓"}
        </button>

        <button class="small-btn delete"
          onclick="deleteEntry('${key}',${index})">✕</button>
      </div>
    `;
  });

  if (!data[key].length) {
    html += `<p class="empty">No entries yet.</p>`;
  }

  const content = document.getElementById("content");
  if (content) content.innerHTML = html;
}

/** @param {ListKey} key */
function addEntry(key) {
  const input = /** @type {HTMLInputElement|null} */ (
    document.getElementById("newEntry")
  );

  if (!input) return;

  const value = input.value.trim();

  if (!value) {
    alert("Please enter something first.");
    return;
  }

  data[key].push({
    text: value,
    done: false
  });

  saveData();
  showSection(currentSection);
}

/**
 * @param {ListKey} key
 * @param {number} index
 */
function toggleEntry(key, index) {
  if (!data[key][index]) return;

  data[key][index].done = !data[key][index].done;

  saveData();
  showSection(currentSection);
}

/**
 * @param {ListKey} key
 * @param {number} index
 */
function deleteEntry(key, index) {
  if (!confirm("Delete this entry?")) return;

  data[key].splice(index, 1);

  saveData();
  showSection(currentSection);
}

// EXPENSES

function renderExpenses() {
  let html = `
    <input class="field" id="expenseName"
      placeholder="Expense name">

    <input class="field" id="expenseAmount"
      type="number" min="0.01" step="0.01"
      placeholder="Amount in Rs.">

    <button class="add-btn" onclick="addExpense()">
      + Add Expense
    </button>
  `;

  let total = 0;

  data.expenses.forEach((item, index) => {
    const amount = Number(item.amount) || 0;
    total += amount;

    html += `
      <div class="entry">
        <span class="entry-text">${escapeHTML(item.name)}</span>
        <b>Rs. ${amount.toLocaleString("en-PK")}</b>

        <button class="small-btn delete"
          onclick="deleteExpense(${index})">✕</button>
      </div>
    `;
  });

  html += `
    <h3 class="total">
      Total: Rs. ${total.toLocaleString("en-PK")}
    </h3>
  `;

  const content = document.getElementById("content");
  if (content) content.innerHTML = html;
}

function addExpense() {
  const nameInput = /** @type {HTMLInputElement|null} */ (
    document.getElementById("expenseName")
  );

  const amountInput = /** @type {HTMLInputElement|null} */ (
    document.getElementById("expenseAmount")
  );

  if (!nameInput || !amountInput) return;

  const name = nameInput.value.trim();
  const amount = Number(amountInput.value);

  if (!name || !Number.isFinite(amount) || amount <= 0) {
    alert("Enter expense name and a valid amount.");
    return;
  }

  data.expenses.push({ name, amount });

  saveData();
  showSection("expenses");
}

/** @param {number} index */
function deleteExpense(index) {
  if (!confirm("Delete this expense?")) return;

  data.expenses.splice(index, 1);

  saveData();
  showSection("expenses");
}

// HEALTH TRACKER

function renderHealth() {
  let html = `
    <h3>⚖️ Weight Record</h3>

    <input class="field"
      id="weightValue"
      type="number"
      min="1"
      max="500"
      step="0.1"
      placeholder="Enter weight in kg">

    <button class="add-btn" onclick="addHealth('weight')">
      + Save Weight
    </button>

    <h3 style="margin-top:22px">🌡️ Body Temperature</h3>

    <input class="field"
      id="temperatureValue"
      type="number"
      min="25"
      max="45"
      step="0.1"
      placeholder="Enter temperature in °C">

    <button class="add-btn" onclick="addHealth('temperature')">
      + Save Temperature
    </button>

    <h3 style="margin-top:25px">📋 Health History</h3>
  `;

  if (!data.health.length) {
    html += `<p class="empty">No health records yet.</p>`;
  }

  data.health.forEach((item, index) => {
    const isWeight = item.type === "weight";
    const date = new Date(item.date);

    const dateText = isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleString();

    html += `
      <div class="entry">
        <span class="entry-text">
          ${isWeight ? "⚖️ Weight" : "🌡️ Temperature"}:
          <b>${item.value} ${isWeight ? "kg" : "°C"}</b>
          <small style="display:block">
            ${escapeHTML(dateText)}
          </small>
        </span>

        <button class="small-btn delete"
          onclick="deleteHealth(${index})">✕</button>
      </div>
    `;
  });

  const content = document.getElementById("content");
  if (content) content.innerHTML = html;
}

/** @param {"weight"|"temperature"} type */
function addHealth(type) {
  const input = /** @type {HTMLInputElement|null} */ (
    document.getElementById(
      type === "weight" ? "weightValue" : "temperatureValue"
    )
  );

  if (!input) return;

  const value = Number(input.value);

  if (
    !Number.isFinite(value) ||
    (type === "weight" && (value < 1 || value > 500)) ||
    (type === "temperature" && (value < 25 || value > 45))
  ) {
    alert(
      type === "weight"
        ? "Enter a valid weight in kg."
        : "Enter a valid temperature in °C."
    );
    return;
  }

  data.health.push({
    type,
    value,
    date: new Date().toISOString()
  });

  saveData();
  showSection("health");
}

/** @param {number} index */
function deleteHealth(index) {
  if (!confirm("Delete this health record?")) return;

  data.health.splice(index, 1);

  saveData();
  showSection("health");
}

// SEARCH

function searchEntries() {
  const searchInput = /** @type {HTMLInputElement|null} */ (
    document.getElementById("searchInput")
  );

  if (!searchInput) return;

  const query = searchInput.value.trim().toLowerCase();

  if (!query) {
    showSection(currentSection);
    return;
  }

  /** @type {string[]} */
  let results = [];

  listKeys.forEach(key => {
    data[key].forEach(item => {
      if (item.text.toLowerCase().includes(query)) {
        results.push(item.text);
      }
    });
  });

  data.expenses.forEach(item => {
    if (item.name.toLowerCase().includes(query)) {
      results.push(item.name + " — Rs. " + item.amount);
    }
  });

  data.health.forEach(item => {
    const label =
      item.type === "weight" ? "Weight" : "Temperature";

    const result = label + ": " + item.value;

    if (result.toLowerCase().includes(query)) {
      results.push(result);
    }
  });

  const sectionTitle = document.getElementById("sectionTitle");
  const content = document.getElementById("content");

  if (sectionTitle) {
    sectionTitle.textContent = "Search Results";
  }

  if (content) {
    content.innerHTML = results.length
      ? results.map(item =>
          `<div class="entry">${escapeHTML(item)}</div>`
        ).join("")
      : `<p class="empty">No results found.</p>`;
  }
}

// LANGUAGE

function toggleLanguage() {
  urdu = !urdu;

  const lang = document.querySelector(".lang");
  if (lang) lang.textContent = urdu ? "English" : "اردو";

  const translations = {
    greeting: urdu ? "خوش آمدید" : "WELCOME BACK",
    welcomeTitle: urdu ? "آج کا دن بہترین بنائیں۔" : "Make today count.",
    taskStat: urdu ? "کام" : "TASKS",
    shopStat: urdu ? "خریداری" : "SHOPPING",
    expenseStat: urdu ? "اخراجات" : "EXPENSES",
    servicesTitle: urdu ? "آپ کی سہولیات" : "YOUR SERVICES",
    taskCard: urdu ? "روزانہ کے کام" : "Daily Tasks",
    shopCard: urdu ? "خریداری کی فہرست" : "Shopping List",
    expenseCard: urdu ? "اخراجات" : "Expenses",
    plannerCard: urdu ? "روزانہ کا منصوبہ" : "Daily Planner"
  };

  Object.entries(translations).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  showSection(currentSection);
}

// BACKUP

function downloadBackup() {
  const backup = JSON.stringify(data, null, 2);

  const blob = new Blob([backup], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "zaroorat-backup.json";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// RESTORE

/** @param {Event} event */
function restoreBackup(event) {
  const input = /** @type {HTMLInputElement} */ (event.target);

  const file = input.files && input.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = function() {
    try {
      const backup = JSON.parse(String(reader.result));

      if (!backup || typeof backup !== "object") {
        throw new Error("Invalid backup");
      }

      const source = /** @type {Record<string, any>} */ (backup);

      ["tasks", "shopping", "expenses", "plans", "health"].forEach(key => {
        if (
          source[key] !== undefined &&
          !Array.isArray(source[key])
        ) {
          throw new Error("Invalid backup");
        }
      });

      data = {
        tasks: (source.tasks || []).map(cleanItem),

        shopping: (
          source.shopping || source.items || []
        ).map(cleanItem),

        plans: (source.plans || []).map(cleanItem),

        expenses: (source.expenses || []).map(
          /** @param {any} item */
          item => ({
            name: String(item.name || ""),
            amount: Number(item.amount) || 0
          })
        ),

        health: (source.health || []).map(
          /** @param {any} item */
          item => ({
            type:
              item.type === "temperature"
                ? "temperature"
                : "weight",
            value: Number(item.value) || 0,
            date: String(
              item.date || new Date().toISOString()
            )
          })
        )
      };

      saveData();
      showSection("home");

      alert("Backup restored successfully!");

    } catch (error) {
      alert("This backup file is not valid.");
    }

    input.value = "";
  };

  reader.readAsText(file);
}

// CLEAR DATA

function clearAllData() {
  if (!confirm("Are you sure? This will delete all app data.")) {
    return;
  }

  if (!confirm("Last warning: Delete everything?")) {
    return;
  }

  data = {
    tasks: [],
    shopping: [],
    expenses: [],
    plans: [],
    health: []
  };

  saveData();
  showSection("home");
}

// START APP

updateClock();
updateDashboard();

setInterval(updateClock, 1000);

showSection("home");
