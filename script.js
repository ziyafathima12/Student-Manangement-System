'use strict';

/* ============================================================
   EduTrack — Student Management System
   Plain JavaScript + LocalStorage. No dependencies.
   ============================================================ */

/* ---------- Sample data (used only on first run) ---------- */
const SAMPLE_COURSES = [
  { id: 'c1', name: 'Computer Science' },
  { id: 'c2', name: 'Business Administration' },
  { id: 'c3', name: 'Graphic Design' },
  { id: 'c4', name: 'Mechanical Engineering' },
  { id: 'c5', name: 'Nursing' }
];

const SAMPLE_STUDENTS = [
  {
    id: 'STU-1001',
    name: 'Amara Johnson',
    age: 20,
    gender: 'Female',
    email: 'amara.johnson@example.com',
    phone: '+1 202 555 0143',
    course: 'Computer Science',
    address: '128 Maple Street, Springfield',
    createdAt: '2026-11-28T09:15:00.000Z'
  },
  {
    id: 'STU-1002',
    name: 'Liam Carter',
    age: 22,
    gender: 'Male',
    email: 'liam.carter@example.com',
    phone: '+1 202 555 0187',
    course: 'Business Administration',
    address: '45 Oak Avenue, Riverdale',
    createdAt: '2026-11-25T14:40:00.000Z'
  },
  {
    id: 'STU-1003',
    name: 'Sofia Martinez',
    age: 21,
    gender: 'Female',
    email: 'sofia.martinez@example.com',
    phone: '+1 202 555 0112',
    course: 'Graphic Design',
    address: '9 Pine Road, Lakeside',
    createdAt: '2026-11-19T11:05:00.000Z'
  },
  {
    id: 'STU-1004',
    name: 'Noah Williams',
    age: 23,
    gender: 'Male',
    email: 'noah.williams@example.com',
    phone: '+1 202 555 0165',
    course: 'Mechanical Engineering',
    address: '310 Cedar Lane, Brookfield',
    createdAt: '2026-11-12T16:20:00.000Z'
  },
  {
    id: 'STU-1005',
    name: 'Priya Patel',
    age: 19,
    gender: 'Female',
    email: 'priya.patel@example.com',
    phone: '+1 202 555 0199',
    course: 'Nursing',
    address: '77 Birch Court, Fairview',
    createdAt: '2026-11-08T08:30:00.000Z'
  },
  {
    id: 'STU-1006',
    name: 'Ethan Kim',
    age: 24,
    gender: 'Male',
    email: 'ethan.kim@example.com',
    phone: '+1 202 555 0120',
    course: 'Computer Science',
    address: '512 Elm Street, Westport',
    createdAt: '2026-10-30T13:10:00.000Z'
  }
];

const STORAGE_KEYS = {
  students: 'edutrack.students.v1',
  courses: 'edutrack.courses.v1'
};

/* ---------- App state ---------- */
const state = {
  students: [],
  courses: []
};

let searchTerm = '';
let editingStudentId = null;
let detailsStudentId = null;
let pendingConfirm = null;

/* ---------- Tiny helpers ---------- */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[character];
  });
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map((part) => part.charAt(0)).join('').toUpperCase() || '?';
}

function avatarClass(name) {
  const text = String(name || '');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 997;
  }
  return 'avatar-' + (hash % 6);
}

function countLabel(count, singular, plural) {
  return count + ' ' + (count === 1 ? singular : plural);
}

function nextStudentId() {
  const highest = state.students.reduce((max, student) => {
    const match = String(student.id || '').match(/(\d+)$/);
    const number = match ? parseInt(match[1], 10) : 0;
    return Math.max(max, number);
  }, 1000);
  return 'STU-' + (highest + 1);
}

