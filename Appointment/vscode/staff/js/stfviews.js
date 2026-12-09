function renderPage() {
  document.title = `Posture Perfect Chiropractic | ${pageLabels[state.page]}`;
  document.getElementById('breadcrumbCurrent').textContent = pageLabels[state.page];
  document.getElementById('patientCount').textContent = String(state.patients.length);
  document.getElementById('recordCount').textContent = String(state.medicalRecords.length);
  document.getElementById('documentCount').textContent = String(state.documents.length);
  searchInput.value = state.globalQuery;
  const outstandingInvoices = state.payments.filter(invoice => paymentBalanceDue(invoice) > 0).length;
  const paymentBadge = document.getElementById('paymentCount');
  paymentBadge.textContent = outstandingInvoices ? String(outstandingInvoices) : '';
  paymentBadge.hidden = outstandingInvoices === 0;
  renderNotifications();
  document.querySelectorAll('[data-page]').forEach(button => {
    button.classList.toggle('is-active', button.dataset.page === state.page && button.classList.contains('nav-item'));
  });

  if (state.page === 'dashboard') renderDashboard();
  if (state.page === 'patients') renderPatients();
  if (state.page === 'records') renderRecords();
  if (state.page === 'appointments') renderAppointments();
  if (state.page === 'documents') renderDocuments();
  if (state.page === 'download-approvals') renderDownloadApprovals();
  if (state.page === 'account-approvals') renderAccountApprovals();
  if (state.page === 'payments') renderPayments();
  const accountApprovalsNav = document.getElementById('accountApprovalsNav');
  if (accountApprovalsNav) accountApprovalsNav.hidden = !isAdmin();
  const pendingDownloadRequests = state.downloadRequests.filter(request => request.status === 'Pending').length;
  const approvalCount = document.getElementById('downloadApprovalCount');
  approvalCount.textContent = pendingDownloadRequests ? String(pendingDownloadRequests) : '';
  approvalCount.hidden = pendingDownloadRequests === 0;
  const pendingAppointmentRequests = state.appointments.filter(item => item.status === 'Pending').length;
  const appointmentCount = document.getElementById('pendingAppointmentCount');
  appointmentCount.textContent = pendingAppointmentRequests ? String(pendingAppointmentRequests) : '';
  appointmentCount.hidden = pendingAppointmentRequests === 0;
}

function renderNotifications() {
  const pendingAppointments = state.appointments.filter(item => item.status === 'Pending').length;
  const pendingDownloads = state.downloadRequests.filter(request => request.status === 'Pending').length;
  const pendingAccounts = isAdmin() ? state.profiles.filter(profile => profile.access_status !== 'approved' ||
    (profile.role === 'patient' && !profile.patient_id)).length : 0;
  const count = pendingAppointments + pendingDownloads + pendingAccounts;
  const badge = document.getElementById('notificationCount');
  badge.textContent = count ? String(count) : '';
  badge.hidden = count === 0;
  document.querySelector('.notification-trigger').setAttribute('aria-label', count ? `Notifications, ${count} unread` : 'Notifications');
  const notifications = [
    ...(pendingAppointments ? [{ page: 'appointments', icon: 'calendar', title: `${pendingAppointments} appointment request${pendingAppointments === 1 ? '' : 's'} need review`, detail: 'Assign and confirm pending appointments.' }] : []),
    ...(pendingDownloads ? [{ page: 'download-approvals', icon: 'file', title: `${pendingDownloads} download request${pendingDownloads === 1 ? '' : 's'} need review`, detail: 'Review patient document requests.' }] : []),
    ...(pendingAccounts ? [{ page: 'account-approvals', icon: 'users', title: `${pendingAccounts} account request${pendingAccounts === 1 ? '' : 's'} need review`, detail: 'Approve and link portal accounts.' }] : [])
  ];
  document.getElementById('notificationPanelContent').innerHTML = notifications.length
    ? notifications.map(item => `<button class="notification-item" type="button" data-page="${item.page}"><span class="notification-item-icon">${icon(item.icon)}</span><span class="notification-item-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.detail)}</small></span></button>`).join('')
    : '<div class="notification-empty">You’re all caught up.</div>';
}

function heading(title, subtitle, actions = '') {
  return `<div class="page-heading">
    <div><p class="eyebrow">${escapeHTML(pageLabels[state.page])}</p><h1>${title}</h1><p class="page-subtitle">${subtitle}</p></div>
    ${actions ? `<div class="heading-actions">${actions}</div>` : ''}
  </div>`;
}

function statsCard(label, value, detail, symbol, change = '', warn = false) {
  return `<article class="stat-card">
    <div class="stat-top"><span>${label}</span><span class="stat-icon">${icon(symbol)}</span></div>
    <div class="stat-value">${value}</div>
    <div class="stat-foot">${change ? `<span class="stat-change${warn ? ' warn' : ''}">${change}</span>` : ''}<span>${detail}</span></div>
  </article>`;
}

