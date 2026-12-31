// Inky: tasks, dates, filters and pages. The building blocks it uses are in ui.js.

// --- SETTINGS ---
const CATEGORIES = ["work", "personal", "school", "ideas", "urgent"];
const ACTIVITY_LIMIT = 8;
const CATEGORY_ICONS = {
    all: "layout-grid",
    work: "briefcase",
    personal: "user",
    school: "graduation-cap",
    ideas: "lightbulb",
    urgent: "circle-alert",
};

const phone = matchMedia("(max-width: 900px)");

// What's being shown. "scope" is all, today, upcoming, done, or one day such as "2026-12-31".
let scope = "all";
let category = "all";
let query = "";
let calendar = null;
let dayMarks = new Map();        // for the dots: day -> categories of its open tasks

let doneOpen = true;
let justDoneId = null;
let editingId = null;

// --- STORAGE ---
function read(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : fallback;
    } catch (e) {
        return fallback;
    }
}

function write(key, value) {
    try {
        localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
        return true;
    } catch (e) {
        showToast("Couldn't save. Your browser's storage is full or turned off.", { type: "error" });
        return false;
    }
}

function getName() {
    try {
        return localStorage.getItem("name") || "";
    } catch (e) {
        return "";
    }
}

// A task: { id, text, category, status, due?, time?, doneAt? }
// due is "YYYY-MM-DD" and time is "HH:MM". Tasks saved before dates existed simply have neither.
function getTasks() {
    return read("tasks", []).filter((t) => t && typeof t.text === "string");
}

function saveTasks(tasks) {
    return write("tasks", tasks);
}

// --- SMALL HELPERS ---
function categoryName(value) {
    const name = String(value || "none");
    return name.charAt(0).toUpperCase() + name.slice(1);
}

// Tasks can carry a category this app does not know, for example from edited data. Those get no icon.
const iconFor = (value) => CATEGORY_ICONS[value] || null;

function shorten(text, max = 60) {
    const letters = Array.from(text);
    return letters.length > max ? letters.slice(0, max - 1).join("").trimEnd() + "…" : text;
}

