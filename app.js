
// ========================================
// TASKCOMMAND
// Personal Management Application
// Version 1.0
// ========================================

"use strict";

const STORAGE_KEY = "taskcommand_tasks_v1";
const THEME_KEY = "taskcommand_theme";

const $ = id => document.getElementById(id);

const categories = {
    meetings: "Meetings",
    customer: "Customer Tasks",
    internal: "Internal Company",
    employees: "Employee Management"
};

const priorities = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3
};

let tasks = loadTasks();
let currentView = "daily";
let selectedCategory = "all";
let selectedDate = new Date();

// ========================================
// DATA STORAGE
// ========================================

function loadTasks() {
    try {
        const data = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error(error);
        return [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );
        return true;
    } catch (error) {
        alert("Unable to save tasks. Check available storage.");
        return false;
    }
}

function generateId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now() + "-" + Math.random();
}

// ========================================
// DATE UTILITIES
// ========================================

function dateString(date) {
    const year = date.getFullYear();
    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(value) {
    return new Date(value + "T00:00:00");
}

function todayString() {
    return dateString(new Date());
}

function formatDate(value) {
    if (!value) return "";

    return parseDate(value).toLocaleDateString(
        "en-US",
        {
            month: "short",
            day: "numeric",
            year: "numeric"
        }
    );
}

function formatTime(value) {
    if (!value) return "";

    const [hours, minutes] = value.split(":");

    const date = new Date();
    date.setHours(Number(hours), Number(minutes));

    return date.toLocaleTimeString(
        "en-US",
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );
}

function getWeekStart(date) {
    const start = new Date(date);
    const day = (start.getDay() + 6) % 7;

    start.setDate(start.getDate() - day);

    return start;
}

function addMonths(date, amount, preferredDay) {
    const result = new Date(date);
    const day = preferredDay || result.getDate();

    result.setDate(1);
    result.setMonth(result.getMonth() + amount);

    const lastDay = new Date(
        result.getFullYear(),
        result.getMonth() + 1,
        0
    ).getDate();

    result.setDate(Math.min(day, lastDay));

    return result;
}

// ========================================
// GREETING AND DASHBOARD HEADER
// ========================================

function updateGreeting() {
    const now = new Date();
    const hour = now.getHours();

    let greeting = "Good evening";

    if (hour < 12) {
        greeting = "Good morning";
    } else if (hour < 18) {
        greeting = "Good afternoon";
    }

    $("currentDate").textContent =
        now.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric"
        });

    $("greeting").textContent =
        greeting + ". Let's get organized.";
}

// ========================================
// CALENDAR AND PLANNING PERIODS
// ========================================

function getPeriodRange() {
    let start = new Date(selectedDate);
    let end = new Date(selectedDate);

    if (currentView === "weekly") {
        start = getWeekStart(selectedDate);
        end = new Date(start);
        end.setDate(end.getDate() + 6);
    }

    if (currentView === "monthly") {
        start = new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth(),
            1
        );

        end = new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth() + 1,
            0
        );
    }

    return {
        start: dateString(start),
        end: dateString(end)
    };
}

function isOverdue(task) {
    if (task.status === "completed") return false;

    if (task.date < todayString()) return true;

    if (
        task.date === todayString() &&
        task.time
    ) {
        const deadline = new Date(
            task.date + "T" + task.time
        );

        return deadline < new Date();
    }

    return false;
}

function getPeriodTasks() {
    const range = getPeriodRange();

    const includesToday =
        range.start <= todayString() &&
        range.end >= todayString();

    return tasks.filter(task => {
        const inPeriod =
            task.date >= range.start &&
            task.date <= range.end;

        const carryOver =
            includesToday &&
            task.date < range.start &&
            isOverdue(task);

        return inPeriod || carryOver;
    });
}

function updatePeriodLabel() {
    const range = getPeriodRange();

    if (currentView === "daily") {
        $("periodLabel").textContent =
            range.start === todayString()
                ? "Today"
                : formatDate(range.start);

        $("taskListTitle").textContent =
            "Daily Tasks";
    }

    if (currentView === "weekly") {
        $("periodLabel").textContent =
            formatDate(range.start) +
            " - " +
            formatDate(range.end);

        $("taskListTitle").textContent =
            "Weekly Tasks";
    }

    if (currentView === "monthly") {
        $("periodLabel").textContent =
            selectedDate.toLocaleDateString(
                "en-US",
                {
                    month: "long",
                    year: "numeric"
                }
            );

        $("taskListTitle").textContent =
            "Monthly Tasks";
    }
}

