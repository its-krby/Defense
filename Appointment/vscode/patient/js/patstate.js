const iconPaths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  records: '<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  credit: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.5 1.5c-1.1 1.1-2.1 1.4-2.1 3M12 17.5h.01"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const pageLabels = { dashboard: 'Dashboard', records: 'Medical records', appointments: 'Appointments', documents: 'Documents', payments: 'Payments' };
const dateISO = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const formatCurrency = amount => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount));
const today = new Date();
const todayISO = dateISO(today);
let records = [];
const patientSession = window.ClinicAuth.getSession() || {};
const state = {
  page: 'dashboard',
  query: '',
  globalQuery: '',
  selectedGlobalResult: null,
  patientId: typeof patientSession.patientId === 'string' ? patientSession.patientId : '',
  patientName: typeof patientSession.displayName === 'string' ? patientSession.displayName : '',
  notificationReadStorageKey: `posture-perfect-patient-notification-reads:${typeof patientSession.patientId === 'string' ? patientSession.patientId : ''}`,
  notificationReadIds: [],
  carouselIndex: 0,
  carouselTimer: null,
  pollTimer: null,
  refreshInProgress: false,
  refreshRequested: false,
  lastPollErrorAt: 0,
  patient: null,
  bookingSlots: [],
  appointments: [],
  invoices: [],
  downloadRequests: []
};
function readPatientNotificationReadIds() {
  let saved;
  try {
    saved = localStorage.getItem(state.notificationReadStorageKey);
  } catch (error) {
    console.error('Could not read patient notification status.', error);
    throw new Error('Notification status could not be loaded from this browser.');
  }
  if (saved === null) return [];
  try {
    const value = JSON.parse(saved);
    if (!Array.isArray(value) || value.some(id => typeof id !== 'string')) {
      throw new TypeError('Saved patient notification status must be a list of IDs.');
    }
    return value;
  } catch (error) {
    console.error('Could not parse patient notification status.', error);
    throw new Error('Notification status is invalid. Clear this browser’s saved portal data and try again.');
  }
}
const invoiceBalanceDue = invoice => Math.max(
  0,
  Number(invoice.amount) - Number(invoice.paidAmount ?? (invoice.status === 'Paid' ? invoice.amount : 0))
);
const content = document.getElementById('mainContent');
const modalRoot = document.getElementById('modalRoot');
const searchInput = document.getElementById('portalSearch');

function icon(name, className = '') {
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
function normalizeAppointment(appointment) {
  return {
    ...appointment,
    patientId: appointment.patientId || (appointment.type && !appointment.reason ? state.patientId : ''),
    type: appointment.type || appointment.reason || '',
    status: appointment.status === 'Pending' ? 'Pending confirmation' : appointment.status,
    location: appointment.location || (appointment.patientId ? 'Main clinic' : 'Clinic to confirm')
  };
}
function appointmentTimeKey(time) {
  const [hours, minutes] = String(time || '').split(':');
  return `${String(Number(hours)).padStart(2, '0')}:${String(Number(minutes)).padStart(2, '0')}`;
}
function appointmentTimeIsPast(date, time) {
  const appointmentDate = new Date(`${date}T${time}`);
  return Number.isFinite(appointmentDate.getTime()) && appointmentDate <= new Date();
}
function appointmentTimeIsBooked(date, time, appointments = state.bookingSlots) {
  const requestedTime = appointmentTimeKey(time);
  return appointments.some(appointment =>
    appointment.date === date &&
    appointmentTimeKey(appointment.time) === requestedTime &&
    String(appointment.status).toLowerCase() !== 'cancelled'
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
function latestDownloadRequest(title) {
  return state.downloadRequests
    .filter(request => request.patientId === state.patientId && request.documentTitle === title)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))[0];
}
function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', options).format(new Date(`${value}T12:00:00`));
}
function formatTime(value) {
  const [hour, minute] = value.split(':').map(Number);
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, hour, minute));
}
function badge(status) {
  const style = status === 'Paid' || status === 'Confirmed' || status === 'Completed' ? '' : status === 'Overdue' || status === 'Cancelled' ? 'danger' : status === 'Pending confirmation' || status === 'Awaiting' || status === 'Partially paid' ? 'warning' : 'neutral';
  return `<span class="badge ${style}">${escapeHTML(status)}</span>`;
}