function plural(count, word) {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// --- DATES IN WORDS ---
function isFarAway(day) {
    return Math.abs(fromDay(day) - new Date()) > 300 * 24 * 60 * 60 * 1000;
}

function dayLabel(day) {
    if (day === dayFromNow(0)) return "Today";
    if (day === dayFromNow(1)) return "Tomorrow";
    if (day === dayFromNow(-1)) return "Yesterday";
    const date = fromDay(day);
    return date.toLocaleDateString([], { month: "short", day: "numeric", year: isFarAway(day) ? "numeric" : undefined });
}

function timeLabel(time) {
    const [h, m] = time.split(":").map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function dueLabel(task) {
    if (!isDay(task.due)) return "";
    return task.time && !isFarAway(task.due) ? `${dayLabel(task.due)}, ${timeLabel(task.time)}` : dayLabel(task.due);
}

function isLate(task) {
    if (!isDay(task.due) || task.status === "done") return false;
    const today = dayFromNow(0);
    if (task.due !== today) return task.due < today;
    const now = new Date();
    const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    return Boolean(task.time) && task.time < clock;
}

// --- APPEARANCE ---
// "theme" is light or dark, and is missing when it follows the device. "look" is the colour, and is missing for mint.
const LOOKS = ["mint", "mono", "ube", "ocean", "sakura", "latte"];
const deviceDark = window.matchMedia("(prefers-color-scheme: dark)");

function setting(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
}

function saveSetting(key, value) {
    if (value) return write(key, value);
    try { localStorage.removeItem(key); } catch (e) {}
}

function savedMode() {
    const mode = setting("theme");
    return mode === "light" || mode === "dark" ? mode : "auto";
}

function savedLook() {
    const look = setting("look");
    return LOOKS.includes(look) ? look : "mint";
}

function applyAppearance() {
    const root = document.documentElement;
    const mode = savedMode();
    const look = savedLook();
    root.classList.toggle("dark", mode === "auto" ? deviceDark.matches : mode === "dark");
    if (look === "mint") delete root.dataset.look;
    else root.dataset.look = look;
    document.querySelector(`#lookPopover [name="mode"][value="${mode}"]`).checked = true;
    document.querySelector(`#lookPopover [name="look"][value="${look}"]`).checked = true;
    updateBrowserBar();
}

function updateBrowserBar() {
    const bar = $("welcomePage").hidden ? "--browser-app" : "--browser-welcome";
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue(bar).trim();
}

function openAppearance(event) {
    if (!hasPopover) {      // very old browsers: just switch between light and dark
        write("theme", document.documentElement.classList.contains("dark") ? "light" : "dark");
        applyAppearance();
        return;
    }
    if (openPopover($("lookPopover"), event.currentTarget, "end")) {
        document.querySelector('#lookPopover [name="look"]:checked').focus({ preventScroll: true });
    }
}

// --- PAGES AND VIEWS ---
function showPage(page) {
    $("welcomePage").hidden = page !== "welcome";
    $("listPage").hidden = page !== "list";
    updateBrowserBar();
    if (page === "list") render();
    else {
        renderWelcome();
        cats.welcome();
    }
    window.scrollTo(0, 0);
}

function goTo(page) {
    history.pushState({ page }, "");
    const done = () => {
        // Only jump into the field when there's a mouse; on a phone the keyboard would cover the list.
        if (page === "list" && !phone.matches && matchMedia("(pointer: fine)").matches) {
            $("taskInput").focus({ preventScroll: true });
        }
    };
    if (document.startViewTransition && !reducedMotion.matches) {
        document.startViewTransition(() => showPage(page)).updateCallbackDone.then(done);
    } else {
        showPage(page);
        done();
    }
}

// The bottom bar on a phone: tasks, calendar or activity.
function setView(view) {
    const app = $("listPage");
    if (view === "calendar" && !isDay(scope)) {
        scope = dayFromNow(0);
        calendar.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    }
    if (view === "calendar") {
        category = "all";
        query = $("searchInput").value = "";
    }
    if (view === "tasks" && isDay(scope)) scope = "all";
    app.dataset.view = view;
    setPanel(view === "activity" ? "activity" : "calendar");
    render(false);
    window.scrollTo(0, 0);
}

// The Calendar / Activity switch on a computer.
function setPanel(panel) {
    $("calendarPanel").hidden = panel !== "calendar";
    $("activityPanel").hidden = panel !== "activity";
    document.querySelectorAll("[data-panel]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.panel === panel));
    });
}

function renderWelcome() {
    const tasks = getTasks();
    const open = tasks.filter((t) => t.status !== "done").length;
    const returning = tasks.length > 0;
    $("nameInput").value = getName();
    $("welcomeLabel").textContent = returning ? "What do you need to do next?" : "What's the first thing you need to do?";
    $("welcomeSubmit").textContent = returning ? "Add to my list" : "Start my list";
    $("skipBtn").textContent = !returning ? "Skip to an empty list" : open ? `Go to my list (${open} to go)` : "Go to my list";
    document.title = "Inky - Your To-Do List Companion";
}

// --- CHANGING TASKS ---
function addTask({ text, category: taskCategory, due = "", time = "" }) {
    text = text.trim();
    if (text === "") {
        showToast("Type a task first.", { type: "info" });
        return null;
    }

    const tasks = getTasks();
    let id = Date.now();
    while (tasks.some((t) => t.id === id)) id++;
    const task = { id, text, category: taskCategory, status: "todo" };
    if (isDay(due)) task.due = due;
    if (task.due && time) task.time = time;
    tasks.push(task);
    if (!saveTasks(tasks)) return null;

    if (!undoAction) hideToast();
    logActivity(`Created task "${text}"`);
    makeSureItShows(task);
    return id;
}

// After adding or editing, drop any filter that would hide the task.
function makeSureItShows(task) {
    if (query && !matchesSearch(task)) query = $("searchInput").value = "";
    if (category !== "all" && category !== task.category) category = "all";
    if (!query && !inScope(task)) {
        scope = $("listPage").dataset.view === "calendar" && isDay(task.due) ? task.due : "all";
        if (isDay(scope)) calendar.month = new Date(fromDay(scope).getFullYear(), fromDay(scope).getMonth(), 1);
        else if ($("listPage").dataset.view === "calendar") $("listPage").dataset.view = "tasks";
    }
}

function updateStatus(id, newStatus) {
    const tasks = getTasks();
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === newStatus) return;

    task.status = newStatus;
    if (newStatus === "done") task.doneAt = Date.now();
    else delete task.doneAt;
    if (!saveTasks(tasks)) return render();

    if (newStatus === "done") logActivity(`Completed "${task.text}"`);
    else if (newStatus === "doing") logActivity(`Started "${task.text}"`);
    else logActivity(`Reset "${task.text}" to To Do`);

    justDoneId = newStatus === "done" ? id : null;
    render();
    justDoneId = null;
    if (newStatus === "done") cats.happy();
}

