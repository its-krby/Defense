document.addEventListener('click', async event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const actionTarget = target.closest('[data-action]');
  const notificationTrigger = target.closest('[data-action="toggle-patient-notifications"]');
  if (notificationTrigger) {
    const panel = document.getElementById('patientNotifications');
    const opening = panel.hidden;
    panel.hidden = !opening;
    notificationTrigger.setAttribute('aria-expanded', String(opening));
    document.querySelector('.account-menu-panel').hidden = true;
    document.querySelector('.account-menu-trigger').setAttribute('aria-expanded', 'false');
    document.getElementById('patientGlobalSearchPanel').hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
    return;
  }
  if (!target.closest('[data-notifications-menu]')) {
    document.getElementById('patientNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
  }
  if (actionTarget?.dataset.action === 'mark-all-patient-notifications-read') {
    savePatientNotificationReadIds(patientNotifications().map(item => item.id));
    renderPage();
    return;
  }
  if (actionTarget?.dataset.action === 'open-patient-notification') {
    const notification = patientNotifications().find(item => item.id === actionTarget.dataset.notificationId);
    if (!notification) {
      showToast('That notification is no longer available.');
      return;
    }
    savePatientNotificationReadIds([...state.notificationReadIds, notification.id]);
    state.page = notification.page;
    state.query = notification.type === 'document' && !records.some(record => record.id === notification.targetId)
      ? notification.detail
      : '';
    state.selectedGlobalResult = { type: notification.type, id: notification.targetId };
    state.globalQuery = '';
    searchInput.value = '';
    document.getElementById('patientNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
    renderPage();
    if (notification.type === 'payment' && state.invoices.some(invoice => invoice.id === notification.targetId && invoiceBalanceDue(invoice) === 0)) {
      openModal(notification.title, 'Payment update from your clinic.', `<p class="clinic-about-intro">${escapeHTML(notification.detail)}</p>`);
    } else {
      requestAnimationFrame(() => content.querySelector('[data-global-highlight="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    }
    return;
  }
  if (actionTarget?.dataset.action === 'select-global-search-result') {
    state.page = actionTarget.dataset.page;
    state.query = '';
    state.selectedGlobalResult = {
      type: actionTarget.dataset.resultType,
      id: actionTarget.dataset.id
    };
    state.globalQuery = '';
    searchInput.value = '';
    renderPage();
    requestAnimationFrame(() => document.querySelector('[data-global-highlight="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    return;
  }
  const pageTarget = target.closest('[data-page]');
  if (pageTarget) {
    event.preventDefault();
    state.page = pageTarget.dataset.page;
    state.query = '';
    state.selectedGlobalResult = null;
    renderPage();
    return;
  }
  if (!actionTarget) return;
  const action = actionTarget.dataset.action;
  if (action === 'clear-page-search') {
    state.query = '';
    renderPage();
    document.getElementById('patientPageSearch')?.focus();
    return;
  }
  if (action === 'about-clinic') {
    try {
      openClinicInformation();
    } catch (error) {
      console.error('Could not open clinic information.', error);
      showToast(error.message || 'Clinic information could not be opened.');
    }
    return;
  }
  if (action === 'carousel-previous') {
    showDashboardCarouselSlide(state.carouselIndex - 1);
    return;
  }
  if (action === 'carousel-next') {
    showDashboardCarouselSlide(state.carouselIndex + 1);
    return;
  }
  if (action === 'carousel-slide') {
    showDashboardCarouselSlide(Number(actionTarget.dataset.index));
    return;
  }
  if (action === 'request-appointment') openAppointmentRequest();
  if (action === 'cancel-appointment') {
    const appointment = state.appointments.find(item => item.id === actionTarget.dataset.id);
    openCancellationModal(appointment);
  }
  if (action === 'close-modal') closeModal();
  if (action === 'close-backdrop' && target === actionTarget) closeModal();
  if (action === 'request-download') await requestDocumentDownload(actionTarget.dataset.title);
  if (action === 'download-document') downloadDocument(actionTarget.dataset.title);
  if (action === 'help') showToast('Posture Perfect Chiropractic: call (415) 555-0100 for assistance.');
});
document.addEventListener('submit', async event => {
  if (event.target.id === 'cancelAppointmentForm') {
    event.preventDefault();
    const form = event.target;
    const appointment = state.appointments.find(item => item.id === form.dataset.id);
    if (!appointment || !canCancelAppointment(appointment)) {
      showToast('This appointment can no longer be cancelled online.');
      closeModal();
      return;
    }
    try {
      const reason = String(new FormData(form).get('reason') || '').trim();
      const cancelled = await window.ClinicData.cancelPatientAppointment(
        appointment.id,
        state.patientId,
        reason
      );
      Object.assign(appointment, normalizeAppointment(cancelled));
      state.bookingSlots = state.bookingSlots.filter(slot =>
        slot.date !== appointment.date || slot.time !== appointment.time
      );
    } catch (error) {
      console.error('Could not cancel the patient appointment.', error);
      showToast(error.message || 'Your appointment could not be cancelled. Please try again.');
      return;
    }
    closeModal();
    renderPage();
    showToast('Your appointment was cancelled.');
    return;
  }
  if (event.target.id !== 'appointmentRequestForm') return;
  event.preventDefault();
  if (updateAppointmentAvailability(event.target)) {
    showToast(event.target.querySelector('.availability-indicator').textContent);
    return;
  }
  const formData = new FormData(event.target);
  let requested;
  try {
    requested = await window.ClinicData.createPatientBooking({
      date: String(formData.get('date')),
      time: String(formData.get('time')),
      type: String(formData.get('type')),
      notes: String(formData.get('notes') || '').trim()
    });
  } catch (error) {
    console.error('Could not create the patient appointment request.', error);
    showToast(error.message || 'Your appointment request could not be sent. Please try again.');
    return;
  }
  state.appointments.push(normalizeAppointment(requested));
  state.bookingSlots.push({ date: requested.date, time: requested.time, status: requested.status });
  closeModal();
  state.page = 'appointments';
  renderPage();
  showToast('Appointment request sent. The clinic will confirm your visit.');
});
document.addEventListener('input', event => {
  if (event.target.closest('#appointmentRequestForm') && (event.target.name === 'date' || event.target.name === 'time')) {
    updateAppointmentAvailability(event.target.form);
  }
});
document.addEventListener('change', event => {
  if (event.target.closest('#appointmentRequestForm') && (event.target.name === 'date' || event.target.name === 'time')) {
    updateAppointmentAvailability(event.target.form);
  }
});
let searchRenderTimer;
searchInput.addEventListener('input', () => {
  state.globalQuery = searchInput.value.trim();
  window.clearTimeout(searchRenderTimer);
  searchRenderTimer = window.setTimeout(renderPatientGlobalSearchDropdown, 100);
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === 'Escape') {
    const panel = document.getElementById('patientGlobalSearchPanel');
    panel.hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
    document.getElementById('patientNotifications').hidden = true;
    document.querySelector('.notification-trigger').setAttribute('aria-expanded', 'false');
  }
  if (event.key === 'Escape' && modalRoot.innerHTML) closeModal();
});
document.addEventListener('click', event => {
  if (event.target.closest('.global-search-menu')) return;
  const panel = document.getElementById('patientGlobalSearchPanel');
  panel.hidden = true;
  searchInput.setAttribute('aria-expanded', 'false');
});
document.addEventListener('input', event => {
  if (!(event.target instanceof HTMLInputElement) || event.target.id !== 'patientPageSearch') return;
  const { selectionStart, selectionEnd } = event.target;
  state.query = event.target.value;
  state.selectedGlobalResult = null;
  renderPage();
  const replacement = document.getElementById('patientPageSearch');
  if (replacement) {
    replacement.focus();
    replacement.setSelectionRange(selectionStart, selectionEnd);
  }
});
