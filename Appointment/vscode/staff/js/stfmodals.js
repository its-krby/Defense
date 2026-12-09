function patientOptions(selected = '') {
  return state.patients.map(patient => `<option value="${escapeHTML(patient.id)}" ${selected === patient.id ? 'selected' : ''}>${escapeHTML(patient.name)} · ${escapeHTML(patient.id)}</option>`).join('');
}

function openModal(title, subtitle, body, size = '') {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <header class="modal-header"><div><h2 id="modalTitle">${title}</h2><p>${subtitle}</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Close">${icon('close')}</button></header>
    ${body}</section></div>`;
  const firstField = modalRoot.querySelector('input:not([type="hidden"]), select, textarea');
  if (firstField) firstField.focus();
}

function closeModal() {
  modalRoot.innerHTML = '';
}

function openCancellationModal(appointment) {
  if (!appointment ||
      appointment.status === 'Cancelled' ||
      appointment.status === 'Completed' ||
      appointmentTimeIsPast(appointment.date, appointment.time)) {
    showToast('This appointment can no longer be cancelled.');
    return;
  }
  openModal('Cancel appointment', `Cancel ${patientById(appointment.patientId).name}'s ${appointment.reason} on ${formatDate(appointment.date)} at ${formatTime(appointment.time)}? This takes effect immediately.`, `<form class="modal-form" data-form="cancel-appointment">
    <input type="hidden" name="id" value="${escapeHTML(appointment.id)}">
    <div class="form-field"><label for="cancellationReason">Reason <span>(optional)</span></label><textarea id="cancellationReason" name="reason" maxlength="400" placeholder="Share a reason with the patient"></textarea></div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Keep appointment</button><button class="button button-primary cancellation-button" type="submit">Confirm cancellation</button></div>
  </form>`);
}

function openAppointmentModal() {
  openModal('New appointment', 'Add a visit to your clinic schedule.', `<form class="modal-form" data-form="appointment">
    <div class="form-grid">
      <div class="form-field full"><label for="appointmentPatient">Patient</label><select id="appointmentPatient" name="patientId" required><option value="">Select a patient</option>${patientOptions()}</select></div>
      <div class="form-field"><label for="appointmentDate">Date</label><input id="appointmentDate" name="date" type="date" min="${todayString}" value="${todayString}" required></div>
      <div class="form-field"><label for="appointmentTime">Time</label><input id="appointmentTime" name="time" type="time" value="09:00" required></div>
      <p class="availability-indicator full" role="status" aria-live="polite" data-state="neutral">Choose a date and time to check availability.</p>
      <div class="form-field full"><label for="appointmentReason">Visit reason</label><input id="appointmentReason" name="reason" placeholder="e.g. Annual wellness visit" required></div>
      <div class="form-field full"><label for="appointmentProvider">Provider</label><select id="appointmentProvider" name="provider"><option>Dr. Aria Morgan</option><option>Dr. James Lee</option></select></div>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Add appointment</button></div>
  </form>`);
  updateAppointmentAvailability(modalRoot.querySelector('[data-form="appointment"]'));
}

function openAppointmentAssignmentModal(id) {
  const appointment = state.appointments.find(item => item.id === id && item.status === 'Pending');
  if (!appointment) {
    showToast('That pending appointment request could not be found.');
    return;
  }
  const availableProviders = appointmentProviders.filter(provider => providerIsAvailable(appointment, provider));
  const defaultProvider = availableProviders[0] || '';
  const providerOptions = appointmentProviders.map(provider => {
    const available = availableProviders.includes(provider);
    return `<option value="${escapeHTML(provider)}" ${available ? '' : 'disabled'} ${provider === defaultProvider ? 'selected' : ''}>${escapeHTML(provider)}${available ? ' · Available' : ' · Busy at this time'}</option>`;
  }).join('');
  const availabilityMessage = availableProviders.length
    ? 'Select an available chiropractor to confirm this visit.'
    : 'No chiropractor is available at this time. Keep this request pending and choose another time.';
  openModal('Review appointment request', `${patientById(appointment.patientId).name} · ${formatDate(appointment.date, { month: 'long', day: 'numeric', year: 'numeric' })} at ${formatTime(appointment.time)}`, `<form class="modal-form" data-form="appointment-assignment">
    <input type="hidden" name="id" value="${escapeHTML(appointment.id)}">
    <div class="form-grid">
      <div class="form-field full"><label for="assignAppointmentProvider">Available chiropractor</label><select id="assignAppointmentProvider" name="provider" required ${availableProviders.length ? '' : 'disabled'}>${providerOptions}</select></div>
      <p class="availability-indicator full" role="status" aria-live="polite" data-state="${availableProviders.length ? 'available' : 'unavailable'}">${availabilityMessage}</p>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Keep pending</button><button class="button button-primary" type="submit" ${availableProviders.length ? '' : 'disabled'}>Assign & confirm</button></div>
  </form>`);
}

function openPatientModal() {
  openModal('Add a patient', 'Create a new patient profile in your clinic directory.', `<form class="modal-form" data-form="patient">
    <div class="form-grid">
      <div class="form-field"><label for="patientName">Full name</label><input id="patientName" name="name" placeholder="e.g. Alex Johnson" required></div>
      <div class="form-field"><label for="patientDob">Date of birth</label><input id="patientDob" name="dob" type="date" required></div>
      <div class="form-field"><label for="patientEmail">Email address</label><input id="patientEmail" name="email" type="email" placeholder="name@email.com" required></div>
      <div class="form-field"><label for="patientPhone">Phone number</label><input id="patientPhone" name="phone" type="tel" placeholder="(415) 555-0100" required></div>
      <div class="form-field"><label for="patientGender">Gender</label><select id="patientGender" name="gender"><option>Female</option><option>Male</option><option>Non-binary</option><option>Prefer not to say</option></select></div>
      <div class="form-field"><label for="patientCondition">Health focus</label><input id="patientCondition" name="condition" placeholder="e.g. Annual wellness"></div>
      <div class="form-field full"><label for="patientAddress">Address</label><input id="patientAddress" name="address" maxlength="240"></div>
      <div class="form-field"><label for="patientEmergencyName">Emergency contact</label><input id="patientEmergencyName" name="emergencyContactName" maxlength="120"></div>
      <div class="form-field"><label for="patientEmergencyPhone">Emergency phone</label><input id="patientEmergencyPhone" name="emergencyContactPhone" type="tel" maxlength="40"></div>
      <div class="form-field"><label for="patientEmergencyRelationship">Relationship</label><input id="patientEmergencyRelationship" name="emergencyContactRelationship" maxlength="80"></div>
      <div class="form-field"><label for="patientAllergies">Allergies</label><textarea id="patientAllergies" name="allergies" maxlength="1000"></textarea></div>
      <div class="form-field"><label for="patientMedications">Current medications</label><textarea id="patientMedications" name="medications" maxlength="1000"></textarea></div>
      <div class="form-field full"><label for="patientMedicalHistory">Medical history / notes</label><textarea id="patientMedicalHistory" name="medicalHistory" maxlength="4000"></textarea></div>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Create patient</button></div>
  </form>`);
}

function openPatientEditModal(id) {
  const patient = state.patients.find(item => item.id === id);
  if (!patient) {
    showToast('That patient record could not be found.');
    return;
  }
  const genderOptions = ['Female', 'Male', 'Non-binary', 'Prefer not to say'].map(gender =>
    `<option value="${gender}" ${patient.gender === gender ? 'selected' : ''}>${gender}</option>`
  ).join('');
  openModal('Edit patient information', `Update the basic details for ${escapeHTML(patient.name)}.`, `<form class="modal-form" data-form="patient-edit" data-id="${escapeHTML(patient.id)}">
    <div class="form-grid">
      <div class="form-field"><label for="editPatientName">Full name</label><input id="editPatientName" name="name" maxlength="120" value="${escapeHTML(patient.name)}" required></div>
      <div class="form-field"><label for="editPatientDob">Date of birth</label><input id="editPatientDob" name="dob" type="date" value="${escapeHTML(patient.dob)}" required></div>
      <div class="form-field"><label for="editPatientEmail">Email address</label><input id="editPatientEmail" name="email" type="email" maxlength="254" value="${escapeHTML(patient.email)}" required></div>
      <div class="form-field"><label for="editPatientPhone">Phone number</label><input id="editPatientPhone" name="phone" type="tel" maxlength="40" value="${escapeHTML(patient.phone)}" required></div>
      <div class="form-field"><label for="editPatientGender">Gender</label><select id="editPatientGender" name="gender" required>${genderOptions}</select></div>
      <div class="form-field"><label for="editPatientCondition">Health focus</label><input id="editPatientCondition" name="condition" maxlength="160" value="${escapeHTML(patient.condition)}"></div>
      <div class="form-field full"><label for="editPatientAddress">Address</label><input id="editPatientAddress" name="address" maxlength="240" value="${escapeHTML(patient.address || '')}"></div>
      <div class="form-field"><label for="editEmergencyName">Emergency contact</label><input id="editEmergencyName" name="emergencyContactName" maxlength="120" value="${escapeHTML(patient.emergencyContactName || '')}"></div>
      <div class="form-field"><label for="editEmergencyPhone">Emergency phone</label><input id="editEmergencyPhone" name="emergencyContactPhone" type="tel" maxlength="40" value="${escapeHTML(patient.emergencyContactPhone || '')}"></div>
      <div class="form-field"><label for="editEmergencyRelationship">Relationship</label><input id="editEmergencyRelationship" name="emergencyContactRelationship" maxlength="80" value="${escapeHTML(patient.emergencyContactRelationship || '')}"></div>
      <div class="form-field"><label for="editPatientAllergies">Allergies</label><textarea id="editPatientAllergies" name="allergies" maxlength="1000">${escapeHTML(patient.allergies || '')}</textarea></div>
      <div class="form-field"><label for="editPatientMedications">Current medications</label><textarea id="editPatientMedications" name="medications" maxlength="1000">${escapeHTML(patient.medications || '')}</textarea></div>
      <div class="form-field full"><label for="editPatientMedicalHistory">Medical history / notes</label><textarea id="editPatientMedicalHistory" name="medicalHistory" maxlength="4000">${escapeHTML(patient.medicalHistory || '')}</textarea></div>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Save patient</button></div>
  </form>`);
}

function openAppointmentEditModal(id) {
  const appointment = state.appointments.find(item => item.id === id);
  if (!appointment) {
    showToast('That appointment could not be found.');
    return;
  }
  const providers = [...appointmentProviders, 'To be assigned'];
  const providerOptions = providers.map(provider =>
    `<option value="${escapeHTML(provider)}" ${appointment.provider === provider ? 'selected' : ''}>${escapeHTML(provider)}</option>`
  ).join('');
  const statuses = ['Pending', 'Confirmed', 'Checked in', 'Completed', 'Cancelled'];
  const statusOptions = statuses.map(status =>
    `<option value="${status}" ${appointment.status === status ? 'selected' : ''}>${status}</option>`
  ).join('');
  openModal('Edit appointment', `Update the booking for ${escapeHTML(patientById(appointment.patientId).name)}.`, `<form class="modal-form" data-form="appointment-edit" data-id="${escapeHTML(appointment.id)}">
    <div class="form-grid">
      <div class="form-field full"><label for="editAppointmentPatient">Patient</label><select id="editAppointmentPatient" name="patientId" required>${patientOptions(appointment.patientId)}</select></div>
      <div class="form-field"><label for="editAppointmentDate">Date</label><input id="editAppointmentDate" name="date" type="date" value="${escapeHTML(appointment.date)}" required></div>
      <div class="form-field"><label for="editAppointmentTime">Time</label><input id="editAppointmentTime" name="time" type="time" value="${escapeHTML(appointment.time)}" required></div>
      <div class="form-field full"><label for="editAppointmentReason">Visit reason</label><input id="editAppointmentReason" name="reason" maxlength="200" value="${escapeHTML(appointment.reason)}" required></div>
      <div class="form-field"><label for="editAppointmentProvider">Provider</label><select id="editAppointmentProvider" name="provider" required>${providerOptions}</select></div>
      <div class="form-field"><label for="editAppointmentStatus">Status</label><select id="editAppointmentStatus" name="status" required>${statusOptions}</select></div>
      <div class="form-field full"><label for="editAppointmentNotes">Notes</label><textarea id="editAppointmentNotes" name="notes" maxlength="400">${escapeHTML(appointment.notes || '')}</textarea></div>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Save booking</button></div>
  </form>`);
}

function openDocumentModal() {
  openModal('Add a document', 'Attach a file to a patient’s medical record.', `<form class="modal-form" data-form="document">
    <div class="form-grid">
      <div class="form-field full"><label for="documentTitle">Document name</label><input id="documentTitle" name="title" placeholder="e.g. Visit summary" required></div>
      <div class="form-field full"><label for="documentPatient">Patient</label><select id="documentPatient" name="patientId" required><option value="">Select a patient</option>${patientOptions()}</select></div>
      <div class="form-field"><label for="documentCategory">Category</label><select id="documentCategory" name="category"><option>Visit summary</option><option>Lab result</option><option>Prescription</option><option>Clinical note</option><option>Insurance</option></select></div>
      <div class="form-field"><label for="documentFile">Choose file</label><input id="documentFile" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx" required></div>
      <span class="form-hint form-field full">PDF, PNG, JPEG, DOCX, or XLSX · Maximum 2 MB · Stored in this browser only.</span>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">${icon('upload')} Add document</button></div>
  </form>`);
}

function openInvoiceModal() {
  openModal('Create an invoice', 'Add a charge to a patient’s account.', `<form class="modal-form" data-form="invoice">
    <div class="form-grid">
      <div class="form-field full"><label for="invoicePatient">Patient</label><select id="invoicePatient" name="patientId" required><option value="">Select a patient</option>${patientOptions()}</select></div>
      <div class="form-field full"><label for="invoiceService">Service</label><input id="invoiceService" name="service" placeholder="e.g. Consultation" required></div>
      <div class="form-field"><label for="invoiceAmount">Amount (PHP)</label><input id="invoiceAmount" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>
      <div class="form-field"><label for="invoiceDue">Due date</label><input id="invoiceDue" name="due" type="date" value="${dateOffset(14)}" required></div>
      <div class="form-field full"><label for="invoiceNotice">Message to patient <span>(optional)</span></label><textarea id="invoiceNotice" name="notificationMessage" maxlength="400" placeholder="Add a note about this balance"></textarea></div>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Create invoice</button></div>
  </form>`);
}

function openPaymentModal(id) {
  const invoice = state.payments.find(item => item.id === id);
  if (!invoice || paymentBalanceDue(invoice) <= 0) {
    showToast('This invoice has no remaining balance.');
    return;
  }
  const balance = paymentBalanceDue(invoice);
  const patient = patientById(invoice.patientId);
  openModal('Record a payment', `${escapeHTML(patient.name)} · ${escapeHTML(invoice.id)} · Balance due ${formatCurrency(balance)}`, `<form class="modal-form" data-form="payment" data-id="${escapeHTML(invoice.id)}">
    <div class="form-grid">
      <div class="form-field"><label for="paymentAmount">Amount received (PHP)</label><input id="paymentAmount" name="amount" type="number" min="0.01" max="${balance.toFixed(2)}" step="0.01" value="${balance.toFixed(2)}" required></div>
      <div class="form-field full"><label for="paymentNotice">Message to patient <span>(optional)</span></label><textarea id="paymentNotice" name="notificationMessage" maxlength="400" placeholder="Add a note about this payment"></textarea></div>
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Record payment</button></div>
  </form>`);
}

function openPatientDetail(id) {
  const patient = patientById(id);
  const appointments = state.appointments.filter(item => item.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const documents = state.documents.filter(item => item.patientId === id);
  openModal(escapeHTML(patient.name), `Patient ID · ${escapeHTML(patient.id)}`, `<div class="detail-grid">
    <div class="detail-item"><span>Email address</span><strong>${escapeHTML(patient.email)}</strong></div>
    <div class="detail-item"><span>Phone number</span><strong>${escapeHTML(patient.phone)}</strong></div>
    <div class="detail-item"><span>Date of birth</span><strong>${patient.dob ? formatDate(patient.dob, { month: 'long', day: 'numeric', year: 'numeric' }) : '—'}</strong></div>
    <div class="detail-item"><span>Gender</span><strong>${escapeHTML(patient.gender || '—')}</strong></div>
    <div class="detail-item"><span>Address</span><strong>${escapeHTML(patient.address || '—')}</strong></div>
    <div class="detail-item"><span>Emergency contact</span><strong>${escapeHTML([patient.emergencyContactName, patient.emergencyContactRelationship, patient.emergencyContactPhone].filter(Boolean).join(' · ') || '—')}</strong></div>
    <div class="detail-item"><span>Last visit</span><strong>${formatDate(patient.lastVisit, { month: 'short', day: 'numeric', year: 'numeric' })}</strong></div>
    <div class="detail-item"><span>Health focus</span><strong>${escapeHTML(patient.condition)}</strong></div>
  </div>
  <section class="detail-section"><h3>Medical information</h3><div class="detail-grid">
    <div class="detail-item"><span>Allergies</span><strong>${escapeHTML(patient.allergies || '—')}</strong></div>
    <div class="detail-item"><span>Current medications</span><strong>${escapeHTML(patient.medications || '—')}</strong></div>
    <div class="detail-item"><span>Medical history / notes</span><strong>${escapeHTML(patient.medicalHistory || '—')}</strong></div>
  </div></section>
  <section class="detail-section"><h3>Recent visits</h3>${appointments.length ? appointments.slice(0, 3).map(item => `<div class="activity-item"><span class="activity-icon">${icon('calendar')}</span><span class="activity-copy"><strong>${escapeHTML(item.reason)}</strong><small>${formatDate(item.date, { month: 'short', day: 'numeric', year: 'numeric' })} · ${formatTime(item.time)}</small></span>${statusMarkup(item.status)}</div>`).join('') : '<div class="detail-note">No visits are currently on file.</div>'}</section>
  <section class="detail-section"><h3>Documents <span class="table-muted">(${documents.length})</span></h3>${documents.length ? documents.map(item => `<div class="activity-item"><span class="activity-icon">${icon('file')}</span><span class="activity-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.category)} · ${formatDate(item.date)}</small></span></div>`).join('') : '<div class="detail-note">No documents are currently on file.</div>'}</section>
  <div class="modal-actions" style="padding:0 22px 20px"><button class="button button-secondary" type="button" data-action="close-modal">Close</button><button class="button button-secondary" type="button" data-action="edit-patient" data-id="${escapeHTML(patient.id)}">Edit info</button><button class="button button-primary" type="button" data-action="new-appointment-for-patient" data-id="${escapeHTML(patient.id)}">${icon('plus')} Book appointment</button></div>`);
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `${icon('check')}<span>${escapeHTML(message)}</span>`;
  document.getElementById('toastRoot').appendChild(toast);
  window.setTimeout(() => toast.remove(), 3300);
}

function downloadText(filename, contentText) {
  const blob = new Blob([contentText], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

function downloadCSV(filename, rows) {
  const csv = rows.map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  downloadText(filename, `\uFEFF${csv}`);
  showToast('Your export is ready to download.');
}