function editTask(id, { text, category: taskCategory, due, time }) {
    text = text.trim();
    if (text === "") {
        showToast("A task needs some text. To remove it, use Delete.", { type: "info" });
        return false;
    }
    const tasks = getTasks();
    const task = tasks.find((t) => t.id === id);
    if (!task) return true;

    const before = JSON.stringify(task);
    task.text = text;
    task.category = taskCategory;
    delete task.due;
    delete task.time;
    if (isDay(due)) task.due = due;
    if (task.due && time) task.time = time;
    if (JSON.stringify(task) === before) return true;

    if (!saveTasks(tasks)) return false;
    logActivity(`Edited "${text}"`);
    makeSureItShows(task);
    return true;
}

// Used by Delete and Clear done. Both can be undone.
function removeTasks(ids, activityText, toastText) {
    const before = getTasks();
    const removed = before.map((task, index) => ({ task, index })).filter(({ task }) => ids.includes(task.id));
    if (!removed.length) return;

    if (!saveTasks(before.filter((t) => !ids.includes(t.id)))) return;
    const stamp = logActivity(activityText);
    render();

    showToast(toastText, { undo: () => {
        const tasks = getTasks();
        removed.forEach(({ task, index }) => tasks.splice(Math.min(index, tasks.length), 0, task));
        saveTasks(tasks);
        write("activity", read("activity", []).filter((a) => a.at !== stamp));
        render();
        focusControl(removed[0].task.id, "menu");
    } });
}

function deleteTask(id) {
    const task = getTasks().find((t) => t.id === id);
    if (!task) return;

    // Work out where keyboard focus should land once this task is gone.
    const rows = [...document.querySelectorAll("[data-id]")].map((row) => Number(row.dataset.id));
    const at = rows.indexOf(id);
    const next = rows[at + 1] ?? rows[at - 1];

    removeTasks([id], `Deleted "${task.text}"`, `Deleted "${shorten(task.text)}"`);
    if (next !== undefined) focusControl(next, "menu");
    else (phone.matches ? $("dockAdd") : $("taskInput")).focus({ preventScroll: true });
}

function clearDone(tasks) {
    const label = plural(tasks.length, "done task");
    removeTasks(tasks.map((t) => t.id), `Cleared ${label}`, `Cleared ${label}`);
    (phone.matches ? $("dockAdd") : $("taskInput")).focus({ preventScroll: true });
}

// --- ADD AND EDIT FORM ---
function openForm(task = null, text = "") {
    editingId = task ? task.id : null;
    const startDay = isDay(scope) ? scope : scope === "today" ? dayFromNow(0) : "";
    const chosen = task ? task.category : category !== "all" ? category : $("categorySelect").value;

    $("dialogTitle").textContent = task ? "Edit task" : "New task";
    $("formSave").textContent = task ? "Save" : "Add task";
    $("formDelete").hidden = !task;
    $("formText").maxLength = Math.max(280, task ? task.text.length : 0);
    $("formText").value = task ? task.text : text;
    setValue($("formDate"), task ? task.due || "" : startDay);
    $("formTime").value = (task && task.time) || "";
    const radios = [...$("taskForm").elements.category];
    (radios.find((r) => r.value === chosen) || radios[1]).checked = true;

    $("taskDialog").showModal();
    $("formText").focus();
}

