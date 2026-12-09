function showToast(message) {
  const region = document.getElementById('toastRoot');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  region.append(toast);
  window.setTimeout(() => toast.remove(), 3200);
}
function openModal(title, subtitle, body) {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="close-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-header"><div><h2 id="modalTitle">${title}</h2><p>${subtitle}</p></div><button class="close-button" type="button" aria-label="Close dialog" data-action="close-modal">${icon('close')}</button></div>${body}</section></div>`;
  modalRoot.querySelector('input, select, textarea')?.focus();
}
function closeModal() { modalRoot.innerHTML = ''; }
function savePatientNotificationReadIds(ids) {
  const uniqueIds = [...new Set(ids)];
  try {
    localStorage.setItem(state.notificationReadStorageKey, JSON.stringify(uniqueIds));
  } catch (error) {
    console.error('Could not save patient notification status.', error);
    showToast('Notification status could not be saved. Please try again.');
    return false;
  }
  state.notificationReadIds = uniqueIds;
  return true;
}
function openClinicInformation() {
  let settings;
  try {
    settings = JSON.parse(localStorage.getItem('posture-perfect-admin-settings') || '{}');
  } catch (error) {
    console.error('Could not read clinic information.', error);
    throw new Error('Clinic information could not be loaded. Please try again later.');
  }
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new TypeError('Saved clinic information must be an object.');
  }
  const clinicName = settings.clinicName || 'Posture Perfect Chiropractic';
  const address = settings.address || 'Please contact the clinic for location details.';
  const phone = settings.phone || '(415) 555-0100';
  const email = settings.email || 'Not provided';
  const hours = settings.hours || 'Monday–Saturday · 8:00 AM–6:00 PM';
  const body = `<div class="clinic-about-content">
    <p class="clinic-about-intro">Personalized chiropractic care to help you move comfortably, improve your posture, and feel your best every day.</p>
    <div class="clinic-about-grid">
      <section><h3>Clinic overview</h3><p>${escapeHTML(clinicName)} supports better movement through thoughtful, patient-centered chiropractic care.</p></section>
      <section><h3>Services</h3><ul><li>Annual wellness visits</li><li>Follow-up consultations</li><li>Chiropractic consultations</li></ul></section>
      <section><h3>Operating hours</h3><p>${escapeHTML(hours)}</p></section>
      <section><h3>Contact</h3><p>${escapeHTML(phone)}<br />${escapeHTML(email)}</p></section>
      <section><h3>Location</h3><p>${escapeHTML(address)}</p></section>
      <section><h3>Our mission</h3><p>Help every patient move with greater comfort through clear, personalized care and practical guidance.</p></section>
      <section class="clinic-about-wide"><h3>Our vision</h3><p>A healthier community with the confidence and support to make movement part of everyday well-being.</p></section>
    </div>
  </div>`;
  openModal(clinicName, 'About the clinic', body);
  modalRoot.querySelector('.modal')?.classList.add('clinic-about-modal');
}
function openCancellationModal(appointment) {
  if (!appointment || !canCancelAppointment(appointment)) {
    showToast('This appointment can no longer be cancelled online.');
    return;
  }
  openModal('Cancel appointment', `Cancel ${appointment.type} on ${formatDate(appointment.date)} at ${formatTime(appointment.time)}? This takes effect immediately.`, `<form id="cancelAppointmentForm" data-id="${escapeHTML(appointment.id)}">
    <div class="form-field"><label for="cancellationReason">Reason <span>(optional)</span></label><textarea id="cancellationReason" name="reason" maxlength="400" placeholder="Share a reason with your care team"></textarea></div>
    <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Keep appointment</button><button class="button button-primary cancellation-button" type="submit">Confirm cancellation</button></div>
  </form>`);
}
function openAppointmentRequest() {
  let reasonRequired = false;
  try {
    const settings = JSON.parse(localStorage.getItem('posture-perfect-admin-settings') || '{}');
    reasonRequired = settings.requireReason === true;
  } catch (error) {
    console.error('Could not read clinic appointment settings.', error);
    showToast('Clinic booking settings could not be read. Please refresh and try again.');
    return;
  }
  openModal('Request an appointment', 'Tell us what works for you. The clinic will confirm your visit.', `<form id="appointmentRequestForm">
    <div class="form-grid">
      <div class="form-field"><label for="requestType">Visit type</label><select id="requestType" name="type" required><option value="">Select a visit type</option><option>Annual wellness visit</option><option>Follow-up consultation</option><option>Chiropractic consultation</option><option>Other</option></select></div>
      <div class="form-field"><label for="requestDate">Preferred date</label><input id="requestDate" name="date" type="date" min="${todayISO}" required></div>
      <div class="form-field"><label for="requestTime">Preferred time</label><select id="requestTime" name="time" required><option value="09:00">Morning (9:00 AM)</option><option value="11:00">Late morning (11:00 AM)</option><option value="13:00">Afternoon (1:00 PM)</option><option value="15:00">Late afternoon (3:00 PM)</option></select></div>
      <p class="availability-indicator full" role="status" aria-live="polite" data-state="neutral">Choose a date and time to check availability.</p>
      <div class="form-field full"><label for="requestNotes">${reasonRequired ? 'Reason for your visit' : 'Anything else we should know?'} <span>${reasonRequired ? '(required)' : '(optional)'}</span></label><textarea id="requestNotes" name="notes" maxlength="400" ${reasonRequired ? 'required' : ''} placeholder="Share a short note for your care team"></textarea></div>
    </div>
    <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Send request ${icon('arrow')}</button></div>
  </form>`);
}
function downloadDocument(title) {
  const record = records.find(item => item.title === title);
  if (!record) {
    showToast('That document could not be found.');
    return;
  }
  const request = latestDownloadRequest(record.title);
  if (!request || request.status !== 'Approved') {
    showToast('Staff approval is required before this document can be downloaded.');
    return;
  }
  let blob;
  if (record.fileData) {
    const [metadata, encoded] = record.fileData.split(',');
    const mimeType = metadata.match(/^data:([^;]+)/)?.[1] || record.fileType || 'application/octet-stream';
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    blob = new Blob([bytes], { type: mimeType });
  } else {
    const content = record.content || `${record.title}\n${record.category} · ${record.date}`;
    blob = new Blob([content.replaceAll('\\n', '\n')], { type: 'text/plain;charset=utf-8' });
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = record.fileName || `${record.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${record.kind === 'PDF' ? 'pdf' : 'txt'}`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Your document download has started.');
}
async function requestDocumentDownload(title) {
  const record = records.find(item => item.title === title);
  if (!record) {
    showToast('That document could not be found.');
    return;
  }
  const currentRequest = state.downloadRequests
    .filter(request => request.patientId === state.patientId && request.documentTitle === record.title)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))[0];
  if (currentRequest && currentRequest.status === 'Pending') {
    showToast('Your request is already waiting for staff approval.');
    return;
  }
  const request = {
    id: `DL-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    documentTitle: record.title,
    category: record.category,
    requestedAt: new Date().toISOString(),
    status: 'Pending'
  };
  try {
    await window.ClinicData.createDownloadRequest(request);
  } catch (error) {
    console.error('Could not submit document download approval request.', error);
    showToast(error.message || 'Your download request could not be submitted. Please try again.');
    return;
  }
  state.downloadRequests.push(request);
  renderPage();
  showToast('Download request sent to Posture Perfect Chiropractic staff for approval.');
}
