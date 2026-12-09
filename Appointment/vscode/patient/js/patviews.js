function heading(title, subtitle, action = '') {
  return `<div class="page-heading"><div><p class="eyebrow">Your care, all in one place</p><h1>${title}</h1><p class="page-subtitle">${subtitle}</p></div>${action ? `<div class="heading-actions">${action}</div>` : ''}</div>`;
}
function panelHeader(title, detail = '', action = '') {
  return `<div class="panel-header"><div><h2 class="panel-title">${title}</h2>${detail ? `<p class="panel-description">${detail}</p>` : ''}</div>${action}</div>`;
}
function documentDownloadAction(record) {
  const request = latestDownloadRequest(record.title);
  if (request && request.status === 'Pending') {
    return `<button class="button button-secondary button-small" type="button" disabled aria-label="${escapeHTML(record.title)} download pending staff approval">Pending approval</button>`;
  }
  if (request && request.status === 'Approved') {
    return `<button class="button button-primary button-small" type="button" data-action="download-document" data-title="${escapeHTML(record.title)}">${icon('download')}Download</button>`;
  }
  return `<button class="button button-secondary button-small" type="button" data-action="request-download" data-title="${escapeHTML(record.title)}">${icon('download')}Request download</button>`;
}
function patientAppointmentRequestButton(label = 'Request appointment') {
  return `<button class="button button-primary" type="button" data-action="request-appointment">${icon('plus')}${label}</button>`;
}
function canCancelAppointment(appointment) {
  return appointment.status !== 'Cancelled' &&
    appointment.status !== 'Completed' &&
    !appointmentTimeIsPast(appointment.date, appointment.time);
}
function getUpcoming() {
  return state.appointments.filter(appointment =>
    appointment.date >= todayISO &&
    appointment.status !== 'Cancelled' &&
    appointment.status !== 'Completed' &&
    !appointmentTimeIsPast(appointment.date, appointment.time)
  ).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
}
function patientNotifications() {
  const recentDocumentThreshold = new Date();
  recentDocumentThreshold.setDate(recentDocumentThreshold.getDate() - 7);
  const recentDocumentDate = dateISO(recentDocumentThreshold);
  const notifications = [
    ...records.filter(record => record.date && record.date >= recentDocumentDate).map(record => ({
      id: `document:${record.id}`,
      type: 'document',
      page: 'documents',
      targetId: record.id,
      icon: 'file',
      title: 'New document available',
      detail: `${record.title} is ready in your documents.`,
      createdAt: record.date
    })),
    ...state.invoices.flatMap(invoice => (Array.isArray(invoice.updates) ? invoice.updates : []).map(update => ({
      id: `payment:${update.id || `${invoice.id}:${update.createdAt || update.status}`}`,
      type: 'payment',
      page: 'payments',
      targetId: invoice.id,
      icon: 'credit',
      title: `Payment update · ${invoice.id}`,
      detail: update.message || `${invoice.service} · ${update.status}`,
      createdAt: update.createdAt || invoice.issued || ''
    }))),
    ...state.appointments.filter(appointment =>
      ['Confirmed', 'Cancelled', 'Completed', 'Pending confirmation'].includes(appointment.status)
    ).map(appointment => ({
      id: `appointment:${appointment.id}:${appointment.status}`,
      type: 'appointment',
      page: 'appointments',
      targetId: appointment.id,
      icon: 'calendar',
      title: appointment.status === 'Pending confirmation'
        ? 'Appointment request received'
        : `Appointment ${appointment.status.toLowerCase()}`,
      detail: `${appointment.type} · ${formatDate(appointment.date)}${appointment.time ? ` · ${formatTime(appointment.time)}` : ''}`,
      createdAt: appointment.updatedAt || appointment.createdAt || `${appointment.date}T12:00:00`
    })),
    ...state.downloadRequests.filter(request => request.status !== 'Pending').map(request => {
      const record = records.find(item => item.title === request.documentTitle);
      return {
        id: `download:${request.id}:${request.status}`,
        type: 'document',
        page: 'documents',
        targetId: record?.id || request.documentTitle,
        icon: 'file',
        title: `Document request ${String(request.status).toLowerCase()}`,
        detail: request.documentTitle,
        createdAt: request.updatedAt || request.requestedAt || ''
      };
    })
  ];
  return notifications
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(item => ({ ...item, read: state.notificationReadIds.includes(item.id) }));
}
function renderNotificationItems(notifications, limit = notifications.length) {
  const visible = notifications.slice(0, limit);
  if (!visible.length) return '<div class="notification-empty">You’re all caught up.</div>';
  return visible.map(item => `<button class="notification-item${item.read ? ' is-read' : ' is-unread'}" type="button" data-action="open-patient-notification" data-notification-id="${escapeHTML(item.id)}" data-notification-type="${escapeHTML(item.type)}" data-page="${escapeHTML(item.page)}" data-id="${escapeHTML(item.targetId)}"><span class="notification-item-icon">${icon(item.icon)}</span><span class="notification-item-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.detail)}${item.createdAt ? ` · ${formatDate(String(item.createdAt).slice(0, 10))}` : ''}</small></span>${item.read ? '' : '<span class="notification-unread-dot" aria-label="Unread"></span>'}</button>`).join('');
}
function renderPatientNotifications() {
  const notifications = patientNotifications();
  const unreadCount = notifications.filter(item => !item.read).length;
  const badgeElement = document.getElementById('patientNotificationCount');
  badgeElement.textContent = unreadCount ? String(unreadCount) : '';
  badgeElement.hidden = unreadCount === 0;
  document.querySelector('.notification-trigger').setAttribute('aria-label', unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications');
  document.getElementById('patientNotificationContent').innerHTML = renderNotificationItems(notifications);
  const dashboardContent = document.getElementById('dashboardNotificationContent');
  if (dashboardContent) dashboardContent.innerHTML = renderNotificationItems(notifications, 4);
  const markAllButton = document.querySelectorAll('[data-action="mark-all-patient-notifications-read"]');
  markAllButton.forEach(button => { button.disabled = unreadCount === 0; });
  return notifications;
}
function showDashboardCarouselSlide(index) {
  const slides = content.querySelectorAll('.clinic-carousel-slide');
  const dots = content.querySelectorAll('.clinic-carousel-dot');
  if (!slides.length) return;
  state.carouselIndex = (index + slides.length) % slides.length;
  slides.forEach((slide, slideIndex) => {
    const active = slideIndex === state.carouselIndex;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
  });
  dots.forEach((dot, dotIndex) => {
    const active = dotIndex === state.carouselIndex;
    dot.classList.toggle('is-active', active);
    dot.setAttribute('aria-current', active ? 'true' : 'false');
  });
}
function startDashboardCarousel() {
  if (state.carouselTimer || !content.querySelector('.clinic-carousel-slide')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  state.carouselTimer = window.setInterval(() => {
    if (!document.hidden) showDashboardCarouselSlide(state.carouselIndex + 1);
  }, 4000);
}
function stopDashboardCarousel() {
  if (!state.carouselTimer) return;
  window.clearInterval(state.carouselTimer);
  state.carouselTimer = null;
}
function renderDashboard() {
  const upcoming = getUpcoming()[0];
  const pendingTotal = state.invoices.reduce((sum, invoice) => sum + invoiceBalanceDue(invoice), 0);
  const trackedVisits = state.appointments.filter(appointment => appointment.status !== 'Cancelled');
  const completedVisits = trackedVisits.filter(appointment => appointment.status === 'Completed').length;
  const notifications = patientNotifications();
  const firstName = state.patientName.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const slides = [
    { image: 'assets/clinic-reception.png', alt: 'Bright clinic reception with a welcoming counter', caption: 'A welcoming space for every step of your care.' },
    { image: 'assets/clinic-lounge.png', alt: 'Comfortable clinic lounge and reception area', caption: 'Thoughtful spaces designed around your comfort.' },
    { image: 'assets/chiropractic-consultation.png', alt: 'Chiropractor discussing spinal health with a patient', caption: 'Personalized care to help you move with confidence.' }
  ];
  state.carouselIndex %= slides.length;
  return `<div class="patient-dashboard">
    ${heading(`${greeting}, ${escapeHTML(firstName)}!`, 'A little more ease, one visit at a time. Here’s your care at a glance.', patientAppointmentRequestButton('Book an appointment'))}
    <section class="clinic-hero" aria-label="About Posture Perfect Chiropractic">
      <div class="clinic-hero-copy"><p class="eyebrow">Your partner in better movement</p><h2>Posture Perfect Chiropractic</h2><p>Personalized chiropractic care to help you move comfortably, improve your posture, and feel your best every day.</p><button class="button button-secondary clinic-about-button" type="button" data-action="about-clinic">${icon('arrow')}About the clinic</button></div>
      <div class="clinic-carousel" aria-label="Featured clinic images">
        ${slides.map((slide, index) => `<figure class="clinic-carousel-slide${index === state.carouselIndex ? ' is-active' : ''}" aria-hidden="${index !== state.carouselIndex}"><img src="${slide.image}" alt="${escapeHTML(slide.alt)}" /><figcaption>${escapeHTML(slide.caption)}</figcaption></figure>`).join('')}
        <div class="clinic-carousel-controls"><button class="clinic-carousel-arrow" type="button" data-action="carousel-previous" aria-label="Previous clinic photo">${icon('arrow')}</button><div class="clinic-carousel-dots" role="group" aria-label="Choose a clinic photo">${slides.map((slide, index) => `<button class="clinic-carousel-dot${index === state.carouselIndex ? ' is-active' : ''}" type="button" data-action="carousel-slide" data-index="${index}" aria-label="Show photo ${index + 1}" aria-current="${index === state.carouselIndex}"></button>`).join('')}</div><button class="clinic-carousel-arrow" type="button" data-action="carousel-next" aria-label="Next clinic photo">${icon('arrow')}</button></div>
      </div>
    </section>
    <section class="quick-overview" aria-labelledby="quickOverviewTitle">
      <div class="quick-overview-heading"><h2 id="quickOverviewTitle">Quick Overview</h2><span>Your care, at a glance</span></div>
      <div class="quick-overview-grid">
        <article class="overview-card"><div class="overview-card-top"><span>Upcoming visits</span><span class="overview-card-icon">${icon('calendar')}</span></div><strong>${String(getUpcoming().length).padStart(2, '0')}</strong><small>${upcoming ? `Next visit · ${formatDate(upcoming.date, { month: 'short', day: 'numeric' })}` : 'No upcoming visits scheduled'}</small></article>
        <article class="overview-card"><div class="overview-card-top"><span>Care progress</span><span class="overview-card-icon">${icon('heart')}</span></div><strong>${trackedVisits.length ? `${completedVisits} of ${trackedVisits.length}` : '—'}</strong><small>${trackedVisits.length ? 'Visits completed on your account' : 'Your visit history will appear here'}</small></article>
        <article class="overview-card"><div class="overview-card-top"><span>Your documents</span><span class="overview-card-icon">${icon('file')}</span></div><strong>${String(records.length).padStart(2, '0')}</strong><small>Care notes, forms, and results</small></article>
        <article class="overview-card"><div class="overview-card-top"><span>Amount due</span><span class="overview-card-icon">${icon('credit')}</span></div><strong class="overview-amount">${formatCurrency(pendingTotal)}</strong><small>${pendingTotal ? 'Outstanding clinic balance' : 'You have no balance due'}</small></article>
      </div>
    </section>
    <div class="patient-dashboard-grid">
      <section class="panel next-appointment-panel">
        ${panelHeader('Next Appointment', upcoming ? 'Your next scheduled visit' : 'Plan your next visit', upcoming ? '<button class="text-link" type="button" data-page="appointments">View details ' + icon('arrow') + '</button>' : '')}
        ${upcoming ? `<div class="next-appointment-card"><div class="appointment-date-block"><strong>${formatDate(upcoming.date, { month: 'short' }).toUpperCase()}</strong><span>${new Date(`${upcoming.date}T12:00:00`).getDate()}</span><small>${formatDate(upcoming.date, { weekday: 'long' }).toUpperCase()}</small></div><div class="next-appointment-detail"><h3>${escapeHTML(upcoming.type)}</h3><p>${escapeHTML(upcoming.provider || 'Care team')} · ${badge(upcoming.status)}</p>        <div class="appointment-meta"><span>${icon('clock')}${formatTime(upcoming.time)}</span><span>${icon('person')}${escapeHTML(upcoming.location || 'Clinic to confirm')}</span></div></div></div><p class="appointment-reminder">Please arrive 10 minutes early and wear comfortable clothing.</p><button class="button button-secondary appointment-manage-button" type="button" data-page="appointments">${icon('calendar')}Manage appointment</button>` : `<div class="appointment-empty"><p>You do not have an upcoming appointment.</p>${patientAppointmentRequestButton('Request an appointment')}</div>`}
      </section>
      <section class="panel dashboard-notifications-panel">
        ${panelHeader('Notifications', `${notifications.filter(item => !item.read).length} unread`, '<button class="text-link" type="button" data-action="mark-all-patient-notifications-read">Mark all read</button>')}
        <div id="dashboardNotificationContent">${renderNotificationItems(notifications, 4)}</div>
      </section>
    </div>
    <footer class="patient-dashboard-footer"><span>${icon('check')} Your health information is private and secure.</span><span>© ${new Date().getFullYear()} Posture Perfect Chiropractic</span></footer>
  </div>`;
}
function renderRecords() {
  const matches = records.filter(record => matchesQuery(record.title, record.category, record.provider));
  const visits = [...state.appointments]
    .filter(appointment => matchesQuery(appointment.type, appointment.date, appointment.provider, appointment.status))
    .sort((a, b) => b.date.localeCompare(a.date));
  return `${heading('Medical records', 'Your health information and care history, in one secure place.')}
    ${pageSearchToolbar('Search medical records, visits, or clinical information...')}
    <div class="grid record-cards">
      <article class="info-card"><p class="info-label">Health focus</p><h3>${escapeHTML(state.patient?.condition || 'Not on file')}</h3><p>Clinic patient record</p></article>
      <article class="info-card"><p class="info-label">Known allergies</p><h3>${escapeHTML(state.patient?.allergies || 'None on file')}</h3><p>Contact your care team to update this information.</p></article>
      <article class="info-card"><p class="info-label">Current medications</p><h3>${escapeHTML(state.patient?.medications || 'None on file')}</h3><p>As recorded by your care team</p></article>
      <article class="info-card"><p class="info-label">Medical history / notes</p><h3>${escapeHTML(state.patient?.medicalHistory || 'No notes on file')}</h3><p>Shared with your clinic care team</p></article>
    </div>
    <section class="panel">${panelHeader('Visit history', 'A summary of your recent care')}
      <div class="table-wrap"><table><thead><tr><th>Visit</th><th>Date</th><th>Provider</th><th>Type</th></tr></thead><tbody>
      ${visits.map(appointment => `<tr class="${state.selectedGlobalResult?.type === 'appointment' && state.selectedGlobalResult.id === appointment.id ? 'global-search-target' : ''}" ${state.selectedGlobalResult?.type === 'appointment' && state.selectedGlobalResult.id === appointment.id ? 'data-global-highlight="true"' : ''}><td><strong>${escapeHTML(appointment.type)}</strong></td><td>${formatDate(appointment.date)}</td><td>${escapeHTML(appointment.provider)}</td><td>${escapeHTML(appointment.status)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty-state">No matching visit history is on file.</td></tr>'}
      </tbody></table></div>
    </section>
    <section class="panel">${panelHeader('Your documents', `${matches.length} health records available`, '<button class="text-link" type="button" data-page="documents">Open documents ' + icon('arrow') + '</button>')}
      <div class="record-list">${matches.map(record => `<div class="record-item${state.selectedGlobalResult?.type === 'document' && state.selectedGlobalResult.id === record.id ? ' global-search-target' : ''}" ${state.selectedGlobalResult?.type === 'document' && state.selectedGlobalResult.id === record.id ? 'data-global-highlight="true"' : ''}><span class="record-icon">${icon('file')}</span><span class="record-copy"><strong>${escapeHTML(record.title)}</strong><small>${escapeHTML(record.category)} · ${formatDate(record.date)} · ${escapeHTML(record.provider || 'Care team')}</small></span>${documentDownloadAction(record)}</div>`).join('') || '<div class="empty-state">No matching records were found.</div>'}</div>
    </section>`;
}
function renderAppointments() {
  const appointments = state.appointments.filter(appointment => matchesQuery(appointment.type, appointment.provider, appointment.status));
  return `${heading('Appointments', 'Review upcoming visits or send a request to your care team.', patientAppointmentRequestButton())}
    ${pageSearchToolbar('Search appointments by type, provider, or status...')}
    <section class="panel">${panelHeader('Upcoming and past visits', `${appointments.length} appointments on your account`)}
      <div class="table-wrap"><table><thead><tr><th>Date & time</th><th>Appointment</th><th>Provider</th><th>Location</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${appointments.map(appointment => `<tr class="${state.selectedGlobalResult?.type === 'appointment' && state.selectedGlobalResult.id === appointment.id ? 'global-search-target' : ''}" ${state.selectedGlobalResult?.type === 'appointment' && state.selectedGlobalResult.id === appointment.id ? 'data-global-highlight="true"' : ''}><td><strong>${formatDate(appointment.date)} · ${formatTime(appointment.time)}</strong></td><td>${escapeHTML(appointment.type)}</td><td>${escapeHTML(appointment.provider)}</td><td>${escapeHTML(appointment.location)}</td><td>${badge(appointment.status)}${appointment.cancellationReason ? `<small class="cancellation-reason">Reason: ${escapeHTML(appointment.cancellationReason)}</small>` : ''}</td><td>${canCancelAppointment(appointment) ? `<button class="table-action danger" type="button" data-action="cancel-appointment" data-id="${escapeHTML(appointment.id)}">Cancel</button>` : '—'}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No matching appointments.</td></tr>'}
      </tbody></table></div>
    </section>
    <div class="help-note">Cancelling takes effect immediately. For changes to a confirmed visit, please call (415) 555-0100.</div>`;
}
function renderDocuments() {
  const matches = records.filter(record => matchesQuery(record.title, record.category, record.provider));
  return `${heading('Documents', 'Download summaries, test results, and other documents from your care team.')}
    ${pageSearchToolbar('Search documents, category, or provider...')}
    <section class="panel">${panelHeader('My documents', `${matches.length} files in your health record`)}
      <p class="panel-description">Request each download below. Staff approval is required before the file becomes available.</p>
      <div class="table-wrap"><table><thead><tr><th>Document</th><th>Category</th><th>Date added</th><th>Provider</th><th>File size</th><th></th></tr></thead><tbody>
      ${matches.map(record => `<tr class="${state.selectedGlobalResult?.type === 'document' && state.selectedGlobalResult.id === record.id ? 'global-search-target' : ''}" ${state.selectedGlobalResult?.type === 'document' && state.selectedGlobalResult.id === record.id ? 'data-global-highlight="true"' : ''}><td><div class="person-cell"><span class="record-icon">${icon('file')}</span><strong>${escapeHTML(record.title)}</strong></div></td><td>${escapeHTML(record.category)}</td><td>${formatDate(record.date)}</td><td>${escapeHTML(record.provider || 'Care team')}</td><td>${escapeHTML(record.size || '—')}</td><td>${documentDownloadAction(record)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No matching documents.</td></tr>'}
      </tbody></table></div>
    </section>
    <div class="help-note">Records are shared with your clinic care team. Ask the clinic for official copies of your medical information.</div>`;
}
function renderPayments() {
  const invoices = state.invoices
    .filter(invoice => invoiceBalanceDue(invoice) > 0)
    .filter(invoice => matchesQuery(invoice.id, invoice.service, invoice.status));
  const due = invoices.reduce((sum, invoice) => sum + invoiceBalanceDue(invoice), 0);
  return `${heading('Payments', 'View the current status of your outstanding balances.')}
    ${pageSearchToolbar('Search invoices, services, or status...')}
    <section class="balance-card"><div><small>Outstanding balance</small><strong>${formatCurrency(due)}</strong><p>${invoices.length} balance(s) awaiting payment or settlement</p></div></section>
    <section class="panel">${panelHeader('Pending balances', `${invoices.length} balance${invoices.length === 1 ? '' : 's'}`)}
      <div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Service</th><th>Due date</th><th>Balance due (PHP)</th><th>Status</th></tr></thead><tbody>
      ${invoices.map(invoice => `<tr class="${state.selectedGlobalResult?.type === 'payment' && state.selectedGlobalResult.id === invoice.id ? 'global-search-target' : ''}" ${state.selectedGlobalResult?.type === 'payment' && state.selectedGlobalResult.id === invoice.id ? 'data-global-highlight="true"' : ''}><td><strong>${escapeHTML(invoice.id)}</strong></td><td>${escapeHTML(invoice.service || invoice.description || '')}</td><td>${formatDate(invoice.due || invoice.date)}</td><td><strong>${formatCurrency(invoiceBalanceDue(invoice))}</strong></td><td>${badge(invoice.status)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty-state">You have no pending balances.</td></tr>'}
      </tbody></table></div>
    </section><div class="help-note">For payments or billing questions, contact Posture Perfect Chiropractic at (415) 555-0100.</div>`;
}
function matchesQuery(...values) {
  if (!state.query.trim()) return true;
  const query = state.query.trim().toLocaleLowerCase();
  return values.some(value => String(value).toLocaleLowerCase().includes(query));
}
function matchesGlobalQuery(...values) {
  const query = state.globalQuery.trim().toLocaleLowerCase();
  return query.length > 0 && values.some(value => String(value ?? '').toLocaleLowerCase().includes(query));
}
function pageSearchToolbar(placeholder) {
  return `<div class="patient-page-search-toolbar">
    <label class="search-box patient-page-search"><span class="search-icon">${icon('search')}</span><input id="patientPageSearch" type="search" value="${escapeHTML(state.query)}" placeholder="${escapeHTML(placeholder)}" aria-label="${escapeHTML(placeholder)}" autocomplete="off" /></label>
    <button class="button button-secondary" type="button" data-action="clear-page-search" ${state.query ? '' : 'disabled'}>Clear</button>
  </div>`;
}
function patientGlobalSearchGroups() {
  const query = state.globalQuery.trim();
  if (!query) return [];
  return [
    { category: 'Documents', icon: 'file', items: records.filter(record => matchesGlobalQuery(record.title, record.category, record.provider)).map(record => ({ type: 'document', id: record.id, page: 'documents', title: record.title, detail: `${record.category} · ${formatDate(record.date)}` })) },
    { category: 'Appointments', icon: 'calendar', items: state.appointments.filter(appointment => matchesGlobalQuery(appointment.type, appointment.date, appointment.provider, appointment.status)).map(appointment => ({ type: 'appointment', id: appointment.id, page: 'appointments', title: appointment.type, detail: `${formatDate(appointment.date)} · ${appointment.provider} · ${appointment.status}` })) },
    { category: 'Payments', icon: 'credit', items: state.invoices.filter(invoice => invoiceBalanceDue(invoice) > 0 && matchesGlobalQuery(invoice.id, invoice.service, invoice.status, invoice.amount, invoiceBalanceDue(invoice))).map(invoice => ({ type: 'payment', id: invoice.id, page: 'payments', title: `${invoice.id} · ${invoice.service}`, detail: `${invoice.status} · ${formatCurrency(invoiceBalanceDue(invoice))} due` })) }
  ].map(group => ({ ...group, items: group.items.slice(0, 5) })).filter(group => group.items.length);
}
function renderPatientGlobalSearchDropdown() {
  const panel = document.getElementById('patientGlobalSearchPanel');
  if (!panel) return;
  const query = state.globalQuery.trim();
  const groups = patientGlobalSearchGroups();
  panel.hidden = !query;
  searchInput.setAttribute('aria-expanded', String(Boolean(query)));
  if (!query) {
    panel.innerHTML = '';
    return;
  }
  panel.innerHTML = groups.length
    ? groups.map(group => `<section class="global-search-group" role="group" aria-label="${group.category}"><h2 class="global-search-group-title">${group.category}</h2>${group.items.map(item => `<button class="global-search-option" type="button" role="option" data-action="select-global-search-result" data-result-type="${item.type}" data-page="${item.page}" data-id="${escapeHTML(item.id)}"><span>${icon(group.icon)}</span><span class="global-search-option-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.detail)}</small></span></button>`).join('')}</section>`).join('')
    : '<div class="global-search-empty">No matching records, appointments, or invoices were found.</div>';
}
function renderPage() {
  const renderers = { dashboard: renderDashboard, records: renderRecords, appointments: renderAppointments, documents: renderDocuments, payments: renderPayments };
  content.innerHTML = (renderers[state.page] || renderDashboard)();
  content.classList.toggle('dashboard-content', state.page === 'dashboard');
  searchInput.value = state.globalQuery;
  renderPatientGlobalSearchDropdown();
  renderPatientNotifications();
  if (state.page === 'dashboard') startDashboardCarousel();
  else stopDashboardCarousel();
  document.getElementById('breadcrumbCurrent').textContent = pageLabels[state.page];
  document.querySelectorAll('.main-nav [data-page]').forEach(item => item.classList.toggle('is-active', item.dataset.page === state.page));
  const outstanding = state.invoices.filter(invoice => invoiceBalanceDue(invoice) > 0).length;
  document.getElementById('balanceCount').textContent = outstanding ? String(outstanding) : '';
}