function submitForm(event) {
    event.preventDefault();
    const values = {
        text: $("formText").value,
        category: $("taskForm").elements.category.value,
        due: $("formDate").value,
        time: $("formTime").value,
    };
    // A time on its own means today.
    if (values.time && !values.due) values.due = dayFromNow(0);

    const id = editingId === null ? addTask(values) : editTask(editingId, values) && editingId;
    if (!id) {
        $("formText").focus();
        return;
    }
    $("taskDialog").close();
    render();
    focusControl(id, "menu");
}

// --- TASK MENU (the three dots) ---
function openMenu(task, button) {
    if (!hasPopover) return openForm(task);      // older browsers go straight to Edit
    const menu = $("taskMenu");

    const item = (label, iconName, action, className = "") =>
        el("button", {
            type: "button",
            role: "menuitem",
            class: `dropdown-item ${className}`.trim(),
            onclick: () => {
                closePopover(menu, false);
                action();
            },
        }, icon(iconName), label);

    const doing = task.status === "doing";
    menu.replaceChildren(...[
        item("Edit", "pencil", () => openForm(getTasks().find((t) => t.id === task.id))),
        task.status === "done" ? null
            : item(doing ? "Pause" : "Start", doing ? "pause" : "play", () => updateStatus(task.id, doing ? "todo" : "doing")),
        item("Delete", "trash-2", () => deleteTask(task.id), "destructive"),
    ].filter(Boolean));
    if (openPopover(menu, button, "end")) menu.firstElementChild.focus({ preventScroll: true });
}

// --- CHOOSING WHAT TO SHOW ---
function matchesSearch(task) {
    return task.text.toLowerCase().includes(query.toLowerCase());
}

function inScope(task) {
    const today = dayFromNow(0);
    if (scope === "all") return true;
    if (scope === "done") return task.status === "done";
    if (scope === "today") return task.due === today || (isDay(task.due) && task.due < today && task.status !== "done");
    if (scope === "upcoming") return isDay(task.due) && task.due > today;
    return task.due === scope;
}

function setScope(value) {
    scope = value;
    query = $("searchInput").value = "";
    if (scope === "done") doneOpen = true;
    render();
}

function setCategory(value) {
    category = value;
    if (value !== "all") setValue($("categorySelect"), value);
    render();
}

// --- DRAWING THE APP ---
function render(animate = true) {
    const tasks = getTasks();
    renderSummary(tasks);
    renderScopes(tasks);
    renderList(tasks, animate);
    dayMarks = new Map();
    tasks.filter((t) => isDay(t.due) && t.status !== "done").forEach((t) => {
        dayMarks.set(t.due, [...(dayMarks.get(t.due) || []), t.category]);
    });
    calendar.render();
    renderCategories(tasks);
    renderActivity();

    const view = $("listPage").dataset.view;
    document.querySelectorAll("[data-go]").forEach((btn) => {
        if (btn.dataset.go === view) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
    });
    setValue($("categoryPill"), category);
    setValue($("dateInput"), isDay(scope) ? scope : scope === "today" ? dayFromNow(0) : "");
}

function renderSummary(tasks) {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "done").length;
    const doing = tasks.filter((t) => t.status === "doing").length;
    const urgent = tasks.filter((t) => t.category === "urgent" && t.status !== "done").length;
    const open = total - done;

    const hour = new Date().getHours();
    const hello = hour >= 5 && hour < 12 ? "Good morning" : hour >= 12 && hour < 18 ? "Good afternoon" : "Good evening";
    const name = getName();
    $("greeting").textContent = name ? `${hello}, ${name}` : hello;
    $("today").textContent = new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

    let headline = `${open} to go`;
    if (urgent) headline += `, ${urgent} urgent`;
    if (total === 0) headline = "Your list is empty";
    else if (open === 0) headline = "All done, nap time";
    $("headline").textContent = headline;
    document.title = open ? `(${open}) Inky` : "Inky";

    cats.sleepWhen(total > 0 && open === 0);

    $("progressText").textContent = total ? `${done} of ${total} done` : "Nothing to track yet";
    $("progressBar").querySelector(".progress-done").style.width = total ? `${(done / total) * 100}%` : "0";
    $("progressBar").querySelector(".progress-doing").style.width = total ? `${(doing / total) * 100}%` : "0";
}