/* ---------- DOM references ---------- */
const els = {
  sidebar: $('#sidebar'),
  sidebarClose: $('#sidebarClose'),
  overlay: $('#overlay'),
  menuBtn: $('#menuBtn'),
  pageTitle: $('#pageTitle'),
  pageSubtitle: $('#pageSubtitle'),
  navLinks: $$('.nav-link'),
  views: $$('.view'),

  statStudents: $('#statStudents'),
  statCourses: $('#statCourses'),
  statAvgAge: $('#statAvgAge'),
  recentBody: $('#recentBody'),
  courseBreakdown: $('#courseBreakdown'),
  viewAllBtn: $('#viewAllBtn'),

  searchInput: $('#studentSearch'),
  studentCount: $('#studentCount'),
  studentsBody: $('#studentsBody'),

  courseForm: $('#courseForm'),
  courseName: $('#courseName'),
  courseField: $('#courseField'),
  courseError: $('#err-courseName'),
  courseGrid: $('#courseGrid'),
  courseCount: $('#courseCount'),

  addStudentBtn: $('#addStudentBtn'),

  studentModal: $('#studentModal'),
  studentForm: $('#studentForm'),
  studentModalTitle: $('#studentModalTitle'),

  detailsModal: $('#detailsModal'),
  detailsContent: $('#detailsContent'),
  detailsEditBtn: $('#detailsEditBtn'),

  confirmModal: $('#confirmModal'),
  confirmTitle: $('#confirmTitle'),
  confirmMessage: $('#confirmMessage'),
  confirmBtn: $('#confirmBtn'),

  toasts: $('#toasts')
};

/* ---------- LocalStorage ---------- */
function loadData() {
  let storedStudents = null;
  let storedCourses = null;

  try {
    storedStudents = JSON.parse(localStorage.getItem(STORAGE_KEYS.students));
    storedCourses = JSON.parse(localStorage.getItem(STORAGE_KEYS.courses));
  } catch (error) {
    storedStudents = null;
    storedCourses = null;
  }

  const hasStudents = Array.isArray(storedStudents);
  const hasCourses = Array.isArray(storedCourses);

  state.students = hasStudents
    ? storedStudents
    : SAMPLE_STUDENTS.map((student) => ({ ...student }));
  state.courses = hasCourses
    ? storedCourses
    : SAMPLE_COURSES.map((course) => ({ ...course }));

  if (!hasStudents || !hasCourses) {
    persist();
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(state.students));
    localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(state.courses));
  } catch (error) {
    showToast('Could not save data in this browser.', 'error');
  }
}

/* ---------- Validation ---------- */
function getStudentFormData() {
  const form = els.studentForm.elements;
  return {
    studentId: form.studentId.value.trim(),
    fullName: form.fullName.value.trim(),
    age: form.age.value.trim(),
    gender: form.gender.value,
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    course: form.course.value,
    address: form.address.value.trim()
  };
}

function validateStudent(data) {
  const errors = {};

  if (!data.studentId) {
    errors.studentId = 'Student ID is required.';
  } else if (!/^[A-Za-z0-9-]{3,15}$/.test(data.studentId)) {
    errors.studentId = 'Use 3-15 letters, numbers, or hyphens.';
  } else if (
    state.students.some(
      (student) =>
        student.id.toLowerCase() === data.studentId.toLowerCase() &&
        student.id !== editingStudentId
    )
  ) {
    errors.studentId = 'This Student ID is already in use.';
  }

  if (!data.fullName) {
    errors.fullName = 'Full name is required.';
  } else if (data.fullName.length < 2 || data.fullName.length > 60) {
    errors.fullName = 'Name must be between 2 and 60 characters.';
  } else if (!/^[\p{L}][\p{L} .'-]*$/u.test(data.fullName)) {
    errors.fullName = 'Enter a valid name (letters, spaces, . \' - only).';
  }

  if (!data.age) {
    errors.age = 'Age is required.';
  } else if (!/^\d{1,3}$/.test(data.age)) {
    errors.age = 'Age must be a whole number.';
  } else if (Number(data.age) < 10 || Number(data.age) > 100) {
    errors.age = 'Age must be between 10 and 100.';
  }

  if (!data.gender) {
    errors.gender = 'Please select a gender.';
  } else if (!['Male', 'Female', 'Other'].includes(data.gender)) {
    errors.gender = 'Select a valid gender.';
  }

  if (!data.email) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!data.phone) {
    errors.phone = 'Phone number is required.';
  } else if (!/^[0-9+()\-\s]+$/.test(data.phone)) {
    errors.phone = 'Use digits, spaces, +, -, or parentheses only.';
  } else {
    const digits = data.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      errors.phone = 'Phone must contain 7-15 digits.';
    }
  }

  if (!data.course) {
    errors.course = 'Please select a course.';
  } else if (!state.courses.some((course) => course.name === data.course)) {
    errors.course = 'Select a valid course.';
  }

  if (!data.address) {
    errors.address = 'Address is required.';
  } else if (data.address.length < 5) {
    errors.address = 'Address must be at least 5 characters.';
  } else if (data.address.length > 150) {
    errors.address = 'Address must be 150 characters or less.';
  }

  return errors;
}

