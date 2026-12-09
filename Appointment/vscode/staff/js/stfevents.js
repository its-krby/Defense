document.addEventListener('click', async event => {
  const globalResult = event.target.closest('[data-action="select-global-search-result"]');
  if (globalResult) {
    const { resultType, id, patientId } = globalResult.dataset;
    state.query = '';
    searchInput.value = '';
    state.globalQuery = '';
    renderGlobalSearchDropdown();
    if (resultType === 'patient') {
      state.page = 'patients';
      state.selectedPatientId = id;
      state.patientFilter = 'all';
      state.patientRecencyFilter = 'all';
    } else if (resultType === 'medical-record') {
      state.page = 'records';
      state.recordPatientId = patientId;
      state.selectedMedicalRecordId = id;
    } else if (resultType === 'document') {
      state.page = 'documents';
      state.documentPatientId = patientId;
      state.selectedDocumentId = id;
      state.documentFilter = 'All files';
    } else if (resultType === 'appointment') {
      state.page = 'appointments';
      state.selectedAppointmentId = id;
      state.appointmentFilter = 'All appointments';
    } else if (resultType === 'payment') {
      state.page = 'payments';
      state.selectedInvoiceId = id;
      state.paymentFilter = 'All invoices';
    }
    renderPage();
    requestAnimationFrame(() => content.querySelector('[data-global-highlight="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    return;
  }
  if (!event.target.closest('.global-search-menu')) {
    document.getElementById('staffGlobalSearchPanel').hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
  }

  const notificationTrigger = event.target.closest('[data-action="toggle-notifications"]');
  if (notificationTrigger) {
    const panel = document.getElementById('staffNotifications');
    const opening = panel.hidden;
    panel.hidden = !opening;
    notificationTrigger.setAttribute('aria-expanded', String(opening));
    document.querySelector('.account-menu-panel').hidden = true;
    document.querySelector('.account-menu-trigger').setAttribute('aria-expanded', 'false');
    return;
  }
  if (!event.target.closest('[data-notifications-menu]')) {
    document.getElementById('staffNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
  }

  const pageTarget = event.target.closest('[data-page]');
  if (pageTarget && !pageTarget.dataset.action && pageLabels[pageTarget.dataset.page]) {
    document.getElementById('staffNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
    state.page = pageTarget.dataset.page;
    state.query = '';
    state.globalQuery = '';
    searchInput.value = '';
    renderGlobalSearchDropdown();
    if (state.page === 'appointments') state.appointmentFilter = 'Today';
    renderPage();
    return;
  }

  const filterTarget = event.target.closest('[data-filter]');
  if (filterTarget) {
    if (state.page === 'appointments') state.appointmentFilter = filterTarget.dataset.filter;
    if (state.page === 'documents') state.documentFilter = filterTarget.dataset.filter;
    if (state.page === 'payments') state.paymentFilter = filterTarget.dataset.filter;
    renderPage();
    return;
  }

  const actionTarget = event.target.closest('[data-action]');
  if (!actionTarget) return;
  const { action, id } = actionTarget.dataset;

  if (action === 'clear-page-search') {
    state.query = '';
    renderPage();
    document.getElementById('staffPageSearch')?.focus();
    return;
  }
  if (action === 'reset-patient-filters') {
    state.query = '';
    state.patientFilter = 'all';
    state.patientRecencyFilter = 'all';
    renderPage();
    return;
  }
  if (action === 'select-patient') {
    state.selectedPatientId = id;
    renderPage();
    return;
  }
  if (action === 'open-patient-records') {
    state.page = 'records';
    state.recordPatientId = id;
    state.selectedMedicalRecordId = '';
    state.query = '';
    renderPage();
    return;
  }
  if (action === 'open-patient-documents') {
    state.page = 'documents';
    state.documentPatientId = id;
    state.selectedDocumentId = '';
    state.documentFilter = 'All files';
    state.query = '';
    renderPage();
    return;
  }
  if (action === 'clear-record-patient-filter') {
    state.recordPatientId = '';
    state.selectedMedicalRecordId = '';
    state.query = '';
    renderPage();
    return;
  }
  if (action === 'clear-document-patient-filter') {
    state.documentPatientId = '';
    state.selectedDocumentId = '';
    state.query = '';
    renderPage();
    return;
  }

  if (action === 'new-appointment') openAppointmentModal();
  if (action === 'view-pending-appointments') {
    state.page = 'appointments';
    state.appointmentFilter = 'Pending requests';
    state.query = '';
    renderPage();
  }
  if (action === 'review-appointment') openAppointmentAssignmentModal(id);
  if (action === 'cancel-appointment') {
    openCancellationModal(state.appointments.find(item => item.id === id));
  }
  if (action === 'account-approvals') {
    state.page = 'account-approvals';
    await refreshProfiles();
    renderPage();
  }
  if (action === 'new-appointment-for-patient') {
    const patientId = id;
    openAppointmentModal();
    const patientSelect = document.getElementById('appointmentPatient');
    if (patientSelect) patientSelect.value = patientId;
  }
  if (action === 'add-patient') openPatientModal();
  if (action === 'add-document') openDocumentModal();
  if (action === 'close-modal' || (action === 'backdrop-close' && event.target === actionTarget)) closeModal();
  if (action === 'patient-detail') openPatientDetail(id);
  if (action === 'edit-patient') openPatientEditModal(id);
  if (action === 'edit-appointment') openAppointmentEditModal(id);
  if (action === 'appointment-status') {
    const appointment = state.appointments.find(item => item.id === id);
    if (appointment) {
      try {
        const status = appointment.status === 'Confirmed'
          ? 'Checked in'
          : appointment.status === 'Checked in' ? 'Completed' : 'Confirmed';
        const updatedAppointment = await window.ClinicData.updateAppointment(appointment.id, { status });
        Object.assign(appointment, updatedAppointment);
      } catch (error) {
        console.error('Could not update appointment status.', error);
        showToast(error.message || 'The appointment could not be updated. Please try again.');
        return;
      }
      renderPage();
      showToast(`${patientById(appointment.patientId).name}'s appointment updated.`);
    }
  }
  if (action === 'record-payment') openPaymentModal(id);
  if (action === 'download-invoice') {
    const invoice = state.payments.find(item => item.id === id);
    if (invoice) downloadCSV(`${invoice.id}.csv`, [['Invoice', 'Patient', 'Service', 'Amount (PHP)', 'Status'], [invoice.id, patientById(invoice.patientId).name, invoice.service, invoice.amount.toFixed(2), invoice.status]]);
  }
  if (action === 'decide-download') {
    const request = state.downloadRequests.find(item => item.id === id && item.status === 'Pending');
    const decision = actionTarget.dataset.decision === 'Approved' ? 'Approved' : actionTarget.dataset.decision === 'Denied' ? 'Denied' : '';
    if (request && decision) {
      request.status = decision;
      request.reviewedAt = new Date().toISOString();
      request.reviewedBy = 'Dr. Aria Morgan';
      try {
        await window.ClinicData.updateDownloadRequest(request);
        renderPage();
        showToast(`Download request ${request.status.toLowerCase()}.`);
      } catch (error) {
        console.error('Could not save the download request decision.', error);
        showToast('The approval decision could not be saved. Please try again.');
      }
    }
  }
  if (action === 'approve-staff-account' || action === 'deny-account') {
    const profile = state.profiles.find(item => item.id === id);
    if (profile && (action !== 'approve-staff-account' || profile.role === 'staff')) {
      try {
        const accessStatus = action === 'approve-staff-account' ? 'approved' : 'denied';
        await window.ClinicData.updateProfile(id, { access_status: accessStatus });
        profile.access_status = accessStatus;
        renderPage();
        showToast(`${profile.full_name || profile.email}'s account was ${accessStatus}.`);
      } catch (error) {
        console.error('Could not update account approval.', error);
        showToast('Account access could not be updated. Please try again.');
      }
    }
  }
  if (action === 'link-patient-account') {
    const profile = state.profiles.find(item => item.id === id && item.role === 'patient');
    const select = content.querySelector(`[data-account-patient="${CSS.escape(id)}"]`);
    if (profile && select && select.value) {
      try {
        await window.ClinicData.updateProfile(id, { patient_id: select.value, access_status: 'approved' });
        profile.patient_id = select.value;
        profile.access_status = 'approved';
        renderPage();
        showToast(`${profile.full_name || profile.email}'s patient account was linked and approved.`);
      } catch (error) {
        console.error('Could not link the patient account.', error);
        showToast('Patient account could not be linked. Check that the patient record is not already linked.');
      }
    } else {
      showToast('Select a patient record before approving this account.');
    }
  }
  if (action === 'download-document') {
    const documentRecord = state.documents.find(item => item.id === id);
    if (documentRecord) {
      const uploadedFile = state.uploadedFiles.get(documentRecord.id);
      let documentBlob = uploadedFile;
      if (!documentBlob && documentRecord.fileData) {
        const [metadata, encoded] = documentRecord.fileData.split(',');
        const mimeType = metadata.match(/^data:([^;]+)/)?.[1] || documentRecord.fileType || 'application/octet-stream';
        const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
        documentBlob = new Blob([bytes], { type: mimeType });
      }
      if (documentBlob) {
        const url = URL.createObjectURL(documentBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = uploadedFile?.name || documentRecord.fileName || `${documentRecord.title}.txt`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Original file downloaded.');
      } else {
        const patient = patientById(documentRecord.patientId);
        downloadText(`${documentRecord.title.replace(/[^a-z0-9-_]+/gi, '-')}.txt`, documentRecord.content || `${documentRecord.title}\nClinic: Posture Perfect Chiropractic\nPatient: ${patient.name} (${patient.id})\nCategory: ${documentRecord.category}\nDate added: ${formatDate(documentRecord.date, { month: 'long', day: 'numeric', year: 'numeric' })}\n\nDemo document record.`);
        showToast('Document record downloaded.');
      }
    }
  }
  if (action === 'export-patients') downloadCSV('posture-perfect-patients.csv', [['Patient ID', 'Name', 'Email', 'Phone', 'Last visit', 'Health focus'], ...state.patients.map(patient => [patient.id, patient.name, patient.email, patient.phone, patient.lastVisit, patient.condition])]);
  if (action === 'export-appointments') downloadCSV('posture-perfect-appointments.csv', [['Date', 'Time', 'Patient', 'Reason', 'Provider', 'Status'], ...state.appointments.map(item => [item.date, item.time, patientById(item.patientId).name, item.reason, item.provider, item.status])]);
  if (action === 'export-documents') downloadCSV('posture-perfect-documents.csv', [['Document', 'Patient', 'Category', 'Date added', 'File size'], ...state.documents.map(item => [item.title, patientById(item.patientId).name, item.category, item.date, item.size])]);
  if (action === 'export-payments') downloadCSV('posture-perfect-payments.csv', [['Invoice', 'Patient', 'Service', 'Amount (PHP)', 'Paid (PHP)', 'Balance due (PHP)', 'Due date', 'Status'], ...state.payments.map(item => [item.id, patientById(item.patientId).name, item.service, item.amount.toFixed(2), paymentAmountPaid(item).toFixed(2), paymentBalanceDue(item).toFixed(2), item.due, item.status])]);
  if (action === 'create-invoice') openInvoiceModal();
  if (action === 'calendar-view') showToast('Calendar view is coming soon. Your list schedule is ready to use.');
  if (action === 'payment-settings' || action === 'settings') showToast('Billing settings are not connected in this demo.');
  if (action === 'help') showToast('Posture Perfect Chiropractic support: (415) 555-0100');
  if (action === 'notifications') showToast('You’re all caught up on notifications.');
  if (action === 'activity') showToast('You’re viewing the latest clinic activity.');
  if (action === 'filter-info') showToast('Use the search field or patient filter to narrow this list.');
  if (action === 'next-page') showToast('You are viewing all available demo records.');
});

document.addEventListener('submit', event => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  handleFormSubmit(form).catch(error => {
    console.error('Could not save the submitted form.', error);
    showToast(error.message || 'Your changes could not be saved. Please try again.');
  });
});

document.addEventListener('change', event => {
  if (event.target.closest('[data-form="appointment"]') && (event.target.name === 'date' || event.target.name === 'time')) {
    updateAppointmentAvailability(event.target.form);
  }
  if (event.target.matches('.task-check')) {
    const index = Number(event.target.dataset.task);
    if (event.target.checked && !state.completedTasks.includes(index)) state.completedTasks.push(index);
    if (!event.target.checked) state.completedTasks = state.completedTasks.filter(task => task !== index);
    const openCount = document.querySelector('.tasks-open-count');
    if (openCount) openCount.textContent = `${3 - state.completedTasks.length} open`;
  }
  if (event.target.matches('[data-select-filter="patients-status"]')) {
    state.patientFilter = event.target.value;
    renderPage();
  }
  if (event.target.matches('[data-select-filter="patients-recency"]')) {
    state.patientRecencyFilter = event.target.value;
    renderPage();
  }
  if (event.target.matches('[data-select-filter="provider"]')) {
    const provider = event.target.value;
    content.querySelectorAll('.data-table tbody tr').forEach(row => {
      row.hidden = provider !== 'all' && row.cells[3]?.textContent.trim() !== provider;
    });
  }
  if (event.target.matches('[data-select-filter="document-sort"]')) {
    state.documents.reverse();
    saveState('documents').then(renderPage).catch(error => {
      console.error('Could not save document order.', error);
      showToast('Document order could not be saved.');
    });
  }
  if (event.target.matches('[data-select-filter="payment-period"]')) {
    if (event.target.value === 'all') showToast('All available invoice history is shown.');
  }
});

document.addEventListener('input', event => {
  if (!(event.target instanceof HTMLInputElement) || event.target.id !== 'staffPageSearch') return;
  const { selectionStart, selectionEnd } = event.target;
  state.query = event.target.value;
  renderPage();
  const replacement = document.getElementById('staffPageSearch');
  if (replacement) {
    replacement.focus();
    replacement.setSelectionRange(selectionStart, selectionEnd);
  }
});

let globalSearchRenderTimer;
searchInput.addEventListener('input', event => {
  state.globalQuery = event.target.value;
  window.clearTimeout(globalSearchRenderTimer);
  globalSearchRenderTimer = window.setTimeout(renderGlobalSearchDropdown, 100);
});

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === 'Escape') {
    document.getElementById('staffGlobalSearchPanel').hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
  }
  if (event.key === 'Escape' && modalRoot.innerHTML) closeModal();
});