function renderScopes(tasks) {
    const hadFocus = $("scopes").contains(document.activeElement);
    const today = dayFromNow(0);
    const open = tasks.filter((t) => t.status !== "done" && (category === "all" || t.category === category));
    const counts = {
        all: open.length,
        today: open.filter((t) => isDay(t.due) && t.due <= today).length,
        upcoming: open.filter((t) => isDay(t.due) && t.due > today).length,
        done: tasks.filter((t) => t.status === "done" && (category === "all" || t.category === category)).length,
    };
    $("scopes").replaceChildren(...Object.keys(counts).map((name) =>
        el("button", {
            type: "button",
            class: `btn ${!query && scope === name ? "btn-default" : "btn-outline"}`,
            "aria-pressed": String(!query && scope === name),
            onclick: () => setScope(name),
        }, categoryName(name), counts[name] ? el("span", { class: "count" }, String(counts[name])) : null)));
    if (hadFocus) $("scopes").querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function renderList(tasks, animate) {
    const list = $("taskList");
    const shown = tasks.filter((t) =>
        (category === "all" || t.category === category) && (query ? matchesSearch(t) : inScope(t)));

    // Remember what was focused and where each row was.
    const focusedRow = document.activeElement?.closest?.("[data-id]");
    const focusedAct = document.activeElement?.dataset?.act;
    const oldTops = new Map();
    list.querySelectorAll(".task").forEach((row) => oldTops.set(row.dataset.id, row.getBoundingClientRect().top));

    // Earliest day first, then urgent, then earliest time, then newest.
    const byDue = (a, b) =>
        (a.due || "9").localeCompare(b.due || "9") ||
        (b.category === "urgent") - (a.category === "urgent") ||
        (a.time || "99").localeCompare(b.time || "99") ||
        b.id - a.id;

    const doing = shown.filter((t) => t.status === "doing").sort(byDue);
    const done = shown.filter((t) => t.status === "done").sort((a, b) => (b.doneAt || b.id) - (a.doneAt || a.id));
    const todo = shown.filter((t) => t.status !== "doing" && t.status !== "done").sort(byDue);

    $("doingSection").hidden = !doing.length;
    $("doingList").replaceChildren(...doing.map(doingCard));

    const today = dayFromNow(0);
    let groups;
    if (isDay(scope) && !query) {
        groups = [taskGroup(scope === today ? "Today" : fromDay(scope).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }), todo, "", true)];
    } else {
        const dated = todo.filter((t) => isDay(t.due));
        groups = [
            taskGroup("Overdue", dated.filter((t) => t.due < today), "is-overdue"),
            taskGroup("Today", dated.filter((t) => t.due === today)),
            taskGroup("Upcoming", dated.filter((t) => t.due > today)),
            taskGroup(dated.length ? "No date" : "To do", todo.filter((t) => !isDay(t.due))),
        ];
    }
    list.replaceChildren(...[
        ...groups,
        shown.length || (isDay(scope) && !query) ? null : emptyMessage(tasks.length),
        doneGroup(done),
    ].filter(Boolean));

    if (focusedRow && focusedAct) focusControl(Number(focusedRow.dataset.id), focusedAct);
    if (animate) slideRows(oldTops);
}

function taskGroup(title, tasks, className = "", always = false) {
    if (!tasks.length && !always) return null;
    return el("section", { class: `task-group ${className}`.trim() },
        el("div", { class: "group-head" },
            el("h2", {}, title, tasks.length ? el("span", { class: "group-count" }, String(tasks.length)) : null)),
        tasks.length
            ? el("ul", { class: "card item-group" }, ...tasks.map(taskRow))
            : emptyState("calendar", "Nothing left to do on this day", "",
                el("button", { type: "button", class: "btn btn-outline", onclick: () => openForm() }, icon("plus"), "Add a task")));
}

function doneGroup(tasks) {
    if (!tasks.length) return null;
    return el("section", { class: "task-group" },
        el("div", { class: "group-head" },
            el("h2", {},
                el("button", {
                    type: "button",
                    class: "group-toggle",
                    id: "doneToggle",
                    "aria-expanded": String(doneOpen),
                    onclick: () => {
                        doneOpen = !doneOpen;
                        renderList(getTasks(), false);
                        $("doneToggle").focus({ preventScroll: true });
                    },
                }, "Done", el("span", { class: "group-count" }, String(tasks.length)), icon("chevron-down"))),
            el("button", { type: "button", class: "btn btn-ghost btn-sm", onclick: () => clearDone(tasks) }, "Clear done")),
        doneOpen ? el("ul", { class: "card item-group" }, ...tasks.map(taskRow)) : null);
}

