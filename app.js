function showToast(msg, isError = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.toggle("error", isError);
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 2800);
}

function gradeLabel(g) {
  if (Number(g) === 1) return "зачёт";
  if (Number(g) === 0) return "незачёт";
  return String(g);
}

function statusBadge(status) {
  if (status === "отчислен") return `<span class="badge danger">${status}</span>`;
  if (status === "академ. отпуск") return `<span class="badge">${status}</span>`;
  return `<span class="badge ok">${status}</span>`;
}

/* Navigation */
document.querySelectorAll("nav button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.section).classList.add("active");
    if (btn.dataset.section === "reports") renderReports();
    if (btn.dataset.section === "grades") {
      fillStudentSelects();
      fillJournalControls();
      renderJournal();
    }
    if (btn.dataset.section === "orders") fillStudentSelects();
  });
});

/* Selects */
function fillGroupSelects() {
  const groups = getGroups();
  const opts = groups.map(g => `<option value="${g.id}">${g.name}</option>`).join("");
  const studentGroup = document.getElementById("student-group");
  const filter = document.getElementById("filter-student-group");
  const current = studentGroup.value;
  const filterCurrent = filter.value;
  studentGroup.innerHTML = `<option value="">Выберите группу</option>` + opts;
  filter.innerHTML = `<option value="">Все группы</option>` + opts;
  if (current) studentGroup.value = current;
  if (filterCurrent) filter.value = filterCurrent;
}

function fillStudentSelects() {
  const students = getStudents().filter(s => s.status !== "отчислен");
  const opts = students.map(s => {
    const g = getGroups().find(x => String(x.id) === String(s.groupId));
    return `<option value="${s.id}">${s.fullName} (${g ? g.name : "—"})` + `</option>`;
  }).join("");
  document.getElementById("grade-student").innerHTML = `<option value="">Выберите студента</option>` + opts;
  document.getElementById("order-student").innerHTML = `<option value="">Выберите студента</option>` + opts;

  const subj = getSubjects();
  const gradeSubj = document.getElementById("grade-subject");
  if (gradeSubj) {
    const prev = gradeSubj.value;
    gradeSubj.innerHTML = `<option value="">Выберите дисциплину</option>` +
      subj.map(s => `<option value="${s}">${s}</option>`).join("");
    if (prev) gradeSubj.value = prev;
  }
}

/* Groups UI */
function resetGroupForm() {
  document.getElementById("edit-group-id").value = "";
  document.getElementById("group-form").reset();
  document.getElementById("group-course").value = 1;
  document.getElementById("group-form-title").textContent = "Новая группа";
  document.getElementById("group-submit").textContent = "Добавить группу";
  document.getElementById("group-cancel").classList.add("hidden");
}

function renderGroups() {
  const list = document.getElementById("groups-list");
  const groups = getGroups();
  if (!groups.length) {
    list.innerHTML = `<p class="empty">Групп пока нет</p>`;
    return;
  }
  list.innerHTML = groups.map(g => {
    const count = getStudents().filter(s => String(s.groupId) === String(g.id)).length;
    return `
      <div class="list-item">
        <div>
          <strong>${g.name}</strong>
          <div class="meta">${g.course} курс · ${g.specialty} · студентов: ${count}</div>
        </div>
        <div class="item-actions">
          <button class="edit" data-edit-group="${g.id}">✎</button>
          <button class="danger" data-del-group="${g.id}">✕</button>
        </div>
      </div>`;
  }).join("");

  list.querySelectorAll("[data-del-group]").forEach(btn => {
    btn.addEventListener("click", () => {
      try {
        if (!confirm("Удалить группу?")) return;
        deleteGroup(btn.dataset.delGroup);
        renderGroups();
        fillGroupSelects();
        renderStudents();
        showToast("Группа удалена");
      } catch (e) {
        showToast(e.message, true);
      }
    });
  });

  list.querySelectorAll("[data-edit-group]").forEach(btn => {
    btn.addEventListener("click", () => {
      const g = getGroups().find(x => String(x.id) === String(btn.dataset.editGroup));
      if (!g) return;
      document.getElementById("edit-group-id").value = g.id;
      document.getElementById("group-name").value = g.name;
      document.getElementById("group-course").value = g.course;
      document.getElementById("group-spec").value = g.specialty;
      document.getElementById("group-form-title").textContent = "Изменить группу";
      document.getElementById("group-submit").textContent = "Сохранить";
      document.getElementById("group-cancel").classList.remove("hidden");
    });
  });
}

