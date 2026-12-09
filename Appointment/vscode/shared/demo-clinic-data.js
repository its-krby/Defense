(() => {
  const downloadRequestsKey = 'posture-perfect-download-requests';
  const staffCollectionStorageKeys = {
    documents: 'carewell-documents'
  };
  const today = new Date();
  const dateOffset = offset => {
    const date = new Date(today);
    date.setDate(date.getDate() + offset);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const initialCollections = {
    documents: [
      { id: 'DOC-3108', title: 'Annual wellness summary', category: 'Visit summary', patientId: 'PT-1048', date: dateOffset(-1), size: '248 KB', kind: 'PDF', provider: 'Dr. Aria Morgan', content: 'Posture Perfect Chiropractic - Annual wellness summary\nPatient: Olivia Bennett\nProvider: Dr. Aria Morgan\nFollow-up: Continue routine wellness care.' },
      { id: 'DOC-3107', title: 'Blood work results', category: 'Lab result', patientId: 'PT-1047', date: dateOffset(-2), size: '182 KB', kind: 'PDF' },
      { id: 'DOC-3106', title: 'Prescription - Cetirizine', category: 'Prescription', patientId: 'PT-1046', date: dateOffset(-3), size: '96 KB', kind: 'PDF' },
      { id: 'DOC-3105', title: 'Consultation notes', category: 'Clinical note', patientId: 'PT-1045', date: dateOffset(-4), size: '34 KB', kind: 'DOC' },
      { id: 'DOC-3104', title: 'Insurance information', category: 'Insurance', patientId: 'PT-1044', date: dateOffset(-6), size: '420 KB', kind: 'PDF' },
      { id: 'DOC-PT1048-2', title: 'Blood work results', category: 'Lab result', patientId: 'PT-1048', date: dateOffset(-24), size: '182 KB', kind: 'PDF', provider: 'Dr. James Lee', content: 'Posture Perfect Chiropractic - Blood work results\nPatient: Olivia Bennett\nStatus: Reviewed by your care team.' },
      { id: 'DOC-PT1048-3', title: 'Prescription - Cetirizine', category: 'Prescription', patientId: 'PT-1048', date: dateOffset(-37), size: '96 KB', kind: 'PDF', provider: 'Dr. Aria Morgan', content: 'Posture Perfect Chiropractic - Prescription record\nPatient: Olivia Bennett\nMedication: Cetirizine\nPlease follow the instructions from your care provider.' },
      { id: 'DOC-PT1048-4', title: 'Consultation notes', category: 'Clinical note', patientId: 'PT-1048', date: dateOffset(-58), size: '34 KB', kind: 'DOC', provider: 'Dr. James Lee', content: 'Posture Perfect Chiropractic - Consultation notes\nPatient: Olivia Bennett\nThis is a demo patient portal document.' }
    ],
    payments: [
      { id: 'INV-4381', patientId: 'PT-1048', amount: 180, issued: dateOffset(-2), due: dateOffset(12), status: 'Paid', service: 'Annual wellness visit' },
      { id: 'INV-4390', patientId: 'PT-1048', amount: 95, issued: dateOffset(-4), due: dateOffset(10), status: 'Awaiting', service: 'Follow-up consultation' },
      { id: 'INV-4391', patientId: 'PT-1048', amount: 125, issued: dateOffset(-7), due: dateOffset(7), status: 'Awaiting', service: 'Chiropractic consultation' },
      { id: 'INV-4380', patientId: 'PT-1047', amount: 95, issued: dateOffset(-4), due: dateOffset(10), status: 'Awaiting', service: 'Follow-up consultation' },
      { id: 'INV-4379', patientId: 'PT-1046', amount: 125, issued: dateOffset(-7), due: dateOffset(7), status: 'Awaiting', service: 'Allergy consultation' },
      { id: 'INV-4378', patientId: 'PT-1045', amount: 240, issued: dateOffset(-9), due: dateOffset(-1), status: 'Overdue', service: 'Consultation & lab work' },
      { id: 'INV-4377', patientId: 'PT-1044', amount: 80, issued: dateOffset(-12), due: dateOffset(2), status: 'Paid', service: 'Routine checkup' }
    ],
    profiles: []
  };

  function readCollection(key, defaults, storageKey = `carewell-${key}`) {
    let saved;
    try {
      saved = localStorage.getItem(storageKey);
      if (saved === null) {
        localStorage.setItem(storageKey, JSON.stringify(defaults));
        return defaults.map(item => ({ ...item }));
      }
      const value = JSON.parse(saved);
      if (!Array.isArray(value)) throw new TypeError(`Saved ${key} data must be an array.`);
      return value;
    } catch (error) {
      console.error(`Could not load clinic ${key} data.`, error);
      throw new Error(`Clinic ${key} data could not be loaded from this browser.`);
    }
  }

  function normalizePayment(payment) {
    const amount = Number(payment.amount);
    const paidAmount = Number(payment.paidAmount ?? (payment.status === 'Paid' ? amount : 0));
    const balance = Math.max(0, amount - paidAmount);
    const status = balance === 0
      ? 'Paid'
      : paidAmount > 0
        ? 'Partially paid'
        : payment.due < dateOffset(0) ? 'Overdue' : 'Awaiting';
    return { ...payment, paidAmount, status };
  }

  function writeCollection(key, value, storageKey = `carewell-${key}`) {
    if (!Array.isArray(value)) throw new TypeError(`Clinic ${key} data must be an array.`);
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch (error) {
      console.error(`Could not save clinic ${key} data.`, error);
      throw new Error(`Clinic ${key} data could not be saved in this browser.`);
    }
  }

  function migratePatientPortalDocuments() {
    const migrationKey = 'carewell-patient-documents-migrated-v1';
    if (localStorage.getItem(migrationKey)) return;
    const documents = readCollection('documents', initialCollections.documents);
    const portalDefaults = initialCollections.documents.filter(record => record.patientId === 'PT-1048');
    const missing = portalDefaults.filter(record => !documents.some(item => item.id === record.id));
    if (missing.length) writeCollection('documents', [...documents, ...missing]);
    localStorage.setItem(migrationKey, 'true');
  }

  function requireStaff(permission = '') {
    const session = window.ClinicAuth && window.ClinicAuth.getSession();
    if (!session || !['staff', 'admin'].includes(session.role)) {
      throw new Error('Only signed-in clinic staff or administrators can update clinic data.');
    }
    if (session.role === 'staff' && permission) {
      let settings;
      try {
        settings = JSON.parse(localStorage.getItem('posture-perfect-admin-settings') || '{}');
      } catch (error) {
        console.error('Could not read clinic access settings.', error);
        throw new Error('Clinic access settings could not be loaded from this browser.');
      }
      if (settings.permissions?.staff?.[permission] === false) {
        throw new Error(`Staff access to ${permission} is disabled by the administrator.`);
      }
    }
  }

  function requirePatient() {
    const session = window.ClinicAuth && window.ClinicAuth.getSession();
    if (!session || session.role !== 'patient' || !session.patientId) {
      throw new Error('Only the signed-in patient can access this patient portal data.');
    }
    return session.patientId;
  }

  function migrateLegacyPatientPayments(patientId, payments) {
    const migrationKey = `carewell-patient-payments-migrated-${patientId}`;
    if (localStorage.getItem(migrationKey)) return payments;

    const saved = localStorage.getItem('carewell-patient-invoices');
    if (saved === null) {
      localStorage.setItem(migrationKey, 'true');
      return payments;
    }

    const legacyInvoices = JSON.parse(saved);
    if (!Array.isArray(legacyInvoices)) {
      throw new TypeError('Saved patient invoices must be an array.');
    }
    const migrated = [...payments];
    legacyInvoices.forEach(legacyInvoice => {
      if (migrated.some(item =>
        item.patientId === patientId &&
        (item.legacySourceId === legacyInvoice.id || item.id === legacyInvoice.id)
      )) return;

      const idTaken = migrated.some(item => item.id === legacyInvoice.id);
      const invoiceId = idTaken ? `${legacyInvoice.id}-${patientId}` : legacyInvoice.id;
      const status = legacyInvoice.status || 'Awaiting';
      migrated.push({
        ...legacyInvoice,
        id: invoiceId,
        legacySourceId: legacyInvoice.id,
        patientId,
        service: legacyInvoice.service || legacyInvoice.description || 'Clinic service',
        issued: legacyInvoice.issued || legacyInvoice.date || dateOffset(0),
        due: legacyInvoice.due || legacyInvoice.date || dateOffset(14),
        amount: Number(legacyInvoice.amount),
        paidAmount: status === 'Paid' ? Number(legacyInvoice.amount) : Number(legacyInvoice.paidAmount || 0),
        status,
        updates: legacyInvoice.updates || []
      });
    });
    writeCollection('payments', migrated);
    localStorage.setItem(migrationKey, 'true');
    return migrated;
  }

  function ensurePatientDemoBalances(patientId, payments) {
    const defaults = initialCollections.payments.filter(payment => payment.patientId === patientId);
    const missing = defaults.filter(payment => !payments.some(item => item.id === payment.id));
    if (!missing.length) return payments;
    const seeded = [...payments, ...missing];
    writeCollection('payments', seeded);
    return seeded;
  }

  async function loadStaff() {
    requireStaff();
    await migrateLegacyAppointments();
    migratePatientPortalDocuments();
    const [patients, appointments, medicalRecords] = await Promise.all([
      listPatients(),
      listAppointments(),
      listMedicalRecords()
    ]);
    let payments = readCollection('payments', initialCollections.payments);
    patients.forEach(patient => {
      payments = ensurePatientDemoBalances(patient.id, payments);
      payments = migrateLegacyPatientPayments(patient.id, payments);
    });
    return {
      patients,
      appointments,
      medicalRecords,
      documents: readCollection('documents', initialCollections.documents),
      payments: payments.map(normalizePayment),
      downloadRequests: readCollection('download requests', [], downloadRequestsKey),
      profiles: readCollection('profiles', initialCollections.profiles)
    };
  }

  async function loadPatientPortal() {
    const patientId = requirePatient();
    await migrateLegacyAppointments();
    migratePatientPortalDocuments();
    const [patientAppointments, bookingSlots, patient] = await Promise.all([
      listPatientAppointments(patientId),
      listAppointmentSlots(),
      requestApi(`/api/patient/profile?patientId=${encodeURIComponent(patientId)}`)
    ]);
    const payments = await listPatientPayments();
    const downloadRequests = readCollection('download requests', [], downloadRequestsKey)
      .filter(request => request.patientId === patientId);
    const documents = readCollection('documents', initialCollections.documents)
      .filter(record => record.patientId === patientId);
    return {
      appointments: patientAppointments,
      bookingSlots,
      payments,
      downloadRequests,
      documents,
      patient
    };
  }

  async function loadStaffLocalCollections(patients) {
    requireStaff();
    migratePatientPortalDocuments();
    let payments = readCollection('payments', initialCollections.payments);
    patients.forEach(patient => {
      payments = ensurePatientDemoBalances(patient.id, payments);
      payments = migrateLegacyPatientPayments(patient.id, payments);
    });
    return {
      documents: readCollection('documents', initialCollections.documents),
      payments: payments.map(normalizePayment),
      downloadRequests: readCollection('download requests', [], downloadRequestsKey),
      profiles: readCollection('profiles', initialCollections.profiles)
    };
  }

  async function loadPatientLocalCollections(patientId) {
    const linkedPatientId = requirePatient();
    if (linkedPatientId !== patientId) throw new Error('A patient can only access their own clinic data.');
    migratePatientPortalDocuments();
    return {
      payments: await listPatientPaymentsFor(patientId),
      downloadRequests: readCollection('download requests', [], downloadRequestsKey)
        .filter(request => request.patientId === patientId),
      documents: readCollection('documents', initialCollections.documents)
        .filter(record => record.patientId === patientId)
    };
  }

  async function saveStaffCollection(key, value) {
    requireStaff(key === 'documents' ? 'documents' : '');
    const storageKey = staffCollectionStorageKeys[key];
    if (!storageKey) throw new TypeError(`Staff cannot save the clinic ${key} collection.`);
    writeCollection(key, value, storageKey);
  }

  async function requestApi(path, options = {}) {
    const response = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options
    });
    const responseText = await response.text();
    let result;
    try {
      result = responseText ? JSON.parse(responseText) : null;
    } catch (error) {
      console.error(`The clinic API returned invalid JSON for ${path}.`, error);
      throw new Error('The clinic server returned an invalid response.');
    }
    if (!response.ok) {
      throw new Error(result && result.error ? result.error : `Clinic server request failed (${response.status}).`);
    }
    return result;
  }

  async function migrateLegacyAppointments() {
    const migrationKey = 'carewell-appointments-migrated-to-api-v1';
    if (localStorage.getItem(migrationKey)) return;

    const sources = ['carewell-appointments', 'carewell-patient-appointments'];
    const legacyById = new Map();
    sources.forEach(storageKey => {
      const saved = localStorage.getItem(storageKey);
      if (saved === null) return;
      const appointments = JSON.parse(saved);
      if (!Array.isArray(appointments)) {
        throw new TypeError(`Saved ${storageKey} data must be an array.`);
      }
      appointments.forEach(appointment => {
        if (!appointment || typeof appointment !== 'object' || Array.isArray(appointment)) {
          throw new TypeError(`Saved ${storageKey} data contains an invalid appointment.`);
        }
        const normalized = appointment.id === 'AP-2082' && !appointment.patientId
          ? { ...appointment, id: 'AP-2087', patientId: 'PT-1048' }
          : appointment;
        if (typeof normalized.id !== 'string' || !normalized.id) {
          throw new TypeError(`Saved ${storageKey} data contains an appointment without an ID.`);
        }
        legacyById.set(normalized.id, normalized);
      });
    });

    if (legacyById.size) {
      await requestApi('/api/appointments/import', {
        method: 'POST',
        body: JSON.stringify({ appointments: [...legacyById.values()] })
      });
    }
    localStorage.setItem(migrationKey, 'true');
    sources.forEach(storageKey => localStorage.removeItem(storageKey));
  }

  async function listPatients() {
    requireStaff();
    return requestApi('/api/patients');
  }

  async function updatePatient(id, updates, permission = 'patients') {
    requireStaff(permission);
    if (permission !== 'records' && ['condition', 'allergies', 'medications', 'medicalHistory'].some(field => Object.prototype.hasOwnProperty.call(updates, field))) {
      requireStaff('records');
    }
    return requestApi(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }

  async function createPatient(patient) {
    requireStaff('patients');
    if (['condition', 'allergies', 'medications', 'medicalHistory'].some(field => patient[field])) requireStaff('records');
    return requestApi('/api/patients', {
      method: 'POST',
      body: JSON.stringify(patient)
    });
  }

  async function listAppointments() {
    requireStaff();
    return requestApi('/api/appointments');
  }

  async function listMedicalRecords() {
    requireStaff();
    return requestApi('/api/medical-records');
  }

  async function createMedicalRecord(record) {
    requireStaff('records');
    return requestApi('/api/medical-records', {
      method: 'POST',
      body: JSON.stringify(record)
    });
  }

  async function listPatientAppointments(patientId) {
    return requestApi(`/api/patient/appointments?patientId=${encodeURIComponent(patientId)}`);
  }

  async function listAppointmentSlots() {
    return requestApi('/api/appointments/availability');
  }

  async function createAppointment(appointment) {
    requireStaff('appointments');
    return requestApi('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(appointment)
    });
  }

  async function updateAppointment(id, updates) {
    requireStaff('appointments');
    return requestApi(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }

  async function createPatientBooking(appointment) {
    const patientId = requirePatient();
    return requestApi('/api/patient/appointments', {
      method: 'POST',
      body: JSON.stringify({ ...appointment, patientId })
    });
  }

  async function cancelPatientAppointment(id, patientId, reason) {
    const sessionPatientId = requirePatient();
    if (sessionPatientId !== patientId) {
      throw new Error('A patient can only cancel their own appointment.');
    }
    return requestApi(`/api/patient/appointments/${encodeURIComponent(id)}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ patientId, reason })
    });
  }

  async function listPatientPaymentsFor(patientId) {
    const payments = ensurePatientDemoBalances(
      patientId,
      migrateLegacyPatientPayments(patientId, readCollection('payments', initialCollections.payments))
    );
    return payments
      .filter(payment => payment.patientId === patientId)
      .map(normalizePayment);
  }

  async function listPatientPayments() {
    return listPatientPaymentsFor(requirePatient());
  }

  async function listPatientPaymentUpdates() {
    return (await listPatientPayments())
      .flatMap(payment => (payment.updates || []).map(update => ({
        ...update,
        invoiceId: payment.id,
        service: payment.service
      })))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function addPayment(invoice, message) {
    requireStaff('payments');
    const payments = readCollection('payments', initialCollections.payments);
    if (!invoice.patientId || !invoice.service || !Number.isFinite(invoice.amount) || invoice.amount <= 0) {
      throw new TypeError('An invoice needs a patient, service, and amount greater than zero.');
    }
    if (payments.some(item => item.id === invoice.id)) {
      throw new Error('An invoice with this ID already exists.');
    }
    const notification = {
      id: `PAY-${Date.now()}`,
      status: invoice.status,
      message: message || `A new balance of ${new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(invoice.amount)} was added for ${invoice.service}.`,
      createdAt: new Date().toISOString()
    };
    const savedInvoice = { ...invoice, paidAmount: 0, updates: [notification] };
    writeCollection('payments', [...payments, savedInvoice]);
    return savedInvoice;
  }

  async function recordPayment(invoiceId, amount, message) {
    requireStaff('payments');
    const payments = readCollection('payments', initialCollections.payments);
    const invoice = payments.find(item => item.id === invoiceId);
    if (!invoice) throw new Error('The invoice could not be found.');

    const amountCents = Math.round(Number(amount) * 100);
    const totalCents = Math.round(Number(invoice.amount) * 100);
    const paidCents = Math.round(Number(invoice.paidAmount ?? (invoice.status === 'Paid' ? invoice.amount : 0)) * 100);
    const remainingCents = totalCents - paidCents;
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      throw new TypeError('Enter a payment amount greater than zero.');
    }
    if (amountCents > remainingCents) {
      throw new RangeError('The payment amount cannot exceed the remaining balance.');
    }

    invoice.paidAmount = (paidCents + amountCents) / 100;
    const balanceCents = totalCents - paidCents - amountCents;
    invoice.status = balanceCents === 0
      ? 'Paid'
      : invoice.paidAmount > 0
        ? 'Partially paid'
        : invoice.due < dateOffset(0) ? 'Overdue' : 'Awaiting';
    const balance = balanceCents / 100;
    const formatCurrency = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value);
    const notification = {
      id: `PAY-${Date.now()}`,
      status: invoice.status,
      message: message || `${formatCurrency(amountCents / 100)} was recorded for ${invoice.id}. Remaining balance: ${formatCurrency(balance)}.`,
      createdAt: new Date().toISOString()
    };
    invoice.updates = [...(invoice.updates || []), notification];
    writeCollection('payments', payments);
    return invoice;
  }

  async function updateDownloadRequest(request) {
    requireStaff();
    const requests = readCollection('download requests', [], downloadRequestsKey);
    const index = requests.findIndex(item => item.id === request.id);
    if (index < 0) throw new Error('The patient download request could not be found.');
    requests[index] = request;
    writeCollection('download requests', requests, downloadRequestsKey);
  }

  async function createDownloadRequest(request) {
    const patientId = requirePatient();
    if (!request.id || !request.documentTitle || request.status !== 'Pending') {
      throw new TypeError('A download request needs an ID, document, and pending status.');
    }
    const requests = readCollection('download requests', [], downloadRequestsKey);
    if (requests.some(item =>
      item.patientId === patientId &&
      item.documentTitle === request.documentTitle &&
      item.status === 'Pending'
    )) {
      throw new Error('A request for this document is already waiting for staff approval.');
    }
    const patientName = window.ClinicAuth.getSession().displayName || 'Patient';
    const scopedRequest = { ...request, patientId, patientName };
    writeCollection('download requests', [...requests, scopedRequest], downloadRequestsKey);
    return scopedRequest;
  }

  function subscribeToChanges(listener) {
    if (typeof listener !== 'function') throw new TypeError('A data change listener must be a function.');
    const resourceByKey = {
      'carewell-payments': 'payments',
      'carewell-documents': 'documents',
      [downloadRequestsKey]: 'downloadRequests'
    };
    const handleStorage = event => {
      const resource = resourceByKey[event.key];
      if (resource) listener({ resource });
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }

  async function listProfiles() {
    requireStaff();
    return readCollection('profiles', initialCollections.profiles);
  }

  async function updateProfile(id, updates) {
    requireStaff();
    const profiles = await listProfiles();
    const profile = profiles.find(item => item.id === id);
    if (!profile) throw new Error('The account profile could not be found.');
    Object.assign(profile, updates);
    writeCollection('profiles', profiles);
  }

  // Demo adapter for browser storage; portal code depends only on the ClinicData facade.
  window.ClinicDataAdapter = {
    loadStaff,
    loadPatientPortal,
    loadStaffLocalCollections,
    loadPatientLocalCollections,
    saveStaffCollection,
    createPatient,
    updatePatient,
    listAppointments,
    listMedicalRecords,
    createMedicalRecord,
    createAppointment,
    updateAppointment,
    createPatientBooking,
    cancelPatientAppointment,
    listPatientPayments,
    listPatientPaymentUpdates,
    addPayment,
    recordPayment,
    createDownloadRequest,
    updateDownloadRequest,
    listProfiles,
    updateProfile,
    subscribeToChanges
  };
  if (!window.ClinicAuthReady) window.ClinicAuthReady = Promise.resolve(true);
})();