function renderDashboard() {
  const todayAppointments = state.appointments
    .filter(item => item.date === todayString && item.status !== 'Cancelled')
    .sort((a, b) => a.time.localeCompare(b.time));
  const shownAppointments = todayAppointments.slice(0, 4);
  const pendingPayments = state.payments.filter(item => item.status !== 'Paid');
  const pendingAppointmentRequests = state.appointments.filter(item => item.status === 'Pending');
  const hour = today.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(today);

  content.innerHTML = `${pendingAppointmentRequests.length ? `<section class="pending-request-alert" role="status"><div><strong>${pendingAppointmentRequests.length} appointment request${pendingAppointmentRequests.length === 1 ? '' : 's'} need review</strong><p>Assign an available chiropractor and confirm the visit.</p></div><button class="button button-secondary" type="button" data-action="view-pending-appointments">Review requests ${icon('arrow')}</button></section>` : ''}
    <section class="welcome-banner">
      <div class="welcome-copy"><p class="eyebrow"> ${escapeHTML(dateLabel)} </p><h1>${greeting}, Dr. Aria <span aria-hidden="true">✦</span></h1><p>Here's what's happening at your clinic today.</p></div>
      <div class="welcome-actions"><span class="date-pill">${icon('calendar')}${escapeHTML(dateLabel)}</span><button class="button button-primary" type="button" data-action="new-appointment">${icon('plus')} New appointment</button></div>
    </section>
    <p class="page-subtitle" style="margin: -10px 0 16px">Patient records and appointment bookings are saved in the local SQLite database. Other demo data remains in this browser.</p>

    <section class="stats-grid" aria-label="Clinic overview">
      ${statsCard("Today's appointments", todayAppointments.length, `of ${todayAppointments.length} scheduled today`, 'calendar')}
      ${statsCard('Active patients', state.patients.length.toLocaleString(), 'In your patient directory', 'users', '+8.2%', false)}
      ${statsCard('Pending invoices', pendingPayments.length, 'Need your attention', 'credit', pendingPayments.filter(item => item.status === 'Overdue').length ? `${pendingPayments.filter(item => item.status === 'Overdue').length} overdue` : '', true)}
      ${statsCard('Documents', state.documents.length.toLocaleString(), 'Across patient records', 'file')}
    </section>

    <div class="dashboard-columns">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Today's appointments</h2><p class="panel-description">${todayAppointments.length} appointments on your schedule</p></div><button class="text-link" type="button" data-page="appointments">View schedule ${icon('arrow')}</button></div>
        <div class="appointments-list">${shownAppointments.length ? shownAppointments.map(appointment => {
          const patient = patientById(appointment.patientId);
          return `<div class="appointment-row">
            <span class="appointment-time">${formatTime(appointment.time)}</span>
            ${personMarkup(patient, true)}
            <span class="row-reason">${escapeHTML(appointment.reason)}</span>
            ${statusMarkup(appointment.status)}
          </div>`;
        }).join('') : emptyInline('No appointments scheduled for today.')}</div>
        <div class="schedule-footer"><button class="text-link" type="button" data-page="appointments">Open full schedule ${icon('arrow')}</button></div>
      </section>
      <div class="side-stack">
        <section class="panel">
          <div class="panel-header"><div><h2 class="panel-title">Recent activity</h2><p class="panel-description">Latest updates from your clinic</p></div><button class="text-link" type="button" data-action="activity">See all</button></div>
          <div class="activity-list">
            <div class="activity-item"><span class="activity-icon">${icon('check')}</span><span class="activity-copy"><strong>Payment received from Olivia Bennett</strong><small>Invoice INV-4381 · 2 hours ago</small></span></div>
            <div class="activity-item"><span class="activity-icon">${icon('file')}</span><span class="activity-copy"><strong>New lab results added to Ethan Carter's record</strong><small>Blood work results · Yesterday</small></span></div>
            <div class="activity-item"><span class="activity-icon">${icon('calendar')}</span><span class="activity-copy"><strong>Appointment confirmed with Mia Thompson</strong><small>Today, 11:15 AM · Yesterday</small></span></div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><div><h2 class="panel-title">Your tasks</h2><p class="panel-description">A few things to take care of</p></div><span class="status pending tasks-open-count">${3 - state.completedTasks.length} open</span></div>
          <div class="tasks-list">
            ${[['Review lab results for Ethan Carter', 'Today'], ['Sign 2 pending prescriptions', 'Today'], ['Approve insurance claim', 'Oct 16']].map((task, index) =>
              `<label class="task-item"><input class="task-check" type="checkbox" data-task="${index}" ${state.completedTasks.includes(index) ? 'checked' : ''}><span>${task[0]}</span><small>${task[1]}</small></label>`
            ).join('')}
          </div>
        </section>
      </div>
    </div>`;
}