document.getElementById("group-form").addEventListener("submit", e => {
  e.preventDefault();
  const data = {
    name: document.getElementById("group-name").value.trim(),
    course: Number(document.getElementById("group-course").value),
    specialty: document.getElementById("group-spec").value.trim()
  };
  const editId = document.getElementById("edit-group-id").value;
  if (editId) {
    updateGroup(editId, data);
    showToast("Группа обновлена");
  } else {
    addGroup(data);
    showToast("Группа добавлена");
  }
  resetGroupForm();
  renderGroups();
  fillGroupSelects();
});
document.getElementById("group-cancel").addEventListener("click", resetGroupForm);

/* Students UI */
function resetStudentForm() {
  document.getElementById("edit-student-id").value = "";
  document.getElementById("student-form").reset();
  document.getElementById("student-form-title").textContent = "Новый студент";
  document.getElementById("student-submit").textContent = "Добавить студента";
  document.getElementById("student-cancel").classList.add("hidden");
  fillGroupSelects();
}

function renderStudents() {
  const list = document.getElementById("students-list");
  const filterGroup = document.getElementById("filter-student-group").value;
  let students = getStudents();
  if (filterGroup) students = students.filter(s => String(s.groupId) === String(filterGroup));
  students = [...students].sort((a, b) => a.fullName.localeCompare(b.fullName, "ru"));

  if (!students.length) {
    list.innerHTML = `<p class="empty">Студентов нет</p>`;
    return;
  }

  list.innerHTML = students.map(s => {
    const g = getGroups().find(x => String(x.id) === String(s.groupId));
    return `
      <div class="list-item">
        <div>
          <strong>${s.fullName}</strong>
          <div class="meta">${g ? g.name : "—"} · ${statusBadge(s.status)}${s.birth ? " · " + s.birth : ""}</div>
        </div>
        <div class="item-actions">
          <button class="edit" data-edit-student="${s.id}">✎</button>
          <button class="danger" data-del-student="${s.id}">✕</button>
        </div>
      </div>`;
  }).join("");

  list.querySelectorAll("[data-del-student]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!confirm("Удалить студента и его оценки?")) return;
      deleteStudent(btn.dataset.delStudent);
      renderStudents();
      fillStudentSelects();
      showToast("Студент удалён");
    });
  });

  list.querySelectorAll("[data-edit-student]").forEach(btn => {
    btn.addEventListener("click", () => {
      const s = getStudentById(btn.dataset.editStudent);
      if (!s) return;
      document.getElementById("edit-student-id").value = s.id;
      document.getElementById("student-name").value = s.fullName;
      document.getElementById("student-group").value = s.groupId;
      document.getElementById("student-birth").value = s.birth || "";
      document.getElementById("student-status").value = s.status;
      document.getElementById("student-form-title").textContent = "Изменить студента";
      document.getElementById("student-submit").textContent = "Сохранить";
      document.getElementById("student-cancel").classList.remove("hidden");
    });
  });
}

document.getElementById("filter-student-group").addEventListener("change", renderStudents);