function clearStudentErrors() {
  $$('.field.invalid', els.studentForm).forEach((field) => field.classList.remove('invalid'));
  $$('.field-error', els.studentForm).forEach((error) => {
    error.textContent = '';
  });
  $$('[aria-invalid]', els.studentForm).forEach((input) => input.removeAttribute('aria-invalid'));
}

function showStudentErrors(errors) {
  Object.keys(errors).forEach((name) => {
    const input = els.studentForm.elements[name];
    const errorEl = document.getElementById('err-' + name);

    if (input) {
      const wrapper = input.closest('.field');
      if (wrapper) wrapper.classList.add('invalid');
      input.setAttribute('aria-invalid', 'true');
    }

    if (errorEl) {
      errorEl.textContent = errors[name];
    }
  });
}

function setCourseError(message) {
  els.courseField.classList.add('invalid');
  els.courseName.setAttribute('aria-invalid', 'true');
  els.courseError.textContent = message;
}

function clearCourseError() {
  els.courseField.classList.remove('invalid');
  els.courseName.removeAttribute('aria-invalid');
  els.courseError.textContent = '';
}

/* ---------- Inline icons (no icon library needed) ---------- */
const ICONS = {
  eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
  edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
  trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
  book: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>',
  inbox: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
  alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>'
};

/* ---------- View switching & sidebar ---------- */
const VIEW_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your students and courses'
  },
  students: {
    title: 'Students',
    subtitle: 'Manage student records and enrollment'
  },
  courses: {
    title: 'Courses',
    subtitle: 'Create and manage available courses'
  }
};

function switchView(view) {
  els.views.forEach((section) => {
    section.classList.toggle('active', section.id === 'view-' + view);
  });

  els.navLinks.forEach((link) => {
    link.classList.toggle('active', link.dataset.view === view);
  });

  const meta = VIEW_META[view] || VIEW_META.dashboard;
  els.pageTitle.textContent = meta.title;
  els.pageSubtitle.textContent = meta.subtitle;
  closeSidebar();
}

function openSidebar() {
  els.sidebar.classList.add('open');
  els.overlay.classList.add('show');
}

function closeSidebar() {
  els.sidebar.classList.remove('open');
  els.overlay.classList.remove('show');
}

/* ---------- Modal & toast helpers ---------- */
function openModal(modal) {
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.modal.open')) {
    document.body.classList.remove('modal-open');
  }
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.innerHTML = (type === 'error' ? ICONS.alert : ICONS.check) + '<span>' + escapeHtml(message) + '</span>';
  els.toasts.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

function askConfirm(title, message, buttonLabel, action) {
  els.confirmTitle.textContent = title;
  els.confirmMessage.textContent = message;
  els.confirmBtn.textContent = buttonLabel;
  pendingConfirm = action;
  openModal(els.confirmModal);
  els.confirmBtn.focus();
}

/* ---------- Small render helpers ---------- */
function emptyRow(colspan, title, text) {
  return (
    '<tr><td colspan="' + colspan + '" class="cell-empty">' +
      '<div class="empty">' +
        '<span class="empty-icon">' + ICONS.inbox + '</span>' +
        '<p class="empty-title">' + escapeHtml(title) + '</p>' +
        '<p class="empty-text">' + escapeHtml(text) + '</p>' +
      '</div>' +
    '</td></tr>'
  );
}