function changePeriod(direction) {
    if (currentView === "daily") {
        selectedDate.setDate(
            selectedDate.getDate() + direction
        );
    }

    if (currentView === "weekly") {
        selectedDate.setDate(
            selectedDate.getDate() + direction * 7
        );
    }

    if (currentView === "monthly") {
        selectedDate = addMonths(
            selectedDate,
            direction
        );
    }

    render();
}

function setView(view) {
    currentView = view;

    document.querySelectorAll(".view-btn")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.view === view
            );
        });

    render();
}

// ========================================
// DASHBOARD STATISTICS
// ========================================

function updateDashboard() {
    const list = getPeriodTasks();

    const total = list.length;

    const completed = list.filter(
        task => task.status === "completed"
    ).length;

    const pending = total - completed;

    const overdue = list.filter(
        isOverdue
    ).length;

    const progress = total
        ? Math.round(completed / total * 100)
        : 0;

    $("totalTasks").textContent = total;
    $("pendingTasks").textContent = pending;
    $("completedTasks").textContent = completed;
    $("overdueTasks").textContent = overdue;

    $("taskProgress").value = progress;

    $("progressLabel").textContent =
        progress + "%";
}

// ========================================
// FILTERING AND SEARCH
// ========================================

function getFilteredTasks() {
    const search = $("searchTasks")
        .value.trim().toLowerCase();

    const status = $("statusFilter").value;
    const priority = $("priorityFilter").value;

    return getPeriodTasks()
        .filter(task => {

            if (
                selectedCategory !== "all" &&
                task.category !== selectedCategory
            ) return false;

            if (
                status === "overdue" &&
                !isOverdue(task)
            ) return false;

            if (
                status !== "all" &&
                status !== "overdue" &&
                task.status !== status
            ) return false;

            if (
                priority !== "all" &&
                task.priority !== priority
            ) return false;

            const searchable = [
                task.title,
                task.notes,
                task.assignee,
                task.project,
                categories[task.category]
            ].join(" ").toLowerCase();

            return searchable.includes(search);
        })
        .sort((a, b) => {

            const completedA =
                a.status === "completed" ? 1 : 0;

            const completedB =
                b.status === "completed" ? 1 : 0;

            if (completedA !== completedB) {
                return completedA - completedB;
            }

            const overdueA = isOverdue(a) ? 0 : 1;
            const overdueB = isOverdue(b) ? 0 : 1;

            if (overdueA !== overdueB) {
                return overdueA - overdueB;
            }

            return (
                a.date.localeCompare(b.date) ||
                priorities[a.priority] -
                priorities[b.priority] ||
                (a.time || "23:59").localeCompare(
                    b.time || "23:59"
                )
            );
        });
}

// ========================================
// CREATE AND EDIT TASKS
// ========================================

function openTaskModal(task = null) {
    $("taskForm").reset();

    $("taskId").value = "";
    $("taskDate").value = dateString(selectedDate);
    $("taskPriority").value = "medium";

    $("modalTitle").textContent = task
        ? "Edit Task"
        : "Create Task";

    if (!task && selectedCategory !== "all") {
        $("taskCategory").value = selectedCategory;
    }

    if (task) {
        $("taskId").value = task.id;
        $("taskTitle").value = task.title;
        $("taskCategory").value = task.category;
        $("taskDate").value = task.date;
        $("taskTime").value = task.time || "";
        $("taskPriority").value = task.priority;
        $("taskStatus").value = task.status;
        $("taskAssignee").value = task.assignee || "";
        $("taskProject").value = task.project || "";
        $("taskRepeat").value = task.repeat || "none";
        $("taskNotes").value = task.notes || "";
    }

    $("taskModal").showModal();
}