document.getElementById("student-form").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const data = {
      fullName: document.getElementById("student-name").value,
      groupId: document.getElementById("student-group").value,
      birth: document.getElementById("student-birth").value,
      status: document.getElementById("student-status").value
    };
    const editId = document.getElementById("edit-student-id").value;
    if (editId) {
      updateStudent(editId, data);
      showToast("Студент обновлён");
    } else {
      addStudent(data);
      showToast("Студент добавлен");
    }
    resetStudentForm();
    renderStudents();
    fillStudentSelects();
  } catch (err) {
    showToast(err.message, true);
  }
});
document.getElementById("student-cancel").addEventListener("click", resetStudentForm);

/* Grades / Journal */
const GRADE_CYCLE = ["", "5", "4", "3", "2", "1", "0"];

const DEFAULT_SUBJECTS = [
  "Математическое моделирование",
  "Инструментальные средства разработки программного обеспечения",
  "Физическая культура",
  "Технология разработки программного обеспечения",
  "Иностранный язык в профессиональной деятельности",
  "Математический анализ"
];

function getSubjects() {
  const set = new Set(DEFAULT_SUBJECTS);
  getGrades().forEach(g => { if (g.subject) set.add(g.subject); });
  try {
    JSON.parse(localStorage.getItem("dean_subjects") || "[]").forEach(s => set.add(s));
  } catch {}
  return [...set].sort((a, b) => a.localeCompare(b, "ru"));
}

function fillJournalControls() {
  const groups = getGroups();
  const groupSel = document.getElementById("journal-group");
  const prevG = groupSel.value;
  groupSel.innerHTML = groups.map(g => `<option value="${g.id}">${g.name}</option>`).join("") || `<option value="">Нет групп</option>`;
  if (prevG && [...groupSel.options].some(o => o.value === prevG)) groupSel.value = prevG;

  const subjects = getSubjects();
  const subSel = document.getElementById("journal-subject");
  const prevS = subSel.value;
  subSel.innerHTML = subjects.map(s => `<option value="${s}">${s}</option>`).join("") || `<option value="">Нет предметов</option>`;
  if (prevS && [...subSel.options].some(o => o.value === prevS)) subSel.value = prevS;

  if (!document.getElementById("journal-date").value) {
    document.getElementById("journal-date").value = new Date().toISOString().slice(0, 10);
  }
}

function getJournalDates(groupId, subject) {
  const studentIds = new Set(
    getStudents().filter(s => String(s.groupId) === String(groupId)).map(s => String(s.id))
  );
  const dates = new Set();
  getGrades().forEach(g => {
    if (g.subject === subject && studentIds.has(String(g.studentId)) && g.date) {
      dates.add(g.date);
    }
  });
  // always include selected date column
  const selected = document.getElementById("journal-date").value;
  if (selected) dates.add(selected);
  return [...dates].sort();
}

function findGrade(studentId, subject, date) {
  return getGrades().find(g =>
    String(g.studentId) === String(studentId) &&
    g.subject === subject &&
    g.date === date
  );
}

