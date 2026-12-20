"use strict";

(() => {
  const STORAGE_KEY = "pesas-mart-ke-v1";
  const categories = {
    income: ["Salary", "Business", "Freelance", "Gift", "Other income"],
    expense: ["Food & groceries", "Transport", "Housing", "Utilities", "Shopping", "Health", "Education", "Entertainment", "Other"],
    mpesa: ["Send money", "Receive money", "Paybill", "Buy goods", "Airtime", "Other M-Pesa"]
  };
  const categoryColors = ["#19805a", "#e7a075", "#8e7fc0", "#78aebe", "#e0bf67", "#da7f86", "#88a46d", "#a9aeb4", "#c5a18a"];
  const categoryIcons = { "Food & groceries": "⌂", Transport: "↗", Housing: "⌂", Utilities: "ϟ", Shopping: "◇", Health: "+", Education: "▤", Entertainment: "♫", Salary: "↙", Business: "▥", Freelance: "✳", "Send money": "↗", "Receive money": "↙", Paybill: "▣", "Buy goods": "▣", Airtime: "◉" };
  const seed = {
    transactions: [
      { id: "seed-1", type: "income", category: "Salary", description: "Monthly salary", amount: 85000, date: isoDate(-1), createdAt: 1 },
      { id: "seed-2", type: "expense", category: "Food & groceries", description: "Naivas supermarket", amount: 4350, date: isoDate(-1), createdAt: 2 },
      { id: "seed-3", type: "mpesa", direction: "out", category: "Send money", description: "Send to Wanjiku", amount: 2500, phone: "0712 345 678", date: isoDate(-2), createdAt: 3 },
      { id: "seed-4", type: "expense", category: "Transport", description: "Matatu & Bolt", amount: 1250, date: isoDate(-3), createdAt: 4 },
      { id: "seed-5", type: "mpesa", direction: "in", category: "Receive money", description: "From Mum", amount: 3000, phone: "", date: isoDate(-4), createdAt: 5 },
      { id: "seed-6", type: "expense", category: "Utilities", description: "KPLC tokens", amount: 2000, date: isoDate(-7), createdAt: 6 },
      { id: "seed-7", type: "expense", category: "Entertainment", description: "Movie night", amount: 1800, date: isoDate(-9), createdAt: 7 },
      { id: "seed-8", type: "income", category: "Freelance", description: "Logo design project", amount: 12000, date: isoDate(-13), createdAt: 8 },
      { id: "seed-9", type: "expense", category: "Housing", description: "Monthly rent", amount: 25000, date: isoDate(-16), createdAt: 9 },
      { id: "seed-10", type: "mpesa", direction: "out", category: "Paybill", description: "Internet subscription", amount: 3000, phone: "", date: isoDate(-18), createdAt: 10 },
      { id: "seed-11", type: "expense", category: "Health", description: "Pharmacy", amount: 950, date: isoDate(-22), createdAt: 11 }
    ],
    goals: [
      { id: "goal-1", name: "Emergency fund", target: 100000, saved: 42000, targetDate: "" },
      { id: "goal-2", name: "Coast getaway", target: 45000, saved: 18750, targetDate: "" }
    ]
  };
  let state = loadState();
  let activeFilter = "all";
  let selectedGoalId = null;
  let toastTimer;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const prettyAmount = (number) => `KSh ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(Math.round(number || 0))}`;
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  function localISO(date = new Date()) {
    const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return adjusted.toISOString().slice(0, 10);
  }
  function isoDate(dayOffset = 0) { const date = new Date(); date.setDate(date.getDate() + dayOffset); return localISO(date); }
  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return structuredClone(seed);
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.goals)) throw new Error("Invalid saved data");
      return parsed;
    } catch (error) {
      console.error("Could not load saved PesaSmart data:", error);
      return structuredClone(seed);
    }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (error) { console.error("Could not save PesaSmart data:", error); showToast("Could not save changes on this device."); }
  }
  function isCurrentMonth(date) {
    const parsed = new Date(`${date}T12:00:00`);
    const now = new Date();
    return parsed.getFullYear() === now.getFullYear() && parsed.getMonth() === now.getMonth();
  }
  function monthDate(date) { return new Date(`${date}T12:00:00`); }
  function displayDate(date) { return monthDate(date).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }); }
  function currentTransactions() { return state.transactions.filter((item) => isCurrentMonth(item.date)); }
  function amountFor(item) {
    if (item.type === "income" || (item.type === "mpesa" && item.direction === "in")) return item.amount;
    return -item.amount;
  }
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  function openModal(id) {
    const modal = document.getElementById(id);
    modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
    const focusTarget = $("input:not([type=radio]), select, button", modal);
    setTimeout(() => focusTarget?.focus(), 30);
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
  }
  function setView(view) {
    const pageNames = { overview: "Overview", transactions: "Transactions", mpesa: "M-Pesa records", savings: "Savings goals" };
    $$(".page-section").forEach((section) => section.classList.toggle("active", section.id === `${view}View`));
    $$(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
    $("#pageName").textContent = pageNames[view] || pageNames.overview;
    $("#sidebar").classList.remove("open");
    if (view === "transactions") renderTransactions();
    if (view === "mpesa") renderMpesa();
    if (view === "savings") renderGoals();
  }
  function fillCategories(type) {
    const select = $("#transactionCategory");
    select.innerHTML = categories[type].map((item) => `<option value="${escapeHTML(item)}">${escapeHTML(item)}</option>`).join("");
    const mpesa = type === "mpesa";
    $("#mpesaDirectionWrap").hidden = !mpesa;
    $("#phoneField").hidden = !mpesa;
    $("#transactionModalTitle").textContent = mpesa ? "Add an M-Pesa record" : "Add a transaction";
  }
  function transactionIcon(item) {
    const icon = item.type === "mpesa" ? "M" : (categoryIcons[item.category] || (item.type === "income" ? "↙" : "•"));
    return `<span class="activity-icon ${item.type}">${icon}</span>`;
  }
  function sortedTransactions(items = state.transactions) {
    return [...items].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  }
  function renderSummary() {
    const monthItems = currentTransactions();
    const income = monthItems.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
    const expenses = monthItems.filter((item) => item.type === "expense" || (item.type === "mpesa" && item.direction === "out")).reduce((sum, item) => sum + item.amount, 0);
    const saved = state.goals.reduce((sum, goal) => sum + goal.saved, 0);
    $("#totalBalance").textContent = prettyAmount(income - expenses);
    $("#balanceNote").textContent = income - expenses >= 0 ? "You’re in the green this month" : "Expenses are higher than income";
    $("#incomeTotal").textContent = prettyAmount(income);
    $("#expenseTotal").textContent = prettyAmount(expenses);
    $("#incomeCount").textContent = `${monthItems.filter((item) => item.type === "income").length} records`;
    $("#expenseCount").textContent = `${monthItems.filter((item) => item.type === "expense" || (item.type === "mpesa" && item.direction === "out")).length} records`;
    $("#savedTotal").textContent = prettyAmount(saved);
    $("#goalCount").textContent = `${state.goals.length} active ${state.goals.length === 1 ? "goal" : "goals"}`;
    $("#chartBalance").textContent = prettyAmount(income - expenses);
    $("#donutTotal").textContent = prettyAmount(expenses);
    const mpesaItems = monthItems.filter((item) => item.type === "mpesa");
    $("#mpesaIn").textContent = prettyAmount(mpesaItems.filter((item) => item.direction === "in").reduce((sum, item) => sum + item.amount, 0));
    $("#mpesaOut").textContent = prettyAmount(mpesaItems.filter((item) => item.direction === "out").reduce((sum, item) => sum + item.amount, 0));
    $("#mpesaCount").textContent = `${mpesaItems.length}`;
    $("#savingsPageTotal").textContent = prettyAmount(saved);
    $("#savingsHeadline").textContent = saved > 0 ? "Every shilling moves you closer." : "Every shilling moves you closer.";
    $("#savingsSubhead").textContent = state.goals.length ? `You’re building ${state.goals.length} ${state.goals.length === 1 ? "goal" : "goals"} one step at a time.` : "Create a goal and start making progress.";
  }
  function renderActivity() {
    const container = $("#recentActivity");
    const items = sortedTransactions().slice(0, 4);
    if (!items.length) { container.innerHTML = '<div class="empty-state">No transactions yet. Add one to get started.</div>'; return; }
    container.innerHTML = items.map((item) => `<div class="activity-row">${transactionIcon(item)}<div class="activity-copy"><strong>${escapeHTML(item.description)}</strong><span>${escapeHTML(item.category)} · ${displayDate(item.date)}</span></div><span class="activity-amount ${amountFor(item) < 0 ? "negative" : ""}">${amountFor(item) > 0 ? "+" : "−"}${prettyAmount(item.amount).replace("KSh ", "KSh ")}</span></div>`).join("");
  }
  function renderGoalPreview() {
    const container = $("#goalPreview"), goals = state.goals.slice(0, 2);
    if (!goals.length) { container.innerHTML = '<div class="empty-state">Your next big thing starts with a goal.</div>'; return; }
    container.innerHTML = goals.map((goal) => {
      const percent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
      return `<div class="goal-preview"><span class="goal-emoji">✳</span><div class="goal-preview-main"><div class="goal-preview-top"><strong>${escapeHTML(goal.name)}</strong><span>${percent}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><div class="goal-meta"><span>${prettyAmount(goal.saved)} saved</span><span>${prettyAmount(goal.target)}</span></div></div></div>`;
    }).join("");
  }
  function renderTransactions() {
    const query = $("#transactionSearch").value.trim().toLowerCase();
    const items = sortedTransactions().filter((item) => {
      const filterMatch = activeFilter === "all" || item.type === activeFilter;
      const searchMatch = !query || [item.description, item.category, item.phone, item.type].join(" ").toLowerCase().includes(query);
      return filterMatch && searchMatch;
    });
    const container = $("#transactionsList");
    if (!items.length) { container.innerHTML = '<div class="empty-state">No transactions match. Try another filter or add a new transaction.</div>'; return; }
    container.innerHTML = `<div class="table-head"><span>TRANSACTION</span><span>CATEGORY</span><span>TYPE</span><span>DATE</span><span style="text-align:right">AMOUNT</span><span></span></div>` + items.map((item) => {
      const label = item.type === "mpesa" ? `M-Pesa ${item.direction === "in" ? "received" : "sent"}` : item.type;
      return `<div class="transaction-row"><div class="transaction-description">${transactionIcon(item)}<div class="transaction-title"><strong>${escapeHTML(item.description)}</strong><span>${item.phone ? `M-Pesa · ${escapeHTML(item.phone)}` : escapeHTML(label)}</span></div></div><span class="transaction-category">${escapeHTML(item.category)}</span><span><span class="transaction-type ${item.type}">${escapeHTML(label)}</span></span><span class="transaction-date">${displayDate(item.date)}</span><span class="transaction-value ${amountFor(item) < 0 ? "negative" : ""}">${amountFor(item) > 0 ? "+" : "−"}${prettyAmount(item.amount)}</span><button class="delete-transaction" data-delete-transaction="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.description)}">×</button></div>`;
    }).join("");
  }
  function renderMpesa() {
    const items = sortedTransactions().filter((item) => item.type === "mpesa");
    const container = $("#mpesaList");
    if (!items.length) { container.innerHTML = '<div class="empty-state">No M-Pesa records yet. Add one to keep a manual record.</div>'; return; }
    container.innerHTML = `<div class="table-head"><span>TRANSACTION</span><span>CATEGORY</span><span>TYPE</span><span>DATE</span><span style="text-align:right">AMOUNT</span><span></span></div>` + items.map((item) => {
      const label = item.direction === "in" ? "Received" : "Sent";
      return `<div class="transaction-row"><div class="transaction-description">${transactionIcon(item)}<div class="transaction-title"><strong>${escapeHTML(item.description)}</strong><span>${item.phone ? escapeHTML(item.phone) : "Manual M-Pesa record"}</span></div></div><span class="transaction-category">${escapeHTML(item.category)}</span><span><span class="transaction-type mpesa">${label}</span></span><span class="transaction-date">${displayDate(item.date)}</span><span class="transaction-value ${item.direction === "out" ? "negative" : ""}">${item.direction === "in" ? "+" : "−"}${prettyAmount(item.amount)}</span><button class="delete-transaction" data-delete-transaction="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.description)}">×</button></div>`;
    }).join("");
  }
  function renderGoals() {
    const container = $("#goalsGrid");
    if (!state.goals.length) { container.innerHTML = '<div class="panel empty-state">No savings goals yet. Create one to start building toward something you want.</div>'; return; }
    container.innerHTML = state.goals.map((goal) => {
      const percent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
      const complete = goal.saved >= goal.target;
      return `<article class="goal-card"><div class="goal-card-top"><span class="goal-emoji">✳</span><div class="goal-card-title"><h3>${escapeHTML(goal.name)}</h3><span>${goal.targetDate ? `Target date · ${displayDate(goal.targetDate)}` : "A goal worth saving for"}</span></div><button class="goal-options" data-delete-goal="${escapeHTML(goal.id)}" aria-label="Delete ${escapeHTML(goal.name)}">•••</button></div><div class="goal-amounts"><strong>${prettyAmount(goal.saved)}</strong><span>of ${prettyAmount(goal.target)}</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><div class="goal-meta"><span>${percent}% complete</span><span>${prettyAmount(Math.max(0, goal.target - goal.saved))} to go</span></div><div class="goal-card-actions">${complete ? '<span class="goal-complete">✦ Goal reached</span>' : '<button class="button button-primary" data-contribute="${escapeHTML(goal.id)}">＋ Add savings</button>'}<span style="color:#9aa39b;font-size:8px">${complete ? "Fantastic work!" : `${Math.max(1, Math.ceil((goal.target - goal.saved) / 1000))} small steps away`}</span></div></article>`;
    }).join("");
  }
  function renderCharts() {
    drawCashflow();
    drawSpending();
  }
  function prepareCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d"); ctx.scale(ratio, ratio);
    return { ctx, width: rect.width, height: rect.height };
  }
  function drawCashflow() {
    const canvas = $("#cashflowChart"), setup = prepareCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => new Date(now.getFullYear(), now.getMonth() - 5 + index, 1));
    const points = months.map((month) => {
      const items = state.transactions.filter((item) => { const date = monthDate(item.date); return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth(); });
      return {
        income: items.filter((item) => item.type === "income" || (item.type === "mpesa" && item.direction === "in")).reduce((sum, item) => sum + item.amount, 0),
        expense: items.filter((item) => item.type === "expense" || (item.type === "mpesa" && item.direction === "out")).reduce((sum, item) => sum + item.amount, 0),
        label: month.toLocaleDateString("en-KE", { month: "short" })
      };
    });
    const max = Math.max(1000, ...points.flatMap((item) => [item.income, item.expense])) * 1.14;
    const left = 39, right = 7, top = 7, bottom = 22;
    const plotW = width - left - right, plotH = height - top - bottom;
    ctx.clearRect(0, 0, width, height); ctx.font = "9px DM Sans, sans-serif"; ctx.textBaseline = "middle";
    for (let i = 0; i <= 3; i++) {
      const y = top + plotH * i / 3;
      ctx.strokeStyle = "#edf0ed"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(width - right, y); ctx.stroke();
      const amount = max * (1 - i / 3);
      ctx.fillStyle = "#9ca59e"; ctx.textAlign = "right";
      ctx.fillText(amount >= 1000 ? `${Math.round(amount / 1000)}k` : `${Math.round(amount)}`, left - 7, y);
    }
    const group = plotW / points.length, barW = Math.min(14, group * .24);
    points.forEach((point, index) => {
      const center = left + group * (index + .5);
      const incomeH = plotH * point.income / max, expenseH = plotH * point.expense / max;
      ctx.fillStyle = "#19805a"; roundRect(ctx, center - barW - 1, top + plotH - incomeH, barW, Math.max(incomeH, 2), 3);
      ctx.fillStyle = "#e7a075"; roundRect(ctx, center + 1, top + plotH - expenseH, barW, Math.max(expenseH, 2), 3);
      ctx.fillStyle = "#929b94"; ctx.textAlign = "center"; ctx.fillText(point.label, center, height - 8);
    });
  }
  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r); ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r); ctx.closePath(); ctx.fill();
  }
  function drawSpending() {
    const canvas = $("#spendingChart"), setup = prepareCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    const spending = currentTransactions().filter((item) => item.type === "expense" || (item.type === "mpesa" && item.direction === "out"));
    const grouped = spending.reduce((result, item) => { result[item.category] = (result[item.category] || 0) + item.amount; return result; }, {});
    const data = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
    const total = data.reduce((sum, [, amount]) => sum + amount, 0);
    const cx = width / 2, cy = height / 2, radius = Math.min(57, height * .42), line = 15;
    ctx.clearRect(0, 0, width, height);
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.strokeStyle = "#eff2ef"; ctx.lineWidth = line; ctx.stroke();
    let angle = -Math.PI / 2;
    if (total) data.forEach(([, amount], index) => {
      const next = angle + amount / total * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx, cy, radius, angle, next - .025); ctx.strokeStyle = categoryColors[index % categoryColors.length]; ctx.lineWidth = line; ctx.lineCap = "round"; ctx.stroke(); angle = next;
    });
    const legend = $("#categoryLegend");
    legend.innerHTML = data.length ? data.slice(0, 4).map(([name, amount], index) => `<div class="category-item"><i class="category-color" style="background:${categoryColors[index % categoryColors.length]}"></i><span>${escapeHTML(name)}</span><strong>${Math.round(amount / total * 100)}%</strong></div>`).join("") : '<div class="empty-state" style="grid-column:1/-1;padding:3px">No spending recorded this month.</div>';
  }
  function renderAll() {
    renderSummary(); renderActivity(); renderGoalPreview(); renderTransactions(); renderMpesa(); renderGoals(); renderCharts();
  }
  function setUpDate() {
    $("#monthLabel").textContent = new Date().toLocaleDateString("en-KE", { month: "long", year: "numeric" });
    $("#todayLabel").textContent = new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
    $("#transactionDate").value = localISO();
  }
  function openTransaction(type = "expense") {
    $("#transactionForm").reset(); $("#transactionDate").value = localISO(); $("#transactionError").textContent = "";
    const radio = $(`input[name="type"][value="${type}"]`); radio.checked = true;
    $$(".type-option").forEach((option) => option.classList.toggle("selected", option.dataset.typeOption === type));
    fillCategories(type); openModal("transactionModal");
  }
  function wireEvents() {
    $("#addTransactionTop").addEventListener("click", () => openTransaction());
    $("#addTransactionMobile").addEventListener("click", () => openTransaction());
    $("[data-open-transaction]").addEventListener("click", () => openTransaction());
    $("#addMpesa").addEventListener("click", () => openTransaction("mpesa"));
    $("#addGoal").addEventListener("click", () => { $("#goalForm").reset(); $("#goalError").textContent = ""; openModal("goalModal"); });
    $("#addGoalInline").addEventListener("click", () => { $("#goalForm").reset(); $("#goalError").textContent = ""; openModal("goalModal"); });
    $("#menuToggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
    $$(".nav-link, [data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
    $$(".type-option").forEach((option) => option.addEventListener("click", () => {
      const type = option.dataset.typeOption; $(`input[name="type"][value="${type}"]`).checked = true;
      $$(".type-option").forEach((item) => item.classList.toggle("selected", item === option)); fillCategories(type);
    }));
    $$("[data-close-modal]").forEach((button) => button.addEventListener("click", () => closeModal(button.closest(".modal-backdrop"))));
    $$(".modal-backdrop").forEach((backdrop) => backdrop.addEventListener("click", (event) => { if (event.target === backdrop) closeModal(backdrop); }));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { $$(".modal-backdrop.open").forEach(closeModal); $("#sidebar").classList.remove("open"); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); $("#transactionSearch").focus(); setView("transactions"); }
    });
    $("#transactionForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget), type = form.get("type");
      const amount = Number(form.get("amount")), description = String(form.get("description")).trim();
      const date = String(form.get("date"));
      if (!Number.isSafeInteger(amount) || amount <= 0) { $("#transactionError").textContent = "Enter an amount greater than zero."; return; }
      if (!description || !date || date > localISO()) { $("#transactionError").textContent = "Add a description and a valid date (today or earlier)."; return; }
      state.transactions.push({
        id: crypto.randomUUID(), type, category: String(form.get("category")), description, amount, date,
        direction: type === "mpesa" ? String(form.get("direction")) : undefined,
        phone: type === "mpesa" ? String(form.get("phone") || "").trim() : "",
        createdAt: Date.now()
      });
      persist(); renderAll(); closeModal($("#transactionModal")); showToast(type === "mpesa" ? "M-Pesa record added." : "Transaction saved.");
    });
    $("#goalForm").addEventListener("submit", (event) => {
      event.preventDefault(); const form = new FormData(event.currentTarget);
      const name = String(form.get("name")).trim(), target = Number(form.get("target")), saved = Number(form.get("saved") || 0);
      if (!name || !Number.isSafeInteger(target) || target <= 0 || !Number.isSafeInteger(saved) || saved < 0) { $("#goalError").textContent = "Enter a goal name and valid amounts."; return; }
      if (saved > target) { $("#goalError").textContent = "Your opening amount can’t be higher than your target."; return; }
      state.goals.push({ id: crypto.randomUUID(), name, target, saved, targetDate: String(form.get("targetDate") || "") });
      persist(); renderAll(); closeModal($("#goalModal")); showToast("Your savings goal is ready.");
    });
    $("#contributeForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const amount = Number(new FormData(event.currentTarget).get("amount")), goal = state.goals.find((item) => item.id === selectedGoalId);
      if (!goal || !Number.isSafeInteger(amount) || amount <= 0) { $("#contributeError").textContent = "Enter a valid amount to add."; return; }
      goal.saved = Math.min(goal.target, goal.saved + amount);
      persist(); renderAll(); closeModal($("#contributeModal")); showToast(goal.saved >= goal.target ? "Goal reached—congratulations!" : "Savings added to your goal.");
    });
    $("#transactionSearch").addEventListener("input", renderTransactions);
    $$(".filter-tab").forEach((tab) => tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter; $$(".filter-tab").forEach((item) => item.classList.toggle("active", item === tab)); renderTransactions();
    }));
    document.addEventListener("click", (event) => {
      const deleteTransaction = event.target.closest("[data-delete-transaction]");
      if (deleteTransaction) {
        const transaction = state.transactions.find((item) => item.id === deleteTransaction.dataset.deleteTransaction);
        if (transaction && confirm(`Delete “${transaction.description}”? This can’t be undone.`)) {
          state.transactions = state.transactions.filter((item) => item.id !== transaction.id); persist(); renderAll(); showToast("Transaction deleted.");
        }
      }
      const contribute = event.target.closest("[data-contribute]");
      if (contribute) {
        selectedGoalId = contribute.dataset.contribute;
        const goal = state.goals.find((item) => item.id === selectedGoalId);
        if (goal) {
          $("#contributeGoalName").textContent = `${goal.name} · ${prettyAmount(Math.max(0, goal.target - goal.saved))} left to reach your goal`;
          $("#contributeError").textContent = ""; $("#contributeForm").reset(); openModal("contributeModal");
        }
      }
      const deleteGoal = event.target.closest("[data-delete-goal]");
      if (deleteGoal) {
        const goal = state.goals.find((item) => item.id === deleteGoal.dataset.deleteGoal);
        if (goal && confirm(`Delete your “${goal.name}” savings goal?`)) {
          state.goals = state.goals.filter((item) => item.id !== goal.id); persist(); renderAll(); showToast("Savings goal deleted.");
        }
      }
    });
    let resizeTimer;
    window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderCharts, 120); });
    window.addEventListener("storage", (event) => {
      if (event.key === STORAGE_KEY && event.newValue) { state = loadState(); renderAll(); }
    });
  }
  setUpDate();
  fillCategories("expense");
  wireEvents();
  renderAll();
})();