function courseChip(course) {
  if (!course) {
    return '<span class="chip chip-muted">Unassigned</span>';
  }
  return '<span class="chip">' + escapeHtml(course) + '</span>';
}

function genderBadge(gender) {
  const known = ['Male', 'Female', 'Other'].includes(gender);
  const style = known ? gender.toLowerCase() : 'other';
  return '<span class="badge badge-' + style + '">' + escapeHtml(gender || 'Other') + '</span>';
}

/* ---------- Dashboard ---------- */
function renderStats() {
  els.statStudents.textContent = state.students.length;
  els.statCourses.textContent = state.courses.length;

  if (state.students.length === 0) {
    els.statAvgAge.textContent = '—';
    return;
  }

  const totalAge = state.students.reduce((sum, student) => sum + (Number(student.age) || 0), 0);
  els.statAvgAge.textContent = Math.round(totalAge / state.students.length);
}

function renderRecentStudents() {
  const recent = state.students
    .slice()
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  if (recent.length === 0) {
    els.recentBody.innerHTML = emptyRow(3, 'No students yet', 'Add your first student to see them here.');
    return;
  }

  els.recentBody.innerHTML = recent.map((student) => (
    '<tr>' +
      '<td class="cell-student" data-label="Student">' +
        '<div class="person">' +
          '<span class="avatar ' + avatarClass(student.name) + '">' + escapeHtml(initials(student.name)) + '</span>' +
          '<div>' +
            '<span class="person-name">' + escapeHtml(student.name) + '</span>' +
            '<span class="person-sub">' + escapeHtml(student.email) + '</span>' +
          '</div>' +
        '</div>' +
      '</td>' +
      '<td data-label="Student ID"><span class="id-tag">' + escapeHtml(student.id) + '</span></td>' +
      '<td data-label="Course">' + courseChip(student.course) + '</td>' +
    '</tr>'
  )).join('');
}

