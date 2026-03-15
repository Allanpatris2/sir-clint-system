/**
 * Client-side logic for Electricity Consumption Monitoring.
 * Uses a backend API to store user session and history.
 */

const api = {
  base: "/api",
  fetch: async (path, options = {}) => {
    const res = await fetch(`${api.base}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      const message = json?.error || res.statusText;
      throw new Error(message);
    }

    return res.json();
  },
  login: (username, password) => api.fetch("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) }),
  logout: () => api.fetch("/auth/logout", { method: "POST" }),
  me: () => api.fetch("/auth/me"),
  getHistory: () => api.fetch("/history"),
  upsertHistory: (entry) => api.fetch("/history", { method: "POST", body: JSON.stringify(entry) }),
  removeHistory: (month, year) => api.fetch(`/history?month=${month}&year=${year}`, { method: "DELETE" }),
};

function $(selector) {
  return document.querySelector(selector);
}

function showMessage(element, message) {
  if (!element) return;
  element.textContent = message;
  element.style.display = message ? "block" : "none";
}

async function ensureAuthenticated() {
  try {
    const { user } = await api.me();
    return user;
  } catch (err) {
    window.location.replace("main.html");
    return null;
  }
}

async function onLoginSubmit(event) {
  event.preventDefault();

  const userInput = $("#username").value.trim();
  const passInput = $("#password").value.trim();
  const errorEl = $("#login-error");

  if (!userInput || !passInput) {
    showMessage(errorEl, "Enter a username and password to continue.");
    return;
  }

  try {
    await api.login(userInput, passInput);
    window.location.replace("dashboard.html");
  } catch (err) {
    showMessage(errorEl, err.message);
  }
}

async function onLogout() {
  try {
    await api.logout();
  } finally {
    window.location.replace("main.html");
  }
}

function formatMonthEntry(entry) {
  return new Date(entry.year, entry.month - 1).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
}

function updateTotals(history) {
  const totalKwh = history.reduce((sum, row) => sum + Number(row.kwh || 0), 0);
  const totalCost = history.reduce((sum, row) => sum + Number(row.cost || 0), 0);

  $("#total-kwh").textContent = totalKwh.toLocaleString();
  $("#total-cost").textContent = `$${totalCost.toFixed(2)}`;
}

async function renderDashboard() {
  const user = await ensureAuthenticated();
  if (!user) return;

  $("#welcome").textContent = `Welcome back, ${user.username}!`;
  $("#current-date").textContent = new Date().toLocaleDateString();

  const { history } = await api.getHistory();
  const sorted = history.slice().sort((a, b) => {
    const da = new Date(a.year, a.month - 1);
    const db = new Date(b.year, b.month - 1);
    return db - da;
  });

  const tableBody = $("#history-body");
  tableBody.innerHTML = "";

  if (sorted.length === 0) {
    tableBody.innerHTML =
      "<tr><td colspan=4 class=small>No consumption history found. Add a month to start tracking.</td></tr>";
  } else {
    sorted.forEach((entry) => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>${formatMonthEntry(entry)}</td>
        <td>${Number(entry.kwh).toLocaleString()} kWh</td>
        <td>$${Number(entry.cost).toFixed(2)}</td>
        <td><button class="btn btn-secondary" type="button" data-month="${entry.month}" data-year="${entry.year}">Remove</button></td>
      `;

      tableBody.appendChild(row);
    });
  }

  updateTotals(sorted);
}

async function onAddEntry(event) {
  event.preventDefault();

  const month = Number($("#month").value);
  const year = Number($("#year").value);
  const kwh = Number($("#kwh").value);
  const cost = Number($("#cost").value);
  const error = $("#dashboard-error");

  if (!month || !year || !kwh || !cost) {
    showMessage(error, "Please fill in all fields with valid numbers.");
    return;
  }

  try {
    await api.upsertHistory({ month, year, kwh, cost });
    showMessage(error, "");
    $("#entry-form").reset();
    await renderDashboard();
  } catch (err) {
    showMessage(error, err.message);
  }
}

async function onRemoveEntry(event) {
  const button = event.target.closest("button[data-month]");
  if (!button) return;

  const month = Number(button.getAttribute("data-month"));
  const year = Number(button.getAttribute("data-year"));

  await api.removeHistory(month, year);
  await renderDashboard();
}

function createMonthOptions() {
  const select = $("#month");
  if (!select) return;

  const monthNames = Array.from({ length: 12 }, (_, i) =>
    new Date(0, i).toLocaleString("default", { month: "long" })
  );

  select.innerHTML = monthNames
    .map((m, i) => `<option value="${i + 1}">${m}</option>`)
    .join("\n");
}

function createYearOptions(range = 4) {
  const select = $("#year");
  if (!select) return;

  const now = new Date();
  const base = now.getFullYear();
  const years = Array.from({ length: range }, (_, i) => base - i);

  select.innerHTML = years.map((y) => `<option value="${y}">${y}</option>`).join("\n");
}

async function init() {
  const bodyId = document.body.id;

  if (bodyId === "login") {
    const form = $("#login-form");
    form?.addEventListener("submit", onLoginSubmit);
  }

  if (bodyId === "dashboard") {
    $("#logout-btn")?.addEventListener("click", onLogout);
    $("#entry-form")?.addEventListener("submit", onAddEntry);
    $("#history-table")?.addEventListener("click", onRemoveEntry);

    createMonthOptions();
    createYearOptions(5);
    await renderDashboard();
  }
}

window.addEventListener("DOMContentLoaded", init);