function menuButton(task) {
    return el("button", {
        type: "button",
        class: "btn btn-ghost btn-icon",
        "data-act": "menu",
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        "aria-label": `More for ${task.text}`,
        onclick: (event) => openMenu(task, event.currentTarget),
    }, icon("ellipsis"));
}

function doingCard(task) {
    return el("li", { class: "doing-card", "data-id": task.id, "data-category": task.category },
        el("div", { class: "doing-top" },
            el("span", { class: "badge" }, iconFor(task.category) ? icon(iconFor(task.category)) : null, categoryName(task.category)),
            menuButton(task)),
        el("p", { class: "doing-text", title: task.text }, task.text),
        isDay(task.due) ? el("p", { class: "doing-due" }, isLate(task) ? `Was due ${dueLabel(task)}` : `Due ${dueLabel(task)}`) : null,
        el("div", { class: "doing-actions" },
            el("button", { type: "button", class: "btn btn-sm", "data-act": "check", "aria-label": `Done: ${task.text}`, onclick: () => updateStatus(task.id, "done") }, "Done"),
            el("button", { type: "button", class: "btn btn-sm", "data-act": "progress", "aria-label": `Pause: ${task.text}`, onclick: () => updateStatus(task.id, "todo") }, "Pause")));
}

function taskRow(task) {
    const isDone = task.status === "done";
    const check = el("input", {
        type: "checkbox",
        class: "checkbox",
        "data-act": "check",
        "aria-label": `Done: ${task.text}`,
        onchange: () => updateStatus(task.id, isDone ? "todo" : "done"),
    });
    check.checked = isDone;

    // On a day's own list, or in Today, the day is already in the heading, so show just the time.
    const dayIsObvious = task.due === dayFromNow(0) || (isDay(scope) && !query);
    const due = !isDay(task.due) ? "" : dayIsObvious && !isDone ? (task.time ? timeLabel(task.time) : "") : dueLabel(task);

    return el("li", {
        class: `task${isDone ? " is-done" : ""}${task.id === justDoneId ? " just-done" : ""}`,
        "data-id": task.id,
        "data-category": task.category,
    },
        el("label", { class: "check-cell" }, check),
        el("div", { class: "task-body" },
            el("span", { class: "task-text" }, task.text),
            el("span", { class: "task-meta" },
                el("span", { class: "task-category" }, iconFor(task.category) ? icon(iconFor(task.category)) : null, categoryName(task.category)),
                due ? el("span", { class: `task-due${isLate(task) ? " late" : ""}` }, icon("clock"), due) : null)),
        el("div", { class: "task-actions" },
            isDone ? null : el("button", {
                type: "button",
                class: "btn btn-ghost btn-icon",
                "data-act": "progress",
                title: "Start",
                "aria-label": `Start: ${task.text}`,
                onclick: () => updateStatus(task.id, "doing"),
            }, icon("play")),
            menuButton(task)));
}

function emptyState(iconName, title, text, action = null) {
    return el("div", { class: "card empty task-group" },
        el("span", { class: "empty-media" }, icon(iconName)),
        el("h2", { class: "empty-title" }, title),
        text ? el("p", {}, text) : null,
        action);
}

function emptyMessage(total) {
    const showAll = el("button", {
        type: "button",
        class: "btn btn-outline",
        onclick: () => {
            category = "all";
            setScope("all");
        },
    }, "Show all tasks");

    if (total === 0) {
        return emptyState("list-todo", "Nothing here yet",
            "Add your first task. Press the play button when you begin it, and tick the box when it's done.");
    }
    if (query) {
        return emptyState("search", `Nothing matches "${shorten(query, 30)}"`, "Try a shorter word, or clear the search.", showAll);
    }
    const what = category === "all" ? "" : `${category} `;
    const title = {
        today: `No ${what}tasks due today`,
        upcoming: `No ${what}tasks coming up`,
        done: `No ${what}tasks done yet`,
    }[scope] || `No ${what}tasks`;
    const hint = { today: "Give a task a due date and it shows up here.", upcoming: "Give a task a later due date and it shows up here." }[scope];
    return emptyState({ today: "calendar", upcoming: "calendar", done: "circle-check" }[scope] || iconFor(category) || "list-todo", title, hint, showAll);
}

