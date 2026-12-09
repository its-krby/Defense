async function initializePatientPortal() {
  content.innerHTML = '<div class="empty-state">Loading your clinic data…</div>';
  try {
    if (window.ClinicAuthReady && !await window.ClinicAuthReady) {
      throw new Error('Your patient session is not ready. Sign in again and retry.');
    }
    const session = window.ClinicAuth && window.ClinicAuth.getSession();
    if (!session) {
      throw new Error('Sign in to the patient portal before loading your clinic data.');
    }
    state.patientId = session.patientId;
    state.patientName = session.displayName;
    state.notificationReadStorageKey = `posture-perfect-patient-notification-reads:${session.patientId}`;
    state.notificationReadIds = readPatientNotificationReadIds();
    if (!window.ClinicData || typeof window.ClinicData.loadPatientPortal !== 'function') {
      throw new Error('The clinic data service did not load. Refresh the page and try again.');
    }
    await refreshPatientPortalData();
    window.ClinicData.subscribeToChanges(async ({ resource }) => {
      try {
        await refreshPatientPortalData();
        renderPage();
        if (resource === 'payments') showToast('Your clinic updated your payment balance.');
        updateAppointmentAvailability(modalRoot.querySelector('#appointmentRequestForm'));
      } catch (error) {
        console.error(`Could not refresh patient data after ${resource} changed.`, error);
        showToast('Clinic updates could not be refreshed. Please reload the portal.');
      }
    });
    window.addEventListener('storage', event => {
      if (event.key !== state.notificationReadStorageKey) return;
      state.notificationReadIds = readPatientNotificationReadIds();
      renderPage();
    });
    if (!state.pollTimer) {
      state.pollTimer = window.setInterval(async () => {
        if (document.hidden || state.refreshInProgress) return;
        try {
          await refreshPatientPortalData();
          renderPage();
        } catch (error) {
          console.error('Could not poll for patient clinic updates.', error);
          if (Date.now() - state.lastPollErrorAt > 60000) {
            showToast('Clinic updates could not be refreshed. Please reload the portal.');
            state.lastPollErrorAt = Date.now();
          }
        }
      }, 15000);
    }
    renderPage();
  } catch (error) {
    console.error('Could not initialize the patient portal.', error);
    content.innerHTML = `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">Clinic data unavailable</h2><p class="panel-description">${escapeHTML(error.message)}</p></div><button class="button button-primary" type="button" data-action="retry-data-load">Retry</button></div></section>`;
  }
}

async function refreshPatientPortalData() {
  if (state.refreshInProgress) {
    state.refreshRequested = true;
    return;
  }
  state.refreshInProgress = true;
  try {
    if (!state.patientId) throw new Error('Your patient account is not linked to a clinic record.');
    do {
      state.refreshRequested = false;
      const data = await window.ClinicData.loadPatientPortal();
      state.patient = data.patient;
      records = data.documents;
      state.appointments = data.appointments.map(normalizeAppointment);
      state.bookingSlots = data.bookingSlots;
      state.invoices = data.payments;
      state.downloadRequests = data.downloadRequests;
      state.notificationReadIds = readPatientNotificationReadIds();
    } while (state.refreshRequested);
  } finally {
    state.refreshInProgress = false;
  }
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-action="retry-data-load"]')) initializePatientPortal();
});

initializePatientPortal();
