const KEYS = {
  groups: "dean_groups",
  students: "dean_students",
  grades: "dean_grades",
  orders: "dean_orders"
};

function load(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function seedIfEmpty() {
  if (!load(KEYS.groups).length) {
    save(KEYS.groups, [
      { id: 1, name: "И-2-24-01", course: 2, specialty: "09.02.07 ИСП" },
      { id: 2, name: "И-1-25-02", course: 1, specialty: "09.02.07 ИСП" }
    ]);
  }
  if (!load(KEYS.students).length) {
    save(KEYS.students, [
      { id: 1, fullName: "Иванова Анна Сергеевна", groupId: 1, status: "обучается", birth: "2006-03-12" },
      { id: 2, fullName: "Петров Дмитрий Ильич", groupId: 1, status: "обучается", birth: "2005-11-02" },
      { id: 3, fullName: "Сидорова Мария Олеговна", groupId: 2, status: "обучается", birth: "2007-01-20" }
    ]);
  }
  if (!load(KEYS.grades).length) {
    save(KEYS.grades, [
      { id: 1, studentId: 1, subject: "Базы данных", grade: 5, date: "2026-11-10" },
      { id: 2, studentId: 1, subject: "Программирование", grade: 4, date: "2026-11-12" },
      { id: 3, studentId: 2, subject: "Базы данных", grade: 3, date: "2026-11-10" }
    ]);
  }
  if (!load(KEYS.orders).length) {
    save(KEYS.orders, []);
  }
}

function nextId(list) {
  return list.length ? Math.max(...list.map(x => Number(x.id) || 0)) + 1 : 1;
}

/* Groups */
function getGroups() { return load(KEYS.groups); }
function addGroup(data) {
  const list = getGroups();
  const item = { id: nextId(list), ...data };
  list.push(item);
  save(KEYS.groups, list);
  return item;
}
function updateGroup(id, data) {
  const list = getGroups().map(g => String(g.id) === String(id) ? { ...g, ...data, id: g.id } : g);
  save(KEYS.groups, list);
}
function deleteGroup(id) {
  const used = getStudents().some(s => String(s.groupId) === String(id));
  if (used) throw new Error("Нельзя удалить группу: есть студенты");
  save(KEYS.groups, getGroups().filter(g => String(g.id) !== String(id)));
}

/* Students */
function getStudents() { return load(KEYS.students); }
function getStudentById(id) { return getStudents().find(s => String(s.id) === String(id)); }
function addStudent(data) {
  if (!data.fullName || !data.fullName.trim()) throw new Error("Укажите ФИО студента");
  if (!data.groupId) throw new Error("Выберите группу");
  const list = getStudents();
  const item = {
    id: nextId(list),
    fullName: data.fullName.trim(),
    groupId: Number(data.groupId),
    status: data.status || "обучается",
    birth: data.birth || ""
  };
  list.push(item);
  save(KEYS.students, list);
  return item;
}
function updateStudent(id, data) {
  const list = getStudents().map(s => {
    if (String(s.id) !== String(id)) return s;
    return {
      ...s,
      fullName: data.fullName?.trim() || s.fullName,
      groupId: data.groupId != null ? Number(data.groupId) : s.groupId,
      status: data.status || s.status,
      birth: data.birth != null ? data.birth : s.birth
    };
  });
  save(KEYS.students, list);
}
function deleteStudent(id) {
  save(KEYS.students, getStudents().filter(s => String(s.id) !== String(id)));
  save(KEYS.grades, getGrades().filter(g => String(g.studentId) !== String(id)));
}

/* Grades */
function getGrades() { return load(KEYS.grades); }
function addGrade(data) {
  if (!data.studentId) throw new Error("Выберите студента");
  if (!data.subject || !data.subject.trim()) throw new Error("Укажите дисциплину");
  if (data.grade == null || data.grade === "") throw new Error("Укажите оценку");
  const list = getGrades();
  const item = {
    id: nextId(list),
    studentId: Number(data.studentId),
    subject: data.subject.trim(),
    grade: Number(data.grade),
    date: data.date || new Date().toISOString().slice(0, 10)
  };
  list.push(item);
  save(KEYS.grades, list);
  return item;
}
function deleteGrade(id) {
  save(KEYS.grades, getGrades().filter(g => String(g.id) !== String(id)));
}

/* Orders */
function getOrders() { return load(KEYS.orders); }
function addOrder(data) {
  if (!data.studentId) throw new Error("Выберите студента");
  if (!data.type) throw new Error("Укажите тип приказа");
  const list = getOrders();
  const item = {
    id: nextId(list),
    studentId: Number(data.studentId),
    type: data.type,
    number: data.number || String(nextId(list)),
    date: data.date || new Date().toISOString().slice(0, 10),
    note: data.note || ""
  };
  list.push(item);
  save(KEYS.orders, list);

  // side effect on student status
  const statusMap = {
    "отчисление": "отчислен",
    "академический отпуск": "академ. отпуск",
    "зачисление": "обучается",
    "перевод": "обучается"
  };
  if (statusMap[data.type]) {
    updateStudent(data.studentId, { status: statusMap[data.type] });
  }
  return item;
}
function deleteOrder(id) {
  save(KEYS.orders, getOrders().filter(o => String(o.id) !== String(id)));
}

seedIfEmpty();