// --- CALENDAR ---
function pickDay(day) {
    // Picking the chosen day again goes back to everything (except on the phone calendar, which always shows a day).
    const again = scope === day && !query && $("listPage").dataset.view !== "calendar";
    if (!again) calendar.month = new Date(fromDay(day).getFullYear(), fromDay(day).getMonth(), 1);
    setScope(again ? "all" : day);
}

// --- CATEGORIES AND ACTIVITY ---
function renderCategories(tasks) {
    const focused = $("categoryFilter").contains(document.activeElement) ? document.activeElement.dataset.value : null;
    $("categoryFilter").replaceChildren(...["all", ...CATEGORIES].map((name) => {
        const open = tasks.filter((t) => t.status !== "done" && (name === "all" || t.category === name)).length;
        return el("li", {}, el("button", {
            type: "button",
            class: "category-btn",
            "data-category": name,
            "data-value": name,
            "aria-pressed": String(category === name),
            onclick: () => setCategory(name),
        }, icon(CATEGORY_ICONS[name]), name === "all" ? "All categories" : categoryName(name),
            el("span", { class: "count" }, String(open), el("span", { class: "sr-only" }, " to go"))));
    }));
    if (focused) $("categoryFilter").querySelector(`[data-value="${focused}"]`).focus({ preventScroll: true });

    $("categoryList").replaceChildren(...CATEGORIES.map((name) => {
        const all = tasks.filter((t) => t.category === name);
        const done = all.filter((t) => t.status === "done").length;
        const fill = el("span");
        fill.style.width = all.length ? `${(done / all.length) * 100}%` : "0";
        return el("li", { "data-category": name },
            icon(CATEGORY_ICONS[name]),
            categoryName(name),
            el("span", { class: "tally" }, all.length ? `${done} of ${all.length}` : "None"),
            el("span", { class: "progress", "aria-hidden": "true" }, fill));
    }));
}

function logActivity(message) {
    const activities = read("activity", []);
    const now = new Date();
    const at = Math.max(now.getTime(), (activities[0]?.at || 0) + 1);
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    activities.unshift({ time, message, at });
    write("activity", activities.slice(0, ACTIVITY_LIMIT));
    return at;
}

function activityTime(activity) {
    if (!activity.at) return activity.time || "";
    const day = toDay(new Date(activity.at));
    return day === dayFromNow(0) ? activity.time : `${dayLabel(day)}, ${activity.time}`;
}

function renderActivity() {
    const activities = read("activity", []);
    $("activityList").replaceChildren(...(activities.length
        ? activities.map((a) => el("li", {},
            el("p", { title: a.message }, String(a.message)),
            el("time", {}, activityTime(a))))
        : [el("li", { class: "activity-empty" }, "What you add, start and finish shows up here.")]));
}