function handleTaskSubmit(event) {
    event.preventDefault();

    const existingId = $("taskId").value;

    const existing = tasks.find(
        task => task.id === existingId
    );

    const task = {
        id: existingId || generateId(),
        title: $("taskTitle").value.trim(),
        category: $("taskCategory").value,
        date: $("taskDate").value,
        time: $("taskTime").value,
        priority: $("taskPriority").value,
        status: $("taskStatus").value,
        assignee: $("taskAssignee").value.trim(),
        project: $("taskProject").value.trim(),
        repeat: $("taskRepeat").value,
        notes: $("taskNotes").value.trim(),
        createdAt: existing?.createdAt ||
            new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        repeatGenerated:
            existing?.repeatGenerated || false,
        seriesDay:
            existing &&
            existing.date === $("taskDate").value
                ? existing.seriesDay
                : parseDate(
                    $("taskDate").value
                ).getDate()
    };

    if (!task.title || !task.date) {
        alert("Please enter a task name and date.");
        return;
    }

    if (existingId) {
        tasks = tasks.map(item =>
            item.id === existingId ? task : item
        );
    } else {
        tasks.push(task);
    }

    if (
        task.status === "completed" &&
        existing?.status !== "completed"
    ) {
        task.completedAt =
            new Date().toISOString();

        generateRecurringTask(task);
    } else if (task.status === "completed") {
        task.completedAt = existing?.completedAt;
    }

    if (!saveTasks()) return;

    $("taskModal").close();

    selectedDate = parseDate(task.date);
    selectedCategory = "all";

    document.querySelectorAll(".category-btn")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.category === "all"
            );
        });

    render();
}

// ========================================
// RECURRING TASKS
// ========================================

function generateRecurringTask(task) {
    if (
        task.repeat === "none" ||
        !task.repeat ||
        task.repeatGenerated
    ) return;

    let nextDate = parseDate(task.date);

    if (task.repeat === "daily") {
        nextDate.setDate(nextDate.getDate() + 1);
    }

    if (task.repeat === "weekly") {
        nextDate.setDate(nextDate.getDate() + 7);
    }

    if (task.repeat === "monthly") {
        nextDate = addMonths(
            nextDate,
            1,
            task.seriesDay
        );
    }

    const nextTask = {
        ...task,
        id: generateId(),
        date: dateString(nextDate),
        status: "pending",
        completedAt: null,
        repeatGenerated: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    tasks.push(nextTask);

    task.repeatGenerated = true;
}

// ========================================
// COMPLETE AND DELETE TASKS
// ========================================

function toggleTask(id) {
    const task = tasks.find(
        item => item.id === id
    );

    if (!task) return;

    if (task.status === "completed") {
        task.status = "pending";
        task.completedAt = null;
    } else {
        task.status = "completed";
        task.completedAt =
            new Date().toISOString();

        generateRecurringTask(task);
    }

    task.updatedAt = new Date().toISOString();

    saveTasks();
    render();
}

function deleteTask(id) {
    if (!confirm("Delete this task permanently?")) {
        return;
    }

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();
    render();
}

// ========================================
// TASK CARD DISPLAY
// ========================================

function createElement(tag, className, content) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== undefined) {
        element.textContent = content;
    }

    return element;
}

function renderTasks() {
    const container = $("taskList");
    const list = getFilteredTasks();

    container.replaceChildren();

    if (!list.length) {
        container.appendChild(
            createElement(
                "div",
                "empty-state",
                "No tasks found for this period."
            )
        );

        return;
    }

    list.forEach(task => {

        const card = createElement(
            "article",
            "task-card " + task.category
        );

        if (task.status === "completed") {
            card.classList.add("completed");
        }

        if (isOverdue(task)) {
            card.classList.add("overdue");
        }

        const title = createElement(
            "h4",
            "task-title",
            task.title
        );

        const category = createElement(
            "div",
            "task-meta",
            categories[task.category]
        );

        const deadline = createElement(
            "div",
            "task-meta",
            formatDate(task.date) +
            (
                task.time
                    ? " • " + formatTime(task.time)
                    : ""
            )
        );

        const priority = createElement(
            "span",
            "priority " + task.priority,
            task.priority
        );

        card.append(
            title,
            priority,
            category,
            deadline
        );

        if (isOverdue(task)) {
            const warning = createElement(
                "div",
                "task-meta",
                "OVERDUE"
            );

            warning.style.color = "#DC2626";
            warning.style.fontWeight = "700";

            card.appendChild(warning);
        }

        card.appendChild(
            createElement(
                "div",
                "task-meta",
                "Status: " +
                task.status.replaceAll("-", " ")
            )
        );

        if (task.project) {
            card.appendChild(
                createElement(
                    "div",
                    "task-meta",
                    "Project: " + task.project
                )
            );
        }

        if (task.assignee) {
            card.appendChild(
                createElement(
                    "div",
                    "task-meta",
                    "Assigned to: " + task.assignee
                )
            );
        }

        if (task.repeat !== "none" && task.repeat) {
            card.appendChild(
                createElement(
                    "div",
                    "task-meta",
                    "Repeats: " + task.repeat
                )
            );
        }

        if (task.notes) {
            card.appendChild(
                createElement(
                    "p",
                    "task-notes",
                    task.notes
                )
            );
        }

        const actions = createElement(
            "div",
            "task-actions"
        );

        const completeButton = createElement(
            "button",
            "complete-btn",
            task.status === "completed"
                ? "Reopen"
                : "Complete"
        );

        completeButton.onclick = () =>
            toggleTask(task.id);

        const editButton = createElement(
            "button",
            "edit-btn",
            "Edit"
        );

        editButton.onclick = () =>
            openTaskModal(task);

        const deleteButton = createElement(
            "button",
            "delete-btn",
            "Delete"
        );

        deleteButton.onclick = () =>
            deleteTask(task.id);

        actions.append(
            completeButton,
            editButton,
            deleteButton
        );

        card.appendChild(actions);

        container.appendChild(card);
    });
}

