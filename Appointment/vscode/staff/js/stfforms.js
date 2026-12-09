function readDocumentFile(file) {
  if (!file || !file.size) return Promise.resolve(null);
  if (file.size > 2 * 1024 * 1024) return Promise.reject(new Error('Choose a file that is 2 MB or smaller for browser storage.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('The selected file could not be read.'));
    reader.onerror = () => reject(new Error('The selected file could not be read.'));
    reader.readAsDataURL(file);
  });
}

async function handleFormSubmit(form) {
  const data = new FormData(form);
  if (form.dataset.form === 'cancel-appointment') {
    const appointment = state.appointments.find(item => item.id === data.get('id'));
    if (!appointment ||
        appointment.status === 'Cancelled' ||
        appointment.status === 'Completed' ||
        appointmentTimeIsPast(appointment.date, appointment.time)) {
      showToast('This appointment can no longer be cancelled.');
      closeModal();
      return;
    }
    const updatedAppointment = await window.ClinicData.updateAppointment(appointment.id, {
      status: 'Cancelled',
      cancellationReason: String(data.get('reason') || '').trim(),
      cancelledAt: new Date().toISOString()
    });
    Object.assign(appointment, updatedAppointment);
    closeModal();
    renderPage();
    showToast(`${patientById(appointment.patientId).name}'s appointment was cancelled.`);
    return;
  }
  if (form.dataset.form === 'appointment') {
    if (updateAppointmentAvailability(form)) {
      showToast(form.querySelector('.availability-indicator').textContent);
      return;
    }
    const patient = patientById(data.get('patientId'));
    const appointment = await window.ClinicData.createAppointment({
      date: data.get('date'),
      time: data.get('time'),
      patientId: patient.id,
      reason: data.get('reason').trim(),
      provider: data.get('provider'),
      notes: ''
    });
    state.appointments.push(appointment);
    state.page = 'appointments';
    state.appointmentFilter = appointment.date === todayString ? 'Today' : 'Upcoming';
    closeModal();
    renderPage();
    showToast(`Appointment scheduled for ${patient.name}.`);
  }
  if (form.dataset.form === 'appointment-assignment') {
    const appointment = state.appointments.find(item => item.id === data.get('id') && item.status === 'Pending');
    const provider = String(data.get('provider') || '');
    if (!appointment || !appointmentProviders.includes(provider) || !providerIsAvailable(appointment, provider)) {
      showToast('That chiropractor is no longer available at this time. Please review the request again.');
      if (state.page === 'appointments') renderPage();
      return;
    }
    const updatedAppointment = await window.ClinicData.updateAppointment(appointment.id, {
      provider,
      status: 'Confirmed'
    });
    Object.assign(appointment, updatedAppointment);
    closeModal();
    renderPage();
    showToast(`${patientById(appointment.patientId).name}'s appointment was assigned to ${provider} and confirmed.`);
  }
  if (form.dataset.form === 'patient') {
    const name = data.get('name').trim();
    const patient = await window.ClinicData.createPatient({
      name,
      email: data.get('email').trim(),
      phone: data.get('phone').trim(),
      dob: data.get('dob'),
      gender: data.get('gender'),
      condition: data.get('condition').trim() || 'General care',
      address: data.get('address').trim(),
      emergencyContactName: data.get('emergencyContactName').trim(),
      emergencyContactPhone: data.get('emergencyContactPhone').trim(),
      emergencyContactRelationship: data.get('emergencyContactRelationship').trim(),
      allergies: data.get('allergies').trim(),
      medications: data.get('medications').trim(),
      medicalHistory: data.get('medicalHistory').trim()
    });
    state.patients.unshift(patient);
    state.page = 'records';
    state.query = '';
    searchInput.value = '';
    closeModal();
    renderPage();
    showToast(`${patient.name} was added to your patient directory.${{ sent: ' A confirmation email was sent to the patient.', 'not-configured': ' Email is not set up yet, so no confirmation email was sent.', failed: ' The confirmation email could not be sent.' }[patient.portalInvite] || ''}`);
  }
  if (form.dataset.form === 'patient-edit') {
    const patient = state.patients.find(item => item.id === form.dataset.id);
    if (!patient) throw new Error('The patient record could not be found.');
    const updatedPatient = await window.ClinicData.updatePatient(patient.id, {
      name: data.get('name').trim(),
      email: data.get('email').trim(),
      phone: data.get('phone').trim(),
      dob: data.get('dob'),
      gender: data.get('gender'),
      condition: data.get('condition').trim(),
      address: data.get('address').trim(),
      emergencyContactName: data.get('emergencyContactName').trim(),
      emergencyContactPhone: data.get('emergencyContactPhone').trim(),
      emergencyContactRelationship: data.get('emergencyContactRelationship').trim(),
      allergies: data.get('allergies').trim(),
      medications: data.get('medications').trim(),
      medicalHistory: data.get('medicalHistory').trim()
    });
    Object.assign(patient, updatedPatient);
    closeModal();
    renderPage();
    showToast(`${patient.name}'s information was updated.`);
  }
  if (form.dataset.form === 'appointment-edit') {
    const appointment = state.appointments.find(item => item.id === form.dataset.id);
    if (!appointment) throw new Error('The appointment could not be found.');
    const updatedAppointment = await window.ClinicData.updateAppointment(appointment.id, {
      patientId: data.get('patientId'),
      date: data.get('date'),
      time: data.get('time'),
      reason: data.get('reason').trim(),
      provider: data.get('provider'),
      status: data.get('status'),
      notes: data.get('notes').trim()
    });
    Object.assign(appointment, updatedAppointment);
    closeModal();
    renderPage();
    showToast('Appointment booking was updated.');
  }
  if (form.dataset.form === 'document') {
    const file = data.get('file');
    const supportedExtensions = ['pdf', 'png', 'jpg', 'jpeg', 'docx', 'xlsx'];
    const extension = file && file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
    if (!file || !file.size) throw new Error('Choose a file to attach.');
    if (!supportedExtensions.includes(extension)) {
      throw new Error('Choose a PDF, PNG, JPEG, DOCX, or XLSX file.');
    }
    const documentRecord = {
      id: `DOC-${Date.now()}`,
      title: data.get('title').trim() || (file && file.name) || 'New document',
      category: data.get('category'),
      patientId: data.get('patientId'),
      date: todayString,
      size: file && file.size ? `${Math.max(1, Math.round(file.size / 1024))} KB` : '—',
      kind: file && file.name.toLowerCase().endsWith('.pdf') ? 'PDF' : file && file.name.split('.').pop().toUpperCase() || 'DOC',
      fileName: file && file.name ? file.name : '',
      fileData: await readDocumentFile(file),
      fileType: file && file.type ? file.type : ''
    };
    state.documents.unshift(documentRecord);
    if (file && file.name) state.uploadedFiles.set(documentRecord.id, file);
    try {
      await saveState('documents');
    } catch (error) {
      state.documents = state.documents.filter(item => item.id !== documentRecord.id);
      state.uploadedFiles.delete(documentRecord.id);
      throw error;
    }
    state.page = 'documents';
    closeModal();
    renderPage();
    showToast('Document details added to the library.');
  }
  if (form.dataset.form === 'invoice') {
    const invoice = {
      id: `INV-${Date.now()}`,
      patientId: data.get('patientId'),
      amount: Number(data.get('amount')),
      issued: todayString,
      due: data.get('due'),
      status: 'Awaiting',
      service: data.get('service').trim()
    };
    const savedInvoice = await window.ClinicData.addPayment(
      invoice,
      String(data.get('notificationMessage') || '').trim()
    );
    state.payments.unshift(savedInvoice);
    state.page = 'payments';
    closeModal();
    renderPage();
    showToast(`${invoice.id} was added to payments and the patient was notified.`);
  }
  if (form.dataset.form === 'payment') {
    const invoice = state.payments.find(item => item.id === form.dataset.id);
    if (!invoice) throw new Error('The invoice could not be found.');
    const savedInvoice = await window.ClinicData.recordPayment(
      invoice.id,
      data.get('amount'),
      String(data.get('notificationMessage') || '').trim()
    );
    Object.assign(invoice, savedInvoice);
    closeModal();
    renderPage();
    showToast(`Payment recorded. ${patientById(invoice.patientId).name} was notified.`);
  }
}
