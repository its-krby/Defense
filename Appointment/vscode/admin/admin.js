const adminIconPaths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  credit: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7-.2.1-1.3.8-.3 1.8h-2.8l-.3-1.8-1.5-.9-1.7.7-1.4-2.4 1.4-1.1v-1.8L6.3 12l1.4-2.4 1.7.7 1.5-.9.3-1.8H14l.3 1.8 1.5.9 1.7-.7 1.4 2.4-1.4 1.1z"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>'
};
const adminPageLabels = {
  dashboard: 'Dashboard',
  staff: 'Staff Directory',
  patients: 'Patients',
  appointments: 'Appointments',
  records: 'Medical Records',
  documents: 'Documents',
  payments: 'Payments',
  activity: 'Activity Log',
  settings: 'Settings'
};
const adminContent = document.getElementById('adminContent');
const adminModalRoot = document.getElementById('modalRoot');
const adminSearch = document.getElementById('adminSearch');
const adminSettingsKey = 'posture-perfect-admin-settings';
const adminToday = new Date();
const adminDateISO = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const adminTodayISO = adminDateISO(adminToday);
const adminDateOffset = offset => {
  const date = new Date(adminToday);
  date.setDate(date.getDate() + offset);
  return adminDateISO(date);
};
const adminCurrency = amount => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount) || 0);
const adminState = {
  page: 'dashboard',
  query: '',
  globalQuery: '',
  patients: [],
  appointments: [],
  medicalRecords: [],
  documents: [],
  payments: [],
  downloadRequests: [],
  staff: [],
  activity: [],
  uploadedFiles: new Map(),
  settings: {},
  selectedPatientId: '',
  selectedMedicalRecordId: '',
  selectedDocumentId: '',
  selectedAppointmentId: '',
  selectedPaymentId: '',
  selectedStaffId: '',
  recordPatientFilter: '',
  staffCreateMode: false,
  patientCreateMode: false,
  patientEditId: '',
  recordCreateMode: false,
  recordCreatePatientId: '',
  recordCreateReturnPatientId: '',
  staffPreviewFile: null,
  staffPreviewUrl: '',
  patientStatusFilter: 'all',
  patientRecencyFilter: 'all',
  staffStatusFilter: 'all',
  staffRoleFilter: 'all',
  staffDepartmentFilter: 'all',
  staffDateFilter: 'all',
  appointmentsStatusFilter: 'all',
  appointmentsDateFilter: 'all',
  recordsStatusFilter: 'all',
  recordsDateFilter: 'all',
  documentsStatusFilter: 'all',
  documentsDateFilter: 'all',
  paymentsStatusFilter: 'all',
  paymentsDateFilter: 'all',
  activityUserFilter: 'all',
  activityRoleFilter: 'all',
  activityModuleFilter: 'all',
  activityDateFilter: 'all',
  selectedActivityId: ''
};

function adminIcon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${adminIconPaths[name] || ''}</svg>`;
}

document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = adminIcon(element.dataset.icon); });

function adminEscape(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function adminFormatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-US', options).format(date);
}

function adminFormatTime(value) {
  if (!value) return '—';
  const [hours, minutes] = value.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return '—';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
}

function adminInitials(value = '') {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'CL';
}

function adminStatus(status) {
  const normalized = String(status || 'Active');
  const className = normalized.toLowerCase().replace(/\s+/g, '-');
  return `<span class="status ${adminEscape(className)}">${adminEscape(normalized)}</span>`;
}

function adminPatient(id) {
  return adminState.patients.find(patient => patient.id === id) || {
    id: id || '—', name: 'Unknown patient', initials: '??', email: '—', phone: '—', condition: '—'
  };
}

function adminMatches(...values) {
  const query = adminState.query.trim().toLocaleLowerCase();
  return !query || values.some(value => String(value ?? '').toLocaleLowerCase().includes(query));
}

function adminGlobalSearchGroups(query) {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return [];
  const matches = values => values.some(value => String(value ?? '').toLocaleLowerCase().includes(term));
  const groups = [
    { category: 'Patients', icon: 'person', items: adminState.patients.filter(patient => matches([patient.name, patient.id, patient.email, patient.phone, patient.status, patient.condition])).map(patient => ({ type: 'patient', id: patient.id, title: patient.name, detail: `Patient · ${patient.id}` })) },
    { category: 'Medical Records', icon: 'heart', items: adminState.medicalRecords.filter(record => matches([record.id, record.diagnosis, record.treatment, record.clinician, record.clinicalNotes, record.prescribedExercises, adminPatient(record.patientId).name, record.patientId])).map(record => ({ type: 'medical-record', id: record.id, patientId: record.patientId, title: record.diagnosis || 'Clinical record', detail: `${adminPatient(record.patientId).name} · ${adminFormatDate(record.createdAt)}` })) },
    { category: 'Documents', icon: 'file', items: adminState.documents.filter(item => matches([item.id, item.title, item.category, item.patientId, adminPatient(item.patientId).name])).map(item => ({ type: 'document', id: item.id, title: item.title, detail: `${item.category} · ${adminPatient(item.patientId).name}` })) },
    { category: 'Appointments', icon: 'calendar', items: adminState.appointments.filter(item => matches([item.id, item.date, item.time, item.reason, item.provider, item.status, item.patientId, adminPatient(item.patientId).name])).map(item => ({ type: 'appointment', id: item.id, title: `${adminPatient(item.patientId).name} · ${adminFormatTime(item.time)}`, detail: `${adminFormatDate(item.date)} · ${item.reason}` })) },
    { category: 'Payments', icon: 'credit', items: adminState.payments.filter(item => matches([item.id, item.service, item.status, item.patientId, adminPatient(item.patientId).name, item.amount, item.due])).map(item => ({ type: 'payment', id: item.id, title: `${item.id} · ${item.service}`, detail: `${adminPatient(item.patientId).name} · ${item.status} · ${adminCurrency(item.amount)}` })) },
    { category: 'Staff Directory', icon: 'users', items: adminState.staff.filter(member => matches([member.displayName, member.id, member.email, member.role, member.department, member.status])).map(member => ({ type: 'staff', id: member.id, title: member.displayName, detail: `${member.role || 'Staff'} · ${member.department || member.email}` })) }
  ];
  return groups.map(group => ({ ...group, items: group.items.slice(0, 5) })).filter(group => group.items.length);
}

function adminRenderGlobalSearchDropdown() {
  const panel = document.getElementById('adminGlobalSearchPanel');
  const query = adminState.globalQuery.trim();
  const groups = adminGlobalSearchGroups(query);
  panel.hidden = !query;
  adminSearch.setAttribute('aria-expanded', String(Boolean(query)));
  if (!query) {
    panel.innerHTML = '';
    return;
  }
  panel.innerHTML = groups.length
    ? groups.map(group => `<section class="global-search-group" role="group" aria-label="${group.category}"><h2 class="global-search-group-title">${group.category}</h2>${group.items.map(item => `<button class="global-search-option" type="button" role="option" data-action="select-global-search-result" data-result-type="${item.type}" data-id="${adminEscape(item.id)}" ${item.patientId ? `data-patient-id="${adminEscape(item.patientId)}"` : ''}><span>${adminIcon(group.icon)}</span><span class="global-search-option-copy"><strong>${adminEscape(item.title)}</strong><small>${adminEscape(item.detail)}</small></span></button>`).join('')}</section>`).join('')
    : '<div class="global-search-empty">No matching patients, records, documents, appointments, payments, or staff.</div>';
}

function adminFilterSelect(label, key, value, options) {
  return `<label class="admin-filter-control"><span>${adminEscape(label)}</span><select aria-label="${adminEscape(label)}" data-admin-filter="${adminEscape(key)}">${options.map(option =>
    `<option value="${adminEscape(option.value)}" ${value === option.value ? 'selected' : ''}>${adminEscape(option.label)}</option>`
  ).join('')}</select></label>`;
}

function adminPageSearch(placeholder) {
  return `<label class="admin-page-search"><span class="search-icon">${adminIcon('search')}</span><input id="adminPageSearch" type="search" value="${adminEscape(adminState.query)}" placeholder="${adminEscape(placeholder)}" aria-label="${adminEscape(placeholder)}" autocomplete="off" /></label>`;
}

function adminPageFilterToolbar(placeholder, statusKey, dateKey, statusOptions, dateLabel = 'Any date') {
  return `<div class="admin-filter-toolbar">${adminPageSearch(placeholder)}
    ${adminFilterSelect('Status', statusKey, adminState[statusKey], statusOptions)}
    ${adminFilterSelect('Date', dateKey, adminState[dateKey], [{ value: 'all', label: dateLabel }, { value: 'today', label: 'Today' }, { value: '7-days', label: 'Last 7 days' }, { value: '30-days', label: 'Last 30 days' }])}
    <button class="button button-secondary admin-filter-reset" type="button" data-action="reset-page-filters">Reset</button>
  </div>`;
}

function adminDateMatches(value, filter) {
  if (filter === 'all') return true;
  const date = String(value || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  if (filter === 'today') return date === adminTodayISO;
  const days = filter === '7-days' ? 7 : 30;
  return date >= adminDateOffset(-days) && date <= adminTodayISO;
}

function adminActivityModule(entry) {
  const text = `${entry.action || ''} ${entry.details || ''}`.toLocaleLowerCase();
  if (/sign(?:ed)? in|sign(?:ed)? out/.test(text)) return 'Authentication';
  if (/patient|medical|record/.test(text)) return 'Patients';
  if (/appointment|visit|schedule/.test(text)) return 'Appointments';
  if (/document|download/.test(text)) return 'Documents';
  if (/payment|invoice|billing/.test(text)) return 'Payments';
  if (/staff|account|password|access/.test(text)) return 'Staff';
  if (/setting|clinic/.test(text)) return 'Settings';
  return 'General';
}

function adminRecentDate(value, days = 30) {
  const timestamp = Date.parse(value || '');
  return Number.isFinite(timestamp) && timestamp >= Date.now() - days * 24 * 60 * 60 * 1000;
}

function adminPerson(patient, compact = false) {
  return `<div class="person-inline">
    <span class="person-avatar green">${adminEscape(patient.initials || adminInitials(patient.name))}</span>
    <span class="person-copy"><strong>${adminEscape(patient.name)}</strong>${compact ? '' : `<small>${adminEscape(patient.id)}</small>`}</span>
  </div>`;
}

function adminStaffAvatar(member) {
  const photo = window.ClinicAuth.getStaffProfilePhoto(member.id);
  return `<span class="person-avatar ${photo ? 'has-profile-photo' : 'green'}" aria-label="${adminEscape(member.displayName)} profile photo" ${photo ? `style="background-image:url('${photo}')"` : ''}>${adminEscape(adminInitials(member.displayName))}</span>`;
}

function adminToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.getElementById('toastRoot').append(toast);
  window.setTimeout(() => toast.remove(), 3600);
}

function adminReadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(adminSettingsKey) || '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new TypeError('Clinic settings must be an object.');
    return saved;
  } catch (error) {
    console.error('Could not load administrator settings.', error);
    throw new Error('Clinic settings could not be loaded from this browser.');
  }
}

async function adminLoadData() {
  adminContent.innerHTML = '<div class="empty-state">Loading clinic data…</div>';
  try {
    if (window.ClinicAuthReady) await window.ClinicAuthReady;
    const session = window.ClinicAuth.getSession();
    if (!session || session.role !== 'admin') throw new Error('Sign in with an administrator account to open this workspace.');
    const [data, staff] = await Promise.all([
      window.ClinicData.loadStaff(),
      Promise.resolve(window.ClinicAuth.listStaffAccounts())
    ]);
    adminState.patients = data.patients;
    adminState.appointments = data.appointments;
    adminState.medicalRecords = data.medicalRecords;
    adminState.documents = data.documents;
    adminState.payments = data.payments;
    adminState.downloadRequests = data.downloadRequests;
    adminState.staff = staff;
    adminState.settings = adminReadSettings();
    adminState.activity = window.ClinicAuth.listActivity();
    adminRender();
  } catch (error) {
    console.error('Could not initialize the administrator workspace.', error);
    adminContent.innerHTML = `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">Clinic data unavailable</h2><p class="panel-description">${adminEscape(error.message)}</p></div><button class="button button-primary" type="button" data-action="retry">Retry</button></div></section>`;
  }
}

function adminHeading(title, subtitle, actions = '') {
  return `<div class="page-heading">
    <div><p class="eyebrow">${adminEscape(adminPageLabels[adminState.page])}</p><h1>${title}</h1><p class="page-subtitle">${subtitle}</p></div>
    ${actions ? `<div class="heading-actions">${actions}</div>` : ''}
  </div>`;
}

function adminStatsCard(label, value, detail, iconName) {
  return `<article class="stat-card">
    <div class="stat-top"><span>${adminEscape(label)}</span><span class="stat-icon">${adminIcon(iconName)}</span></div>
    <div class="stat-value">${adminEscape(value)}</div><div class="stat-foot"><span>${adminEscape(detail)}</span></div>
  </article>`;
}

function adminRender() {
  adminState.activity = window.ClinicAuth.listActivity();
  const title = adminState.staffCreateMode ? 'Add Staff' : adminState.patientCreateMode ? 'Add Patient' : adminState.patientEditId ? 'Edit Patient' : adminState.recordCreateMode ? 'Add Medical Record' : adminPageLabels[adminState.page];
  document.title = `Posture Perfect Chiropractic | ${title}`;
  document.getElementById('breadcrumbCurrent').textContent = title;
  document.getElementById('patientCount').textContent = String(adminState.patients.length);
  document.getElementById('recordCount').textContent = String(adminState.patients.length);
  const pendingAppointments = adminState.appointments.filter(item => item.status === 'Pending').length;
  const pendingAppointmentBadge = document.getElementById('pendingCount');
  pendingAppointmentBadge.textContent = pendingAppointments ? String(pendingAppointments) : '';
  pendingAppointmentBadge.hidden = !pendingAppointments || adminState.settings.notifyRequests === false;
  const pendingRequests = adminState.downloadRequests.filter(request => request.status === 'Pending').length;
  const requestBadge = document.getElementById('requestCount');
  requestBadge.textContent = pendingRequests ? String(pendingRequests) : '';
  requestBadge.hidden = !pendingRequests || adminState.settings.notifyRequests === false;
  const outstandingPayments = adminState.payments.filter(invoice => Number(invoice.amount) > adminPaymentPaid(invoice)).length;
  const paymentBadge = document.getElementById('paymentCount');
  paymentBadge.textContent = outstandingPayments ? String(outstandingPayments) : '';
  paymentBadge.hidden = !outstandingPayments;
  const recentActivity = adminState.activity.filter(entry => adminActivityDateMatches(entry.createdAt, 'today')).length;
  const activityBadge = document.getElementById('activityCount');
  activityBadge.textContent = recentActivity ? String(recentActivity) : '';
  activityBadge.hidden = !recentActivity;
  adminRenderNotifications(pendingAppointments, pendingRequests);
  document.querySelectorAll('.nav-item[data-page]').forEach(button => {
    button.classList.toggle('is-active', button.dataset.page === adminState.page);
  });
  adminSearch.value = adminState.globalQuery;
  adminSearch.placeholder = 'Search clinic...';
  if (adminState.page === 'dashboard') adminRenderDashboard();
  if (adminState.page === 'staff') adminRenderStaff();
  if (adminState.page === 'patients') adminRenderPatients();
  if (adminState.page === 'appointments') adminRenderAppointments();
  if (adminState.page === 'records') adminRenderRecords(adminState.recordPatientFilter);
  if (adminState.page === 'documents') adminRenderDocuments();
  if (adminState.page === 'payments') adminRenderPayments();
  if (adminState.page === 'activity') adminRenderActivity();
  if (adminState.page === 'settings') adminRenderSettings();
}