function renderJournal() {
  const wrap = document.getElementById("journal-wrap");
  const groupId = document.getElementById("journal-group").value;
  const subject = document.getElementById("journal-subject").value;

  if (!groupId || !subject) {
    wrap.innerHTML = `<p class="journal-hint">Выберите группу и предмет</p>`;
    return;
  }

  const students = getStudents()
    .filter(s => String(s.groupId) === String(groupId))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "ru"));

  if (!students.length) {
    wrap.innerHTML = `<p class="journal-hint">В этой группе пока нет студентов</p>`;
    return;
  }

  const dates = getJournalDates(groupId, subject);
  if (!dates.length) {
    wrap.innerHTML = `<p class="journal-hint">Нет дат. Укажите дату занятия сверху.</p>`;
    return;
  }

  let head = `<th class="name">ФИО / Дата</th>` + dates.map(d => {
    const nice = d.slice(8, 10) + "." + d.slice(5, 7);
    return `<th title="${d}">${nice}</th>`;
  }).join("");

  const gradeOptions = [
    { v: "", t: "—" },
    { v: "5", t: "5" },
    { v: "4", t: "4" },
    { v: "3", t: "3" },
    { v: "2", t: "2" },
    { v: "1", t: "зачёт" },
    { v: "0", t: "незачёт" }
  ];

  let body = students.map((s, idx) => {
    const cells = dates.map(date => {
      const g = findGrade(s.id, subject, date);
      const current = g ? String(g.grade) : "";
      const opts = gradeOptions.map(o =>
        `<option value="${o.v}" ${o.v === current ? "selected" : ""}>${o.t}</option>`
      ).join("");
      const cls = current !== "" ? "grade-cell has-grade" : "grade-cell";
      return `<td class="${cls}">
        <select class="grade-select" data-student="${s.id}" data-date="${date}" data-subject="${subject}">
          ${opts}
        </select>
      </td>`;
    }).join("");
    return `<tr><td class="name">${idx + 1}. ${s.fullName}</td>${cells}</tr>`;
  }).join("");

  wrap.innerHTML = `
    <table class="journal-table">
      <thead><tr>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table>
    <p class="journal-hint">Выберите оценку из списка в ячейке. Дата столбцов — из поля «Дата занятия» и уже выставленных оценок.</p>
  `;

  wrap.querySelectorAll(".grade-select").forEach(sel => {
    sel.addEventListener("change", () => setGradeFromSelect(sel));
  });
}

function setGradeFromSelect(sel) {
  const studentId = sel.dataset.student;
  const date = sel.dataset.date;
  const subject = sel.dataset.subject;
  const next = sel.value;
  const existing = findGrade(studentId, subject, date);

  if (existing) deleteGrade(existing.id);

  if (next !== "") {
    try {
      addGrade({ studentId, subject, grade: next, date });
    } catch (e) {
      showToast(e.message, true);
    }
  }
  renderJournal();
}

document.getElementById("journal-group").addEventListener("change", renderJournal);
document.getElementById("journal-subject").addEventListener("change", renderJournal);
document.getElementById("journal-date").addEventListener("change", renderJournal);

document.getElementById("btn-add-subject").addEventListener("click", () => {
  const name = document.getElementById("journal-new-subject").value.trim();
  if (!name) {
    showToast("Введите название предмета", true);
    return;
  }
  // seed subject by optional empty marker grade? better: store via a dummy local list in subjects from grades
  // add a hidden placeholder grade? No — just select it by injecting option and keep in memory via a grade-less approach:
  // create a localStorage subjects list
  const key = "dean_subjects";
  const list = JSON.parse(localStorage.getItem(key) || "[]");
  if (!list.includes(name)) {
    list.push(name);
    localStorage.setItem(key, JSON.stringify(list));
  }
  document.getElementById("journal-new-subject").value = "";
  fillJournalControls();
  document.getElementById("journal-subject").value = name;
  renderJournal();
  showToast("Предмет добавлен");
});

// extend getSubjects
const _origGetSubjects = null;

document.getElementById("grade-form").addEventListener("submit", e => {
  e.preventDefault();
  try {
    addGrade({
      studentId: document.getElementById("grade-student").value,
      subject: document.getElementById("grade-subject").value,
      grade: document.getElementById("grade-value").value,
      date: document.getElementById("grade-date").value
    });
    showToast("Оценка сохранена");
    document.getElementById("grade-form").reset();
    document.getElementById("grade-date").value = new Date().toISOString().slice(0, 10);
    fillJournalControls();
    renderJournal();
  } catch (err) {
    showToast(err.message, true);
  }
});

/* Orders */
document.getElementById("order-form").addEventListener("submit", e => {
  e.preventDefault();
  try {
    addOrder({
      studentId: document.getElementById("order-student").value,
      type: document.getElementById("order-type").value,
      number: document.getElementById("order-number").value,
      date: document.getElementById("order-date").value,
      note: document.getElementById("order-note").value
    });
    showToast("Приказ оформлен");
    document.getElementById("order-form").reset();
    document.getElementById("order-date").value = new Date().toISOString().slice(0, 10);
    renderOrders();
    renderStudents();
    fillStudentSelects();
  } catch (err) {
    showToast(err.message, true);
  }
});

