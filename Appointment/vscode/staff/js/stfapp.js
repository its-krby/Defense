async function refreshProfiles() {
  state.profiles = await window.ClinicData.listProfiles();
}

async function initializeStaffPortal() {
  content.innerHTML = '<div class="empty-state">Loading clinic data…</div>';
  try {
    if (window.ClinicAuthReady && !await window.ClinicAuthReady) {
      throw new Error('The staff session is not ready. Sign in again and retry.');
    }
    if (!window.ClinicAuth || !window.ClinicAuth.getSession()) {
      throw new Error('Sign in to the staff portal before loading clinic data.');
    }
    if (!window.ClinicData || typeof window.ClinicData.loadStaff !== 'function') {
      throw new Error('The clinic data module did not load. Refresh the page and try again.');
    }
    const data = await window.ClinicData.loadStaff();
    state.patients = data.patients;
    state.medicalRecords = data.medicalRecords;
    state.appointments = mergeAppointments(data.appointments);
    state.documents = data.documents;
    state.payments = data.payments;
    state.downloadRequests = data.downloadRequests;
    state.profiles = data.profiles || [];
    renderPage();
  } catch (error) {
    console.error('Could not initialize the staff portal.', error);
    content.innerHTML = `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">Clinic data unavailable</h2><p class="panel-description">${escapeHTML(error.message)}</p></div><button class="button button-primary" type="button" data-action="retry-data-load">Retry</button></div></section>`;
  }
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-action="retry-data-load"]')) initializeStaffPortal();
});

initializeStaffPortal();
