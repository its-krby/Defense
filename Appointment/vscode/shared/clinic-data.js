(() => {
  const asyncOperations = [
    'loadStaff',
    'loadPatientPortal',
    'saveStaffCollection',
    'createPatient',
    'updatePatient',
    'listAppointments',
    'listMedicalRecords',
    'createMedicalRecord',
    'createAppointment',
    'updateAppointment',
    'createPatientBooking',
    'cancelPatientAppointment',
    'listPatientPayments',
    'listPatientPaymentUpdates',
    'addPayment',
    'recordPayment',
    'createDownloadRequest',
    'updateDownloadRequest',
    'listProfiles',
    'updateProfile'
  ];
  const activityByOperation = {
    saveStaffCollection: 'Updated clinic documents',
    createPatient: 'Added a patient record',
    updatePatient: 'Updated a patient record',
    createMedicalRecord: 'Added a medical record',
    createAppointment: 'Created an appointment',
    updateAppointment: 'Updated an appointment',
    createPatientBooking: 'Requested an appointment',
    cancelPatientAppointment: 'Cancelled an appointment',
    addPayment: 'Created an invoice',
    recordPayment: 'Recorded a payment',
    createDownloadRequest: 'Requested a document download',
    updateDownloadRequest: 'Reviewed a document download request',
    updateProfile: 'Updated an account profile'
  };

  function activityDetails(name, args) {
    if (name === 'createPatient') return args[0]?.name || 'New patient';
    if (name === 'updatePatient') return args[0] || 'Patient record';
    if (name === 'createMedicalRecord') return `Patient ${args[0]?.patientId || 'unknown'}`;
    if (name === 'createAppointment' || name === 'createPatientBooking') {
      return args[0]?.patientId ? `Patient ${args[0].patientId} · ${args[0].reason || args[0].type || 'Appointment'}` : 'Appointment request';
    }
    if (name === 'updateAppointment' || name === 'cancelPatientAppointment') return args[0] || 'Appointment';
    if (name === 'addPayment') return args[0]?.id || args[0]?.service || 'Invoice';
    if (name === 'recordPayment') return args[0] || 'Invoice';
    if (name === 'updateProfile') return args[0] || 'Account profile';
    if (name === 'updateDownloadRequest') return args[0]?.documentTitle || args[0]?.id || 'Document request';
    if (name === 'createDownloadRequest') return args[0]?.documentTitle || 'Document request';
    if (name === 'saveStaffCollection') return `${args[0] || 'Clinic data'} · ${Array.isArray(args[1]) ? args[1].length : 0} records`;
    return 'Clinic data change';
  }

  function getAdapterOperation(name) {
    // Resolve lazily so the interface can load before the selected adapter script.
    const adapter = window.ClinicDataAdapter;
    if (!adapter || typeof adapter[name] !== 'function') {
      throw new Error(`The clinic data adapter does not provide ${name}().`);
    }
    return adapter[name].bind(adapter);
  }

  const api = Object.fromEntries(asyncOperations.map(name => [
    name,
    (...args) => Promise.resolve().then(() => getAdapterOperation(name)(...args)).then(result => {
      if (!activityByOperation[name]) return result;
      return Promise.resolve(window.ClinicAuth.logActivity(
        activityByOperation[name],
        String(activityDetails(name, args))
      )).then(() => result).catch(error => {
        console.error(`The ${name} data was saved, but its activity log failed.`, error);
        throw new Error('The change was saved, but its activity log could not be saved. Do not retry until you confirm the data change.');
      });
    })
  ]));

  api.subscribeToChanges = listener => getAdapterOperation('subscribeToChanges')(listener);
  window.ClinicData = Object.freeze(api);
})();