function adminRenderNotifications(pendingAppointments, pendingRequests) {
  const unreadCount = pendingAppointments + pendingRequests;
  const badge = document.getElementById('notificationCount');
  badge.textContent = unreadCount ? String(unreadCount) : '';
  badge.hidden = unreadCount === 0;
  document.querySelector('.notification-trigger').setAttribute('aria-label', unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications');
  const notifications = [
    ...(pendingAppointments ? [{ page: 'appointments', icon: 'calendar', title: `${pendingAppointments} appointment request${pendingAppointments === 1 ? '' : 's'} need review`, detail: 'Review and confirm pending appointments.' }] : []),
    ...(pendingRequests ? [{ page: 'documents', icon: 'file', title: `${pendingRequests} document request${pendingRequests === 1 ? '' : 's'} need review`, detail: 'Review patient download requests.' }] : [])
  ];
  document.getElementById('notificationPanelContent').innerHTML = notifications.length
    ? notifications.map(item => `<button class="notification-item" type="button" data-page="${item.page}"><span class="notification-item-icon">${adminIcon(item.icon)}</span><span class="notification-item-copy"><strong>${adminEscape(item.title)}</strong><small>${adminEscape(item.detail)}</small></span></button>`).join('')
    : '<div class="notification-empty">You’re all caught up.</div>';
}

function adminRenderDashboard() {
  const todayAppointments = adminState.appointments
    .filter(item => item.date === adminTodayISO && item.status !== 'Cancelled')
    .sort((a, b) => a.time.localeCompare(b.time));
  const pendingAppointments = adminState.appointments.filter(item => item.status === 'Pending');
  const activeStaff = adminState.staff.filter(member => member.status === 'Active');
  const paidRevenue = adminState.payments.reduce((sum, invoice) => sum + Number(invoice.paidAmount ?? (invoice.status === 'Paid' ? invoice.amount : 0)), 0);
  const dateLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(adminToday);
  const rows = todayAppointments.slice(0, 5).filter(item => adminMatches(adminPatient(item.patientId).name, item.reason, item.provider));
  const unresolved = pendingAppointments.length + adminState.downloadRequests.filter(request => request.status === 'Pending').length;
  const greeting = adminToday.getHours() < 12 ? 'Good morning' : adminToday.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  adminContent.innerHTML = `
    <section class="welcome-banner admin-welcome">
      <div class="welcome-copy"><p class="eyebrow">${adminEscape(dateLabel)}</p><h1>${greeting}, ${adminEscape((window.ClinicAuth.getSession()?.displayName || 'Administrator').split(' ')[0])} <span aria-hidden="true">✦</span></h1><p>Oversee your team, patient requests, and clinic operations.</p></div>
      <div class="welcome-actions"><span class="date-pill">${adminIcon('calendar')}${adminEscape(dateLabel)}</span><button class="button button-primary" type="button" data-action="new-appointment">${adminIcon('plus')} Add appointment</button></div>
    </section>
    ${unresolved ? `<section class="pending-request-alert"><div><strong>${unresolved} item${unresolved === 1 ? '' : 's'} need administrator review</strong><p>${pendingAppointments.length} appointment request${pendingAppointments.length === 1 ? '' : 's'} and ${adminState.downloadRequests.filter(request => request.status === 'Pending').length} document request${adminState.downloadRequests.filter(request => request.status === 'Pending').length === 1 ? '' : 's'} pending.</p></div><button class="button button-secondary" type="button" data-page="${pendingAppointments.length ? 'appointments' : 'documents'}">Review requests ${adminIcon('arrow')}</button></section>` : ''}
    <section class="stats-grid admin-stats" aria-label="Clinic overview">
      ${adminStatsCard('Total staff', String(adminState.staff.length).padStart(2, '0'), `${activeStaff.length} active · ${adminState.staff.length - activeStaff.length} inactive`, 'users')}
      ${adminStatsCard('Total patients', String(adminState.patients.length).padStart(2, '0'), 'In your clinic directory', 'person')}
      ${adminStatsCard("Today's appointments", String(todayAppointments.length).padStart(2, '0'), `${todayAppointments.filter(item => item.status === 'Completed').length} completed · ${todayAppointments.length - todayAppointments.filter(item => item.status === 'Completed').length} remaining`, 'calendar')}
      ${adminStatsCard('Pending requests', String(unresolved).padStart(2, '0'), 'Appointments and document access', 'clock')}
      ${adminStatsCard('Total revenue', adminCurrency(paidRevenue), 'Collected to date · PHP', 'credit')}
    </section>
    <div class="admin-callout">${adminIcon('shield')}<span><strong>Clinic at a glance.</strong> ${pendingAppointments.length ? `${pendingAppointments.length} appointment${pendingAppointments.length === 1 ? '' : 's'} need a decision.` : 'No appointment requests are waiting.'} Patient, schedule, and billing data is shared with the Staff Panel.</span></div>
    <div class="admin-overview-grid">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Today's appointments</h2><p class="panel-description">${todayAppointments.length} appointments on the clinic schedule</p></div><button class="text-link" type="button" data-page="appointments">View all ${adminIcon('arrow')}</button></div>
        <div class="admin-panel-list">${rows.length ? rows.map(item => `<div class="admin-list-row"><span class="appointment-time">${adminFormatTime(item.time)}</span>${adminPerson(adminPatient(item.patientId), true)}<span class="row-reason">${adminEscape(item.reason)}</span>${adminStatus(item.status)}</div>`).join('') : '<div class="empty-state"><p>No appointments match your search or are scheduled for today.</p></div>'}</div>
      </section>
      <div class="side-stack">
        <section class="panel">
          <div class="panel-header"><div><h2 class="panel-title">Quick actions</h2><p class="panel-description">Manage common clinic workflows</p></div></div>
          <div class="admin-shortcuts">
            <button class="admin-shortcut" type="button" data-action="new-staff">${adminIcon('users')} Add staff member</button>
            <button class="admin-shortcut" type="button" data-action="new-patient">${adminIcon('person')} Add patient</button>
            <button class="admin-shortcut" type="button" data-action="new-appointment">${adminIcon('calendar')} Schedule visit</button>
            <button class="admin-shortcut" type="button" data-page="documents">${adminIcon('file')} Review documents</button>
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><div><h2 class="panel-title">Latest activity</h2><p class="panel-description">Recent administrator actions</p></div><button class="text-link" type="button" data-page="activity">View log ${adminIcon('arrow')}</button></div>
          <div class="activity-list">${adminState.activity.slice(0, 3).map(entry => `<div class="activity-item"><span class="activity-icon">${adminIcon('check')}</span><span class="activity-copy"><strong>${adminEscape(entry.action)}</strong><small>${adminEscape(entry.details)} · ${adminFormatDate(entry.createdAt)}</small></span></div>`).join('') || '<div class="empty-state"><p>Administrator activity will appear here.</p></div>'}</div>
        </section>
      </div>
    </div>`;
}

function adminRenderStaff() {
  if (adminState.staffCreateMode) {
    adminRenderStaffCreatePage();
    return;
  }
  const members = adminState.staff.filter(member => {
    const matchesDate = adminState.staffDateFilter === 'all' ||
      (adminState.staffDateFilter === 'recently-added' && adminRecentDate(member.createdAt)) ||
      (adminState.staffDateFilter === 'recently-updated' && adminRecentDate(member.lastUpdatedAt || member.createdAt));
    return adminMatches(member.displayName, member.id, member.email, member.role, member.status, member.department) &&
      (adminState.staffStatusFilter === 'all' || member.status === adminState.staffStatusFilter) &&
      (adminState.staffRoleFilter === 'all' || member.role === adminState.staffRoleFilter) &&
      (adminState.staffDepartmentFilter === 'all' || member.department === adminState.staffDepartmentFilter) &&
      matchesDate;
  });
  const departments = [...new Set(adminState.staff.map(member => member.department).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const actions = `<button class="button button-secondary" type="button" data-action="export-staff">${adminIcon('download')} Export</button><button class="button button-primary" type="button" data-action="new-staff">${adminIcon('plus')} Add staff member</button>`;
  adminContent.innerHTML = `${adminHeading('Staff Directory', 'Search, review, and manage staff accounts and portal access.', actions)}
    <div class="admin-callout">${adminIcon('shield')}<span>Passwords are stored as one-way verifiers and cannot be viewed. Use Reset password to set a new staff password; credentials remain admin-only.</span></div>
    <section class="metric-strip">
      <article class="metric-card"><div class="metric-label">Team members</div><div class="metric-value">${adminState.staff.length}<span class="admin-metric-note">Total accounts</span></div></article>
      <article class="metric-card"><div class="metric-label">Active access</div><div class="metric-value">${adminState.staff.filter(member => member.status === 'Active').length}<span class="metric-note positive">Can sign in</span></div></article>
      <article class="metric-card"><div class="metric-label">Inactive access</div><div class="metric-value">${adminState.staff.filter(member => member.status !== 'Active').length}<span class="admin-metric-note">Sign-in disabled</span></div></article>
    </section>
    <div class="admin-filter-toolbar">${adminPageSearch('Search name, staff ID, email, role, or status...')}
      ${adminFilterSelect('Role', 'staffRoleFilter', adminState.staffRoleFilter, [{ value: 'all', label: 'All roles' }, { value: 'staff', label: 'Staff' }])}
      ${adminFilterSelect('Status', 'staffStatusFilter', adminState.staffStatusFilter, [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }])}
      ${adminFilterSelect('Department', 'staffDepartmentFilter', adminState.staffDepartmentFilter, [{ value: 'all', label: 'All departments' }, ...departments.map(value => ({ value, label: value }))])}
      ${adminFilterSelect('Date', 'staffDateFilter', adminState.staffDateFilter, [{ value: 'all', label: 'Any date' }, { value: 'recently-added', label: 'Recently added' }, { value: 'recently-updated', label: 'Recently updated' }])}
      <button class="button button-secondary admin-filter-reset" type="button" data-action="reset-page-filters">Reset</button>
    </div>
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Staff directory</h2><p class="panel-description">${members.length} matching account${members.length === 1 ? '' : 's'}</p></div></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Staff member</th><th>Email</th><th>Portal role</th><th>Last active</th><th>Access</th><th>Actions</th></tr></thead><tbody>
      ${members.map(member => `<tr class="${member.id === adminState.selectedStaffId ? 'global-search-target' : ''}" ${member.id === adminState.selectedStaffId ? 'data-global-highlight="true"' : ''}><td><div class="admin-staff-cell">${adminStaffAvatar(member)}<div class="admin-table-name"><strong>${adminEscape(member.displayName)}</strong><small>${adminEscape(member.id === 'demo-staff' ? 'Existing demo account' : member.id)}</small></div></div></td><td>${adminEscape(member.email)}</td><td>${adminEscape(member.role || 'staff')}</td><td>${member.lastActiveAt ? `${adminFormatDate(member.lastActiveAt)}<br><span class="table-muted">${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(member.lastActiveAt))}</span>` : '<span class="table-muted">Never</span>'}</td><td>${adminStatus(member.status)}</td><td><div class="table-actions"><button class="table-action" type="button" data-action="staff-details" data-id="${adminEscape(member.id)}">Details</button><button class="table-action" type="button" data-action="edit-staff" data-id="${adminEscape(member.id)}">Edit</button><button class="table-action" type="button" data-action="toggle-staff" data-id="${adminEscape(member.id)}" data-status="${member.status === 'Active' ? 'Inactive' : 'Active'}">${member.status === 'Active' ? 'Deactivate' : 'Reactivate'}</button></div></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty-state"><p>No staff accounts match the search and filters.</p></div></td></tr>'}
      </tbody></table></div></section>`;
}

function adminPatientClinician(patientId) {
  const patient = adminState.patients.find(item => item.id === patientId);
  if (patient?.primaryClinician) return patient.primaryClinician;
  const record = adminState.medicalRecords
    .filter(item => item.patientId === patientId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  const appointment = adminState.appointments
    .filter(item => item.patientId === patientId && item.status !== 'Cancelled')
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))[0];
  return record?.clinician || (appointment?.provider !== 'To be assigned' ? appointment?.provider : '') || '—';
}

function adminPatientNextAppointment(patientId) {
  return adminState.appointments
    .filter(item => item.patientId === patientId && item.date >= adminTodayISO &&
      item.status !== 'Cancelled' && item.status !== 'Completed')
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))[0] || null;
}

function adminRenderPatients() {
  if (adminState.patientCreateMode) {
    adminRenderPatientCreatePage();
    return;
  }
  if (adminState.patientEditId) {
    const patient = adminState.patients.find(item => item.id === adminState.patientEditId);
    if (!patient) throw new Error('The patient record could not be found.');
    adminRenderPatientEditPage(patient);
    return;
  }
  const patientSummaries = adminState.patients.map(patient => ({
    patient,
    clinician: adminPatientClinician(patient.id),
    nextAppointment: adminPatientNextAppointment(patient.id)
  }));
  const patients = patientSummaries.filter(({ patient, clinician }) =>
    adminMatches(patient.name, patient.id, patient.email, patient.phone, patient.status, patient.address, clinician) &&
    (adminState.patientStatusFilter === 'all' || patient.status === adminState.patientStatusFilter) &&
    (adminState.patientRecencyFilter !== 'recent' || patient.lastVisit >= adminDateOffset(-30))
  );
  const activePatients = adminState.patients.filter(patient => patient.status === 'Active').length;
  const selectedPatientSummary = patients.find(({ patient }) => patient.id === adminState.selectedPatientId) || patients[0] || null;
  adminState.selectedPatientId = selectedPatientSummary?.patient.id || '';
  const actions = `<button class="button button-primary" type="button" data-action="new-patient">${adminIcon('plus')} Add patient</button>`;
  adminContent.innerHTML = `${adminHeading('Patients', 'Manage patient profiles and their clinic contact information.', actions)}
    <section class="admin-patient-summary" aria-label="Patient totals">
      <span class="admin-patient-summary-icon">${adminIcon('users')}</span>
      <div><strong>${adminState.patients.length} registered patients</strong><p>${activePatients} active · ${adminState.patients.length - activePatients} inactive</p></div>
    </section>
    <div class="admin-filter-toolbar">${adminPageSearch('Search patient name, ID, email, phone, or status...')}
      ${adminFilterSelect('Status', 'patientStatusFilter', adminState.patientStatusFilter, [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }])}
      ${adminFilterSelect('Date', 'patientRecencyFilter', adminState.patientRecencyFilter, [{ value: 'all', label: 'Any visit date' }, { value: 'recent', label: 'Seen in last 30 days' }])}
      <button class="button button-secondary admin-filter-reset" type="button" data-action="reset-page-filters">Reset</button>
    </div>
    <div class="admin-patients-layout">
      <section class="panel data-panel admin-patient-directory-panel"><div class="panel-header"><div><h2 class="panel-title">Patient directory</h2><p class="panel-description">${patients.length} patient${patients.length === 1 ? '' : 's'} displayed</p></div></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Patient</th><th>Clinician</th><th>Last visit</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${patients.map(({ patient, clinician }) => `<tr class="${patient.id === adminState.selectedPatientId ? 'is-selected global-search-target' : ''}" ${patient.id === adminState.selectedPatientId ? 'data-global-highlight="true"' : ''}><td>${adminPerson(patient)}</td><td>${adminEscape(clinician)}</td><td>${patient.lastVisit ? adminFormatDate(patient.lastVisit) : 'Not yet seen'}</td><td>${adminStatus(patient.status)}</td><td><div class="table-actions"><button class="table-action" type="button" data-action="view-patient" data-id="${adminEscape(patient.id)}" aria-pressed="${patient.id === adminState.selectedPatientId}">View</button><button class="table-action" type="button" data-action="patient-records" data-id="${adminEscape(patient.id)}">Medical Records</button></div></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty-state"><p>No patient records match your search.</p></div></td></tr>'}
        </tbody></table></div><div class="pagination"><span>Showing ${patients.length} of ${adminState.patients.length} patients</span></div>
      </section>
      ${adminPatientInformation(selectedPatientSummary?.patient || null, selectedPatientSummary?.nextAppointment || null)}
    </div>`;
}

function adminRenderAppointments() {
  const appointments = adminState.appointments
    .filter(item => adminMatches(adminPatient(item.patientId).name, item.patientId, item.reason, item.provider, item.date, item.status) &&
      (adminState.appointmentsStatusFilter === 'all' || item.status === adminState.appointmentsStatusFilter) &&
      adminDateMatches(item.date, adminState.appointmentsDateFilter))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const pendingCount = adminState.appointments.filter(item => item.status === 'Pending').length;
  const actions = `<button class="button button-secondary" type="button" data-action="export-appointments">${adminIcon('download')} Export</button><button class="button button-primary" type="button" data-action="new-appointment">${adminIcon('plus')} Add appointment</button>`;
  adminContent.innerHTML = `${adminHeading('Appointments', 'Review appointment requests and manage the clinic schedule.', actions)}
    ${pendingCount ? `<section class="pending-request-alert"><div><strong>${pendingCount} appointment request${pendingCount === 1 ? '' : 's'} need review</strong><p>Confirm or cancel requests after checking provider availability.</p></div></section>` : ''}
    ${adminPageFilterToolbar('Search patient, reason, provider, or status...', 'appointmentsStatusFilter', 'appointmentsDateFilter', [{ value: 'all', label: 'All statuses' }, ...[...new Set(adminState.appointments.map(item => item.status))].map(value => ({ value, label: value }))], 'Any appointment date')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Appointment schedule</h2><p class="panel-description">${appointments.length} appointments · ${pendingCount} pending requests</p></div></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Date &amp; time</th><th>Patient</th><th>Visit reason</th><th>Provider</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${appointments.map(item => `<tr class="${item.id === adminState.selectedAppointmentId ? 'global-search-target' : ''}" ${item.id === adminState.selectedAppointmentId ? 'data-global-highlight="true"' : ''}><td>${adminFormatDate(item.date)}<br><span class="table-muted">${adminFormatTime(item.time)}</span></td><td>${adminPerson(adminPatient(item.patientId))}</td><td>${adminEscape(item.reason)}</td><td>${adminEscape(item.provider || 'Unassigned')}</td><td>${adminStatus(item.status)}</td><td><div class="table-actions">${item.status === 'Pending' ? `<button class="table-action" type="button" data-action="appointment-status" data-id="${adminEscape(item.id)}" data-status="Confirmed">Confirm</button><button class="table-action danger" type="button" data-action="appointment-status" data-id="${adminEscape(item.id)}" data-status="Cancelled">Reject</button>` : item.status === 'Confirmed' || item.status === 'Checked in' ? `<button class="table-action" type="button" data-action="appointment-status" data-id="${adminEscape(item.id)}" data-status="Completed">Complete</button><button class="table-action danger" type="button" data-action="appointment-status" data-id="${adminEscape(item.id)}" data-status="Cancelled">Cancel</button>` : '<span class="table-muted">—</span>'}</div></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty-state"><p>No appointments match your search.</p></div></td></tr>'}
      </tbody></table></div></section>`;
}

function adminRenderRecords(patientFilter = '') {
  if (adminState.recordCreateMode) {
    adminRenderMedicalRecordCreatePage();
    return;
  }
  const selectedPatient = patientFilter ? adminState.patients.find(patient => patient.id === patientFilter) : null;
  const patients = adminState.patients.filter(patient => (!patientFilter || patient.id === patientFilter) &&
    adminMatches(patient.name, patient.id, patient.condition, patient.lastVisit, patient.status) &&
    (adminState.recordsStatusFilter === 'all' || patient.status === adminState.recordsStatusFilter) &&
    adminDateMatches(patient.lastVisit, adminState.recordsDateFilter));
  const actions = `<button class="button button-secondary" type="button" data-action="export-records">${adminIcon('download')} Export</button><button class="button button-primary" type="button" data-action="new-medical-record"${selectedPatient ? ` data-id="${adminEscape(selectedPatient.id)}"` : ''}>${adminIcon('plus')} Add record</button>`;
  if (patientFilter && !selectedPatient) {
    adminContent.innerHTML = `${adminHeading('Medical Records', 'The selected patient record is no longer available.', actions)}
      <section class="panel"><div class="empty-state"><p>Choose another patient or return to all medical records.</p><button class="button button-secondary" type="button" data-action="clear-record-patient-filter">All patient records</button></div></section>`;
    return;
  }
  if (selectedPatient) {
    const queryMatchesPatient = adminMatches(selectedPatient.name, selectedPatient.id, selectedPatient.email, selectedPatient.phone, selectedPatient.condition, selectedPatient.allergies, selectedPatient.medications, selectedPatient.medicalHistory);
    const appointments = adminState.appointments.filter(item => item.patientId === selectedPatient.id &&
      (queryMatchesPatient || adminMatches(item.reason, item.provider, item.date, item.status)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
    const clinicalRecords = adminState.medicalRecords.filter(record => record.patientId === selectedPatient.id &&
      (queryMatchesPatient || adminMatches(record.diagnosis, record.treatment, record.clinician, record.clinicalNotes, record.prescribedExercises)))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const emergencyContact = [selectedPatient.emergencyContactName, selectedPatient.emergencyContactRelationship, selectedPatient.emergencyContactPhone].filter(Boolean).join(' · ');
    adminContent.innerHTML = `${adminHeading('Medical Records', `Record history and clinical information for ${adminEscape(selectedPatient.name)}.`, actions)}
      <section class="panel admin-record-context">
        <div class="panel-header"><div><h2 class="panel-title">${adminEscape(selectedPatient.name)}</h2><p class="panel-description">Patient ID · ${adminEscape(selectedPatient.id)}</p></div><button class="button button-secondary" type="button" data-action="clear-record-patient-filter">All patient records</button></div>
        <div class="detail-grid">
          <div class="detail-item"><span>Email</span><strong>${adminEscape(selectedPatient.email || '—')}</strong></div>
          <div class="detail-item"><span>Phone</span><strong>${adminEscape(selectedPatient.phone || '—')}</strong></div>
          <div class="detail-item"><span>Date of birth · Gender</span><strong>${adminEscape([selectedPatient.dob ? adminFormatDate(selectedPatient.dob) : '', selectedPatient.gender].filter(Boolean).join(' · ') || '—')}</strong></div>
          <div class="detail-item"><span>Address</span><strong>${adminEscape(selectedPatient.address || '—')}</strong></div>
          <div class="detail-item"><span>Emergency contact</span><strong>${adminEscape(emergencyContact || '—')}</strong></div>
          <div class="detail-item"><span>Last visit</span><strong>${adminFormatDate(selectedPatient.lastVisit)}</strong></div>
        </div>
      </section>
      <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Medical information</h2><p class="panel-description">Diagnosis, allergies, medications, and clinical notes</p></div><button class="button button-secondary button-small" type="button" data-action="edit-record" data-id="${adminEscape(selectedPatient.id)}">Edit medical information</button></div>
        <div class="detail-grid">
          <div class="detail-item"><span>Health focus / diagnosis</span><strong>${adminEscape(selectedPatient.condition || '—')}</strong></div>
          <div class="detail-item"><span>Allergies</span><strong>${adminEscape(selectedPatient.allergies || '—')}</strong></div>
          <div class="detail-item"><span>Current medications</span><strong>${adminEscape(selectedPatient.medications || '—')}</strong></div>
          <div class="detail-item"><span>Medical history / clinical notes</span><strong>${adminEscape(selectedPatient.medicalHistory || '—')}</strong></div>
        </div>
      </section>
      <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Clinical record history</h2><p class="panel-description">${clinicalRecords.length} medical record${clinicalRecords.length === 1 ? '' : 's'} on file</p></div></div>
        <div class="admin-clinical-record-list">
          ${clinicalRecords.map(record => `<article class="admin-clinical-record${record.id === adminState.selectedMedicalRecordId ? ' global-search-target' : ''}" ${record.id === adminState.selectedMedicalRecordId ? 'data-global-highlight="true"' : ''}><div class="admin-clinical-record-heading"><div><strong>${adminEscape(record.diagnosis)}</strong><small>${adminFormatDate(record.createdAt)} · ${adminEscape(record.clinician)}</small></div></div><dl>
            <div><dt>Treatment</dt><dd>${adminEscape(record.treatment)}</dd></div>
            ${record.clinicalNotes ? `<div><dt>Clinical notes</dt><dd>${adminEscape(record.clinicalNotes)}</dd></div>` : ''}
            ${record.prescribedExercises ? `<div><dt>Prescribed exercises</dt><dd>${adminEscape(record.prescribedExercises)}</dd></div>` : ''}
          </dl></article>`).join('') || '<p class="admin-record-empty">No medical records have been added for this patient yet.</p>'}
        </div>
      </section>
      <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Visit history</h2><p class="panel-description">${appointments.length} appointment${appointments.length === 1 ? '' : 's'} on record</p></div></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Date &amp; time</th><th>Reason</th><th>Provider</th><th>Status</th></tr></thead><tbody>
          ${appointments.map(item => `<tr><td>${adminFormatDate(item.date)}<br><span class="table-muted">${adminFormatTime(item.time)}</span></td><td>${adminEscape(item.reason)}</td><td>${adminEscape(item.provider || 'Unassigned')}</td><td>${adminStatus(item.status)}</td></tr>`).join('') || '<tr><td colspan="4"><div class="empty-state"><p>No visits are recorded for this patient.</p></div></td></tr>'}
        </tbody></table></div>
      </section>
      `;
    return;
  }

  adminContent.innerHTML = `${adminHeading('Medical Records', 'Review patient clinical information and visit histories.', actions)}
    ${adminPageFilterToolbar('Search patient, ID, health focus, or status...', 'recordsStatusFilter', 'recordsDateFilter', [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }], 'Any visit date')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Patient record overview</h2><p class="panel-description">${patients.length} patient record${patients.length === 1 ? '' : 's'}</p></div></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Patient</th><th>Last visit</th><th>Health focus</th><th>Patient status</th><th>Actions</th></tr></thead><tbody>
      ${patients.map(patient => `<tr><td>${adminPerson(patient)}</td><td>${adminFormatDate(patient.lastVisit)}</td><td>${adminEscape(patient.condition || '—')}</td><td>${adminStatus(patient.status)}</td><td><div class="table-actions"><button class="table-action" type="button" data-action="patient-records" data-id="${adminEscape(patient.id)}">View medical records</button><button class="table-action" type="button" data-action="edit-record" data-id="${adminEscape(patient.id)}">Edit medical information</button></div></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty-state"><p>No patient records match your search.</p></div></td></tr>'}
      </tbody></table></div></section>
      `;
}

function adminRenderDocuments() {
  const hasPendingRequest = item => adminState.downloadRequests.some(request =>
    request.status === 'Pending' && request.patientId === item.patientId && request.documentTitle === item.title
  );
  const documents = adminState.documents.filter(item => adminMatches(item.title, item.category, adminPatient(item.patientId).name, item.patientId) &&
    (adminState.documentsStatusFilter === 'all' ||
      (adminState.documentsStatusFilter === 'pending-request' && hasPendingRequest(item)) ||
      (adminState.documentsStatusFilter === 'no-pending-request' && !hasPendingRequest(item))) &&
    adminDateMatches(item.date, adminState.documentsDateFilter));
  const requests = adminState.downloadRequests.filter(request => adminMatches(request.patientName, request.documentTitle, request.status, request.patientId) &&
    (adminState.documentsStatusFilter === 'all' ||
      (adminState.documentsStatusFilter === 'pending-request' && request.status === 'Pending') ||
      (adminState.documentsStatusFilter === 'no-pending-request' && request.status !== 'Pending')) &&
    adminDateMatches(request.requestedAt, adminState.documentsDateFilter));
  const actions = `<button class="button button-primary" type="button" data-action="new-document">${adminIcon('plus')} Upload document</button>`;
  adminContent.innerHTML = `${adminHeading('Documents', 'Manage patient files and review patient download requests.', actions)}
    <div class="admin-callout">${adminIcon('shield')}<span>Document metadata and uploaded files are saved in the shared browser clinic library. Keep files under 2 MB for local storage.</span></div>
    ${adminPageFilterToolbar('Search document, patient, category, or ID...', 'documentsStatusFilter', 'documentsDateFilter', [{ value: 'all', label: 'All statuses' }, { value: 'pending-request', label: 'Pending request' }, { value: 'no-pending-request', label: 'No pending request' }], 'Any upload date')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Clinic documents</h2><p class="panel-description">${documents.length} files in the patient library</p></div><button class="button button-secondary button-small" type="button" data-action="export-documents">${adminIcon('download')} Export</button></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Document</th><th>Patient</th><th>Category</th><th>Date added</th><th>File size</th><th>Actions</th></tr></thead><tbody>
      ${documents.map(item => `<tr class="${item.id === adminState.selectedDocumentId ? 'global-search-target' : ''}" ${item.id === adminState.selectedDocumentId ? 'data-global-highlight="true"' : ''}><td><div class="admin-table-name"><strong>${adminEscape(item.title)}</strong><small>${adminEscape(item.id)}</small></div></td><td>${adminEscape(adminPatient(item.patientId).name)}</td><td>${adminEscape(item.category)}</td><td>${adminFormatDate(item.date)}</td><td>${adminEscape(item.size || '—')}</td><td><div class="table-actions"><button class="table-action" type="button" data-action="view-document" data-id="${adminEscape(item.id)}">View</button><button class="table-action" type="button" data-action="edit-document" data-id="${adminEscape(item.id)}">Edit</button><button class="table-action danger" type="button" data-action="delete-document" data-id="${adminEscape(item.id)}">Delete</button><button class="table-action" type="button" data-action="download-document" data-id="${adminEscape(item.id)}">Download</button></div></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty-state"><p>No documents match your search.</p></div></td></tr>'}
      </tbody></table></div></section>
    <section class="panel data-panel admin-record-files"><div class="panel-header"><div><h2 class="panel-title">Patient download requests</h2><p class="panel-description">${requests.filter(request => request.status === 'Pending').length} pending · ${requests.length} total</p></div></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Patient / request</th><th>Document</th><th>Requested</th><th>Status</th><th>Decision</th></tr></thead><tbody>
      ${requests.map(request => `<tr><td><strong>${adminEscape(request.patientName || adminPatient(request.patientId).name)}</strong><br><span class="table-muted">${adminEscape(request.patientId)}</span></td><td>${adminEscape(request.documentTitle)}</td><td>${adminFormatDate(request.requestedAt || '')}</td><td>${adminStatus(request.status)}</td><td>${request.status === 'Pending' ? `<div class="table-actions"><button class="button button-primary button-small" type="button" data-action="decide-download" data-id="${adminEscape(request.id)}" data-decision="Approved">Approve</button><button class="button button-secondary button-small" type="button" data-action="decide-download" data-id="${adminEscape(request.id)}" data-decision="Denied">Deny</button></div>` : '<span class="table-muted">Reviewed</span>'}</td></tr>`).join('') || '<tr><td colspan="5"><div class="empty-state"><p>No patient download requests yet.</p></div></td></tr>'}
      </tbody></table></div></section>`;
}

function adminPaymentPaid(invoice) {
  return Number(invoice.paidAmount ?? (invoice.status === 'Paid' ? invoice.amount : 0));
}

function adminRenderPayments() {
  const payments = adminState.payments.filter(invoice => adminMatches(invoice.id, adminPatient(invoice.patientId).name, invoice.service, invoice.status) &&
    (adminState.paymentsStatusFilter === 'all' || invoice.status === adminState.paymentsStatusFilter) &&
    adminDateMatches(invoice.issued || invoice.due, adminState.paymentsDateFilter));
  const totalPaid = adminState.payments.reduce((sum, invoice) => sum + adminPaymentPaid(invoice), 0);
  const outstanding = adminState.payments.reduce((sum, invoice) => sum + Math.max(0, Number(invoice.amount) - adminPaymentPaid(invoice)), 0);
  const overdue = adminState.payments.filter(invoice => invoice.status === 'Overdue').length;
  const actions = `<button class="button button-secondary" type="button" data-action="export-payments">${adminIcon('download')} Export</button><button class="button button-primary" type="button" data-action="new-invoice">${adminIcon('plus')} Create invoice</button>`;
  adminContent.innerHTML = `${adminHeading('Payments', 'Track patient invoices, collected revenue, and outstanding balances.', actions)}
    <section class="metric-strip">
      <article class="metric-card"><div class="metric-label">Collected revenue</div><div class="metric-value">${adminCurrency(totalPaid)}<span class="metric-note positive">Paid to date</span></div></article>
      <article class="metric-card"><div class="metric-label">Outstanding balance</div><div class="metric-value">${adminCurrency(outstanding)}<span class="admin-metric-note">Across open invoices</span></div></article>
      <article class="metric-card"><div class="metric-label">Overdue invoices</div><div class="metric-value">${overdue}<span class="admin-metric-note">Need follow-up</span></div></article>
    </section>
    ${adminPageFilterToolbar('Search invoice, patient, service, or status...', 'paymentsStatusFilter', 'paymentsDateFilter', [{ value: 'all', label: 'All statuses' }, ...[...new Set(adminState.payments.map(invoice => invoice.status))].map(value => ({ value, label: value }))], 'Any invoice date')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Patient invoices</h2><p class="panel-description">${payments.length} invoice${payments.length === 1 ? '' : 's'} displayed</p></div></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Invoice</th><th>Patient</th><th>Service</th><th>Amount</th><th>Paid</th><th>Balance due</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${payments.map(invoice => {
        const paid = adminPaymentPaid(invoice);
        const balance = Math.max(0, Number(invoice.amount) - paid);
        return `<tr class="${invoice.id === adminState.selectedPaymentId ? 'global-search-target' : ''}" ${invoice.id === adminState.selectedPaymentId ? 'data-global-highlight="true"' : ''}><td><strong>${adminEscape(invoice.id)}</strong></td><td>${adminEscape(adminPatient(invoice.patientId).name)}</td><td>${adminEscape(invoice.service)}</td><td>${adminCurrency(invoice.amount)}</td><td>${adminCurrency(paid)}</td><td class="admin-amount">${adminCurrency(balance)}</td><td>${adminFormatDate(invoice.due)}</td><td>${adminStatus(invoice.status)}</td><td>${balance > 0 ? `<button class="table-action" type="button" data-action="record-payment" data-id="${adminEscape(invoice.id)}">Record payment</button>` : '<span class="table-muted">Paid</span>'}</td></tr>`;
      }).join('') || '<tr><td colspan="9"><div class="empty-state"><p>No invoices match your search.</p></div></td></tr>'}
      </tbody></table></div></section>`;
}

function adminEscapeSvg(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  })[character]);
}

function adminWrapActivityText(value, maxLength = 92) {
  const words = String(value || 'No description recorded').split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach(word => {
    if (line && `${line} ${word}`.length > maxLength) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function adminActivityPreviewImage(entry) {
  const descriptionLines = adminWrapActivityText(entry.details, 96);
  const height = 520 + descriptionLines.length * 25;
  const fields = [
    ['Activity ID', entry.id || '—'],
    ['Module', adminActivityModule(entry)],
    ['User', entry.actor || '—'],
    ['Role', entry.role || '—'],
    ['Date and time', entry.createdAt ? new Date(entry.createdAt).toLocaleString() : '—']
  ];
  const fieldMarkup = fields.map((field, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = column ? 510 : 70;
    const y = 235 + row * 67;
    return `<text x="${x}" y="${y}" fill="#829087" font-size="15" font-weight="600">${adminEscapeSvg(field[0])}</text>
      <text x="${x}" y="${y + 27}" fill="#35443b" font-size="18" font-weight="700">${adminEscapeSvg(field[1])}</text>`;
  }).join('');
  const descriptionY = 456;
  const detailMarkup = descriptionLines.map((line, index) =>
    `<text x="70" y="${descriptionY + index * 25}" fill="#526158" font-size="16">${adminEscapeSvg(line)}</text>`
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}">
    <rect width="960" height="${height}" rx="24" fill="#f3f7f4"/>
    <rect x="28" y="28" width="904" height="${height - 56}" rx="18" fill="#fff" stroke="#dce8df"/>
    <path d="M46 46h868v118H46z" rx="14" fill="#eaf4ed"/>
    <circle cx="92" cy="90" r="25" fill="#d7eadc"/>
    <path d="M82 90l7 7 14-16" fill="none" stroke="#347956" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="135" y="83" fill="#317451" font-size="14" font-weight="700" letter-spacing="2">POSTURE PERFECT · AUDIT RECORD</text>
    <text x="135" y="119" fill="#24372d" font-size="28" font-weight="700">${adminEscapeSvg(entry.action || 'Activity')}</text>
    <text x="70" y="205" fill="#829087" font-size="15" font-weight="600">COMPLETE ACTIVITY DETAILS</text>
    ${fieldMarkup}
    <rect x="58" y="428" width="844" height="${Math.max(58, descriptionLines.length * 25 + 54)}" rx="12" fill="#f3f7f4"/>
    <text x="78" y="450" fill="#347956" font-size="14" font-weight="700">DESCRIPTION</text>
    ${detailMarkup}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function adminActivityDateMatches(value, filter) {
  if (filter === 'all') return true;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  if (filter === 'today') return date.toDateString() === new Date().toDateString();
  const days = filter === '7-days' ? 7 : 30;
  return date.getTime() >= Date.now() - days * 24 * 60 * 60 * 1000;
}

function adminOpenActivityDetails(entry) {
  const image = adminActivityPreviewImage(entry);
  adminOpenModal('Activity details', `<div class="admin-activity-preview">
    <img src="${image}" alt="Complete activity details for ${adminEscape(entry.action)} by ${adminEscape(entry.actor)}" />
    <p>The preview includes the full activity ID, action, module, user, role, timestamp, and description.</p>
  </div>`, `${entry.id || 'Activity'} · ${adminActivityModule(entry)}`);
}

function adminRenderActivity() {
  const users = [...new Set(adminState.activity.map(entry => entry.actor).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const modules = [...new Set(adminState.activity.map(adminActivityModule))].sort((a, b) => a.localeCompare(b));
  const entries = adminState.activity.filter(entry => {
    const module = adminActivityModule(entry);
    return adminMatches(entry.id, entry.action, entry.details, entry.actor, entry.role, module, entry.createdAt) &&
      (adminState.activityUserFilter === 'all' || entry.actor === adminState.activityUserFilter) &&
      (adminState.activityRoleFilter === 'all' || (entry.role || '').toLowerCase() === adminState.activityRoleFilter) &&
      (adminState.activityModuleFilter === 'all' || module === adminState.activityModuleFilter) &&
      adminActivityDateMatches(entry.createdAt, adminState.activityDateFilter);
  });
  const selectedActivity = entries.find(entry => entry.id === adminState.selectedActivityId) || entries[0];
  const actions = `<button class="button button-secondary" type="button" data-action="export-activity">${adminIcon('download')} Export log</button>`;
  const todayCount = adminState.activity.filter(entry => adminActivityDateMatches(entry.createdAt, 'today')).length;
  const adminCount = adminState.activity.filter(entry => (entry.role || '').toLowerCase() === 'admin').length;
  const staffCount = adminState.activity.filter(entry => (entry.role || '').toLowerCase() === 'staff').length;
  adminContent.innerHTML = `${adminHeading('Activity Log', 'Review and trace changes made across your clinic workspace.', actions)}
    <div class="admin-callout">${adminIcon('shield')}<span><strong>Protected audit history · Read-only for every role, including Admin</strong><br />Actions are recorded with the actor, role, time, and affected record. This local demo log is stored in this browser.</span></div>
    <section class="stats-grid admin-activity-stats" aria-label="Activity summary">
      ${adminStatsCard('Total activity', String(adminState.activity.length), 'Recorded audit events', 'clock')}
      ${adminStatsCard('Today', String(todayCount), 'Events recorded today', 'calendar')}
      ${adminStatsCard('Admin actions', String(adminCount), 'By administrator accounts', 'shield')}
      ${adminStatsCard('Staff actions', String(staffCount), 'By staff accounts', 'users')}
    </section>
    <div class="admin-filter-toolbar activity-filter-toolbar">${adminPageSearch('Search activity ID, user, action, or description...')}
      ${adminFilterSelect('User', 'activityUserFilter', adminState.activityUserFilter, [{ value: 'all', label: 'All users' }, ...users.map(value => ({ value, label: value }))])}
      ${adminFilterSelect('Role', 'activityRoleFilter', adminState.activityRoleFilter, [{ value: 'all', label: 'All roles' }, { value: 'admin', label: 'Admin' }, { value: 'staff', label: 'Staff' }, { value: 'patient', label: 'Patient' }])}
      ${adminFilterSelect('Module', 'activityModuleFilter', adminState.activityModuleFilter, [{ value: 'all', label: 'All modules' }, ...modules.map(value => ({ value, label: value }))])}
      ${adminFilterSelect('Date', 'activityDateFilter', adminState.activityDateFilter, [{ value: 'all', label: 'Any date' }, { value: 'today', label: 'Today' }, { value: '7-days', label: 'Last 7 days' }, { value: '30-days', label: 'Last 30 days' }])}
      <button class="button button-secondary admin-filter-reset" type="button" data-action="reset-page-filters">Reset</button>
    </div>
    <section class="panel data-panel activity-table-panel"><div class="panel-header"><div><h2 class="panel-title">Activity Log Table</h2><p class="panel-description">${entries.length} matching record${entries.length === 1 ? '' : 's'} · click View Details for a full image preview</p></div><span class="admin-audit-icon">${adminIcon('shield')}</span></div>
      <div class="table-wrap"><table class="data-table activity-table"><thead><tr><th>Activity ID</th><th>User Name</th><th>User Role</th><th>Action Performed</th><th>Module</th><th>Description</th><th>Date and Time</th><th>Actions</th></tr></thead><tbody>
      ${entries.map(entry => `<tr><td><strong>${adminEscape(entry.id || '—')}</strong></td><td>${adminEscape(entry.actor || '—')}</td><td>${adminEscape(entry.role || '—')}</td><td><span class="activity-action-label">${adminEscape(entry.action || 'Activity')}</span></td><td><span class="activity-module-label">${adminEscape(adminActivityModule(entry))}</span></td><td class="activity-description-cell">${adminEscape(entry.details || '—')}</td><td>${entry.createdAt ? `${adminFormatDate(entry.createdAt)}<br><span class="table-muted">${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(entry.createdAt))}</span>` : '—'}</td><td><button class="table-action" type="button" data-action="activity-details" data-id="${adminEscape(entry.id)}">View Details</button></td></tr>`).join('') || '<tr><td colspan="8"><div class="empty-state"><p>No activity matches the search and filters.</p></div></td></tr>'}
      </tbody></table></div><div class="pagination"><span>Showing ${entries.length} record${entries.length === 1 ? '' : 's'}</span></div>
    </section>
    <section class="panel activity-detail-card"><div class="panel-header"><div><h2 class="panel-title">Activity Details${selectedActivity ? ` · ${adminEscape(selectedActivity.id || '—')}` : ''}</h2><p class="panel-description">Selected audit record details</p></div>${selectedActivity ? `<button class="button button-secondary" type="button" data-action="activity-details" data-id="${adminEscape(selectedActivity.id)}">Open image preview</button>` : ''}</div>
      ${selectedActivity ? `<div class="activity-detail-grid"><div><span>Action</span><strong>${adminEscape(selectedActivity.action || '—')}</strong></div><div><span>User and role</span><strong>${adminEscape(selectedActivity.actor || '—')} · ${adminEscape(selectedActivity.role || '—')}</strong></div><div><span>Module</span><strong>${adminEscape(adminActivityModule(selectedActivity))}</strong></div><div><span>Date and time</span><strong>${selectedActivity.createdAt ? `${adminFormatDate(selectedActivity.createdAt)} · ${new Date(selectedActivity.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : '—'}</strong></div><div class="activity-detail-description"><span>Description</span><strong>${adminEscape(selectedActivity.details || '—')}</strong></div></div>` : '<div class="empty-state">Choose an activity record to view its complete details.</div>'}
    </section>`;
}

function adminRenderSettings() {
  const settings = adminState.settings;
  const permissions = settings.permissions?.staff || {};
  adminContent.innerHTML = `${adminHeading('Settings', 'Configure clinic details and patient portal preferences.')}
    <form id="clinicSettingsForm" data-form="settings">
      <div class="admin-settings-grid">
        <section class="admin-setting-card"><h2>Clinic information</h2><p>Contact details shown throughout the clinic workspace.</p>
          <div class="admin-setting-fields">
            <label class="form-field"><span>Clinic name</span><input name="clinicName" value="${adminEscape(settings.clinicName || 'Posture Perfect Chiropractic')}" required maxlength="120" /></label>
            <label class="form-field"><span>Address</span><input name="address" value="${adminEscape(settings.address || '')}" maxlength="240" /></label>
            <label class="form-field"><span>Phone</span><input name="phone" type="tel" value="${adminEscape(settings.phone || '')}" maxlength="40" /></label>
            <label class="form-field"><span>Contact email</span><input name="email" type="email" value="${adminEscape(settings.email || '')}" maxlength="254" /></label>
            <label class="form-field"><span>Operating hours</span><input name="hours" value="${adminEscape(settings.hours || 'Monday–Saturday · 8:00 AM–6:00 PM')}" maxlength="120" /></label>
            <button class="button button-primary" type="submit">${adminIcon('check')} Save clinic information</button>
          </div>
        </section>
        <section class="admin-setting-card"><h2>Patient portal preferences</h2><p>Saved locally for this browser demo; these options do not configure a production service.</p>
          <label class="admin-switch-row"><span>Patient portal enabled<small>Allow patient demo accounts to use the portal.</small></span><input name="portalEnabled" type="checkbox" ${settings.portalEnabled === false ? '' : 'checked'} /></label>
          <label class="admin-switch-row"><span>Require appointment request reason<small>Ask patients to include a reason when booking.</small></span><input name="requireReason" type="checkbox" ${settings.requireReason === true ? 'checked' : ''} /></label>
          <label class="admin-switch-row"><span>Show request badges<small>Display pending counts in the admin navigation.</small></span><input name="notifyRequests" type="checkbox" ${settings.notifyRequests === false ? '' : 'checked'} /></label>
          <button class="button button-primary" type="submit">${adminIcon('check')} Save system settings</button>
        </section>
        <section class="admin-setting-card"><h2>Staff permissions</h2><p>Administrators retain full access. These controls limit staff changes to shared clinic data.</p>
          ${[['patients', 'Patient profiles'], ['records', 'Medical records'], ['appointments', 'Appointments'], ['documents', 'Documents'], ['payments', 'Payments']].map(([key, label]) => `<label class="admin-switch-row"><span>${label}<small>Allow staff to create or update ${label.toLowerCase()}.</small></span><input name="permission-${key}" type="checkbox" ${permissions[key] === false ? '' : 'checked'} /></label>`).join('')}
          <button class="button button-primary" type="submit">${adminIcon('check')} Save staff permissions</button>
        </section>
      </div>
    </form>`;
}

function adminFormField(label, name, value = '', type = 'text', options = {}) {
  const required = options.required === false ? '' : 'required';
  if (options.choices) {
    return `<label class="form-field${options.full ? ' full' : ''}"><span>${adminEscape(label)}</span><select name="${adminEscape(name)}" ${required}>${options.choices.map(choice => `<option value="${adminEscape(choice.value)}" ${String(value) === String(choice.value) ? 'selected' : ''}>${adminEscape(choice.label)}</option>`).join('')}</select></label>`;
  }
  return `<label class="form-field${options.full ? ' full' : ''}"><span>${adminEscape(label)}</span><input name="${adminEscape(name)}" type="${adminEscape(type)}" value="${adminEscape(value)}" ${required} ${options.min ? `min="${adminEscape(options.min)}"` : ''} ${options.minlength ? `minlength="${options.minlength}"` : ''} ${options.maxlength ? `maxlength="${options.maxlength}"` : ''} ${options.autocomplete ? `autocomplete="${adminEscape(options.autocomplete)}"` : ''} ${options.hint ? `aria-describedby="${adminEscape(name)}Hint"` : ''} /></label>`;
}

function adminOpenModal(title, form, description = '') {
  adminModalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal admin-modal" role="dialog" aria-modal="true" aria-labelledby="adminModalTitle">
    <header class="modal-header"><div><h2 id="adminModalTitle">${adminEscape(title)}</h2><p>${adminEscape(description)}</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Close dialog">&times;</button></header>
    ${form}</section></div>`;
  adminModalRoot.querySelector('input,select,textarea,button')?.focus();
}

function adminModalActions(label = 'Save changes') {
  return `<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">${adminEscape(label)}</button></div>`;
}

function adminFullPageField(label, name, options = {}) {
  const required = options.required !== false;
  const requiredAttribute = required ? 'required' : '';
  const requiredMark = required ? '<b aria-hidden="true">*</b>' : '';
  const className = `admin-create-field${options.full ? ' full' : ''}`;
  const value = options.value || '';
  let control;
  if (options.choices) {
    const choices = options.choices.map(choice => {
      const option = typeof choice === 'string' ? { value: choice, label: choice } : choice;
      return `<option value="${adminEscape(option.value)}" ${String(value) === String(option.value) ? 'selected' : ''}>${adminEscape(option.label)}</option>`;
    }).join('');
    control = `<select name="${adminEscape(name)}" ${requiredAttribute}>${options.placeholder ? `<option value="" disabled ${value ? '' : 'selected'}>${adminEscape(options.placeholder)}</option>` : ''}${choices}</select>`;
  } else if (options.multiline) {
    control = `<textarea name="${adminEscape(name)}" rows="${options.rows || 3}" ${requiredAttribute} ${options.maxlength ? `maxlength="${options.maxlength}"` : ''} placeholder="${adminEscape(options.placeholder || '')}">${adminEscape(value)}</textarea>`;
  } else {
    control = `<input name="${adminEscape(name)}" type="${adminEscape(options.type || 'text')}" value="${adminEscape(value)}" ${requiredAttribute} ${options.readonly ? 'readonly' : ''} ${options.min ? `min="${adminEscape(options.min)}"` : ''} ${options.max ? `max="${adminEscape(options.max)}"` : ''} ${options.maxlength ? `maxlength="${options.maxlength}"` : ''} ${options.minlength ? `minlength="${options.minlength}"` : ''} ${options.autocomplete ? `autocomplete="${adminEscape(options.autocomplete)}"` : ''} placeholder="${adminEscape(options.placeholder || '')}" />`;
  }
  return `<label class="${className}"><span>${adminEscape(label)}${requiredMark}</span>${control}</label>`;
}

function adminCreateSection(title, icon, fields, layout = '') {
  return `<section class="admin-create-section"><h2><span>${adminIcon(icon)}</span>${adminEscape(title)}</h2><div class="admin-create-fields ${layout}">${fields}</div></section>`;
}

function adminCreatePageHeading(backLabel, cancelAction, title, description, tag) {
  return `<div class="admin-create-back"><button type="button" data-action="${adminEscape(cancelAction)}">← Back to ${adminEscape(backLabel)}</button></div>
    <div class="admin-create-heading"><div><h1>${adminEscape(title)}</h1><p>${adminEscape(description)}</p></div><span>${adminEscape(tag)}</span></div>`;
}

function adminRenderStaffCreatePage() {
  window.scrollTo(0, 0);
  const jobTitles = [...new Set(['Chiropractor', 'Doctor', 'Physical Therapist', 'Nurse', 'Receptionist', 'Clinic Staff', ...adminState.staff.map(member => member.jobTitle).filter(Boolean)])];
  const fields = `
    ${adminCreateSection('Personal Information', 'person', `
      ${adminFullPageField('First Name', 'firstName', { placeholder: 'Enter first name', maxlength: 60 })}
      ${adminFullPageField('Last Name', 'lastName', { placeholder: 'Enter last name', maxlength: 60 })}
      ${adminFullPageField('Email Address', 'email', { type: 'email', placeholder: 'name@postureperfect.ph', maxlength: 254 })}
      ${adminFullPageField('Contact Number', 'phone', { type: 'tel', placeholder: '(0917) 555 0132', maxlength: 40 })}
      ${adminFullPageField('Date of Birth', 'dob', { type: 'date', max: adminTodayISO })}
      ${adminFullPageField('Gender', 'gender', { choices: ['Female', 'Male', 'Non-binary', 'Prefer not to say'].map(value => ({ value, label: value })), placeholder: 'Select gender' })}
    `, 'staff-personal-fields')}
    ${adminCreateSection('Employment Information', 'briefcase', `
      ${adminFullPageField('Staff Role', 'jobTitle', { choices: jobTitles, placeholder: 'Select role' })}
      ${adminFullPageField('Clinic', 'clinic', { choices: [{ value: 'Posture Perfect Chiropractic', label: 'Posture Perfect Chiropractic' }], value: 'Posture Perfect Chiropractic' })}
      ${adminFullPageField('Employee ID', 'employeeId', { value: 'Auto-generated', readonly: true })}
      ${adminFullPageField('Date Hired', 'dateHired', { type: 'date', value: adminTodayISO })}
      ${adminFullPageField('Employment Status', 'status', { choices: ['Active', 'Inactive'], value: 'Active' })}
    `, 'staff-employment-fields')}
    ${adminCreateSection('Account Information', 'shield', `
      ${adminFullPageField('Username', 'username', { placeholder: 'Enter username', maxlength: 30, autocomplete: 'username' })}
      ${adminFullPageField('Temporary Password', 'password', { type: 'password', placeholder: 'Enter password', minlength: 12, autocomplete: 'new-password' })}
      ${adminFullPageField('Confirm Password', 'confirmPassword', { type: 'password', placeholder: 'Confirm password', minlength: 12, autocomplete: 'new-password' })}
      ${adminFullPageField('Staff Access Level', 'accessLevel', { choices: [{ value: 'staff', label: 'Staff' }], value: 'staff' })}
    `, 'staff-account-fields')}
    ${adminCreateSection('Contact Information', 'person', `
      ${adminFullPageField('Street Address', 'streetAddress', { placeholder: 'Enter street address', maxlength: 160 })}
      ${adminFullPageField('City', 'city', { placeholder: 'Enter city', maxlength: 80 })}
      ${adminFullPageField('Province', 'province', { choices: ['California', 'Other'], placeholder: 'Select province' })}
      ${adminFullPageField('ZIP Code', 'zipCode', { placeholder: 'Enter ZIP code', maxlength: 16 })}
    `, 'staff-contact-fields')}
    ${adminCreateSection('Emergency Contact', 'heart', `
      ${adminFullPageField('Full Name', 'emergencyContactName', { placeholder: 'Enter full name', maxlength: 120 })}
      ${adminFullPageField('Relationship', 'emergencyContactRelationship', { choices: ['Spouse', 'Parent', 'Child', 'Sibling', 'Other'], placeholder: 'Select relationship' })}
      ${adminFullPageField('Contact Number', 'emergencyContactPhone', { type: 'tel', placeholder: '(0917) 555 0132', maxlength: 40 })}
    `, 'staff-emergency-fields')}`;
  adminContent.innerHTML = `<div class="admin-create-page">
    ${adminCreatePageHeading('staff list', 'cancel-staff-create', 'Add Staff', 'Create a new staff account and assign clinical access and permissions.', 'Staff management')}
    <form class="admin-create-layout admin-staff-create-layout" data-form="staff-create">
      <aside class="admin-create-card admin-staff-preview">
        <h2>Staff Preview</h2><p>This is how the staff profile will appear once created.</p>
        <div class="admin-staff-preview-avatar" data-staff-preview-avatar>${adminIcon('person')}</div>
        <label class="admin-photo-upload"><input type="file" name="profilePhoto" accept="image/png,image/jpeg,image/webp" /><span>${adminIcon('person')} Upload Photo</span></label>
        <small>JPG, PNG up to 2MB</small>
        <dl>
          <div><dt>Full Name</dt><dd data-staff-preview="name">—</dd></div>
          <div><dt>Staff Role</dt><dd data-staff-preview="jobTitle">—</dd></div>
          <div><dt>Clinic</dt><dd data-staff-preview="clinic">Posture Perfect Chiropractic</dd></div>
          <div><dt>Email Address</dt><dd data-staff-preview="email">—</dd></div>
          <div><dt>Contact Number</dt><dd data-staff-preview="phone">—</dd></div>
          <div><dt>Account Status</dt><dd><span class="admin-pending-badge">Pending</span></dd></div>
          <div><dt>Date Hired</dt><dd data-staff-preview="dateHired">${adminFormatDate(adminTodayISO)}</dd></div>
        </dl>
        <div class="admin-create-notice">${adminIcon('shield')}<span>Staff account access follows the employment status and access level selected here.</span></div>
      </aside>
      <div class="admin-create-card admin-create-form-card">
        <div class="admin-create-form-heading"><div><h2>Add Staff Information</h2></div></div>
        ${fields}
        <div class="admin-create-form-actions"><button class="button button-secondary" type="button" data-action="cancel-staff-create">Cancel</button><button class="button button-primary" type="submit">Create Staff Account</button></div>
      </div>
    </form>
  </div>`;
  adminSyncStaffPreview();
}

function adminRenderPatientCreatePage() {
  window.scrollTo(0, 0);
  adminContent.innerHTML = `<div class="admin-create-page admin-patient-create-page">
    ${adminCreatePageHeading('patients', 'cancel-patient-create', 'Add Patient', 'Create a patient profile to manage appointments, records, and ongoing care.', 'Staff access')}
    <form class="admin-create-card admin-patient-create-form" data-form="patient-create">
      ${adminCreateSection('Patient Information', 'person', `
        ${adminFullPageField('First Name', 'firstName', { placeholder: 'Enter first name', maxlength: 60 })}
        ${adminFullPageField('Last Name', 'lastName', { placeholder: 'Enter last name', maxlength: 60 })}
        ${adminFullPageField('Date of Birth', 'dob', { type: 'date', max: adminTodayISO })}
        ${adminFullPageField('Gender', 'gender', { choices: ['Female', 'Male', 'Non-binary', 'Prefer not to say'].map(value => ({ value, label: value })), placeholder: 'Select gender' })}
      `, 'patient-personal-fields')}
      ${adminCreateSection('Contact Information', 'person', `
        ${adminFullPageField('Email Address', 'email', { type: 'email', placeholder: 'name@example.com', maxlength: 254 })}
        ${adminFullPageField('Phone Number', 'phone', { type: 'tel', placeholder: '(415) 555-0124', maxlength: 40 })}
        ${adminFullPageField('Street Address', 'streetAddress', { placeholder: 'Enter street address', maxlength: 160 })}
        ${adminFullPageField('City', 'city', { placeholder: 'Enter city', maxlength: 80 })}
        ${adminFullPageField('State', 'province', { choices: ['California', 'Other'], placeholder: 'Select state' })}
        ${adminFullPageField('ZIP Code', 'zipCode', { placeholder: 'Enter ZIP code', maxlength: 16 })}
      `, 'patient-contact-fields')}
      ${adminCreateSection('Emergency Contact', 'heart', `
        ${adminFullPageField('Full Name', 'emergencyContactName', { placeholder: 'Enter full name', maxlength: 120 })}
        ${adminFullPageField('Relationship', 'emergencyContactRelationship', { choices: ['Spouse', 'Parent', 'Child', 'Sibling', 'Other'], placeholder: 'Select relationship' })}
        ${adminFullPageField('Phone Number', 'emergencyContactPhone', { type: 'tel', placeholder: '(415) 555-0198', maxlength: 40 })}
      `, 'patient-emergency-fields')}
      <div class="admin-create-notice">${adminIcon('shield')}<span>A unique patient ID will be generated when you save. Please verify contact details with the patient.</span></div>
      <div class="admin-create-form-actions"><span class="admin-required-note">Required fields are marked with *</span><div><button class="button button-secondary" type="button" data-action="cancel-patient-create">Cancel</button><button class="button button-primary" type="submit">Save Patient</button></div></div>
    </form>
  </div>`;
}

function adminRenderPatientEditPage(patient) {
  window.scrollTo(0, 0);
  const nextAppointment = adminPatientNextAppointment(patient.id);
  const nameParts = patient.name.trim().split(/\s+/);
  const firstName = nameParts.shift() || '';
  const lastName = nameParts.join(' ');
  const clinician = patient.primaryClinician || adminPatientClinician(patient.id);
  const clinicianChoices = [...new Set([
    ...adminState.staff.map(member => member.displayName),
    ...adminState.medicalRecords.map(record => record.clinician),
    ...adminState.appointments.map(appointment => appointment.provider),
    clinician
  ])].filter(value => value && value !== '—' && value !== 'To be assigned').sort((a, b) => a.localeCompare(b));
  const requests = adminState.downloadRequests
    .filter(request => request.patientId === patient.id)
    .sort((a, b) => String(b.requestedAt || '').localeCompare(String(a.requestedAt || '')))
    .slice(0, 2);
  const accessRequestStatus = status => status === 'Approved' ? 'Released' : status === 'Denied' ? 'Rejected' : status;
  const account = window.ClinicAuth.getPatientPortalAccount(patient.id);
  const accountInformation = account ? `<details class="admin-patient-edit-account staff-password-item">
      <summary>Portal account</summary>
      <p>${adminEscape(account.email)}</p>
      <div class="staff-account-actions">
        <button class="button button-secondary" type="button" data-action="toggle-account-password" data-account-type="patient" data-id="${adminEscape(patient.id)}" aria-pressed="false">Show Password</button>
        <button class="button button-secondary" type="button" data-action="reset-patient-password" data-id="${adminEscape(patient.id)}">Reset Password</button>
      </div>
      <p class="form-hint staff-password-note" data-account-password-note role="status" hidden>Passwords are stored as one-way verifiers and cannot be viewed. Reset the password to choose a new one.</p>
    </details>` : '';
  const fields = `
    ${adminCreateSection('Basic patient details', 'person', `
      ${adminFullPageField('First name', 'firstName', { value: firstName, maxlength: 60 })}
      ${adminFullPageField('Last name', 'lastName', { value: lastName, maxlength: 60, required: Boolean(lastName) })}
      ${adminFullPageField('Date of birth', 'dob', { type: 'date', value: patient.dob, max: adminTodayISO })}
      ${adminFullPageField('Contact number', 'phone', { type: 'tel', value: patient.phone, maxlength: 40 })}
      ${adminFullPageField('Email address', 'email', { type: 'email', value: patient.email, maxlength: 254, full: true })}
      ${adminFullPageField('Gender', 'gender', { value: patient.gender, choices: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] })}
      ${adminFullPageField('Primary clinician', 'primaryClinician', { value: clinician === '—' ? '' : clinician, choices: [{ value: '', label: 'Not assigned' }, ...clinicianChoices], required: false })}
      ${adminFullPageField('Patient status', 'status', { value: patient.status, choices: ['Active', 'Inactive'] })}
      ${adminFullPageField('Address', 'address', { value: patient.address, maxlength: 240, required: false, full: true })}
    `, 'admin-patient-edit-fields')}
    ${adminCreateSection('Emergency contact', 'heart', `
      ${adminFullPageField('Full name', 'emergencyContactName', { value: patient.emergencyContactName, maxlength: 120, required: false })}
      ${adminFullPageField('Relationship', 'emergencyContactRelationship', { value: patient.emergencyContactRelationship, choices: [{ value: '', label: 'Select relationship' }, 'Spouse', 'Parent', 'Child', 'Sibling', 'Other'], required: false })}
      ${adminFullPageField('Contact number', 'emergencyContactPhone', { type: 'tel', value: patient.emergencyContactPhone, maxlength: 40, required: false })}
    `, 'admin-patient-edit-emergency-fields')}`;
  const recentRequests = requests.map(request => `<p><strong>${adminEscape(request.documentTitle)}</strong> · ${adminEscape(accessRequestStatus(request.status))} · ${adminFormatDate(request.requestedAt || '')}</p>`).join('')
    || '<p>No information requests have been submitted.</p>';

  adminContent.innerHTML = `<div class="admin-create-page admin-patient-edit-page">
    ${adminCreatePageHeading('patients', 'cancel-patient-edit', 'Patient', 'Create a patient profile to manage appointments, records, and ongoing care.', 'Staff access')}
    ${adminPatientOverviewCard(patient, nextAppointment)}
    <div class="admin-patient-edit-layout">
      <form class="admin-create-card admin-patient-edit-form" data-form="patient-edit" data-id="${adminEscape(patient.id)}">
        <header class="admin-patient-edit-heading"><h2>Edit Patient Information</h2><p>${adminEscape(patient.name)} · ${adminEscape(patient.id)} · Basic patient details</p></header>
        ${fields}
        <div class="admin-create-form-actions"><span class="admin-required-note">Required fields are marked with *</span><div><button class="button button-secondary" type="button" data-action="cancel-patient-edit">Discard Changes</button><button class="button button-primary" type="submit">Save Patient Changes</button></div></div>
      </form>
      <aside class="admin-create-card admin-patient-access-card">
        <h2>Patient Access &amp; Record Controls</h2>
        <p class="admin-patient-access-subtitle">${adminEscape(patient.name)} · ${adminEscape(patient.id)}</p>
        <div class="admin-patient-access-notice"><strong>Additional information requires a request</strong><p>Treatment details, additional medical records and documents are released only after a patient submits a reason and Staff/Admin approves it. Basic information remains available.</p></div>
        <section class="admin-patient-requests"><h3>Latest information requests</h3>${recentRequests}</section>
        <button class="button button-secondary admin-patient-request-button" type="button" data-action="patient-info-requests" data-id="${adminEscape(patient.id)}">${adminIcon('file')} View Information Requests</button>
        ${accountInformation}
      </aside>
    </div>
  </div>`;
}

function adminSyncStaffPreview() {
  const form = adminContent.querySelector('[data-form="staff-create"]');
  if (!form) return;
  const value = name => String(new FormData(form).get(name) || '').trim();
  const fullName = [value('firstName'), value('lastName')].filter(Boolean).join(' ');
  const previewValues = {
    name: fullName || '—',
    jobTitle: value('jobTitle') || '—',
    clinic: value('clinic') || 'Posture Perfect Chiropractic',
    email: value('email') || '—',
    phone: value('phone') || '—',
    dateHired: value('dateHired') ? adminFormatDate(value('dateHired')) : '—'
  };
  Object.entries(previewValues).forEach(([key, preview]) => {
    const element = form.querySelector(`[data-staff-preview="${key}"]`);
    if (element) element.textContent = preview;
  });
  const photo = form.elements.namedItem('profilePhoto').files[0] || null;
  if (photo !== adminState.staffPreviewFile) {
    if (adminState.staffPreviewUrl) URL.revokeObjectURL(adminState.staffPreviewUrl);
    adminState.staffPreviewUrl = '';
    adminState.staffPreviewFile = photo;
    const avatar = form.querySelector('[data-staff-preview-avatar]');
    avatar.replaceChildren();
    if (photo && photo.size <= 2 * 1024 * 1024 && /^image\/(png|jpeg|webp)$/.test(photo.type)) {
      const image = document.createElement('img');
      image.alt = 'Staff profile photo preview';
      adminState.staffPreviewUrl = URL.createObjectURL(photo);
      image.src = adminState.staffPreviewUrl;
      avatar.append(image);
    } else {
      avatar.innerHTML = adminIcon('person');
    }
  }
}

function adminClearStaffPreview() {
  if (adminState.staffPreviewUrl) URL.revokeObjectURL(adminState.staffPreviewUrl);
  adminState.staffPreviewFile = null;
  adminState.staffPreviewUrl = '';
}

function adminOpenStaffForm(member = null) {
  const isEditing = Boolean(member);
  if (!isEditing) {
    adminState.page = 'staff';
    adminState.staffCreateMode = true;
    adminClearStaffPreview();
    adminRender();
    return;
  }
  const fields = `${adminFormField('Full name', 'displayName', member?.displayName || '', 'text', { maxlength: 120 })}
    ${adminFormField('Email address', 'email', member?.email || '', 'email', { maxlength: 254 })}
    ${adminFormField('Job title', 'jobTitle', member?.jobTitle || '', 'text', { required: false, maxlength: 120 })}
    ${adminFormField('Phone number', 'phone', member?.phone || '', 'tel', { required: false, maxlength: 40 })}
    ${adminFormField('Department', 'department', member?.department || '', 'text', { required: false, maxlength: 120 })}
    ${adminFormField('Address', 'address', member?.address || '', 'text', { required: false, maxlength: 240, full: true })}
    <label class="form-field full"><span>Profile photo (optional)</span><input name="profilePhoto" type="file" accept="image/png,image/jpeg,image/webp" /></label>
    ${member && window.ClinicAuth.getStaffProfilePhoto(member.id) ? '<p class="form-hint full">A profile photo is already saved. Select an image to replace it.</p>' : ''}
    ${isEditing ? adminFormField('Access status', 'status', member.status, 'text', { choices: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] }) : `${adminFormField('Temporary password', 'password', '', 'password', { autocomplete: 'new-password' })}<p class="form-hint full">At least 12 characters with uppercase and lowercase letters, a number, and a special character. The staff member may change it after signing in.</p>`}`;
  adminOpenModal(isEditing ? 'Edit staff account' : 'Add staff member', `<form class="modal-form" data-form="${isEditing ? 'staff-edit' : 'staff-create'}" data-id="${adminEscape(member?.id || '')}"><div class="form-grid">${fields}</div>${adminModalActions(isEditing ? 'Save staff account' : 'Create staff account')}</form>`, isEditing ? 'Update staff profile and portal access.' : 'Create a staff login for the existing Staff portal.');
}

function adminOpenStaffPasswordReset(member) {
  const fields = `${adminFormField('New password', 'password', '', 'password', { autocomplete: 'new-password', minlength: 12 })}
    ${adminFormField('Confirm new password', 'confirmPassword', '', 'password', { autocomplete: 'new-password', minlength: 12 })}
    <p class="form-hint full">Use at least 12 characters with uppercase and lowercase letters, a number, and a special character. The password will be saved as a one-way verifier and cannot be viewed later.</p>`;
  adminOpenModal('Reset staff password', `<form class="modal-form" data-form="staff-password-reset" data-id="${adminEscape(member.id)}"><div class="form-grid">${fields}</div>${adminModalActions('Save new password')}</form>`, `${member.displayName} · ${member.email}`);
}

function adminOpenPatientPasswordReset(patient, account) {
  const fields = `${adminFormField('New password', 'password', '', 'password', { autocomplete: 'new-password', minlength: 12 })}
    ${adminFormField('Confirm new password', 'confirmPassword', '', 'password', { autocomplete: 'new-password', minlength: 12 })}
    <p class="form-hint full">Use at least 12 characters with uppercase and lowercase letters, a number, and a special character. The password will be saved as a one-way verifier and cannot be viewed later.</p>`;
  adminOpenModal('Reset patient password', `<form class="modal-form" data-form="patient-password-reset" data-id="${adminEscape(patient.id)}"><div class="form-grid">${fields}</div>${adminModalActions('Save new password')}</form>`, `${account.displayName} · ${account.email}`);
}

function adminOpenStaffDetails(member) {
  const session = window.ClinicAuth.getSession();
  const isAdmin = Boolean(session && session.role === 'admin');
  const detail = (label, value) => `<div class="detail-item"><span>${adminEscape(label)}</span><strong>${adminEscape(value || '—')}</strong></div>`;
  const accountActions = isAdmin ? `<div class="staff-password-controls">
      <strong aria-live="polite">••••••••••••</strong>
      <div class="staff-account-actions">
        <button class="button button-secondary" type="button" data-action="toggle-account-password" data-account-type="staff" data-id="${adminEscape(member.id)}" aria-pressed="false">Show Password</button>
        <button class="button button-secondary" type="button" data-action="reset-staff-password" data-id="${adminEscape(member.id)}">Reset Password</button>
      </div>
    </div>
    <p class="form-hint staff-password-note" data-account-password-note role="status" hidden>Passwords are stored as one-way verifiers and cannot be viewed. Reset the password to choose a new one.</p>` : '<p class="form-hint">Password access is restricted to administrators.</p>';
  adminOpenModal(member.displayName, `<div class="admin-patient-detail admin-staff-detail">
    <p class="form-hint">Staff ID · ${adminEscape(member.id)}</p>
    <div class="detail-grid">
      ${detail('Full name', member.displayName)}${detail('Email address', member.email)}
      ${detail('Contact number', member.phone)}${detail('Position', member.jobTitle)}
      ${detail('Department', member.department)}${detail('Role', member.role || 'Staff')}
      ${detail('Clinic', member.clinic)}${detail('Gender', member.gender)}
      ${detail('Date of birth', member.dob ? adminFormatDate(member.dob, { month: 'long', day: 'numeric', year: 'numeric' }) : '')}
      ${detail('Date hired', member.dateHired ? adminFormatDate(member.dateHired, { month: 'long', day: 'numeric', year: 'numeric' }) : '')}
      ${detail('Address', member.address)}
      ${detail('Status', member.status)}${detail('Date created', member.createdAt ? adminFormatDate(member.createdAt, { month: 'long', day: 'numeric', year: 'numeric' }) : '')}
    </div>
    <section class="detail-section staff-account-section"><h3>Account Information</h3>
      <div class="detail-grid staff-account-grid">
        ${detail('Username', member.username || member.email)}
        <div class="detail-item staff-password-item"><span>Password</span>${accountActions}</div>
      </div>
    </section>
    <section class="detail-section staff-account-section"><h3>Emergency Contact</h3>
      <div class="detail-grid">
        ${detail('Full name', member.emergencyContactName)}
        ${detail('Relationship', member.emergencyContactRelationship)}
        ${detail('Contact number', member.emergencyContactPhone)}
      </div>
    </section>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Close</button><button class="button button-primary" type="button" data-action="edit-staff" data-id="${adminEscape(member.id)}">Edit Staff</button></div>
  </div>`, 'Staff profile and account access information.');
}

function adminOpenPatientForm(patient = null) {
  adminState.page = 'patients';
  adminState.patientCreateMode = !patient;
  adminState.patientEditId = patient?.id || '';
  if (patient) adminState.selectedPatientId = patient.id;
  adminRender();
}

function adminPatientInformation(patient, nextAppointment) {
  if (!patient) {
    return `<aside class="panel admin-patient-info admin-patient-info-empty">
      <h2>Patient Information</h2><p>Select a patient from the directory to review their care context.</p>
    </aside>`;
  }
  const dobAndAge = [
    patient.dob ? adminFormatDate(patient.dob, { month: 'long', day: 'numeric', year: 'numeric' }) : '',
    patient.dob ? adminPatientAge(patient).split(' · ')[0] : ''
  ].filter(Boolean).join(' · ') || '—';
  return `<aside class="panel admin-patient-info">
    <header class="admin-patient-info-header"><h2>Patient Information</h2><p>Selected from the patient directory</p></header>
    <div class="admin-patient-info-identity">
      <span class="person-avatar green">${adminEscape(patient.initials || adminInitials(patient.name))}</span>
      <div><strong>${adminEscape(patient.name)}</strong><small>Patient ID · ${adminEscape(patient.id)}</small></div>
    </div>
    <div class="admin-patient-info-status">${adminStatus(patient.status)}</div>
    <dl class="admin-patient-info-list">
      <div><dt>Date of birth</dt><dd>${adminEscape(dobAndAge)}</dd></div>
      <div><dt>Contact number</dt><dd>${adminEscape(patient.phone || '—')}</dd></div>
      <div><dt>Email address</dt><dd>${adminEscape(patient.email || '—')}</dd></div>
      <div><dt>Allergies</dt><dd>${adminEscape(patient.allergies || 'None reported')}</dd></div>
      <div><dt>Primary clinician</dt><dd>${adminEscape(adminPatientClinician(patient.id))}</dd></div>
      <div><dt>Care plan</dt><dd>${adminEscape(patient.condition || 'No care plan on file')}</dd></div>
      ${patient.treatmentProgress ? `<div><dt>Treatment progress</dt><dd>${adminEscape(patient.treatmentProgress)}</dd></div>` : ''}
    </dl>
    ${nextAppointment ? `<div class="admin-patient-info-appointment-status">${adminStatus(nextAppointment.status)}</div>` : ''}
    <section class="admin-patient-next-appointment">
      <strong>Next appointment</strong>
      ${nextAppointment
        ? `<p>${adminFormatDate(nextAppointment.date, { month: 'short', day: 'numeric', year: 'numeric' })} · ${adminFormatTime(nextAppointment.time)}<br>${adminEscape(nextAppointment.reason)} · ${adminEscape(nextAppointment.provider)}</p>`
        : '<p>No upcoming appointment scheduled.</p>'}
    </section>
    <div class="admin-patient-info-actions">
      <button class="button button-secondary" type="button" data-action="edit-patient" data-id="${adminEscape(patient.id)}">Edit Patient</button>
      <button class="button button-primary" type="button" data-action="patient-records" data-id="${adminEscape(patient.id)}">${adminIcon('heart')} View Medical Records</button>
    </div>
  </aside>`;
}

function adminPatientOverviewCard(patient, nextAppointment) {
  const dobAndAge = [
    patient.dob ? adminFormatDate(patient.dob, { month: 'long', day: 'numeric', year: 'numeric' }) : '',
    patient.dob ? adminPatientAge(patient).split(' · ')[0] : ''
  ].filter(Boolean).join(' · ') || '—';
  return `<section class="admin-patient-overview">
    <header class="admin-patient-overview-heading"><h2>Patient Information</h2><p>Selected from the patient directory</p></header>
    <div class="admin-patient-overview-grid">
      <div class="admin-patient-overview-column admin-patient-overview-identity">
        <div class="admin-patient-info-identity"><span class="person-avatar green">${adminEscape(patient.initials || adminInitials(patient.name))}</span><div><strong>${adminEscape(patient.name)}</strong><small>Patient ID · ${adminEscape(patient.id)}</small></div></div>
        <div class="admin-patient-info-status">${adminStatus(patient.status)}</div>
        <dl class="admin-patient-overview-column"><div class="admin-patient-overview-item"><dt>Date of birth</dt><dd>${adminEscape(dobAndAge)}</dd></div></dl>
      </div>
      <dl class="admin-patient-overview-column">
        <div class="admin-patient-overview-item"><dt>Contact number</dt><dd>${adminEscape(patient.phone || '—')}</dd></div>
        <div class="admin-patient-overview-item"><dt>Email address</dt><dd>${adminEscape(patient.email || '—')}</dd></div>
        <div class="admin-patient-overview-item"><dt>Allergies</dt><dd>${adminEscape(patient.allergies || 'None reported')}</dd></div>
      </dl>
      <dl class="admin-patient-overview-column">
        <div class="admin-patient-overview-item"><dt>Care plan</dt><dd>${adminEscape(patient.condition || 'No care plan on file')}</dd></div>
        ${patient.treatmentProgress ? `<div class="admin-patient-overview-item"><dt>Treatment progress</dt><dd>${adminEscape(patient.treatmentProgress)}</dd></div>` : ''}
        <div class="admin-patient-overview-item"><dt>Primary clinician</dt><dd>${adminEscape(adminPatientClinician(patient.id))}</dd></div>
      </dl>
      <div class="admin-patient-overview-column admin-patient-overview-appointment">
        ${nextAppointment ? adminStatus(nextAppointment.status) : ''}
        <section class="admin-patient-next-appointment"><strong>Next appointment</strong>
          ${nextAppointment
            ? `<p>${adminFormatDate(nextAppointment.date, { month: 'short', day: 'numeric', year: 'numeric' })} · ${adminFormatTime(nextAppointment.time)}<br>${adminEscape(nextAppointment.reason)} · ${adminEscape(nextAppointment.provider)}</p>`
            : '<p>No upcoming appointment scheduled.</p>'}
        </section>
        <button class="button button-secondary" type="button" data-action="patient-records" data-id="${adminEscape(patient.id)}">${adminIcon('heart')} View Medical Records</button>
      </div>
    </div>
  </section>`;
}

function adminPatientAge(patient) {
  if (!patient.dob) return '—';
  const birthDate = new Date(`${patient.dob}T00:00:00`);
  if (Number.isNaN(birthDate.getTime())) return '—';
  let age = adminToday.getFullYear() - birthDate.getFullYear();
  const birthdayHasPassed = adminToday.getMonth() > birthDate.getMonth() ||
    (adminToday.getMonth() === birthDate.getMonth() && adminToday.getDate() >= birthDate.getDate());
  if (!birthdayHasPassed) age -= 1;
  return `${age} years${patient.gender ? ` · ${patient.gender}` : ''}`;
}

function adminMedicalRecordPatientContext(patient) {
  if (!patient) return '<div class="admin-record-context-empty">Select a patient to see their care context.</div>';
  const latestRecord = adminState.medicalRecords
    .filter(record => record.patientId === patient.id)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  const latestAppointment = adminState.appointments
    .filter(appointment => appointment.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))[0];
  const clinician = latestRecord?.clinician || latestAppointment?.provider || '—';
  const allergies = patient.allergies || 'No known allergies';
  return `<section class="admin-record-side-card">
      <h2>${adminIcon('person')} Selected patient</h2>
      <div class="admin-record-side-patient"><span class="person-avatar">${adminEscape(adminInitials(patient.name))}</span><div><strong>${adminEscape(patient.name)}</strong><small>${adminEscape(patient.id)} · ${adminEscape(adminPatientAge(patient))}</small></div></div>
      <dl><div><dt>Date of birth</dt><dd>${adminFormatDate(patient.dob, { month: 'short', day: 'numeric', year: 'numeric' })}</dd></div><div><dt>Phone</dt><dd>${adminEscape(patient.phone || '—')}</dd></div></dl>
      <span class="admin-allergy-chip">${adminIcon('heart')} ${adminEscape(allergies)}</span>
    </section>
    <section class="admin-record-side-card admin-care-context">
      <h2>${adminIcon('heart')} Care context</h2>
      <dl><div><dt>Last visit</dt><dd>${adminFormatDate(patient.lastVisit)}</dd></div><div><dt>Clinician</dt><dd>${adminEscape(clinician)}</dd></div><div><dt>Care plan</dt><dd>${adminEscape(patient.condition || 'No active care plan on file')}</dd></div></dl>
      <p>Review previous assessments for continuity before adding a new entry.</p>
      <button class="admin-record-history-link" type="button" data-action="open-record-patient-history" data-id="${adminEscape(patient.id)}">View patient history ${adminIcon('arrow')}</button>
    </section>
    <section class="admin-record-connected">${adminIcon('shield')}<div><strong>Keep care connected</strong><p>Use clear, objective clinical language. This record becomes part of the patient's care history and is available to authorized staff.</p></div></section>`;
}

function adminUpdateMedicalRecordPatientContext(patientId) {
  const context = adminContent.querySelector('[data-medical-record-patient-context]');
  if (!context) return;
  const patient = adminState.patients.find(item => item.id === patientId);
  context.innerHTML = adminMedicalRecordPatientContext(patient);
}

function adminRenderMedicalRecordCreatePage() {
  window.scrollTo(0, 0);
  const selectedPatient = adminState.patients.find(patient => patient.id === adminState.recordCreatePatientId) || null;
  const clinicianNames = [...new Set([
    ...adminState.appointments.map(item => item.provider),
    ...adminState.medicalRecords.map(record => record.clinician),
    'Dr. Aria Morgan',
    'Dr. James Lee'
  ].filter(name => name && name !== 'To be assigned'))];
  const latestPatientRecord = adminState.medicalRecords
    .filter(record => record.patientId === selectedPatient?.id)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  const latestPatientAppointment = adminState.appointments
    .filter(appointment => appointment.patientId === selectedPatient?.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))[0];
  const selectedClinician = latestPatientRecord?.clinician ||
    (latestPatientAppointment?.provider !== 'To be assigned' ? latestPatientAppointment?.provider : '') ||
    clinicianNames[0] || '';
  adminContent.innerHTML = `<div class="admin-create-page admin-record-create-page">
    ${adminCreatePageHeading('medical records', 'cancel-record-create', 'Add Medical Record', "Document the patient's assessment, treatment, and next steps in care.", 'Confidential record')}
    <div class="admin-record-create-layout">
      <form class="admin-create-card admin-record-create-form" data-form="record-create">
        ${adminCreateSection('Clinical documentation', 'file', `
          ${adminFullPageField('Select Patient', 'patientId', { choices: adminState.patients.map(patient => ({ value: patient.id, label: `${patient.name} · ${patient.id}` })), value: selectedPatient?.id || '', placeholder: 'Choose a patient' })}
          ${adminFullPageField('Assigned Clinician', 'clinician', { choices: clinicianNames, value: selectedClinician, placeholder: 'Select clinician' })}
          ${adminFullPageField('Diagnosis', 'diagnosis', { multiline: true, rows: 3, placeholder: 'Enter the diagnosis', maxlength: 2000 })}
          ${adminFullPageField('Treatment', 'treatment', { multiline: true, rows: 3, placeholder: 'Document the treatment provided', maxlength: 4000 })}
          ${adminFullPageField('Clinical Notes', 'clinicalNotes', { multiline: true, rows: 4, placeholder: 'Add relevant clinical observations', maxlength: 4000, required: false, full: true })}
          ${adminFullPageField('Prescribed Exercises', 'prescribedExercises', { multiline: true, rows: 4, placeholder: 'List exercises, frequency, and precautions', maxlength: 4000, required: false, full: true })}
        `, 'record-documentation-fields')}
        <p class="admin-create-hint">Required fields are marked with *</p>
        <div class="admin-create-form-actions"><button class="button button-secondary" type="button" data-action="cancel-record-create">Cancel</button><button class="button button-primary" type="submit">Save Record</button></div>
      </form>
      <aside class="admin-record-create-sidebar" data-medical-record-patient-context></aside>
    </div>
  </div>`;
  adminUpdateMedicalRecordPatientContext(selectedPatient?.id || '');
}

function adminOpenRecordForm(patient) {
  adminOpenModal('Edit medical record', `<form class="modal-form" data-form="record-edit" data-id="${adminEscape(patient.id)}">
    <div class="form-grid">
      ${adminFormField('Health focus / diagnosis', 'condition', patient.condition || '', 'text', { maxlength: 160, full: true })}
      <label class="form-field"><span>Allergies</span><textarea name="allergies" maxlength="1000">${adminEscape(patient.allergies || '')}</textarea></label>
      <label class="form-field"><span>Current medications</span><textarea name="medications" maxlength="1000">${adminEscape(patient.medications || '')}</textarea></label>
      <label class="form-field full"><span>Medical history / clinical notes</span><textarea name="medicalHistory" maxlength="4000">${adminEscape(patient.medicalHistory || '')}</textarea></label>
    </div>${adminModalActions('Save medical record')}</form>`, `Update shared clinical information for ${patient.name}.`);
}

function adminOpenDocumentDetails(record) {
  const patient = adminPatient(record.patientId);
  adminOpenModal(record.title, `<div class="detail-grid">
    <div class="detail-item"><span>Patient</span><strong>${adminEscape(patient.name)} · ${adminEscape(patient.id)}</strong></div>
    <div class="detail-item"><span>Category</span><strong>${adminEscape(record.category)}</strong></div>
    <div class="detail-item"><span>Date added</span><strong>${adminFormatDate(record.date)}</strong></div>
    <div class="detail-item"><span>File</span><strong>${adminEscape(record.fileName || record.kind || 'Document reference')}</strong></div>
    <div class="detail-item"><span>File size</span><strong>${adminEscape(record.size || '—')}</strong></div>
  </div><div class="modal-actions">
    <button class="button button-secondary" type="button" data-action="close-modal">Close</button>
    <button class="button button-secondary" type="button" data-action="edit-document" data-id="${adminEscape(record.id)}">Edit details</button>
    <button class="button button-primary" type="button" data-action="download-document" data-id="${adminEscape(record.id)}">${adminIcon('download')} Download</button>
  </div>`, `Document ID · ${record.id}`);
}

function adminOpenAppointmentForm() {
  const providers = [...new Set(adminState.appointments.map(item => item.provider).filter(value => value && value !== 'To be assigned'))];
  if (!providers.length) providers.push('Dr. Aria Morgan', 'Dr. James Lee');
  const fields = `${adminFormField('Patient', 'patientId', '', 'text', { choices: adminState.patients.map(patient => ({ value: patient.id, label: `${patient.name} · ${patient.id}` })) })}
    ${adminFormField('Provider', 'provider', providers[0], 'text', { choices: providers.map(value => ({ value, label: value })) })}
    ${adminFormField('Appointment date', 'date', adminDateOffset(1), 'date', { min: adminTodayISO })}
    ${adminFormField('Appointment time', 'time', '09:00', 'time')}
    ${adminFormField('Visit reason', 'reason', '', 'text', { maxlength: 160, full: true })}`;
  adminOpenModal('Add appointment', `<form class="modal-form" data-form="appointment"><div class="form-grid">${fields}</div><p class="form-hint">The clinic server checks date, provider, and schedule conflicts when saving.</p>${adminModalActions('Save appointment')}</form>`, 'Schedule a visit and coordinate patient care.');
}

function adminOpenAppointmentAssignment(appointment) {
  const fields = adminFormField('Assign provider', 'provider', appointment.provider === 'To be assigned' ? 'Dr. Aria Morgan' : appointment.provider, 'text', {
    choices: [
      { value: 'Dr. Aria Morgan', label: 'Dr. Aria Morgan' },
      { value: 'Dr. James Lee', label: 'Dr. James Lee' }
    ]
  });
  adminOpenModal('Review appointment request', `<form class="modal-form" data-form="appointment-assign" data-id="${adminEscape(appointment.id)}"><div class="form-grid">${fields}</div><p class="form-hint">${adminEscape(adminPatient(appointment.patientId).name)} · ${adminFormatDate(appointment.date)} at ${adminFormatTime(appointment.time)}</p>${adminModalActions('Assign & confirm')}</form>`, 'Choose a provider before confirming this patient request.');
}

function adminOpenDocumentForm(record = null, patientId = '') {
  const editing = Boolean(record);
  const patients = adminState.patients.map(patient => ({ value: patient.id, label: `${patient.name} · ${patient.id}` }));
  const fields = `${adminFormField('Patient', 'patientId', record?.patientId || patientId, 'text', { choices: patients })}
    ${adminFormField('Document title', 'title', record?.title || '', 'text', { maxlength: 160 })}
    ${adminFormField('Category', 'category', record?.category || 'Clinical note', 'text', { choices: ['Clinical note', 'Visit summary', 'Lab result', 'Prescription', 'Insurance', 'Other'].map(value => ({ value, label: value })) })}
    <label class="form-field full"><span>${editing ? 'Replace file (optional)' : 'File (optional)'}</span><input name="file" type="file" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" /></label>`;
  adminOpenModal(editing ? 'Edit patient document' : 'Add patient document', `<form class="modal-form" data-form="${editing ? 'document-edit' : 'document'}" data-id="${adminEscape(record?.id || '')}"><div class="form-grid">${fields}</div>${adminModalActions(editing ? 'Save document' : 'Save document')}</form>`, editing ? 'Update document details or replace its file.' : 'Add a file or document reference to the shared clinic library.');
}

function adminOpenInvoiceForm() {
  const fields = `${adminFormField('Patient', 'patientId', '', 'text', { choices: adminState.patients.map(patient => ({ value: patient.id, label: `${patient.name} · ${patient.id}` })) })}
    ${adminFormField('Service', 'service', '', 'text', { maxlength: 160, full: true })}
    ${adminFormField('Amount (PHP)', 'amount', '', 'number', { min: '0.01' })}
    ${adminFormField('Due date', 'due', adminDateOffset(14), 'date')}`;
  adminOpenModal('Create patient invoice', `<form class="modal-form" data-form="invoice"><div class="form-grid">${fields}</div>${adminModalActions('Create invoice')}</form>`, 'The invoice will appear in the shared clinic payment history.');
}

function adminOpenPaymentForm(invoice) {
  const balance = Math.max(0, Number(invoice.amount) - adminPaymentPaid(invoice));
  const fields = `${adminFormField('Invoice', 'invoiceId', invoice.id, 'text', { maxlength: 32 })}
    ${adminFormField('Amount received (PHP)', 'amount', balance.toFixed(2), 'number', { min: '0.01' })}
    <label class="form-field full"><span>Patient notification (optional)</span><input name="message" maxlength="240" /></label>`;
  adminOpenModal('Record a payment', `<form class="modal-form" data-form="payment" data-id="${adminEscape(invoice.id)}"><div class="form-grid">${fields}</div><p class="form-hint">Remaining balance: ${adminCurrency(balance)}. Payments are applied to the existing patient invoice.</p>${adminModalActions('Record payment')}</form>`, `${invoice.id} · ${adminPatient(invoice.patientId).name}`);
}

function adminDownloadCSV(filename, rows) {
  const csv = rows.map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function adminDownloadDocument(record) {
  const file = adminState.uploadedFiles.get(record.id);
  let content = file;
  if (!content && record.fileData) {
    const [metadata, encoded] = record.fileData.split(',');
    const mimeType = metadata.match(/^data:([^;]+)/)?.[1] || record.fileType || 'application/octet-stream';
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    content = new Blob([bytes], { type: mimeType });
  }
  content = content || new Blob([
    `${record.title}\nClinic: Posture Perfect Chiropractic\nPatient: ${adminPatient(record.patientId).name} (${record.patientId})\nCategory: ${record.category}\nDate added: ${adminFormatDate(record.date)}\n\nDemo document record.`
  ], { type: 'text/plain' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = file?.name || `${record.title.replace(/[^a-z0-9-_]+/gi, '-')}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function adminReadFile(file) {
  if (!file || !file.size) return Promise.resolve(null);
  if (file.size > 2 * 1024 * 1024) return Promise.reject(new Error('Choose a file smaller than 2 MB for browser storage.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('The selected file could not be read.'));
    reader.onerror = () => reject(new Error('The selected file could not be read.'));
    reader.readAsDataURL(file);
  });
}

async function adminReadPhoto(file) {
  if (!file || !file.size) return '';
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPEG, or WebP profile photo.');
  return adminReadFile(file);
}

async function adminHandleSubmit(form) {
  const data = new FormData(form);
  const action = form.dataset.form;
  if (action === 'staff-create') {
    const password = String(data.get('password') || '');
    if (password !== String(data.get('confirmPassword') || '')) throw new Error('The temporary password and confirmation do not match.');
    const displayName = [data.get('firstName'), data.get('lastName')].map(value => String(value || '').trim()).filter(Boolean).join(' ');
    const photoData = await adminReadPhoto(data.get('profilePhoto'));
    const address = [data.get('streetAddress'), data.get('city'), data.get('province'), data.get('zipCode')]
      .map(value => String(value || '').trim()).filter(Boolean).join(', ');
    const account = await window.ClinicAuth.createStaffAccount(displayName, data.get('email'), password, {
      username: data.get('username'),
      jobTitle: data.get('jobTitle'),
      clinic: data.get('clinic'),
      phone: data.get('phone'),
      dob: data.get('dob'),
      dateHired: data.get('dateHired'),
      status: data.get('status'),
      accessLevel: data.get('accessLevel'),
      gender: data.get('gender'),
      address,
      streetAddress: data.get('streetAddress'),
      city: data.get('city'),
      province: data.get('province'),
      zipCode: data.get('zipCode'),
      emergencyContactName: data.get('emergencyContactName'),
      emergencyContactRelationship: data.get('emergencyContactRelationship'),
      emergencyContactPhone: data.get('emergencyContactPhone'),
      photoData
    });
    adminState.staff.push(account);
    adminState.staffCreateMode = false;
    adminClearStaffPreview();
    adminRender();
    adminToast(account.status === 'Active'
      ? `${account.displayName} can now sign in to the Staff portal.`
      : `${account.displayName}'s account was created with inactive access.`);
  }
  if (action === 'staff-edit') {
    const photoData = await adminReadPhoto(data.get('profilePhoto'));
    const account = window.ClinicAuth.updateStaffAccount(form.dataset.id, {
      displayName: data.get('displayName'),
      email: data.get('email'),
      status: data.get('status'),
      jobTitle: data.get('jobTitle'),
      phone: data.get('phone'),
      department: data.get('department'),
      address: data.get('address')
    });
    if (photoData) window.ClinicAuth.setStaffProfilePhoto(account.id, photoData);
    const index = adminState.staff.findIndex(item => item.id === account.id);
    if (index >= 0) adminState.staff[index] = account;
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast('Staff account updated.');
  }
  if (action === 'staff-password-reset') {
    const password = String(data.get('password') || '');
    if (password !== String(data.get('confirmPassword') || '')) throw new Error('The new password and confirmation do not match.');
    await window.ClinicAuth.resetStaffPassword(form.dataset.id, password);
    adminModalRoot.innerHTML = '';
    adminState.activity = window.ClinicAuth.listActivity();
    adminRender();
    adminToast('Staff password reset. The password is not displayed or recoverable.');
  }
  if (action === 'patient-password-reset') {
    const password = String(data.get('password') || '');
    if (password !== String(data.get('confirmPassword') || '')) throw new Error('The new password and confirmation do not match.');
    await window.ClinicAuth.resetPatientPassword(form.dataset.id, password);
    adminModalRoot.innerHTML = '';
    adminState.activity = window.ClinicAuth.listActivity();
    adminRender();
    adminToast('Patient password reset. The password is not displayed or recoverable.');
  }
  if (action === 'patient-create') {
    const name = [data.get('firstName'), data.get('lastName')].map(value => String(value || '').trim()).filter(Boolean).join(' ');
    const address = [data.get('streetAddress'), data.get('city'), data.get('province'), data.get('zipCode')]
      .map(value => String(value || '').trim()).filter(Boolean).join(', ');
    const patient = await window.ClinicData.createPatient({
      name,
      email: String(data.get('email')).trim(),
      phone: String(data.get('phone')).trim(),
      dob: data.get('dob'),
      gender: data.get('gender'),
      address,
      emergencyContactName: String(data.get('emergencyContactName') || '').trim(),
      emergencyContactPhone: String(data.get('emergencyContactPhone') || '').trim(),
      emergencyContactRelationship: String(data.get('emergencyContactRelationship') || '').trim()
    });
    adminState.patients.unshift(patient);
    adminState.selectedPatientId = patient.id;
    adminState.patientCreateMode = false;
    adminState.query = '';
    adminRender();
    adminToast(`${patient.name} was added to the patient directory.${{ sent: ' A confirmation email was sent to the patient.', 'not-configured': ' Email is not set up yet, so no confirmation email was sent.', failed: ' The confirmation email could not be sent.' }[patient.portalInvite] || ''}`);
  }
  if (action === 'patient-edit') {
    const patient = adminState.patients.find(item => item.id === form.dataset.id);
    if (!patient) throw new Error('The patient record could not be found.');
    const updated = await window.ClinicData.updatePatient(patient.id, {
      name: [data.get('firstName'), data.get('lastName')].map(value => String(value || '').trim()).filter(Boolean).join(' '),
      email: String(data.get('email')).trim(),
      phone: String(data.get('phone')).trim(),
      dob: data.get('dob'),
      gender: data.get('gender'),
      address: String(data.get('address') || '').trim(),
      emergencyContactName: String(data.get('emergencyContactName') || '').trim(),
      emergencyContactPhone: String(data.get('emergencyContactPhone') || '').trim(),
      emergencyContactRelationship: String(data.get('emergencyContactRelationship') || '').trim(),
      status: String(data.get('status') || ''),
      primaryClinician: String(data.get('primaryClinician') || '')
    });
    Object.assign(patient, updated);
    adminState.patientEditId = '';
    adminState.selectedPatientId = patient.id;
    adminRender();
    adminToast(`${patient.name}'s profile was updated.`);
  }
  if (action === 'record-create') {
    const record = await window.ClinicData.createMedicalRecord({
      patientId: String(data.get('patientId') || ''),
      clinician: String(data.get('clinician') || '').trim(),
      diagnosis: String(data.get('diagnosis') || '').trim(),
      treatment: String(data.get('treatment') || '').trim(),
      clinicalNotes: String(data.get('clinicalNotes') || '').trim(),
      prescribedExercises: String(data.get('prescribedExercises') || '').trim()
    });
    adminState.medicalRecords.unshift(record);
    adminState.recordCreateMode = false;
    adminState.recordCreatePatientId = '';
    adminState.recordPatientFilter = record.patientId;
    adminState.recordCreateReturnPatientId = '';
    adminState.query = '';
    adminRender();
    adminToast(`${adminPatient(record.patientId).name}'s medical record was added.`);
  }
  if (action === 'appointment') {
    const appointment = await window.ClinicData.createAppointment({
      patientId: data.get('patientId'),
      date: data.get('date'),
      time: data.get('time'),
      reason: String(data.get('reason')).trim(),
      provider: data.get('provider'),
      notes: ''
    });
    adminState.appointments.push(appointment);
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast(`Appointment scheduled for ${adminPatient(appointment.patientId).name}.`);
  }
  if (action === 'appointment-assign') {
    const appointment = adminState.appointments.find(item => item.id === form.dataset.id);
    if (!appointment) throw new Error('The appointment request could not be found.');
    const updated = await window.ClinicData.updateAppointment(appointment.id, {
      provider: data.get('provider'),
      status: 'Confirmed'
    });
    Object.assign(appointment, updated);
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast(`${adminPatient(appointment.patientId).name}'s appointment was assigned and confirmed.`);
  }
  if (action === 'record-edit') {
    const patient = adminState.patients.find(item => item.id === form.dataset.id);
    if (!patient) throw new Error('The patient record could not be found.');
    const updated = await window.ClinicData.updatePatient(patient.id, {
      condition: String(data.get('condition')).trim(),
      allergies: String(data.get('allergies')).trim(),
      medications: String(data.get('medications')).trim(),
      medicalHistory: String(data.get('medicalHistory')).trim()
    }, 'records');
    Object.assign(patient, updated);
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast(`${patient.name}'s medical record was updated.`);
  }
  if (action === 'document' || action === 'document-edit') {
    const file = data.get('file');
    const existing = action === 'document-edit' ? adminState.documents.find(item => item.id === form.dataset.id) : null;
    if (action === 'document-edit' && !existing) throw new Error('The document could not be found.');
    const previousRecord = existing ? { ...existing } : null;
    const record = {
      ...(existing || {}),
      id: existing?.id || `DOC-${Date.now()}`,
      title: String(data.get('title')).trim() || (file && file.name) || existing?.title || 'New document',
      category: data.get('category'),
      patientId: data.get('patientId'),
      date: adminTodayISO,
      size: file && file.size ? `${Math.max(1, Math.round(file.size / 1024))} KB` : existing?.size || '—',
      kind: file && file.name ? (file.name.split('.').pop() || 'DOC').toUpperCase() : existing?.kind || 'DOC',
      fileName: file && file.name ? file.name : existing?.fileName || ''
    };
    if (file && file.size) {
      record.fileData = await adminReadFile(file);
      record.fileType = file.type || 'application/octet-stream';
    }
    if (existing) {
      Object.assign(existing, record);
    } else {
      adminState.documents.unshift(record);
    }
    if (file && file.name) adminState.uploadedFiles.set(record.id, file);
    try {
      await window.ClinicData.saveStaffCollection('documents', adminState.documents);
    } catch (error) {
      if (existing) Object.assign(existing, previousRecord);
      else adminState.documents = adminState.documents.filter(item => item.id !== record.id);
      adminState.uploadedFiles.delete(record.id);
      throw error;
    }
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast(existing ? 'Document details were updated.' : 'Document details were added to the clinic library.');
  }
  if (action === 'invoice') {
    const invoice = await window.ClinicData.addPayment({
      id: `INV-${Date.now()}`,
      patientId: data.get('patientId'),
      amount: Number(data.get('amount')),
      issued: adminTodayISO,
      due: data.get('due'),
      status: 'Awaiting',
      service: String(data.get('service')).trim()
    });
    adminState.payments.unshift(invoice);
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast(`${invoice.id} was added to payments.`);
  }
  if (action === 'payment') {
    const invoice = adminState.payments.find(item => item.id === form.dataset.id);
    if (!invoice) throw new Error('The invoice could not be found.');
    const updated = await window.ClinicData.recordPayment(invoice.id, data.get('amount'), String(data.get('message') || '').trim());
    Object.assign(invoice, updated);
    adminModalRoot.innerHTML = '';
    adminRender();
    adminToast('Payment recorded and the invoice balance updated.');
  }
  if (action === 'settings') {
    const settings = {
      clinicName: String(data.get('clinicName')).trim(),
      address: String(data.get('address')).trim(),
      phone: String(data.get('phone')).trim(),
      email: String(data.get('email')).trim(),
      hours: String(data.get('hours')).trim(),
      portalEnabled: data.has('portalEnabled'),
      requireReason: data.has('requireReason'),
      notifyRequests: data.has('notifyRequests'),
      permissions: {
        staff: {
          patients: data.has('permission-patients'),
          records: data.has('permission-records'),
          appointments: data.has('permission-appointments'),
          documents: data.has('permission-documents'),
          payments: data.has('permission-payments')
        }
      }
    };
    try {
      localStorage.setItem(adminSettingsKey, JSON.stringify(settings));
    } catch (error) {
      console.error('Could not save administrator settings.', error);
      throw new Error('Clinic settings could not be saved in this browser.');
    }
    adminState.settings = settings;
    await window.ClinicAuth.logActivity('Updated clinic settings', 'Saved clinic information, portal preferences, and staff permissions.');
    adminRender();
    adminToast('Clinic settings saved.');
  }
}

document.addEventListener('click', async event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const globalResult = target.closest('[data-action="select-global-search-result"]');
  if (globalResult) {
    const { resultType, id, patientId } = globalResult.dataset;
    adminState.query = '';
    adminState.globalQuery = '';
    adminSearch.value = '';
    adminRenderGlobalSearchDropdown();
    adminState.staffCreateMode = false;
    adminState.patientCreateMode = false;
    adminState.patientEditId = '';
    adminState.recordCreateMode = false;
    adminState.recordPatientFilter = '';
    if (resultType === 'patient') {
      adminState.page = 'patients';
      adminState.selectedPatientId = id;
      adminState.patientStatusFilter = 'all';
      adminState.patientRecencyFilter = 'all';
    } else if (resultType === 'medical-record') {
      adminState.page = 'records';
      adminState.recordPatientFilter = patientId;
      adminState.selectedMedicalRecordId = id;
      adminState.recordsStatusFilter = 'all';
      adminState.recordsDateFilter = 'all';
    } else if (resultType === 'document') {
      adminState.page = 'documents';
      adminState.selectedDocumentId = id;
      adminState.documentsStatusFilter = 'all';
      adminState.documentsDateFilter = 'all';
    } else if (resultType === 'appointment') {
      adminState.page = 'appointments';
      adminState.selectedAppointmentId = id;
      adminState.appointmentsStatusFilter = 'all';
      adminState.appointmentsDateFilter = 'all';
    } else if (resultType === 'payment') {
      adminState.page = 'payments';
      adminState.selectedPaymentId = id;
      adminState.paymentsStatusFilter = 'all';
      adminState.paymentsDateFilter = 'all';
    } else if (resultType === 'staff') {
      adminState.page = 'staff';
      adminState.selectedStaffId = id;
      adminState.staffStatusFilter = 'all';
      adminState.staffRoleFilter = 'all';
      adminState.staffDepartmentFilter = 'all';
      adminState.staffDateFilter = 'all';
    }
    adminRender();
    requestAnimationFrame(() => adminContent.querySelector('[data-global-highlight="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    return;
  }
  if (!target.closest('.global-search-menu')) {
    document.getElementById('adminGlobalSearchPanel').hidden = true;
    adminSearch.setAttribute('aria-expanded', 'false');
  }
  const notificationTrigger = target.closest('[data-action="toggle-notifications"]');
  if (notificationTrigger) {
    const panel = document.getElementById('adminNotifications');
    const opening = panel.hidden;
    panel.hidden = !opening;
    notificationTrigger.setAttribute('aria-expanded', String(opening));
    document.querySelector('.account-menu-panel').hidden = true;
    document.querySelector('.account-menu-trigger').setAttribute('aria-expanded', 'false');
    return;
  }
  if (!target.closest('[data-notifications-menu]')) {
    document.getElementById('adminNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
  }
  const pageButton = target.closest('[data-page]');
  if (pageButton && adminPageLabels[pageButton.dataset.page]) {
    document.getElementById('adminNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
    if (adminState.staffCreateMode) adminClearStaffPreview();
    adminState.page = pageButton.dataset.page;
    adminState.staffCreateMode = false;
    adminState.patientCreateMode = false;
    adminState.patientEditId = '';
    adminState.recordCreateMode = false;
    adminState.recordCreatePatientId = '';
    adminState.recordCreateReturnPatientId = '';
    adminState.query = '';
    adminState.recordPatientFilter = '';
    adminState.globalQuery = '';
    adminSearch.value = '';
    adminRenderGlobalSearchDropdown();
    adminRender();
    return;
  }
  const button = target.closest('[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  try {
    if (action === 'retry') await adminLoadData();
    if (action === 'new-staff') adminOpenStaffForm();
    if (action === 'cancel-staff-create') {
      adminState.staffCreateMode = false;
      adminClearStaffPreview();
      adminRender();
    }
    if (action === 'cancel-patient-create') {
      adminState.patientCreateMode = false;
      adminRender();
    }
    if (action === 'cancel-patient-edit') {
      adminState.patientEditId = '';
      adminRender();
    }
    if (action === 'cancel-record-create') {
      adminState.recordCreateMode = false;
      adminState.recordCreatePatientId = '';
      adminState.recordPatientFilter = adminState.recordCreateReturnPatientId;
      adminState.recordCreateReturnPatientId = '';
      adminRender();
    }
    if (action === 'open-record-patient-history') {
      adminState.recordCreateMode = false;
      adminState.recordCreatePatientId = '';
      adminState.recordPatientFilter = id;
      adminState.query = '';
      adminRender();
    }
    if (action === 'staff-details') {
      const member = adminState.staff.find(item => item.id === id);
      if (!member) throw new Error('The staff account could not be found.');
      adminOpenStaffDetails(member);
    }
    if (action === 'edit-staff') adminOpenStaffForm(adminState.staff.find(member => member.id === id));
    if (action === 'reset-staff-password') {
      const member = adminState.staff.find(item => item.id === id);
      if (!member) throw new Error('The staff account could not be found.');
      adminOpenStaffPasswordReset(member);
    }
    if (action === 'reset-patient-password') {
      const patient = adminState.patients.find(item => item.id === id);
      if (!patient) throw new Error('The patient record could not be found.');
      const account = window.ClinicAuth.getPatientPortalAccount(patient.id);
      if (!account) throw new Error('No patient portal account is linked to this patient.');
      adminOpenPatientPasswordReset(patient, account);
    }
    if (action === 'toggle-account-password') {
      const session = window.ClinicAuth.getSession();
      if (!session || session.role !== 'admin') throw new Error('Administrator access is required to view account information.');
      const accountType = button.dataset.accountType;
      const account = accountType === 'staff'
        ? adminState.staff.find(item => item.id === id)
        : accountType === 'patient'
          ? window.ClinicAuth.getPatientPortalAccount(id)
          : null;
      const subject = accountType === 'patient'
        ? adminState.patients.find(item => item.id === id)?.name
        : account?.displayName;
      const note = button.closest('.staff-password-item')?.querySelector('[data-account-password-note]');
      if (!account || !subject || !note) throw new Error('The account password information could not be found.');
      await window.ClinicAuth.logActivity(`Requested ${accountType} password reveal`, `${subject} · password is stored as a one-way verifier and cannot be revealed.`);
      adminState.activity = window.ClinicAuth.listActivity();
      note.hidden = !note.hidden;
      button.setAttribute('aria-pressed', String(!note.hidden));
      button.textContent = note.hidden ? 'Show Password' : 'Hide Password';
      adminToast('Passwords cannot be viewed. Use Reset Password to set a new one.');
    }
    if (action === 'activity-details') {
      const entry = adminState.activity.find(item => item.id === id);
      if (!entry) throw new Error('The activity record could not be found.');
      adminState.selectedActivityId = entry.id;
      adminRender();
      adminOpenActivityDetails(entry);
    }
    if (action === 'reset-page-filters') {
      adminState.query = '';
      if (adminState.page === 'staff') {
        adminState.staffStatusFilter = 'all';
        adminState.staffRoleFilter = 'all';
        adminState.staffDepartmentFilter = 'all';
        adminState.staffDateFilter = 'all';
      }
      if (adminState.page === 'patients') {
        adminState.patientStatusFilter = 'all';
        adminState.patientRecencyFilter = 'all';
      }
      if (adminState.page === 'activity') {
        adminState.activityUserFilter = 'all';
        adminState.activityRoleFilter = 'all';
        adminState.activityModuleFilter = 'all';
        adminState.activityDateFilter = 'all';
      }
      if (adminState.page === 'appointments') {
        adminState.appointmentsStatusFilter = 'all';
        adminState.appointmentsDateFilter = 'all';
      }
      if (adminState.page === 'records') {
        adminState.recordsStatusFilter = 'all';
        adminState.recordsDateFilter = 'all';
      }
      if (adminState.page === 'documents') {
        adminState.documentsStatusFilter = 'all';
        adminState.documentsDateFilter = 'all';
      }
      if (adminState.page === 'payments') {
        adminState.paymentsStatusFilter = 'all';
        adminState.paymentsDateFilter = 'all';
      }
      adminRender();
    }
    if (action === 'toggle-staff') {
      const updated = window.ClinicAuth.updateStaffAccount(id, { status: button.dataset.status });
      const index = adminState.staff.findIndex(member => member.id === id);
      if (index >= 0) adminState.staff[index] = updated;
      adminRender();
      adminToast(`${updated.displayName}'s staff access is ${updated.status.toLowerCase()}.`);
    }
    if (action === 'delete-staff') {
      const member = adminState.staff.find(item => item.id === id);
      if (!member) throw new Error('The staff account could not be found.');
      if (!window.confirm(`Permanently delete ${member.displayName}'s staff account?`)) return;
      window.ClinicAuth.deleteStaffAccount(id);
      adminState.staff = window.ClinicAuth.listStaffAccounts();
      adminRender();
      adminToast(`${member.displayName}'s staff account was deleted.`);
    }
    if (action === 'new-patient') adminOpenPatientForm();
    if (action === 'edit-patient') {
      const patient = adminState.patients.find(item => item.id === id);
      if (!patient) throw new Error('The patient record could not be found.');
      adminOpenPatientForm(patient);
    }
    if (action === 'patient-info-requests') {
      adminState.page = 'documents';
      adminState.query = id;
      adminState.documentsStatusFilter = 'all';
      adminState.patientEditId = '';
      adminRender();
    }
    if (action === 'view-patient') {
      const patient = adminState.patients.find(item => item.id === id);
      if (!patient) throw new Error('The patient record could not be found.');
      adminState.selectedPatientId = patient.id;
      adminRender();
    }
    if (action === 'edit-record') {
      const patient = adminState.patients.find(item => item.id === id);
      if (!patient) throw new Error('The patient record could not be found.');
      adminOpenRecordForm(patient);
    }
    if (action === 'new-medical-record') {
      if (!adminState.patients.length) throw new Error('Add a patient before creating a medical record.');
      adminState.page = 'records';
      adminState.recordCreateReturnPatientId = adminState.recordPatientFilter;
      adminState.recordCreatePatientId = adminState.patients.some(patient => patient.id === id)
        ? id
        : adminState.patients.some(patient => patient.id === adminState.recordPatientFilter)
          ? adminState.recordPatientFilter
          : '';
      adminState.recordCreateMode = true;
      adminRender();
    }
    if (action === 'patient-records') {
      adminState.staffCreateMode = false;
      adminState.patientCreateMode = false;
      adminState.patientEditId = '';
      adminState.recordCreateMode = false;
      adminState.page = 'records';
      adminState.query = '';
      adminState.recordPatientFilter = id;
      adminState.recordsStatusFilter = 'all';
      adminState.recordsDateFilter = 'all';
      adminModalRoot.innerHTML = '';
      adminRender();
    }
    if (action === 'clear-record-patient-filter') {
      adminState.recordPatientFilter = '';
      adminState.query = '';
      adminRender();
    }
    if (action === 'new-appointment') {
      if (!adminState.patients.length) throw new Error('Add a patient before scheduling an appointment.');
      adminOpenAppointmentForm();
    }
    if (action === 'appointment-status') {
      const appointment = adminState.appointments.find(item => item.id === id);
      if (!appointment) throw new Error('The appointment could not be found.');
      if (button.dataset.status === 'Confirmed' && appointment.status === 'Pending') {
        adminOpenAppointmentAssignment(appointment);
        return;
      }
      const updated = await window.ClinicData.updateAppointment(id, { status: button.dataset.status });
      Object.assign(appointment, updated);
      adminRender();
      adminToast(`Appointment status changed to ${appointment.status.toLowerCase()}.`);
    }
    if (action === 'new-document') {
      if (!adminState.patients.length) throw new Error('Add a patient before adding a document.');
      const patientId = adminState.patients.some(patient => patient.id === id) ? id : '';
      adminOpenDocumentForm(null, patientId);
    }
    if (action === 'download-document') {
      const record = adminState.documents.find(item => item.id === id);
      if (record) {
        adminDownloadDocument(record);
        adminToast('Document downloaded.');
      }
    }
    if (action === 'view-document') {
      const record = adminState.documents.find(item => item.id === id);
      if (!record) throw new Error('The document could not be found.');
      adminOpenDocumentDetails(record);
    }
    if (action === 'edit-document') {
      const record = adminState.documents.find(item => item.id === id);
      if (!record) throw new Error('The document could not be found.');
      adminOpenDocumentForm(record);
    }
    if (action === 'delete-document') {
      const record = adminState.documents.find(item => item.id === id);
      if (!record) throw new Error('The document could not be found.');
      if (!window.confirm(`Delete "${record.title}" from the clinic library?`)) return;
      const previousDocuments = adminState.documents;
      adminState.documents = previousDocuments.filter(item => item.id !== id);
      try {
        await window.ClinicData.saveStaffCollection('documents', adminState.documents);
      } catch (error) {
        adminState.documents = previousDocuments;
        throw error;
      }
      adminState.uploadedFiles.delete(id);
      adminRender();
      adminToast('Document deleted from the clinic library.');
    }
    if (action === 'decide-download') {
      const request = adminState.downloadRequests.find(item => item.id === id && item.status === 'Pending');
      if (request) {
        request.status = button.dataset.decision === 'Approved' ? 'Approved' : 'Denied';
        request.reviewedAt = new Date().toISOString();
        request.reviewedBy = window.ClinicAuth.getSession()?.displayName || 'Administrator';
        await window.ClinicData.updateDownloadRequest(request);
        adminRender();
        adminToast(`Download request ${request.status.toLowerCase()}.`);
      }
    }
    if (action === 'new-invoice') {
      if (!adminState.patients.length) throw new Error('Add a patient before creating an invoice.');
      adminOpenInvoiceForm();
    }
    if (action === 'record-payment') {
      const invoice = adminState.payments.find(item => item.id === id);
      if (invoice) adminOpenPaymentForm(invoice);
    }
    if (action === 'close-modal' || (action === 'backdrop-close' && target === button)) adminModalRoot.innerHTML = '';
    if (action === 'export-staff') adminDownloadCSV('posture-perfect-staff.csv', [['Name', 'Email', 'Status'], ...adminState.staff.map(member => [member.displayName, member.email, member.status])]);
    if (action === 'export-appointments') adminDownloadCSV('posture-perfect-appointments.csv', [['Appointment ID', 'Date', 'Time', 'Patient', 'Reason', 'Provider', 'Status'], ...adminState.appointments.map(item => [item.id, item.date, item.time, adminPatient(item.patientId).name, item.reason, item.provider, item.status])]);
    if (action === 'export-documents') adminDownloadCSV('posture-perfect-documents.csv', [['Document', 'Patient', 'Category', 'Date added', 'File size'], ...adminState.documents.map(item => [item.title, adminPatient(item.patientId).name, item.category, item.date, item.size])]);
    if (action === 'export-records') adminDownloadCSV('posture-perfect-medical-records.csv', [['Patient ID', 'Patient', 'Last visit', 'Health focus / diagnosis', 'Allergies', 'Current medications', 'Medical history / clinical notes'], ...adminState.patients.map(patient => [patient.id, patient.name, patient.lastVisit, patient.condition, patient.allergies, patient.medications, patient.medicalHistory])]);
    if (action === 'export-payments') adminDownloadCSV('posture-perfect-payments.csv', [['Invoice', 'Patient', 'Service', 'Amount (PHP)', 'Paid (PHP)', 'Balance due (PHP)', 'Due date', 'Status'], ...adminState.payments.map(item => [item.id, adminPatient(item.patientId).name, item.service, item.amount, adminPaymentPaid(item), Math.max(0, Number(item.amount) - adminPaymentPaid(item)), item.due, item.status])]);
    if (action === 'export-activity') adminDownloadCSV('posture-perfect-clinic-activity.csv', [['Action', 'Details', 'User', 'Role', 'Date'], ...adminState.activity.map(entry => [entry.action, entry.details, entry.actor, entry.role, entry.createdAt])]);
    if (action === 'help') adminToast('Posture Perfect Chiropractic support: (415) 555-0100');
  } catch (error) {
    console.error(`Administrator action "${action}" failed.`, error);
    adminToast(error.message || 'The requested change could not be completed.');
  }
});

document.addEventListener('submit', event => {
  const form = event.target instanceof HTMLFormElement ? event.target : null;
  if (!form || !form.dataset.form) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  adminHandleSubmit(form).catch(error => {
    console.error('Could not save the administrator form.', error);
    let message = form.querySelector('.form-error');
    if (!message) {
      message = document.createElement('p');
      message.className = 'form-error full';
      const actions = form.querySelector('.admin-create-form-actions');
      if (actions) actions.before(message);
      else form.querySelector('.form-grid')?.append(message);
    }
    if (message) message.textContent = error.message || 'The information could not be saved.';
  });
});

let adminGlobalSearchTimer;
adminSearch.addEventListener('input', () => {
  adminState.globalQuery = adminSearch.value;
  window.clearTimeout(adminGlobalSearchTimer);
  adminGlobalSearchTimer = window.setTimeout(adminRenderGlobalSearchDropdown, 100);
});

adminContent.addEventListener('input', event => {
  if (adminState.staffCreateMode && event.target instanceof HTMLInputElement && event.target.form?.dataset.form === 'staff-create') {
    adminSyncStaffPreview();
  }
});

adminContent.addEventListener('change', event => {
  const target = event.target;
  if (adminState.staffCreateMode && (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) && target.form?.dataset.form === 'staff-create') {
    adminSyncStaffPreview();
  }
  if (adminState.recordCreateMode && target instanceof HTMLSelectElement && target.name === 'patientId') {
    adminState.recordCreatePatientId = target.value;
    adminUpdateMedicalRecordPatientContext(target.value);
  }
});

document.addEventListener('input', event => {
  if (!(event.target instanceof HTMLInputElement) || event.target.id !== 'adminPageSearch') return;
  const { selectionStart, selectionEnd } = event.target;
  adminState.query = event.target.value;
  adminRender();
  const replacement = document.getElementById('adminPageSearch');
  if (replacement) {
    replacement.focus();
    replacement.setSelectionRange(selectionStart, selectionEnd);
  }
});

document.addEventListener('change', event => {
  const filter = event.target instanceof HTMLSelectElement ? event.target.dataset.adminFilter : '';
  if (!filter) return;
  if (filter === 'patientStatusFilter' || filter === 'patientRecencyFilter' ||
      filter === 'staffStatusFilter' || filter === 'staffRoleFilter' ||
      filter === 'staffDepartmentFilter' || filter === 'staffDateFilter' ||
      filter === 'appointmentsStatusFilter' || filter === 'appointmentsDateFilter' ||
      filter === 'recordsStatusFilter' || filter === 'recordsDateFilter' ||
      filter === 'documentsStatusFilter' || filter === 'documentsDateFilter' ||
      filter === 'paymentsStatusFilter' || filter === 'paymentsDateFilter' ||
      filter === 'activityUserFilter' || filter === 'activityRoleFilter' ||
      filter === 'activityModuleFilter' || filter === 'activityDateFilter') {
    adminState[filter] = event.target.value;
    adminRender();
  }
});

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    adminSearch.focus();
  }
  if (event.key === 'Escape') {
    document.getElementById('adminGlobalSearchPanel').hidden = true;
    adminSearch.setAttribute('aria-expanded', 'false');
  }
  if (event.key === 'Escape' && adminModalRoot.innerHTML) adminModalRoot.innerHTML = '';
});

window.addEventListener('storage', event => {
  if (event.key === 'posture-perfect-activity') {
    try {
      adminState.activity = window.ClinicAuth.listActivity();
      if (adminState.page === 'activity' || adminState.page === 'dashboard') adminRender();
    } catch (error) {
      console.error('Could not refresh the clinic activity log.', error);
      adminToast('The activity log could not be refreshed.');
    }
  }
  if (event.key === 'posture-perfect-demo-staff-accounts' || event.key === 'posture-perfect-last-active' || event.key === 'posture-perfect-demo-staff-access') {
    try {
      adminState.staff = window.ClinicAuth.listStaffAccounts();
      if (adminState.page === 'staff' || adminState.page === 'dashboard') adminRender();
    } catch (error) {
      console.error('Could not refresh the staff directory.', error);
      adminToast('The staff directory could not be refreshed.');
    }
  }
  if (event.key === 'posture-perfect-admin-settings' || event.key === 'carewell-documents' || event.key === 'carewell-payments' || event.key === 'posture-perfect-download-requests') {
    adminLoadData();
  }
});

adminLoadData();