// --- MOTION ---
// Rows slide from where they were to where they are now, so you can see a finished task move to Done.
function slideRows(oldTops) {
    if (reducedMotion.matches || !oldTops.size || oldTops.size > 150) return;
    document.querySelectorAll(".task").forEach((row) => {
        const oldTop = oldTops.get(row.dataset.id);
        if (oldTop === undefined) {
            row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
            return;
        }
        const distance = oldTop - row.getBoundingClientRect().top;
        if (Math.abs(distance) < 1) return;
        row.animate(
            [{ transform: `translateY(${distance}px)` }, { transform: "none" }],
            { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
        );
    });
}

function focusControl(id, act) {
    const row = document.querySelector(`[data-id="${id}"]`);
    const control = row?.querySelector(`[data-act="${act}"]`) || row?.querySelector('[data-act="menu"]');
    control?.focus({ preventScroll: true });
}

// --- START ---
document.addEventListener("DOMContentLoaded", () => {
    startUI({ iconFor });
    cats.start();
    calendar = createCalendar($("calendar"), {
        selected: () => (query ? null : scope),
        onPick: pickDay,
        categoriesOn: (day) => dayMarks.get(day) || [],
    });

    document.querySelectorAll(".look-btn").forEach((btn) => btn.addEventListener("click", openAppearance));
    watchPopover($("lookPopover"));
    $("lookPopover").addEventListener("change", ({ target }) => {
        if (target.name === "mode") saveSetting("theme", target.value === "auto" ? null : target.value);
        else saveSetting("look", target.value === "mint" ? null : target.value);
        applyAppearance();
    });
    deviceDark.addEventListener("change", applyAppearance);
    $("homeBtn").addEventListener("click", () => goTo("welcome"));

    // Welcome page
    $("skipBtn").addEventListener("click", () => {
        write("name", $("nameInput").value.trim());
        goTo("list");
    });
    $("nameInput").addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        $("welcomeInput").focus();
    });
    $("welcomeForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const input = $("welcomeInput");
        if (addTask({ text: input.value, category: $("welcomeCategory").value })) {
            write("name", $("nameInput").value.trim());
            input.value = "";
            cats.happy();
            goTo("list");
        } else {
            input.focus();
        }
    });

    // Quick add on a computer
    $("addForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const input = $("taskInput");
        if (addTask({ text: input.value, category: $("categorySelect").value, due: $("dateInput").value })) {
            input.value = "";
            render();
        }
        input.focus();
    });

    // Add and edit form
    $("taskForm").addEventListener("submit", submitForm);
    $("formCancel").addEventListener("click", () => $("taskDialog").close());
    $("formDelete").addEventListener("click", () => {
        $("taskDialog").close();
        deleteTask(editingId);
    });
    $("taskDialog").addEventListener("close", () => {
        if (editingId !== null) focusControl(editingId, "menu");
    });
    $("taskDialog").addEventListener("click", (event) => {
        // Tapping outside closes the form, unless that would throw away something you typed.
        const box = $("taskDialog").getBoundingClientRect();
        const outside = event.target === $("taskDialog") &&
            (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right);
        const saved = getTasks().find((t) => t.id === editingId)?.text || "";
        if (outside && $("formText").value === saved) $("taskDialog").close();
    });
    document.querySelectorAll("[data-days]").forEach((btn) => btn.addEventListener("click", () => {
        setValue($("formDate"), btn.dataset.days === "" ? "" : dayFromNow(Number(btn.dataset.days)));
        if (btn.dataset.days === "") $("formTime").value = "";
    }));

    // Calendar, filters and search
    $("categoryPill").addEventListener("change", (event) => setCategory(event.target.value));
    $("searchInput").addEventListener("input", (event) => {
        query = event.target.value.trim();
        render(false);
    });

    // Side panel and phone navigation
    document.querySelectorAll("[data-panel]").forEach((btn) => btn.addEventListener("click", () => setPanel(btn.dataset.panel)));
    document.querySelectorAll("[data-go]").forEach((btn) => btn.addEventListener("click", () => setView(btn.dataset.go)));
    $("dockAdd").addEventListener("click", () => openForm());
    $("dockSearch").addEventListener("click", () => {
        if ($("listPage").dataset.view !== "tasks") setView("tasks");
        $("searchInput").focus({ preventScroll: true });
        document.querySelector(".toolbar").scrollIntoView({ block: "start", behavior: reducedMotion.matches ? "auto" : "smooth" });
    });
    phone.addEventListener("change", () => {
        if (!phone.matches && $("listPage").dataset.view !== "tasks") setView("tasks");
    });

    // Keep two open tabs in step, and notice when the day changes.
    window.addEventListener("storage", (event) => {
        if (event.key === "theme" || event.key === "look") applyAppearance();
        else if (!$("listPage").hidden) render(false);
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !$("listPage").hidden && !$("taskDialog").open) render(false);
    });

    window.addEventListener("popstate", (event) => showPage(event.state?.page || "welcome"));

    // First visit gets the welcome page. After that, open straight to the list.
    const firstPage = history.state?.page || (getTasks().length ? "list" : "welcome");
    history.replaceState({ page: firstPage }, "");
    showPage(firstPage);
    applyAppearance();
});
