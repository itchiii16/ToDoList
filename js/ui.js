/*
 * UI pieces that need JavaScript: icons, popovers, select, calendar, date picker, drawer and toast.
 * They follow how shadcn/ui's versions behave, without needing React.
 */

const $ = (id) => document.getElementById(id);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const hasPopover = "popover" in HTMLElement.prototype;

// --- BUILDING ELEMENTS ---
// Text always goes in as text, never as HTML, so a task called "<b>hi</b>" shows exactly that.
function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (value === null || value === undefined || value === false) continue;
        if (key === "class") node.className = value;
        else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value === true ? "" : value);
    }
    node.append(...children.filter((child) => child !== null && child !== undefined));
    return node;
}

// Any Lucide icon listed at the top of index.html.
function icon(name, className = "") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    svg.setAttribute("class", `icon ${className}`.trim());
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
}

// --- DATES ---
// Days are kept as "YYYY-MM-DD" in the person's own time zone, so they sort and compare as text.
function toDay(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromDay(day) {
    const [y, m, d] = day.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function dayFromNow(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return toDay(date);
}

const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");

function firstWeekday() {
    try {
        const locale = new Intl.Locale(navigator.language);
        return (locale.getWeekInfo?.() || locale.weekInfo).firstDay % 7;
    } catch (e) {
        return 0;
    }
}

// --- POPOVERS ---
// One place that opens, positions and closes the task menu, the select list and the date picker.
let openAnchor = null;
let openedAtScroll = 0;
let closedAnchor = null;
let closedAt = 0;

function openPopover(popover, anchor, align = "start") {
    // Pressing the button of an open popover should just close it.
    if (closedAnchor === anchor && performance.now() - closedAt < 300) return false;

    // While a dialog is open, everything outside it is switched off, so the popover has to move in.
    (anchor.closest("dialog") || document.body).append(popover);
    popover.showPopover();
    openAnchor = anchor;
    openedAtScroll = window.scrollY;
    anchor.setAttribute("aria-expanded", "true");

    const box = anchor.getBoundingClientRect();
    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const gap = 6;
    const below = box.bottom + gap + height <= innerHeight - 8 || box.top < height + gap + 8;
    const left = align === "end" ? box.right - width : box.left;
    const top = below ? box.bottom + gap : box.top - height - gap;
    popover.style.left = `${Math.max(8, Math.min(left, innerWidth - width - 8))}px`;
    popover.style.top = `${Math.max(8, Math.min(top, innerHeight - height - 8))}px`;
    popover.style.transformOrigin = `${below ? "top" : "bottom"} ${align === "end" ? "right" : "left"}`;
    return true;
}

function closePopover(popover, refocus = true) {
    const anchor = openAnchor;
    popover.hidePopover();
    closedAnchor = null;
    if (refocus) anchor?.focus({ preventScroll: true });
}

function watchPopover(popover) {
    if (!hasPopover) return;
    popover.addEventListener("beforetoggle", (event) => {
        if (event.newState !== "closed" || !openAnchor) return;
        openAnchor.setAttribute("aria-expanded", "false");
        closedAnchor = openAnchor;
        closedAt = performance.now();
    });
    const closeQuietly = () => {
        if (popover.matches(":popover-open")) popover.hidePopover();
    };
    window.addEventListener("scroll", () => {
        if (Math.abs(window.scrollY - openedAtScroll) > 24) closeQuietly();
    }, { passive: true });
    window.addEventListener("resize", closeQuietly);
}

// Arrow keys, Home, End and typing a letter, for menus and select lists.
function listKeys(event) {
    const items = [...event.currentTarget.querySelectorAll(".dropdown-item")];
    const at = items.indexOf(document.activeElement);
    let next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (next === undefined && event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey) {
        const letter = event.key.toLowerCase();
        const order = items.map((_, i) => (at + 1 + i) % items.length);
        next = order.find((i) => items[i].textContent.trim().toLowerCase().startsWith(letter));
    }
    if (next === undefined) return;
    event.preventDefault();
    items[(next + items.length) % items.length].focus();
}

// --- SELECT ---
// Turns a normal <select data-select> into a shadcn-style one. The real select stays as the source of truth,
// so forms keep working, and browsers without popover support simply keep the normal one.
function createSelect(select, iconFor = () => null) {
    if (!hasPopover) return;
    const label = document.querySelector(`label[for="${select.id}"]`);
    const trigger = el("button", {
        type: "button",
        id: `${select.id}Trigger`,
        class: "select-trigger",
        role: "combobox",
        "aria-haspopup": "listbox",
        "aria-expanded": "false",
        "aria-controls": "selectMenu",
        "aria-label": label?.textContent.trim(),
    });
    select.hidden = true;
    select.after(trigger);
    if (label) label.htmlFor = trigger.id;

    const lead = (value) => {
        const name = iconFor(value);
        return name ? icon(name, "lead") : null;
    };

    select.sync = () => {
        const option = select.selectedOptions[0];
        trigger.dataset.category = select.value;
        trigger.replaceChildren(...[
            lead(select.value),
            el("span", { class: "value" }, option ? option.textContent : ""),
            icon("chevron-down"),
        ].filter(Boolean));
    };

    const open = () => {
        const menu = $("selectMenu");
        menu.setAttribute("aria-label", trigger.getAttribute("aria-label") || "Options");
        menu.replaceChildren(...[...select.options].map((option) => el("div", {
            class: "dropdown-item",
            role: "option",
            tabindex: "-1",
            "data-category": option.value,
            "aria-selected": String(option.value === select.value),
            onclick: () => {
                closePopover(menu);
                if (option.value === select.value) return;
                select.value = option.value;
                select.dispatchEvent(new Event("change", { bubbles: true }));
            },
        }, lead(option.value), option.textContent, option.value === select.value ? icon("check", "check") : null)));
        if (!openPopover(menu, trigger)) return;
        menu.style.minWidth = `${Math.max(176, trigger.offsetWidth)}px`;
        menu.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    };

    trigger.addEventListener("click", open);
    trigger.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        open();
    });
    select.addEventListener("change", select.sync);
    select.sync();
}