// ========================================
// CALENDAR DATE PICKER
// ========================================

function openCalendar() {
    const dialog = createElement("dialog");

    dialog.appendChild(
        createElement("h2", "", "Select Date")
    );

    const picker = createElement("input");
    picker.type = "date";
    picker.value = dateString(selectedDate);
    picker.style.marginTop = "16px";

    const selectButton = createElement(
        "button",
        "save-btn",
        "View Date"
    );

    selectButton.onclick = () => {
        if (!picker.value) return;

        selectedDate = parseDate(picker.value);
        setView("daily");
        dialog.close();
    };

    const closeButton = createElement(
        "button",
        "",
        "Cancel"
    );

    closeButton.style.padding = "14px";
    closeButton.onclick = () => dialog.close();

    dialog.append(
        picker,
        selectButton,
        closeButton
    );

    document.body.appendChild(dialog);

    dialog.addEventListener(
        "close",
        () => dialog.remove()
    );

    dialog.showModal();
}

// ========================================
// MANAGEMENT REPORTS
// ========================================

function openReports() {
    const list = getPeriodTasks();

    const dialog = createElement("dialog");

    dialog.appendChild(
        createElement(
            "h2",
            "",
            "Management Report"
        )
    );

    const range = getPeriodRange();

    dialog.appendChild(
        createElement(
            "p",
            "task-meta",
            formatDate(range.start) +
            " - " +
            formatDate(range.end)
        )
    );

    Object.keys(categories).forEach(category => {

        const categoryTasks = list.filter(
            task => task.category === category
        );

        const complete = categoryTasks.filter(
            task => task.status === "completed"
        ).length;

        const overdue = categoryTasks.filter(
            isOverdue
        ).length;

        const section = createElement(
            "div",
            "task-card " + category
        );

        section.style.marginTop = "12px";

        section.append(
            createElement(
                "h3",
                "",
                categories[category]
            ),
            createElement(
                "p",
                "task-meta",
                "Total: " + categoryTasks.length
            ),
            createElement(
                "p",
                "task-meta",
                "Completed: " + complete
            ),
            createElement(
                "p",
                "task-meta",
                "Remaining: " +
                (categoryTasks.length - complete)
            ),
            createElement(
                "p",
                "task-meta",
                "Overdue: " + overdue
            )
        );

        dialog.appendChild(section);
    });

    const closeButton = createElement(
        "button",
        "save-btn",
        "Close Report"
    );

    closeButton.onclick = () => dialog.close();

    dialog.appendChild(closeButton);
    document.body.appendChild(dialog);

    dialog.addEventListener(
        "close",
        () => dialog.remove()
    );

    dialog.showModal();
}

// ========================================
// LIGHT AND DARK MODE
// ========================================

function loadTheme() {
    try {
        const theme = localStorage.getItem(
            THEME_KEY
        );

        document.body.classList.toggle(
            "dark-mode",
            theme === "dark"
        );
    } catch (error) {
        console.error(error);
    }
}

function toggleTheme() {
    const dark = document.body.classList.toggle(
        "dark-mode"
    );

    try {
        localStorage.setItem(
            THEME_KEY,
            dark ? "dark" : "light"
        );
    } catch (error) {
        console.error(error);
    }
}

// ========================================
// DATA BACKUP AND RESTORATION
// ========================================

