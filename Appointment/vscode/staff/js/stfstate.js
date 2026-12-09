const iconPaths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  credit: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.5 1.5c-1.1 1.1-2.1 1.4-2.1 3M12 17.5h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7-.2.1-1.3.8-.3 1.8h-2.8l-.3-1.8-1.5-.9-1.7.7-1.4-2.4 1.4-1.1v-1.8L6.3 12l1.4-2.4 1.7.7 1.5-.9.3-1.8H14l.3 1.8 1.5.9 1.7-.7 1.4 2.4-1.4 1.1z"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  chevron: '<path d="m8 10 4 4 4-4"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  trend: '<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
};

const pageLabels = {
  dashboard: 'Dashboard',
  patients: 'Patients',
  records: 'Medical records',
  appointments: 'Appointments',
  documents: 'Documents',
  'download-approvals': 'Download approvals',
  'account-approvals': 'Account approvals',
  payments: 'Payments'
};

const colors = ['green', 'blue', 'pink', 'gold', ''];
const today = new Date();
const dateISO = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const dateOffset = offset => {
  const result = new Date(today);
  result.setDate(result.getDate() + offset);
  return dateISO(result);
};
const todayString = dateISO(today);
const formatCurrency = amount => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount));
const appointmentProviders = ['Dr. Aria Morgan', 'Dr. James Lee'];

const paymentAmountPaid = invoice => Number(invoice.paidAmount ?? (invoice.status === 'Paid' ? invoice.amount : 0));
const paymentBalanceDue = invoice => Math.max(0, Number(invoice.amount) - paymentAmountPaid(invoice));

function normalizeAppointment(appointment) {
  const patientRequested = !appointment.patientId && appointment.type;
  return {
    ...appointment,
    patientId: appointment.patientId || (patientRequested ? 'PT-1048' : ''),
    reason: appointment.reason || appointment.type || '',
    status: appointment.status === 'Pending confirmation' ? 'Pending' : appointment.status
  };
}

function mergeAppointments(...appointmentLists) {
  const appointmentsById = new Map();
  appointmentLists.flat().map(normalizeAppointment).forEach(appointment => {
    appointmentsById.set(appointment.id, appointment);
  });
  return [...appointmentsById.values()];
}

const state = {
  page: 'dashboard',
  query: '',
  globalQuery: '',
  patientFilter: 'all',
  patientRecencyFilter: 'all',
  selectedPatientId: '',
  recordPatientId: '',
  selectedMedicalRecordId: '',
  selectedAppointmentId: '',
  documentPatientId: '',
  selectedDocumentId: '',
  selectedInvoiceId: '',
  appointmentFilter: 'Today',
  documentFilter: 'All files',
  paymentFilter: 'All invoices',
  patients: [],
  medicalRecords: [],
  appointments: [],
  documents: [],
  payments: [],
  downloadRequests: [],
  profiles: [],
  uploadedFiles: new Map(),
  completedTasks: []
};

const content = document.getElementById('mainContent');
const modalRoot = document.getElementById('modalRoot');
const searchInput = document.getElementById('globalSearch');
const patientMap = () => Object.fromEntries(state.patients.map(patient => [patient.id, patient]));

function icon(name, className = '') {
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
}

document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function saveData(key) {
  return window.ClinicData.saveStaffCollection(key, state[key]);
}

function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('en-US', options).format(date);
}

function formatTime(value) {
  const [hours, minutes] = value.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function appointmentTimeKey(time) {
  const [hours, minutes] = String(time || '').split(':');
  return `${String(Number(hours)).padStart(2, '0')}:${String(Number(minutes)).padStart(2, '0')}`;
}
function appointmentTimeIsPast(date, time) {
  const appointmentDate = new Date(`${date}T${time}`);
  return Number.isFinite(appointmentDate.getTime()) && appointmentDate <= new Date();
}
function appointmentTimeIsBooked(date, time) {
  const requestedTime = appointmentTimeKey(time);
  return state.appointments.some(appointment =>
    appointment.date === date &&
    appointmentTimeKey(appointment.time) === requestedTime &&
    String(appointment.status).toLowerCase() !== 'cancelled'
  );
}

function providerIsAvailable(appointment, provider) {
  const requestedTime = appointmentTimeKey(appointment.time);
  return !state.appointments.some(item =>
    item.id !== appointment.id &&
    item.date === appointment.date &&
    appointmentTimeKey(item.time) === requestedTime &&
    item.provider === provider &&
    String(item.status).toLowerCase() !== 'cancelled'
  );
}

function updateAppointmentAvailability(form) {
  if (!form) return false;
  const date = form.elements.date.value;
  const time = form.elements.time.value;
  const indicator = form.querySelector('.availability-indicator');
  if (!date || !time) {
    indicator.textContent = 'Choose a date and time to check availability.';
    indicator.dataset.state = 'neutral';
    return false;
  }
  if (appointmentTimeIsPast(date, time)) {
    indicator.textContent = 'That date and time has passed. Choose a future time.';
    indicator.dataset.state = 'unavailable';
    return true;
  }
  const booked = appointmentTimeIsBooked(date, time);
  indicator.textContent = booked
    ? 'This date and time is already booked. Choose another time.'
    : 'This time is available.';
  indicator.dataset.state = booked ? 'unavailable' : 'available';
  return booked;
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

function patientById(id) {
  return patientMap()[id] || { id, name: 'Unknown patient', initials: '??', email: '—', phone: '—', condition: '—', status: 'Active' };
}

function personMarkup(patient, compact = false) {
  const color = colors[Math.abs(patient.name.length + patient.name.charCodeAt(0)) % colors.length];
  return `<div class="person-inline">
    <span class="person-avatar ${color}">${escapeHTML(patient.initials || initials(patient.name))}</span>
    <span class="person-copy"><strong>${escapeHTML(patient.name)}</strong>${compact ? '' : `<small>${escapeHTML(patient.id)}</small>`}</span>
  </div>`;
}

function statusMarkup(status) {
  const className = status.toLowerCase().replace(/\s+/g, '-');
  return `<span class="status ${escapeHTML(className)}">${escapeHTML(status)}</span>`;
}

function matchesQuery(...values) {
  if (!state.query.trim()) return true;
  const term = state.query.toLocaleLowerCase();
  return values.some(value => String(value ?? '').toLocaleLowerCase().includes(term));
}

function isAdmin() {
  const session = window.ClinicAuth && window.ClinicAuth.getSession();
  return Boolean(session && session.role === 'staff');
}

function saveState(key) {
  return saveData(key);
}