// Change a select or date field from code and keep what's shown in step.
function setValue(field, value) {
    field.value = value;
    field.sync?.();
}

// --- CALENDAR ---
// selected() gives the chosen day. categoriesOn(day) gives a dot for each task on that day.
function createCalendar(root, { selected, onPick, categoriesOn = () => [] }) {
    const captionId = `${root.id}Caption`;
    const caption = el("span", { id: captionId, "aria-live": "polite" });
    const captionButton = el("button", {
        type: "button",
        class: "btn btn-ghost btn-sm calendar-caption",
        title: "Go to this month",
        onclick: () => calendar.show(new Date()),
    }, caption);
    const weekdays = el("div", { class: "calendar-weekdays", "aria-hidden": "true" });
    const days = el("div", { class: "calendar-days", role: "group", "aria-labelledby": captionId });
    const arrow = (name, label, by) => el("button", {
        type: "button",
        class: "btn btn-ghost btn-icon-sm",
        "aria-label": label,
        onclick: () => calendar.show(new Date(calendar.month.getFullYear(), calendar.month.getMonth() + by, 1)),
    }, icon(name));

    root.replaceChildren(
        el("div", { class: "calendar-header" }, arrow("chevron-left", "Previous month", -1), captionButton, arrow("chevron-right", "Next month", 1)),
        weekdays,
        days,
    );

    const calendar = {
        month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),

        show(date) {
            this.month = new Date(date.getFullYear(), date.getMonth(), 1);
            this.render();
        },

        render() {
            const { month } = this;
            const today = dayFromNow(0);
            const chosen = selected();
            const offset = (month.getDay() - firstWeekday() + 7) % 7;
            const dates = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i));

            caption.textContent = month.toLocaleDateString([], { month: "long", year: "numeric" });
            weekdays.replaceChildren(...dates.slice(0, 7).map((d) => el("span", {}, d.toLocaleDateString([], { weekday: "short" }).slice(0, 2))));

            // Only one day can be reached with Tab; the arrow keys do the rest.
            const focused = days.contains(document.activeElement) ? document.activeElement.dataset.day : null;
            const inMonth = (day) => isDay(day) && fromDay(day).getMonth() === month.getMonth() && fromDay(day).getFullYear() === month.getFullYear();
            const tabStop = [focused, chosen, today].find(inMonth) || toDay(month);

            days.replaceChildren(...dates.map((date) => {
                const day = toDay(date);
                const marks = categoriesOn(day);
                const label = date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
                return el("button", {
                    type: "button",
                    class: `day${date.getMonth() !== month.getMonth() ? " outside" : ""}${day === today ? " is-today" : ""}`,
                    "data-day": day,
                    tabindex: day === tabStop ? "0" : "-1",
                    "aria-pressed": String(day === chosen),
                    "aria-current": day === today ? "date" : null,
                    "aria-label": marks.length ? `${label}, ${marks.length} ${marks.length === 1 ? "task" : "tasks"}` : label,
                    onclick: () => onPick(day),
                },
                    String(date.getDate()),
                    marks.length ? el("span", { class: "day-dots" }, ...marks.slice(0, 3).map((c) => el("span", { "data-category": c }))) : null);
            }));
            if (focused) this.focus(focused);
        },

        focus(day) {
            days.querySelector(`[data-day="${day}"]`)?.focus({ preventScroll: true });
        },
    };

    days.addEventListener("keydown", (event) => {
        const day = event.target.dataset?.day;
        const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
        if (!day || !by) return;
        event.preventDefault();
        const date = fromDay(day);
        date.setDate(date.getDate() + by);
        calendar.show(date);
        calendar.focus(toDay(date));
        calendar.render();
    });

    return calendar;
}

// --- DATE PICKER ---
// Turns <input type="date" data-date> into a button that opens a calendar.
let dateField = null;
let dateCalendar = null;