function exportData() {
    const backup = {
        application: "TaskCommand",
        version: 1,
        exportedAt: new Date().toISOString(),
        tasks: tasks
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;

    link.download =
        "TaskCommand-Backup-" +
        todayString() +
        ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(
        () => URL.revokeObjectURL(url),
        10000
    );
}

function validateTask(task) {
    if (!task || typeof task !== "object") {
        return false;
    }

    return (
        typeof task.id === "string" &&
        typeof task.title === "string" &&
        typeof task.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(task.date) &&
        !isNaN(parseDate(task.date).getTime()) &&
        Object.hasOwn(categories, task.category) &&
        Object.hasOwn(priorities, task.priority) &&
        ["pending", "in-progress", "completed"]
            .includes(task.status) &&
        ["none", "daily", "weekly", "monthly"]
            .includes(task.repeat) &&
        ["time", "notes", "project", "assignee"]
            .every(key =>
                task[key] == null ||
                typeof task[key] === "string"
            )
    );
}

async function importData(event) {
    const file = event.target.files[0];

    if (!file) return;

    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        const imported = Array.isArray(backup)
            ? backup
            : backup.tasks;

        if (
            !Array.isArray(imported) ||
            !imported.every(validateTask)
        ) {
            throw new Error("Invalid backup");
        }

        const ids = new Set(
            imported.map(task => task.id)
        );

        if (ids.size !== imported.length) {
            throw new Error("Duplicate task IDs");
        }

        if (!confirm(
            "Restore this backup? " +
            "This will replace your current tasks."
        )) return;

        const previousTasks = tasks;
        tasks = imported;

        if (!saveTasks()) {
            tasks = previousTasks;
            return;
        }

        render();

        alert("Backup restored successfully.");

    } catch (error) {
        alert("Unable to restore this backup.");
    } finally {
        event.target.value = "";
    }
}

// ========================================
// MAIN RENDER FUNCTION
// ========================================

function render() {
    updateGreeting();
    updatePeriodLabel();
    updateDashboard();
    renderTasks();
}

// ========================================
// APPLICATION EVENT LISTENERS
// ========================================

function initializeApp() {

    $("addTaskBtn").onclick = () =>
        openTaskModal();

    $("closeModal").onclick = () =>
        $("taskModal").close();

    $("taskForm").addEventListener(
        "submit",
        handleTaskSubmit
    );

    $("previousPeriod").onclick = () =>
        changePeriod(-1);

    $("nextPeriod").onclick = () =>
        changePeriod(1);

    $("todayBtn").onclick = () => {
        selectedDate = new Date();
        render();
    };

    document.querySelectorAll(".view-btn")
        .forEach(button => {
            button.onclick = () =>
                setView(button.dataset.view);
        });

    document.querySelectorAll(".category-btn")
        .forEach(button => {

            button.onclick = () => {

                selectedCategory =
                    button.dataset.category;

                document.querySelectorAll(
                    ".category-btn"
                ).forEach(item => {
                    item.classList.remove("active");
                });

                button.classList.add("active");

                renderTasks();
            };
        });

    $("searchTasks").addEventListener(
        "input",
        renderTasks
    );

    $("statusFilter").addEventListener(
        "change",
        renderTasks
    );

    $("priorityFilter").addEventListener(
        "change",
        renderTasks
    );

    $("dashboardBtn").classList.add("active");

    $("dashboardBtn").onclick = () => {
        selectedDate = new Date();
        setView("daily");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    $("calendarBtn").onclick = openCalendar;

    $("reportsBtn").onclick = openReports;

    $("settingsBtn").onclick = () =>
        $("settingsModal").showModal();

    $("closeSettings").onclick = () =>
        $("settingsModal").close();

    $("themeToggle").onclick = toggleTheme;

    $("exportData").onclick = exportData;

    $("importData").addEventListener(
        "change",
        importData
    );

    loadTheme();
    render();

    setInterval(render, 60000);

    document.addEventListener(
        "visibilitychange",
        () => {
            if (!document.hidden) render();
        }
    );

    // Enable offline functionality once
    // the service worker file is created.

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker
            .register("./sw.js")
            .catch(error => {
                console.log(
                    "Offline setup pending.",
                    error
                );
            });
    }

    console.log("TaskCommand initialized.");
}

document.addEventListener(
    "DOMContentLoaded",
    initializeApp
);