function renderOrders() {
  const list = document.getElementById("orders-list");
  const orders = [...getOrders()].reverse();
  if (!orders.length) {
    list.innerHTML = `<p class="empty">Приказов пока нет</p>`;
    return;
  }
  list.innerHTML = orders.map(o => {
    const s = getStudentById(o.studentId);
    return `
      <div class="list-item">
        <div>
          <strong>Приказ № ${o.number}</strong> · ${o.type}
          <div class="meta">${s ? s.fullName : "—"} · ${o.date}${o.note ? " · " + o.note : ""}</div>
        </div>
        <div class="item-actions">
          <button class="danger" data-del-order="${o.id}">✕</button>
        </div>
      </div>`;
  }).join("");

  list.querySelectorAll("[data-del-order]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!confirm("Удалить приказ?")) return;
      deleteOrder(btn.dataset.delOrder);
      renderOrders();
      showToast("Приказ удалён");
    });
  });
}

/* Reports */
function renderReports() {
  const students = getStudents();
  const groups = getGroups();
  const grades = getGrades().filter(g => Number(g.grade) >= 2);
  const active = students.filter(s => s.status === "обучается");
  const avg = grades.length
    ? (grades.reduce((s, g) => s + Number(g.grade), 0) / grades.length).toFixed(2)
    : "—";

  document.getElementById("stat-students").textContent = students.length;
  document.getElementById("stat-groups").textContent = groups.length;
  document.getElementById("stat-active").textContent = active.length;
  document.getElementById("stat-avg").textContent = avg;

  const byGroup = groups.map(g => {
    const count = students.filter(s => String(s.groupId) === String(g.id)).length;
    const studying = students.filter(s => String(s.groupId) === String(g.id) && s.status === "обучается").length;
    return `<div class="list-item"><div><strong>${g.name}</strong><div class="meta">${g.course} курс · всего ${count}, обучается ${studying}</div></div></div>`;
  }).join("");
  document.getElementById("report-groups").innerHTML = byGroup || `<p class="empty">Нет данных</p>`;

  const bySubject = {};
  getGrades().forEach(g => {
    if (Number(g.grade) < 2) return;
    if (!bySubject[g.subject]) bySubject[g.subject] = { sum: 0, n: 0 };
    bySubject[g.subject].sum += Number(g.grade);
    bySubject[g.subject].n += 1;
  });
  const subjHtml = Object.entries(bySubject)
    .sort((a, b) => a[0].localeCompare(b[0], "ru"))
    .map(([name, d]) => `<div class="list-item"><div><strong>${name}</strong><div class="meta">оценок: ${d.n} · средний балл: ${(d.sum / d.n).toFixed(2)}</div></div></div>`)
    .join("");
  document.getElementById("report-subjects").innerHTML = subjHtml || `<p class="empty">Нет данных</p>`;

  const lastOrders = [...getOrders()].reverse().slice(0, 8);
  document.getElementById("report-orders").innerHTML = lastOrders.length
    ? lastOrders.map(o => {
        const s = getStudentById(o.studentId);
        return `<div class="list-item"><div><strong>${o.type}</strong> № ${o.number}<div class="meta">${s ? s.fullName : "—"} · ${o.date}</div></div></div>`;
      }).join("")
    : `<p class="empty">Приказов нет</p>`;
}

/* Init */
document.getElementById("grade-date").value = new Date().toISOString().slice(0, 10);
document.getElementById("order-date").value = new Date().toISOString().slice(0, 10);
fillGroupSelects();
fillStudentSelects();
renderGroups();
renderStudents();
fillJournalControls();
renderJournal();
renderOrders();