function renderDownloadApprovals() {
  const requests = [...state.downloadRequests]
    .filter(request => matchesQuery(request.patientName, request.patientId, request.documentTitle, request.category, request.status))
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const pendingCount = requests.filter(request => request.status === 'Pending').length;
  content.innerHTML = `${heading('Patient download approvals', 'Review and approve patient requests before documents can be downloaded.')}
    ${pageSearchToolbar('Search patient, document, ID, or status...')}
    <section class="panel">
      <div class="panel-header"><div><h2 class="panel-title">Download requests</h2><p class="panel-description">${pendingCount} awaiting review · ${requests.length} total requests</p></div></div>
      ${requests.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Patient</th><th>Document</th><th>Requested</th><th>Status</th><th>Decision</th></tr></thead><tbody>
        ${requests.map(request => `<tr><td><strong>${escapeHTML(request.patientName)}</strong><br><span class="table-muted">${escapeHTML(request.patientId)}</span></td><td><strong>${escapeHTML(request.documentTitle)}</strong><br><span class="table-muted">${escapeHTML(request.category)}</span></td><td>${formatDate(request.requestedAt.slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' })}</td><td>${statusMarkup(request.status)}</td><td>${request.status === 'Pending' ? `<div class="table-actions"><button class="button button-primary button-small" type="button" data-action="decide-download" data-id="${escapeHTML(request.id)}" data-decision="Approved">${icon('check')} Approve</button><button class="button button-secondary button-small" type="button" data-action="decide-download" data-id="${escapeHTML(request.id)}" data-decision="Denied">Deny</button></div>` : `<span class="table-muted">${request.reviewedAt ? `Reviewed ${formatDate(request.reviewedAt.slice(0, 10), { month: 'short', day: 'numeric' })}` : '—'}</span>`}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty-state">There are no patient download requests yet.</div>'}
    </section>
    <p class="page-subtitle" style="margin-top:12px">Demo approvals are stored in this browser. Production approval records must be managed by the clinic backend.</p>`;
}

function renderAccountApprovals() {
  if (!isAdmin()) {
    content.innerHTML = `${heading('Account approvals', 'Administrator access is required.')}${emptyInline('You do not have permission to review account requests.')}`;
    return;
  }
  const requests = state.profiles.filter(profile => (profile.access_status !== 'approved' ||
    (profile.role === 'patient' && !profile.patient_id)) &&
    matchesQuery(profile.full_name, profile.email, profile.role, profile.access_status));
  content.innerHTML = `${heading('Account approvals', 'Approve staff accounts and link verified patient accounts to clinic records.')}
    ${pageSearchToolbar('Search name, email, portal, or status...')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Accounts needing review</h2><p class="panel-description">${requests.length} account${requests.length === 1 ? '' : 's'} need administrator action</p></div></div>
    ${requests.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Portal</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${requests.map(profile => {
        const name = escapeHTML(profile.full_name || 'Name not provided');
        const email = escapeHTML(profile.email);
        const status = statusMarkup(profile.access_status);
        const action = profile.role === 'staff'
          ? profile.access_status === 'pending'
            ? `<div class="table-actions"><button class="button button-primary button-small" type="button" data-action="approve-staff-account" data-id="${escapeHTML(profile.id)}">Approve staff</button><button class="button button-secondary button-small" type="button" data-action="deny-account" data-id="${escapeHTML(profile.id)}">Deny</button></div>`
            : '<span class="table-muted">No action available</span>'
          : `<div class="table-actions"><select class="field-select" aria-label="Link ${email} to patient" data-account-patient="${escapeHTML(profile.id)}"><option value="">Select patient</option>${state.patients.map(patient => `<option value="${escapeHTML(patient.id)}" ${profile.patient_id === patient.id ? 'selected' : ''}>${escapeHTML(patient.name)} · ${escapeHTML(patient.id)}</option>`).join('')}</select><button class="button button-primary button-small" type="button" data-action="link-patient-account" data-id="${escapeHTML(profile.id)}">Link & approve</button><button class="button button-secondary button-small" type="button" data-action="deny-account" data-id="${escapeHTML(profile.id)}">Deny</button></div>`;
        return `<tr><td><strong>${name}</strong></td><td>${email}</td><td>${escapeHTML(profile.role)}</td><td>${status}</td><td>${action}</td></tr>`;
      }).join('')}
    </tbody></table></div>` : '<div class="empty-state">There are no account requests waiting for review.</div>'}</section>`;
}

function emptyInline(message) {
  return `<div class="empty-state"><p>${escapeHTML(message)}</p></div>`;
}

function pageToolbar(tabs, active, actionHTML = '') {
  return `<div class="toolbar"><div class="toolbar-left"><div class="filter-tabs" role="tablist">${tabs.map(tab =>
    `<button class="filter-tab${active === tab ? ' is-active' : ''}" type="button" role="tab" aria-selected="${active === tab}" data-filter="${escapeHTML(tab)}">${escapeHTML(tab)}</button>`
  ).join('')}</div></div><div class="toolbar-right">${actionHTML}</div></div>`;
}

function pageSearchToolbar(placeholder) {
  return `<div class="directory-filter-toolbar staff-page-search-toolbar">
    <label class="search-box directory-search-box"><span class="search-icon">${icon('search')}</span><input id="staffPageSearch" type="search" value="${escapeHTML(state.query)}" placeholder="${escapeHTML(placeholder)}" aria-label="${escapeHTML(placeholder)}" autocomplete="off" /></label>
    <button class="button button-secondary button-small" type="button" data-action="clear-page-search" ${state.query ? '' : 'disabled'}>Clear</button>
  </div>`;
}

function renderPatients() {
  const patients = state.patients.filter(patient =>
    matchesQuery(patient.name, patient.id, patient.email, patient.phone, patient.status, patient.address) &&
    (state.patientFilter === 'all' || patient.status === state.patientFilter) &&
    (state.patientRecencyFilter !== 'recent' || patient.lastVisit >= dateOffset(-30))
  );
  const selectedPatient = patients.find(patient => patient.id === state.selectedPatientId) || patients[0] || null;
  state.selectedPatientId = selectedPatient?.id || '';
  const activePatients = state.patients.filter(patient => patient.status === 'Active').length;
  const actions = `<button class="button button-secondary" type="button" data-action="export-patients">${icon('download')} Export</button><button class="button button-primary" type="button" data-action="add-patient">${icon('plus')} Add patient</button>`;
  content.innerHTML = `${heading('Patients', 'View patient information and open their clinical history or documents.', actions)}
    <section class="admin-patient-summary" aria-label="Patient totals"><span class="admin-patient-summary-icon">${icon('users')}</span><div><strong>${state.patients.length} registered patients</strong><p>${activePatients} active · ${state.patients.length - activePatients} inactive</p></div></section>
    <div class="directory-filter-toolbar">
      <label class="search-box directory-search-box"><span class="search-icon">${icon('search')}</span><input id="staffPageSearch" type="search" value="${escapeHTML(state.query)}" placeholder="Search patient name, ID, email, phone, or status..." aria-label="Search patients" autocomplete="off" /></label>
      <select class="field-select" aria-label="Filter patient status" data-select-filter="patients-status"><option value="all" ${state.patientFilter === 'all' ? 'selected' : ''}>All statuses</option><option value="Active" ${state.patientFilter === 'Active' ? 'selected' : ''}>Active</option><option value="Inactive" ${state.patientFilter === 'Inactive' ? 'selected' : ''}>Inactive</option></select>
      <select class="field-select" aria-label="Filter patients by visit date" data-select-filter="patients-recency"><option value="all" ${state.patientRecencyFilter === 'all' ? 'selected' : ''}>Any visit date</option><option value="recent" ${state.patientRecencyFilter === 'recent' ? 'selected' : ''}>Seen in last 30 days</option></select>
      <button class="button button-secondary button-small" type="button" data-action="reset-patient-filters">Reset</button>
      <span class="directory-result-count">${patients.length} shown</span>
    </div>
    <div class="staff-patients-layout">
      <section class="panel data-panel admin-patient-directory-panel"><div class="panel-header"><div><h2 class="panel-title">Patient directory</h2><p class="panel-description">${patients.length} patient${patients.length === 1 ? '' : 's'} displayed</p></div></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Patient</th><th>Contact</th><th>Last visit</th><th>Health focus</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${patients.map(patient => `<tr class="${patient.id === state.selectedPatientId ? 'is-selected' : ''}"><td>${personMarkup(patient)}</td><td>${escapeHTML(patient.email || patient.phone || '—')}</td><td>${patient.lastVisit ? formatDate(patient.lastVisit) : 'Not yet seen'}</td><td>${escapeHTML(patient.condition || '—')}</td><td>${statusMarkup(patient.status)}</td><td><div class="table-actions"><button class="table-action" type="button" data-action="select-patient" data-id="${escapeHTML(patient.id)}" aria-pressed="${patient.id === state.selectedPatientId}">View</button><button class="table-action" type="button" data-action="open-patient-records" data-id="${escapeHTML(patient.id)}">Medical Records</button></div></td></tr>`).join('') || `<tr><td colspan="6">${emptyInline('No patient records match your search and filters.')}</td></tr>`}
        </tbody></table></div><div class="pagination"><span>Showing ${patients.length} of ${state.patients.length} patients</span></div>
      </section>
      ${selectedPatient ? `<aside class="panel staff-patient-info" aria-label="Selected patient information"><h2>${escapeHTML(selectedPatient.name)}</h2><p>Patient ID · ${escapeHTML(selectedPatient.id)}</p><dl>
        <div><dt>Email</dt><dd>${escapeHTML(selectedPatient.email || '—')}</dd></div><div><dt>Phone</dt><dd>${escapeHTML(selectedPatient.phone || '—')}</dd></div>
        <div><dt>Date of birth · Gender</dt><dd>${escapeHTML([selectedPatient.dob ? formatDate(selectedPatient.dob) : '', selectedPatient.gender].filter(Boolean).join(' · ') || '—')}</dd></div>
        <div><dt>Address</dt><dd>${escapeHTML(selectedPatient.address || '—')}</dd></div>
        <div><dt>Emergency contact</dt><dd>${escapeHTML([selectedPatient.emergencyContactName, selectedPatient.emergencyContactRelationship, selectedPatient.emergencyContactPhone].filter(Boolean).join(' · ') || '—')}</dd></div>
        <div><dt>Health focus</dt><dd>${escapeHTML(selectedPatient.condition || '—')}</dd></div>
      </dl><div class="staff-patient-info-actions"><button class="button button-primary" type="button" data-action="open-patient-records" data-id="${escapeHTML(selectedPatient.id)}">${icon('heart')} View medical records</button><button class="button button-secondary" type="button" data-action="open-patient-documents" data-id="${escapeHTML(selectedPatient.id)}">${icon('file')} View documents</button></div></aside>` : `<aside class="panel staff-patient-info staff-patient-empty"><h2>No patient selected</h2><p>Adjust your filters or search for a patient.</p></aside>`}
    </div>`;
}

function renderRecords() {
  const patient = state.patients.find(item => item.id === state.recordPatientId) || null;
  const records = state.medicalRecords.filter(record =>
    (!state.recordPatientId || record.patientId === state.recordPatientId) &&
    matchesQuery(record.id, record.diagnosis, record.treatment, record.clinician, record.clinicalNotes, record.prescribedExercises, record.createdAt)
  ).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const context = patient ? `<section class="panel admin-record-context"><div class="panel-header"><div><h2 class="panel-title">${escapeHTML(patient.name)}</h2><p class="panel-description">Patient ID · ${escapeHTML(patient.id)}</p></div><button class="button button-secondary button-small" type="button" data-action="clear-record-patient-filter">All medical records</button></div><div class="detail-grid"><div class="detail-item"><span>Email</span><strong>${escapeHTML(patient.email || '—')}</strong></div><div class="detail-item"><span>Phone</span><strong>${escapeHTML(patient.phone || '—')}</strong></div><div class="detail-item"><span>Health focus</span><strong>${escapeHTML(patient.condition || '—')}</strong></div></div></section>` : '';
  content.innerHTML = `${heading('Medical records', patient ? `Clinical history for ${escapeHTML(patient.name)}.` : 'Review patient clinical information and visit history.')}
    ${context}
    ${pageSearchToolbar('Search diagnosis, treatment, clinician, or clinical notes...')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Clinical record history</h2><p class="panel-description">${records.length} medical record${records.length === 1 ? '' : 's'}${patient ? ` for ${escapeHTML(patient.name)}` : ''}</p></div></div>
      <div class="admin-clinical-record-list">${records.map(record => `<article class="admin-clinical-record${record.id === state.selectedMedicalRecordId ? ' global-search-target' : ''}" ${record.id === state.selectedMedicalRecordId ? 'data-global-highlight="true"' : ''}><div class="admin-clinical-record-heading"><div><strong>${escapeHTML(record.diagnosis || 'Clinical record')}</strong><small>${formatDate(String(record.createdAt || '').slice(0, 10))} · ${escapeHTML(record.clinician || 'Care team')} · ${escapeHTML(patientById(record.patientId).name)}</small></div></div><dl>
        <div><dt>Treatment</dt><dd>${escapeHTML(record.treatment || '—')}</dd></div>${record.clinicalNotes ? `<div><dt>Clinical notes</dt><dd>${escapeHTML(record.clinicalNotes)}</dd></div>` : ''}${record.prescribedExercises ? `<div><dt>Prescribed exercises</dt><dd>${escapeHTML(record.prescribedExercises)}</dd></div>` : ''}
      </dl></article>`).join('') || `<p class="admin-record-empty">${state.query ? 'No medical records match your search.' : 'No medical records are available.'}</p>`}</div>
    </section>`;
}

function appointmentList() {
  let appointments = [...state.appointments];
  if (state.appointmentFilter === 'Pending requests') appointments = appointments.filter(item => item.status === 'Pending');
  if (state.appointmentFilter === 'Cancelled') appointments = appointments.filter(item => item.status === 'Cancelled');
  if (state.appointmentFilter === 'Today') appointments = appointments.filter(item => item.date === todayString);
  if (state.appointmentFilter === 'Upcoming') appointments = appointments.filter(item =>
    item.date >= todayString &&
    item.status !== 'Cancelled' &&
    !appointmentTimeIsPast(item.date, item.time)
  );
  if (state.appointmentFilter === 'Past') appointments = appointments.filter(item =>
    item.date < todayString ||
    (item.date === todayString && appointmentTimeIsPast(item.date, item.time)) ||
    item.status === 'Completed'
  );
  return appointments
    .filter(item => {
      const patient = patientById(item.patientId);
      return matchesQuery(patient.name, patient.id, item.reason, item.provider, item.date, item.status);
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

function renderAppointments() {
  const appointments = appointmentList();
  const isPendingView = state.appointmentFilter === 'Pending requests';
  const actions = `<button class="button button-secondary" type="button" data-action="export-appointments">${icon('download')} Export</button><button class="button button-primary" type="button" data-action="new-appointment">${icon('plus')} New appointment</button>`;
  content.innerHTML = `${heading('Appointments', 'Keep track of your clinic schedule and upcoming visits.', actions)}
    ${pageToolbar(['All appointments', 'Today', 'Upcoming', 'Past', 'Pending requests', 'Cancelled'], state.appointmentFilter, `<button class="button button-secondary" type="button" data-action="calendar-view">${icon('calendar')} Calendar view</button>`)}
    ${pageSearchToolbar('Search patient, ID, visit reason, provider, or status...')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">${isPendingView ? 'Pending appointment requests' : `${escapeHTML(state.appointmentFilter)} appointments`}</h2><p class="panel-description">${isPendingView ? `${appointments.length} requests are waiting for provider assignment and confirmation` : `${appointments.length} appointments ${state.appointmentFilter === 'Today' ? 'scheduled for today' : state.appointmentFilter === 'Past' ? 'in your history' : state.appointmentFilter === 'Cancelled' ? 'that have been cancelled' : 'on your schedule'}`}</p></div><select class="field-select" aria-label="Filter by provider" data-select-filter="provider"><option value="all">All providers</option><option value="Dr. Aria Morgan">Dr. Aria Morgan</option><option value="Dr. James Lee">Dr. James Lee</option></select></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Date & time</th><th>Patient</th><th>Visit reason</th><th>Provider</th><th>Status</th><th>Action</th></tr></thead><tbody>
    ${appointments.map(appointment => {
      const patient = patientById(appointment.patientId);
      const progressAction = appointment.status === 'Pending'
        ? `<button class="table-action" type="button" data-action="review-appointment" data-id="${escapeHTML(appointment.id)}">Assign & confirm</button>`
        : appointment.status === 'Confirmed' || appointment.status === 'Checked in'
          ? `<button class="table-action" type="button" data-action="appointment-status" data-id="${escapeHTML(appointment.id)}">${appointment.status === 'Checked in' ? 'Complete' : 'Check in'}</button>`
          : '';
      const canCancel = appointment.status !== 'Cancelled' &&
        appointment.status !== 'Completed' &&
        !appointmentTimeIsPast(appointment.date, appointment.time);
      const action = `<div class="table-actions">${progressAction}<button class="table-action" type="button" data-action="edit-appointment" data-id="${escapeHTML(appointment.id)}">Edit</button>${canCancel ? `<button class="table-action danger" type="button" data-action="cancel-appointment" data-id="${escapeHTML(appointment.id)}">Cancel</button>` : ''}</div>`;
      return `<tr class="${appointment.id === state.selectedAppointmentId ? 'global-search-target' : ''}" ${appointment.id === state.selectedAppointmentId ? 'data-global-highlight="true"' : ''}><td><strong>${formatDate(appointment.date, { month: 'short', day: 'numeric', year: 'numeric' })}</strong><br><span class="table-muted">${formatTime(appointment.time)}</span></td><td>${personMarkup(patient)}</td><td>${escapeHTML(appointment.reason)}</td><td>${escapeHTML(appointment.provider)}</td><td>${statusMarkup(appointment.status)}${appointment.cancellationReason ? `<br><span class="table-muted">Reason: ${escapeHTML(appointment.cancellationReason)}</span>` : ''}</td><td>${action}</td></tr>`;
    }).join('') || `<tr><td colspan="6">${emptyInline(state.query ? 'No appointments match your search.' : 'There are no appointments in this view.')}</td></tr>`}
    </tbody></table></div><div class="pagination"><span>Showing ${appointments.length} appointment${appointments.length === 1 ? '' : 's'}</span><div class="pagination-controls"><button class="page-number is-active" type="button">1</button><button class="page-number" type="button" data-action="next-page" aria-label="Next page">›</button></div></div></section>`;
}

function renderDocuments() {
  const docs = state.documents.filter(document => {
    const patient = patientById(document.patientId);
    return (!state.documentPatientId || document.patientId === state.documentPatientId) &&
      (state.documentFilter === 'All files' || document.category === state.documentFilter) &&
      matchesQuery(document.title, document.category, patient.name, patient.id, document.kind);
  });
  const documentPatient = state.patients.find(patient => patient.id === state.documentPatientId);
  const actions = `<button class="button button-secondary" type="button" data-action="export-documents">${icon('download')} Export</button><button class="button button-primary" type="button" data-action="add-document">${icon('upload')} Upload document</button>`;
  content.innerHTML = `${heading('Documents', 'A secure home for your clinic’s files and patient paperwork.', actions)}
    ${pageToolbar(['All files', 'Visit summary', 'Lab result', 'Prescription', 'Clinical note', 'Insurance'], state.documentFilter, `<button class="button button-secondary" type="button" data-action="add-document">${icon('plus')} Add document</button>`)}
    ${pageSearchToolbar('Search document, patient, ID, or category...')}
    ${documentPatient ? `<section class="panel admin-record-context"><div class="panel-header"><div><h2 class="panel-title">${escapeHTML(documentPatient.name)}</h2><p class="panel-description">Documents · Patient ID ${escapeHTML(documentPatient.id)}</p></div><button class="button button-secondary button-small" type="button" data-action="clear-document-patient-filter">All documents</button></div></section>` : ''}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">All documents</h2><p class="panel-description">${docs.length} files in your document library</p></div><select class="field-select" aria-label="Sort documents" data-select-filter="document-sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Document</th><th>Patient</th><th>Category</th><th>Date added</th><th>File size</th><th></th></tr></thead><tbody>
    ${docs.map(document => {
      const patient = patientById(document.patientId);
      return `<tr class="${document.id === state.selectedDocumentId ? 'global-search-target' : ''}" ${document.id === state.selectedDocumentId ? 'data-global-highlight="true"' : ''}><td><div class="document-name"><span class="file-icon ${document.kind === 'PDF' ? 'pdf' : ''}">${icon('file')}</span><span class="person-copy"><strong>${escapeHTML(document.title)}</strong><small>${escapeHTML(document.kind)} file</small></span></div></td><td>${personMarkup(patient, true)}</td><td>${escapeHTML(document.category)}</td><td>${formatDate(document.date, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td class="table-muted">${escapeHTML(document.size)}</td><td><div class="table-actions"><button class="table-action" type="button" data-action="download-document" data-id="${escapeHTML(document.id)}">${icon('download')} Download</button></div></td></tr>`;
    }).join('') || `<tr><td colspan="6">${emptyInline(state.query ? 'No documents match your search.' : 'No documents in this category yet.')}</td></tr>`}
    </tbody></table></div><div class="pagination"><span>Showing ${docs.length} file${docs.length === 1 ? '' : 's'}</span><div class="pagination-controls"><button class="page-number is-active" type="button">1</button><button class="page-number" type="button" data-action="next-page" aria-label="Next page">›</button></div></div></section>`;
}

function renderPayments() {
  const invoices = state.payments.filter(invoice =>
    (state.paymentFilter === 'All invoices' || invoice.status === state.paymentFilter) &&
    matchesQuery(invoice.id, invoice.service, patientById(invoice.patientId).name, invoice.status)
  ).sort((a, b) => b.issued.localeCompare(a.issued));
  const pendingTotal = state.payments.reduce((sum, invoice) => sum + paymentBalanceDue(invoice), 0);
  const paidTotal = state.payments.reduce((sum, invoice) => sum + paymentAmountPaid(invoice), 0);
  const actions = `<button class="button button-secondary" type="button" data-action="export-payments">${icon('download')} Export report</button><button class="button button-primary" type="button" data-action="create-invoice">${icon('plus')} Create invoice</button>`;
  content.innerHTML = `${heading('Payments', 'Manage invoices, track balances, and keep billing up to date.', actions)}
    <section class="payment-overview">
      <article class="balance-card"><div><div class="metric-label">Outstanding balance</div><div class="metric-value">${formatCurrency(pendingTotal)}</div><div class="metric-note">${state.payments.filter(invoice => paymentBalanceDue(invoice) > 0).length} invoices need attention</div></div><button class="button" type="button" data-action="export-payments">${icon('download')} Download report</button></article>
      <article class="payment-mini"><div class="mini-line"><span>Payments recorded</span><strong>${formatCurrency(paidTotal)}</strong></div><div class="mini-line"><span>Awaiting payment</span><strong>${state.payments.filter(item => item.status === 'Awaiting').length}</strong></div><div class="mini-line"><span>Overdue</span><strong>${state.payments.filter(item => item.status === 'Overdue').length}</strong></div></article>
    </section>
    <section class="metric-strip">
      <article class="metric-card"><div class="metric-label">Total invoices</div><div class="metric-value">${state.payments.length}<span class="metric-note">This month</span></div></article>
      <article class="metric-card"><div class="metric-label">Paid invoices</div><div class="metric-value">${state.payments.filter(item => paymentBalanceDue(item) === 0).length}<span class="metric-note positive">Successfully collected</span></div></article>
      <article class="metric-card"><div class="metric-label">Average invoice</div><div class="metric-value">${formatCurrency(Math.round(state.payments.reduce((sum, invoice) => sum + invoice.amount, 0) / Math.max(state.payments.length, 1)))}<span class="metric-note">Per visit</span></div></article>
    </section>
    ${pageToolbar(['All invoices', 'Awaiting', 'Partially paid', 'Paid', 'Overdue'], state.paymentFilter, `<button class="button button-secondary" type="button" data-action="payment-settings">${icon('settings')} Billing settings</button>`)}
    ${pageSearchToolbar('Search invoice, patient, service, or status...')}
    <section class="panel data-panel"><div class="panel-header"><div><h2 class="panel-title">Recent invoices</h2><p class="panel-description">${invoices.length} invoice${invoices.length === 1 ? '' : 's'} in this view</p></div><select class="field-select" aria-label="Filter invoices" data-select-filter="payment-period"><option value="month">This month</option><option value="all">All time</option></select></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Invoice</th><th>Patient</th><th>Service</th><th>Issued</th><th>Due date</th><th>Amount (PHP)</th><th>Received</th><th>Balance due</th><th>Status</th><th></th></tr></thead><tbody>
    ${invoices.map(invoice => `<tr class="${invoice.id === state.selectedInvoiceId ? 'global-search-target' : ''}" ${invoice.id === state.selectedInvoiceId ? 'data-global-highlight="true"' : ''}><td><strong>${escapeHTML(invoice.id)}</strong></td><td>${personMarkup(patientById(invoice.patientId), true)}</td><td>${escapeHTML(invoice.service)}</td><td>${formatDate(invoice.issued)}</td><td>${formatDate(invoice.due)}</td><td><strong>${formatCurrency(invoice.amount)}</strong></td><td>${formatCurrency(paymentAmountPaid(invoice))}</td><td><strong>${formatCurrency(paymentBalanceDue(invoice))}</strong></td><td>${statusMarkup(invoice.status)}</td><td><div class="table-actions">${paymentBalanceDue(invoice) > 0 ? `<button class="table-action" type="button" data-action="record-payment" data-id="${escapeHTML(invoice.id)}">Record payment</button>` : `<button class="table-action icon-only" type="button" data-action="download-invoice" data-id="${escapeHTML(invoice.id)}" aria-label="Download invoice">${icon('download')}</button>`}</div></td></tr>`).join('') || `<tr><td colspan="10">${emptyInline(state.query ? 'No invoices match your search.' : 'No invoices in this view.')}</td></tr>`}
    </tbody></table></div><div class="pagination"><span>Showing ${invoices.length} invoice${invoices.length === 1 ? '' : 's'}</span><div class="pagination-controls"><button class="page-number is-active" type="button">1</button><button class="page-number" type="button" data-action="next-page" aria-label="Next page">›</button></div></div></section>`;
}

function globalSearchGroups(query) {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return [];
  const matches = values => values.some(value => String(value ?? '').toLocaleLowerCase().includes(term));
  const groups = [
    { category: 'Patients', icon: 'users', items: state.patients.filter(patient => matches([patient.name, patient.id, patient.email, patient.phone, patient.condition])).map(patient => ({ type: 'patient', id: patient.id, title: patient.name, detail: `Patient · ${patient.id}` })) },
    { category: 'Medical Records', icon: 'heart', items: state.medicalRecords.filter(record => matches([record.id, record.diagnosis, record.treatment, record.clinician, record.clinicalNotes, record.prescribedExercises, patientById(record.patientId).name])).map(record => ({ type: 'medical-record', id: record.id, patientId: record.patientId, title: record.diagnosis || 'Clinical record', detail: `${patientById(record.patientId).name} · ${formatDate(String(record.createdAt || '').slice(0, 10))}` })) },
    { category: 'Documents', icon: 'file', items: state.documents.filter(document => matches([document.title, document.category, document.id, patientById(document.patientId).name, document.patientId])).map(document => ({ type: 'document', id: document.id, patientId: document.patientId, title: document.title, detail: `${document.category} · ${patientById(document.patientId).name}` })) },
    { category: 'Appointments', icon: 'calendar', items: state.appointments.filter(appointment => matches([patientById(appointment.patientId).name, appointment.patientId, appointment.reason, appointment.provider, appointment.date, appointment.time, appointment.status])).map(appointment => ({ type: 'appointment', id: appointment.id, title: `${patientById(appointment.patientId).name} · ${formatTime(appointment.time)}`, detail: `${formatDate(appointment.date)} · ${appointment.reason}` })) },
    { category: 'Payments', icon: 'credit', items: state.payments.filter(invoice => matches([invoice.id, invoice.service, patientById(invoice.patientId).name, invoice.patientId, invoice.status, invoice.amount, invoice.due])).map(invoice => ({ type: 'payment', id: invoice.id, title: `${invoice.id} · ${invoice.service}`, detail: `${patientById(invoice.patientId).name} · ${invoice.status} · ${formatCurrency(invoice.amount)}` })) }
  ];
  return groups.map(group => ({ ...group, items: group.items.slice(0, 5) })).filter(group => group.items.length);
}

function renderGlobalSearchDropdown() {
  const panel = document.getElementById('staffGlobalSearchPanel');
  const query = state.globalQuery.trim();
  const groups = globalSearchGroups(query);
  panel.hidden = !query;
  searchInput.setAttribute('aria-expanded', String(Boolean(query)));
  if (!query) {
    panel.innerHTML = '';
    return;
  }
  panel.innerHTML = groups.length
    ? groups.map(group => `<section class="global-search-group" role="group" aria-label="${group.category}"><h2 class="global-search-group-title">${group.category}</h2>${group.items.map(item => `<button class="global-search-option" type="button" role="option" data-action="select-global-search-result" data-result-type="${item.type}" data-id="${escapeHTML(item.id)}" ${item.patientId ? `data-patient-id="${escapeHTML(item.patientId)}"` : ''}><span>${icon(group.icon)}</span><span class="global-search-option-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.detail)}</small></span></button>`).join('')}</section>`).join('')
    : '<div class="global-search-empty">No matching patients, records, documents, appointments, or payments.</div>';
}