function createDatePicker(input) {
    if (!hasPopover) return;
    const label = document.querySelector(`label[for="${input.id}"]`);
    const name = label?.textContent.trim() || "Date";
    const trigger = el("button", {
        type: "button",
        id: `${input.id}Trigger`,
        class: "select-trigger",
        "aria-haspopup": "dialog",
        "aria-expanded": "false",
        "aria-controls": "datePopover",
    });
    input.hidden = true;
    input.after(trigger);
    if (label) label.htmlFor = trigger.id;

    input.sync = () => {
        const text = isDay(input.value)
            ? fromDay(input.value).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
            : "Pick a date";
        trigger.toggleAttribute("data-placeholder", !isDay(input.value));
        trigger.setAttribute("aria-label", `${name}: ${text}`);
        trigger.replaceChildren(icon("calendar"), el("span", { class: "value" }, text));
    };

    trigger.addEventListener("click", () => {
        dateField = input;
        const start = isDay(input.value) ? input.value : dayFromNow(0);
        dateCalendar.show(fromDay(start));
        $("dateClear").hidden = !isDay(input.value);
        if (openPopover($("datePopover"), trigger)) dateCalendar.focus(start);
    });
    input.sync();
}

function pickDate(day) {
    setValue(dateField, day);
    dateField.dispatchEvent(new Event("change", { bubbles: true }));
    closePopover($("datePopover"));
}

// --- DRAWER ---
// On a phone the dialog is a drawer: drag its handle down to close it.
function createDrawer(dialog, handle) {
    let startY = 0;
    let lastY = 0;
    let lastTime = 0;
    let speed = 0;

    handle.addEventListener("pointerdown", (event) => {
        startY = lastY = event.clientY;
        lastTime = event.timeStamp;
        speed = 0;
        handle.setPointerCapture(event.pointerId);
        dialog.classList.add("dragging");
    });
    handle.addEventListener("pointermove", (event) => {
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const moved = event.clientY - startY;
        const elapsed = event.timeStamp - lastTime;
        if (elapsed > 0) speed = (event.clientY - lastY) / elapsed;
        lastY = event.clientY;
        lastTime = event.timeStamp;
        dialog.style.transform = `translateY(${moved > 0 ? moved : moved / 8}px)`;      // resists being pulled up
    });
    const release = (event) => {
        if (!dialog.classList.contains("dragging")) return;
        dialog.classList.remove("dragging");
        void dialog.offsetHeight;      // so the drawer glides on from where the finger left it
        dialog.style.transform = "";
        const moved = event.clientY - startY;
        if (event.type === "pointerup" && (moved > 120 || (moved > 20 && speed > 0.5))) dialog.close();
    };
    handle.addEventListener("pointerup", release);
    handle.addEventListener("pointercancel", release);
}

// --- TOAST ---
const UNDO_TIME = 7000;
let toastTimer = null;
let undoAction = null;

function showToast(message, { undo = null, type = "success" } = {}) {
    undoAction = undo;
    // A message shown while the form is open has to live inside it, or the form would cover it.
    const dialog = document.querySelector("dialog[open]");
    (dialog || document.body).append($("toast"));
    $("toastIcon").replaceChildren(icon({ success: "circle-check", error: "circle-alert", info: "info" }[type]));
    $("toastText").textContent = message;
    $("toastUndo").hidden = !undo;
    void $("toast").offsetHeight;
    $("toast").classList.add("show");
    startToastTimer();
}

function startToastTimer() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, undoAction ? UNDO_TIME : 3500);
}

function hideToast() {
    clearTimeout(toastTimer);
    undoAction = null;
    $("toast").classList.remove("show");
}

// --- START ---
function startUI({ iconFor }) {
    ["taskMenu", "selectMenu", "datePopover"].forEach((id) => watchPopover($(id)));
    ["taskMenu", "selectMenu"].forEach((id) => $(id).addEventListener("keydown", listKeys));
    $("selectMenu").addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            document.activeElement.click();
        } else if (event.key === "Tab") {
            event.preventDefault();
            closePopover($("selectMenu"));
        }
    });

    document.querySelectorAll("[data-select]").forEach((select) => createSelect(select, iconFor));

    if (hasPopover) {
        dateCalendar = createCalendar($("dateCalendar"), { selected: () => dateField?.value, onPick: pickDate });
        $("dateToday").addEventListener("click", () => pickDate(dayFromNow(0)));
        $("dateClear").addEventListener("click", () => pickDate(""));
    }
    document.querySelectorAll("[data-date]").forEach(createDatePicker);

    createDrawer($("taskDialog"), $("drawerHandle"));

    $("toastUndo").addEventListener("click", () => {
        const undo = undoAction;
        hideToast();
        if (undo) undo();
    });
    // Don't let the message disappear while someone is reaching for Undo.
    ["pointerenter", "focusin"].forEach((name) => $("toast").addEventListener(name, () => clearTimeout(toastTimer)));
    ["pointerleave", "focusout"].forEach((name) => $("toast").addEventListener(name, startToastTimer));
}