function renderCourseBreakdown() {
  if (state.courses.length === 0) {
    els.courseBreakdown.innerHTML = '<p class="muted-text">Add a course to see the enrollment distribution.</p>';
    return;
  }

  const rows = state.courses
    .map((course) => ({
      name: course.name,
      count: state.students.filter((student) => student.course === course.name).length
    }))
    .sort((a, b) => b.count - a.count);

  const total = state.students.length;

  els.courseBreakdown.innerHTML = rows.map((row) => {
    const percent = total ? Math.round((row.count / total) * 100) : 0;
    return (
      '<div class="breakdown-row">' +
        '<div class="breakdown-top">' +
          '<span>' + escapeHtml(row.name) + '</span>' +
          '<span class="breakdown-count">' + row.count + '</span>' +
        '</div>' +
        '<div class="breakdown-bar">' +
          '<span class="breakdown-fill" style="width:' + percent + '%"></span>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

/* ---------- Students ---------- */
function renderStudents() {
  const term = searchTerm.trim().toLowerCase();

  const filtered = state.students.filter((student) => {
    const name = String(student.name || '').toLowerCase();
    const id = String(student.id || '').toLowerCase();
    return name.includes(term) || id.includes(term);
  });

  els.studentCount.textContent = term
    ? filtered.length + ' of ' + state.students.length + ' students'
    : countLabel(state.students.length, 'student', 'students');

  if (filtered.length === 0) {
    els.studentsBody.innerHTML = emptyRow(
      7,
      state.students.length ? 'No matching students' : 'No students yet',
      state.students.length
        ? 'Try a different name or student ID.'
        : 'Click "Add Student" to add the first one.'
    );
    return;
  }

  els.studentsBody.innerHTML = filtered.map((student) => (
    '<tr>' +
      '<td class="cell-student" data-label="Student">' +
        '<div class="person">' +
          '<span class="avatar ' + avatarClass(student.name) + '">' + escapeHtml(initials(student.name)) + '</span>' +
          '<div>' +
            '<span class="person-name">' + escapeHtml(student.name) + '</span>' +
            '<span class="person-sub">' + escapeHtml(student.email) + '</span>' +
          '</div>' +
        '</div>' +
      '</td>' +
      '<td data-label="Student ID"><span class="id-tag">' + escapeHtml(student.id) + '</span></td>' +
      '<td data-label="Age">' + escapeHtml(student.age) + '</td>' +
      '<td data-label="Gender">' + genderBadge(student.gender) + '</td>' +
      '<td data-label="Course">' + courseChip(student.course) + '</td>' +
      '<td data-label="Phone"><span class="phone">' + escapeHtml(student.phone) + '</span></td>' +
      '<td class="cell-actions" data-label="Actions">' +
        '<div class="row-actions">' +
          '<button type="button" class="icon-btn sm" data-action="view" data-id="' + escapeHtml(student.id) + '" title="View details" aria-label="View ' + escapeHtml(student.name) + '">' + ICONS.eye + '</button>' +
          '<button type="button" class="icon-btn sm" data-action="edit" data-id="' + escapeHtml(student.id) + '" title="Edit student" aria-label="Edit ' + escapeHtml(student.name) + '">' + ICONS.edit + '</button>' +
          '<button type="button" class="icon-btn sm danger" data-action="delete" data-id="' + escapeHtml(student.id) + '" title="Delete student" aria-label="Delete ' + escapeHtml(student.name) + '">' + ICONS.trash + '</button>' +
        '</div>' +
      '</td>' +
    '</tr>'
  )).join('');
}

function renderCourses() {
  els.courseCount.textContent = countLabel(state.courses.length, 'course', 'courses');

  if (state.courses.length === 0) {
    els.courseGrid.innerHTML =
      '<div class="empty">' +
        '<span class="empty-icon">' + ICONS.book + '</span>' +
        '<p class="empty-title">No courses yet</p>' +
        '<p class="empty-text">Use the form to create your first course.</p>' +
      '</div>';
    return;
  }

  els.courseGrid.innerHTML = state.courses.map((course, index) => {
    const enrolled = state.students.filter((student) => student.course === course.name).length;
    return (
      '<div class="course-card">' +
        '<span class="course-icon tone-' + (index % 5) + '">' + ICONS.book + '</span>' +
        '<div class="course-info">' +
          '<h3 class="course-name">' + escapeHtml(course.name) + '</h3>' +
          '<p class="course-meta">' + countLabel(enrolled, 'student', 'students') + '</p>' +
        '</div>' +
        '<button type="button" class="icon-btn danger" data-delete-course="' + escapeHtml(course.id) + '" title="Delete course" aria-label="Delete ' + escapeHtml(course.name) + '">' + ICONS.trash + '</button>' +
      '</div>'
    );
  }).join('');
}

function renderAll() {
  renderStats();
  renderRecentStudents();
  renderCourseBreakdown();
  renderStudents();
  renderCourses();
}

/* ---------- Student details & form ---------- */
function showStudentDetails(student) {
  detailsStudentId = student.id;
  const safeGender = ['Male', 'Female', 'Other'].includes(student.gender) ? student.gender : 'Other';
  const email = student.email
    ? '<a href="mailto:' + escapeHtml(student.email) + '">' + escapeHtml(student.email) + '</a>'
    : '—';
  const phone = student.phone
    ? '<a href="tel:' + escapeHtml(String(student.phone).replace(/[^\d+]/g, '')) + '">' + escapeHtml(student.phone) + '</a>'
    : '—';

  els.detailsContent.innerHTML =
    '<div class="details-top">' +
      '<span class="avatar details-avatar ' + avatarClass(student.name) + '">' + escapeHtml(initials(student.name)) + '</span>' +
      '<div class="details-identity">' +
        '<p class="details-name">' + escapeHtml(student.name) + '</p>' +
        '<div class="details-tags">' +
          '<span class="id-tag">' + escapeHtml(student.id) + '</span>' +
          courseChip(student.course) +
        '</div>' +
      '</div>' +
    '</div>' +
    '<dl class="details-grid">' +
      '<div class="detail-item"><dt>Full Name</dt><dd>' + escapeHtml(student.name) + '</dd></div>' +
      '<div class="detail-item"><dt>Student ID</dt><dd>' + escapeHtml(student.id) + '</dd></div>' +
      '<div class="detail-item"><dt>Age</dt><dd>' + escapeHtml(student.age) + ' years</dd></div>' +
      '<div class="detail-item"><dt>Gender</dt><dd><span class="badge badge-' + safeGender.toLowerCase() + '">' + escapeHtml(safeGender) + '</span></dd></div>' +
      '<div class="detail-item"><dt>Email</dt><dd>' + email + '</dd></div>' +
      '<div class="detail-item"><dt>Phone Number</dt><dd>' + phone + '</dd></div>' +
      '<div class="detail-item"><dt>Course</dt><dd>' + escapeHtml(student.course || 'Unassigned') + '</dd></div>' +
      '<div class="detail-item detail-full"><dt>Address</dt><dd>' + escapeHtml(student.address) + '</dd></div>' +
    '</dl>';

  openModal(els.detailsModal);
}

function populateCourseOptions() {
  const select = els.studentForm.elements.course;
  const options = state.courses
    .map((course) => '<option value="' + escapeHtml(course.name) + '">' + escapeHtml(course.name) + '</option>')
    .join('');

  select.innerHTML = '<option value="" selected disabled>Select a course</option>' + options;
  select.disabled = state.courses.length === 0;
}

function openStudentForm(student = null) {
  if (!student && state.courses.length === 0) {
    showToast('Add a course before adding students.', 'error');
    switchView('courses');
    return;
  }

  editingStudentId = student ? student.id : null;

  els.studentForm.reset();
  clearStudentErrors();
  populateCourseOptions();

  els.studentModalTitle.textContent = student ? 'Edit Student' : 'Add Student';
  $('#saveStudentBtn').textContent = student ? 'Save Changes' : 'Save Student';

  if (student) {
    const form = els.studentForm.elements;
    form.studentId.value = student.id;
    form.fullName.value = student.name;
    form.age.value = student.age;
    form.gender.value = student.gender;
    form.email.value = student.email;
    form.phone.value = student.phone;
    form.course.value = student.course;
    form.address.value = student.address;
  } else {
    els.studentForm.elements.studentId.value = nextStudentId();
  }

  openModal(els.studentModal);

  setTimeout(() => {
    els.studentForm.elements.fullName.focus();
  }, 60);
}

function confirmDeleteStudent(student) {
  askConfirm(
    'Delete Student?',
    'Remove ' + student.name + ' (' + student.id + ') from the system? This action cannot be undone.',
    'Delete Student',
    () => {
      state.students = state.students.filter((item) => item.id !== student.id);
      persist();
      renderAll();
      showToast('Student deleted.');
    }
  );
}

/* ---------- Form & action handlers ---------- */
function clearFieldError(input) {
  const wrapper = input.closest('.field');
  if (!wrapper) return;

  wrapper.classList.remove('invalid');
  input.removeAttribute('aria-invalid');

  const errorEl = document.getElementById('err-' + input.name);
  if (errorEl) errorEl.textContent = '';
}

function handleStudentSubmit(event) {
  event.preventDefault();
  clearStudentErrors();

  const data = getStudentFormData();
  const errors = validateStudent(data);
  const errorFields = Object.keys(errors);

  if (errorFields.length > 0) {
    showStudentErrors(errors);
    const firstInput = els.studentForm.elements[errorFields[0]];
    if (firstInput) firstInput.focus();
    return;
  }

  const student = {
    id: data.studentId.toUpperCase(),
    name: data.fullName,
    age: Number(data.age),
    gender: data.gender,
    email: data.email.toLowerCase(),
    phone: data.phone,
    course: data.course,
    address: data.address,
    createdAt: new Date().toISOString()
  };

  if (editingStudentId) {
    const index = state.students.findIndex((item) => item.id === editingStudentId);
    if (index !== -1) {
      student.createdAt = state.students[index].createdAt || student.createdAt;
      state.students[index] = student;
      showToast('Student details updated successfully.');
    }
  } else {
    state.students.unshift(student);
    searchTerm = '';
    els.searchInput.value = '';
    showToast('Student added successfully.');
  }

  editingStudentId = null;
  persist();
  renderAll();
  closeModal(els.studentModal);
  els.studentForm.reset();
  clearStudentErrors();
}

function handleCourseSubmit(event) {
  event.preventDefault();
  clearCourseError();

  const name = els.courseName.value.trim();
  let error = '';

  if (!name) {
    error = 'Course name is required.';
  } else if (name.length < 2) {
    error = 'Course name must be at least 2 characters.';
  } else if (name.length > 40) {
    error = 'Course name must be 40 characters or less.';
  } else if (state.courses.some((course) => course.name.toLowerCase() === name.toLowerCase())) {
    error = 'This course already exists.';
  }

  if (error) {
    setCourseError(error);
    els.courseName.focus();
    return;
  }

  state.courses.push({
    id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: name
  });

  persist();
  renderAll();
  els.courseForm.reset();
  showToast('Course added successfully.');
}

function handleStudentAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const student = state.students.find((item) => item.id === button.dataset.id);
  if (!student) return;

  if (button.dataset.action === 'view') {
    showStudentDetails(student);
  } else if (button.dataset.action === 'edit') {
    openStudentForm(student);
  } else if (button.dataset.action === 'delete') {
    confirmDeleteStudent(student);
  }
}

function handleCourseAction(event) {
  const button = event.target.closest('[data-delete-course]');
  if (!button) return;

  const course = state.courses.find((item) => item.id === button.dataset.deleteCourse);
  if (!course) return;

  const enrolled = state.students.filter((student) => student.course === course.name).length;
  const message = enrolled
    ? '"' + course.name + '" has ' + countLabel(enrolled, 'enrolled student', 'enrolled students') + '. They will be marked as Unassigned.'
    : '"' + course.name + '" will be permanently removed.';

  askConfirm('Delete Course?', message, 'Delete Course', () => {
    state.courses = state.courses.filter((item) => item.id !== course.id);

    state.students.forEach((student) => {
      if (student.course === course.name) {
        student.course = '';
      }
    });

    persist();
    renderAll();
    showToast('Course deleted.');
  });
}

/* ---------- Event wiring ---------- */
function initEvents() {
  els.navLinks.forEach((link) => {
    link.addEventListener('click', () => switchView(link.dataset.view));
  });

  els.viewAllBtn.addEventListener('click', () => switchView('students'));
  els.addStudentBtn.addEventListener('click', () => openStudentForm());

  els.menuBtn.addEventListener('click', openSidebar);
  els.sidebarClose.addEventListener('click', closeSidebar);
  els.overlay.addEventListener('click', closeSidebar);

  els.searchInput.addEventListener('input', (event) => {
    searchTerm = event.target.value;
    renderStudents();
  });

  els.studentsBody.addEventListener('click', handleStudentAction);

  els.studentForm.addEventListener('submit', handleStudentSubmit);
  els.studentForm.addEventListener('input', (event) => clearFieldError(event.target));
  els.studentForm.addEventListener('change', (event) => clearFieldError(event.target));

  els.courseForm.addEventListener('submit', handleCourseSubmit);
  els.courseName.addEventListener('input', clearCourseError);
  els.courseGrid.addEventListener('click', handleCourseAction);

  els.detailsEditBtn.addEventListener('click', () => {
    const student = state.students.find((item) => item.id === detailsStudentId);
    closeModal(els.detailsModal);
    if (student) openStudentForm(student);
  });

  els.confirmBtn.addEventListener('click', () => {
    const action = pendingConfirm;
    pendingConfirm = null;
    closeModal(els.confirmModal);
    if (action) action();
  });

  $$('.modal').forEach((modal) => {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-close]');
    if (trigger) closeModal(document.getElementById(trigger.dataset.close));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    const openModals = $$('.modal.open');
    if (openModals.length > 0) {
      closeModal(openModals[openModals.length - 1]);
    } else {
      closeSidebar();
    }
  });
}

/* ---------- Start the app ---------- */
loadData();
initEvents();
renderAll();
