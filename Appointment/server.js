require('dotenv').config({override : true});
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const passport = require('passport');
const { MongoClient } = require('mongodb');
const { DatabaseSync } = require('node:sqlite');
const { createAuth } = require('./GoogleAuth');
const { createMailer, createPatientInvites } = require('./patientInvites');

const app = express();

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI must be configured in .env.');
const mongoClient = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
const mongoDatabase = mongoClient.db('clinic');
const patientInvites = createPatientInvites({
  invites: mongoDatabase.collection('patientInvites'),
  users: mongoDatabase.collection('users'),
  mailer: createMailer(),
  appUrl: process.env.APP_URL || `http://127.0.0.1:${Number(process.env.PORT) || 3000}`,
  clinicName: process.env.CLINIC_NAME || 'Posture Perfect Chiropractic',
  patientEmailMatches: (patientId, email) => {
    const row = database.prepare('SELECT email FROM patients WHERE id = ?').get(patientId);
    return Boolean(row) && row.email.trim().toLowerCase() === email;
  }
});
const mongoReady = mongoClient.connect().then(async () => {
  console.log('MongoDB connected (database: clinic)');
  try {
    await mongoClient.db('clinic').collection('users').createIndex({ email: 1 }, { unique: true });
    await patientInvites.ensureIndexes();
  } catch (error) {
    // The connection itself works, so keep the server running and say what actually failed.
    console.error('MongoDB is connected, but creating its indexes failed:', error.message);
    console.error('In Atlas > Database Access, the user needs "Read and write to any database".');
  }
});
mongoReady.catch(error => {
  console.error('MongoDB connection failed:', error.message);
  console.error('Check MONGODB_URI in .env and Network Access in MongoDB Atlas.');
  process.exit(1);
});
const port = Number(process.env.PORT) || 3000;
const webRoot = path.join(__dirname, 'vscode');
const databaseDirectory = path.join(__dirname, 'data');
const databasePath = path.join(databaseDirectory, 'clinic.sqlite');

fs.mkdirSync(databaseDirectory, { recursive: true });

const database = new DatabaseSync(databasePath);
database.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    initials TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    dob TEXT NOT NULL,
    gender TEXT NOT NULL,
    condition TEXT NOT NULL,
    last_visit TEXT NOT NULL,
    status TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    emergency_contact_name TEXT NOT NULL DEFAULT '',
    emergency_contact_phone TEXT NOT NULL DEFAULT '',
    emergency_contact_relationship TEXT NOT NULL DEFAULT '',
    allergies TEXT NOT NULL DEFAULT '',
    medications TEXT NOT NULL DEFAULT '',
    medical_history TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    reason TEXT NOT NULL,
    provider TEXT NOT NULL,
    status TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT 'Main clinic',
    cancellation_reason TEXT NOT NULL DEFAULT '',
    cancelled_at TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS appointments_patient_id ON appointments(patient_id);
  CREATE INDEX IF NOT EXISTS appointments_date_time ON appointments(date, time);
  CREATE TABLE IF NOT EXISTS medical_records (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    clinician TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    treatment TEXT NOT NULL,
    clinical_notes TEXT NOT NULL DEFAULT '',
    prescribed_exercises TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS medical_records_patient_id ON medical_records(patient_id);
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const patientColumns = new Set(database.prepare('PRAGMA table_info(patients)').all().map(column => column.name));
for (const [name, definition] of Object.entries({
  address: "TEXT NOT NULL DEFAULT ''",
  emergency_contact_name: "TEXT NOT NULL DEFAULT ''",
  emergency_contact_phone: "TEXT NOT NULL DEFAULT ''",
  emergency_contact_relationship: "TEXT NOT NULL DEFAULT ''",
  allergies: "TEXT NOT NULL DEFAULT ''",
  medications: "TEXT NOT NULL DEFAULT ''",
  medical_history: "TEXT NOT NULL DEFAULT ''",
  primary_clinician: "TEXT NOT NULL DEFAULT ''"
})) {
  if (!patientColumns.has(name)) database.exec(`ALTER TABLE patients ADD COLUMN ${name} ${definition}`);
}

function dateOffset(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function seedDemoPatients() {
  if (process.env.NODE_ENV === 'production') return;
  const seeded = database.prepare("SELECT value FROM app_meta WHERE key = 'demo_patients_seeded'").get();
  if (seeded) return;

  const demoPatients = [
    { id: 'PT-1048', name: 'Olivia Bennett', email: 'olivia.bennett@email.com', phone: '(415) 555-0183', dob: '1989-04-16', gender: 'Female', condition: 'Annual wellness', lastVisit: dateOffset(-27) },
    { id: 'PT-1047', name: 'Ethan Carter', email: 'ethan.carter@email.com', phone: '(415) 555-0112', dob: '1976-11-02', gender: 'Male', condition: 'Blood pressure follow-up', lastVisit: dateOffset(-8) },
    { id: 'PT-1046', name: 'Mia Thompson', email: 'mia.thompson@email.com', phone: '(415) 555-0146', dob: '1995-06-28', gender: 'Female', condition: 'Seasonal allergies', lastVisit: dateOffset(-34) },
    { id: 'PT-1045', name: 'Noah Williams', email: 'noah.williams@email.com', phone: '(415) 555-0197', dob: '1982-02-11', gender: 'Male', condition: 'Follow-up consultation', lastVisit: dateOffset(-15) },
    { id: 'PT-1044', name: 'Sophia Martinez', email: 'sophia.martinez@email.com', phone: '(415) 555-0124', dob: '2001-09-05', gender: 'Female', condition: 'Routine checkup', lastVisit: dateOffset(-52) },
    { id: 'PT-1043', name: 'James Wilson', email: 'james.wilson@email.com', phone: '(415) 555-0168', dob: '1968-12-19', gender: 'Male', condition: 'Medication review', lastVisit: dateOffset(-20) }
  ];
  const insertPatient = database.prepare(`
    INSERT OR IGNORE INTO patients
      (id, name, initials, email, phone, dob, gender, condition, last_visit, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')
  `);
  const markSeeded = database.prepare("INSERT INTO app_meta (key, value) VALUES ('demo_patients_seeded', 'true')");

  database.exec('BEGIN');
  try {
    for (const patient of demoPatients) {
      const initials = patient.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
      insertPatient.run(
        patient.id, patient.name, initials, patient.email, patient.phone,
        patient.dob, patient.gender, patient.condition, patient.lastVisit
      );
    }
    markSeeded.run();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

seedDemoPatients();

function seedDemoAppointments() {
  if (process.env.NODE_ENV === 'production') return;
  const seeded = database.prepare("SELECT value FROM app_meta WHERE key = 'demo_appointments_seeded'").get();
  if (seeded) return;

  const demoAppointments = [
    { id: 'AP-2081', date: dateOffset(2), time: '09:30', patientId: 'PT-1048', reason: 'Annual wellness visit', provider: 'Dr. Aria Morgan', status: 'Confirmed' },
    { id: 'AP-2082', date: dateOffset(0), time: '10:30', patientId: 'PT-1047', reason: 'Blood pressure follow-up', provider: 'Dr. Aria Morgan', status: 'Checked in' },
    { id: 'AP-2083', date: dateOffset(0), time: '11:15', patientId: 'PT-1046', reason: 'Allergy consultation', provider: 'Dr. James Lee', status: 'Confirmed' },
    { id: 'AP-2084', date: dateOffset(0), time: '13:00', patientId: 'PT-1045', reason: 'Follow-up consultation', provider: 'Dr. Aria Morgan', status: 'Pending' },
    { id: 'AP-2085', date: dateOffset(1), time: '09:30', patientId: 'PT-1044', reason: 'Routine checkup', provider: 'Dr. James Lee', status: 'Confirmed' },
    { id: 'AP-2086', date: dateOffset(1), time: '14:00', patientId: 'PT-1043', reason: 'Medication review', provider: 'Dr. Aria Morgan', status: 'Confirmed' },
    { id: 'AP-2087', date: dateOffset(-28), time: '10:00', patientId: 'PT-1048', reason: 'Follow-up consultation', provider: 'Dr. James Lee', status: 'Completed' }
  ];
  const insertAppointment = database.prepare(`
    INSERT OR IGNORE INTO appointments
      (id, date, time, patient_id, reason, provider, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const markSeeded = database.prepare("INSERT INTO app_meta (key, value) VALUES ('demo_appointments_seeded', 'true')");

  database.exec('BEGIN');
  try {
    for (const appointment of demoAppointments) {
      insertAppointment.run(
        appointment.id, appointment.date, appointment.time, appointment.patientId,
        appointment.reason, appointment.provider, appointment.status
      );
    }
    markSeeded.run();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

seedDemoAppointments();

app.use(express.json({ limit: '16kb' }));

if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET must be configured.');

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    clientPromise: mongoReady.then(() => mongoClient),
    dbName: 'clinic',
    collectionName: 'sessions',
    ttl: 8 * 60 * 60
  }),
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(passport.initialize());
app.use(passport.session());

const { router: authRouter, requireRole } = createAuth({
  users: mongoClient.db('clinic').collection('users'),
  findPatientIdByEmail: email => database.prepare('SELECT id FROM patients WHERE lower(email) = ?').get(email)?.id
});
app.use('/auth/invite', patientInvites.router);
app.use('/auth', authRouter);
app.use('/api', requireRole('admin', 'staff', 'patient'), (request, response, next) => {
  if (request.user.role !== 'patient') return next();
  const patientRoutes = [
    /^\/patient\/profile$/,
    /^\/patient\/appointments$/,
    /^\/patient\/appointments\/[^/]+\/cancel$/,
    /^\/appointments\/availability$/
  ];
  if (!patientRoutes.some(route => route.test(request.path))) {
    return response.status(403).json({ error: 'You do not have access to this clinic data.' });
  }
  const requestedPatientId = request.query.patientId || request.body?.patientId;
  if (requestedPatientId && requestedPatientId !== request.user.patientId) {
    return response.status(403).json({ error: 'Patients can only access their own clinic data.' });
  }
  next();
});

function patientFromRow(row) {
  const {
    last_visit: lastVisit,
    emergency_contact_name: emergencyContactName,
    emergency_contact_phone: emergencyContactPhone,
    emergency_contact_relationship: emergencyContactRelationship,
    medical_history: medicalHistory,
    ...patient
  } = row;
  return {
    ...patient,
    lastVisit,
    emergencyContactName,
    emergencyContactPhone,
    emergencyContactRelationship,
    medicalHistory
  };
}

function nextPatientId() {
  const result = database.prepare(`
    SELECT MAX(CAST(SUBSTR(id, 4) AS INTEGER)) AS lastNumber
    FROM patients
    WHERE id GLOB 'PT-[0-9]*'
  `).get();
  return `PT-${Number(result.lastNumber || 1000) + 1}`;
}

function nextAppointmentId() {
  const result = database.prepare(`
    SELECT MAX(CAST(SUBSTR(id, 4) AS INTEGER)) AS lastNumber
    FROM appointments
    WHERE id GLOB 'AP-[0-9]*'
  `).get();
  return `AP-${Number(result.lastNumber || 2000) + 1}`;
}

function nextMedicalRecordId() {
  const result = database.prepare(`
    SELECT MAX(CAST(SUBSTR(id, 4) AS INTEGER)) AS lastNumber
    FROM medical_records
    WHERE id GLOB 'MR-[0-9]*'
  `).get();
  return `MR-${Number(result.lastNumber || 3000) + 1}`;
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function appointmentFromRow(row) {
  const {
    patient_id: patientId,
    cancellation_reason: cancellationReason,
    cancelled_at: cancelledAt,
    ...appointment
  } = row;
  return {
    ...appointment,
    patientId,
    type: appointment.reason,
    cancellationReason,
    cancelledAt
  };
}

function medicalRecordFromRow(row) {
  const {
    patient_id: patientId,
    clinical_notes: clinicalNotes,
    prescribed_exercises: prescribedExercises,
    created_at: createdAt,
    ...record
  } = row;
  return { ...record, patientId, clinicalNotes, prescribedExercises, createdAt };
}

function getAppointmentById(id) {
  const row = database.prepare(`
    SELECT id, date, time, patient_id, reason, provider, status, notes,
      location, cancellation_reason, cancelled_at
    FROM appointments WHERE id = ?
  `).get(id);
  return row ? appointmentFromRow(row) : null;
}

function patientExists(patientId) {
  return Boolean(database.prepare('SELECT 1 FROM patients WHERE id = ?').get(patientId));
}

function getMedicalRecordInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Medical record details must be sent as a JSON object.' };
  }
  const fields = ['patientId', 'clinician', 'diagnosis', 'treatment', 'clinicalNotes', 'prescribedExercises'];
  const record = Object.fromEntries(fields.map(field => [
    field,
    typeof body[field] === 'string' ? body[field].trim() : ''
  ]));
  if (!record.patientId || !record.clinician || !record.diagnosis || !record.treatment) {
    return { error: 'Select a patient and clinician, and enter a diagnosis and treatment.' };
  }
  if (record.patientId.length > 40 || record.clinician.length > 120 || record.diagnosis.length > 2000 ||
      record.treatment.length > 4000 || record.clinicalNotes.length > 4000 ||
      record.prescribedExercises.length > 4000) {
    return { error: 'One or more medical record fields exceed the allowed length.' };
  }
  if (!patientExists(record.patientId)) return { error: 'Select an existing patient.' };
  return { record };
}

function hasAppointmentConflict(date, time, excludeId = '') {
  return Boolean(database.prepare(`
    SELECT 1 FROM appointments
    WHERE date = ? AND time = ? AND status != 'Cancelled' AND id != ?
  `).get(date, time, excludeId));
}

function appointmentIsPast(date, time) {
  return `${date}T${time}` <= `${dateOffset(0)}T${new Date().toTimeString().slice(0, 5)}`;
}

function validateAppointmentFields(appointment, { allowPast = false, excludeId = '' } = {}) {
  if (!patientExists(appointment.patientId)) return 'Select an existing patient.';
  if (!isValidDate(appointment.date) || !isValidTime(appointment.time)) {
    return 'Enter a valid appointment date and time.';
  }
  if (!allowPast && appointmentIsPast(appointment.date, appointment.time)) {
    return 'Appointment date and time must be in the future.';
  }
  if (!appointment.reason || appointment.reason.length > 200) {
    return 'Enter an appointment reason of 1 to 200 characters.';
  }
  if (!['Dr. Aria Morgan', 'Dr. James Lee', 'To be assigned'].includes(appointment.provider)) {
    return 'Choose a valid provider.';
  }
  if (!['Pending', 'Confirmed', 'Checked in', 'Completed', 'Cancelled'].includes(appointment.status)) {
    return 'Choose a valid appointment status.';
  }
  if (appointment.notes.length > 400) return 'Appointment notes cannot exceed 400 characters.';
  if (appointment.status !== 'Cancelled' && hasAppointmentConflict(appointment.date, appointment.time, excludeId)) {
    return 'That date and time is already booked. Choose another time.';
  }
  return '';
}

function insertAppointment(appointment, { ignoreExisting = false } = {}) {
  const command = ignoreExisting ? 'INSERT OR IGNORE' : 'INSERT';
  return database.prepare(`
    ${command} INTO appointments
      (id, date, time, patient_id, reason, provider, status, notes, location, cancellation_reason, cancelled_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    appointment.id,
    appointment.date,
    appointment.time,
    appointment.patientId,
    appointment.reason,
    appointment.provider,
    appointment.status,
    appointment.notes,
    appointment.location,
    appointment.cancellationReason,
    appointment.cancelledAt
  );
}

function getPatientInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Patient details must be sent as a JSON object.' };
  }

  const fields = [
    'name', 'email', 'phone', 'dob', 'gender', 'condition', 'address',
    'emergencyContactName', 'emergencyContactPhone', 'emergencyContactRelationship',
    'allergies', 'medications', 'medicalHistory', 'primaryClinician', 'status'
  ];
  const patient = Object.fromEntries(fields.map(field => [
    field,
    typeof body[field] === 'string' ? body[field].trim() : ''
  ]));

  if (!patient.name || !patient.email || !patient.phone || !patient.dob || !patient.gender) {
    return { error: 'Name, email, phone, date of birth, and gender are required.' };
  }
  if (patient.name.length > 120 || patient.email.length > 254 || patient.phone.length > 40 ||
      patient.condition.length > 160 || patient.address.length > 240 ||
      patient.emergencyContactName.length > 120 || patient.emergencyContactPhone.length > 40 ||
      patient.emergencyContactRelationship.length > 80 || patient.allergies.length > 1000 ||
      patient.medications.length > 1000 || patient.medicalHistory.length > 4000 ||
      patient.primaryClinician.length > 120) {
    return { error: 'One or more patient fields exceed the allowed length.' };
  }
  if (patient.status && !['Active', 'Inactive'].includes(patient.status)) {
    return { error: 'Choose a valid patient status.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patient.email)) {
    return { error: 'Enter a valid email address.' };
  }
  const birthDate = new Date(`${patient.dob}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(patient.dob) ||
      Number.isNaN(birthDate.getTime()) ||
      birthDate.toISOString().slice(0, 10) !== patient.dob) {
    return { error: 'Enter a valid date of birth.' };
  }
  if (patient.dob > dateOffset(0)) {
    return { error: 'Date of birth cannot be in the future.' };
  }
  if (!['Female', 'Male', 'Non-binary', 'Prefer not to say'].includes(patient.gender)) {
    return { error: 'Choose a valid gender option.' };
  }

  return { patient };
}

app.get('/api/patients', (request, response) => {
  const rows = database.prepare(`
    SELECT id, name, initials, email, phone, dob, gender, condition,
      last_visit, status, address, emergency_contact_name, emergency_contact_phone,
      emergency_contact_relationship, allergies, medications, medical_history,
      primary_clinician AS primaryClinician
    FROM patients
    ORDER BY CAST(SUBSTR(id, 4) AS INTEGER) DESC
  `).all();
  response.json(rows.map(patientFromRow));
});

app.get('/api/patient/profile', (request, response) => {
  const patientId = typeof request.query.patientId === 'string' ? request.query.patientId : '';
  const row = database.prepare(`
    SELECT id, name, initials, email, phone, dob, gender, condition,
      last_visit, status, address, emergency_contact_name, emergency_contact_phone,
      emergency_contact_relationship, allergies, medications, medical_history,
      primary_clinician AS primaryClinician
    FROM patients WHERE id = ?
  `).get(patientId);
  if (!row) {
    response.status(404).json({ error: 'Patient profile not found.' });
    return;
  }
  response.json(patientFromRow(row));
});

app.post('/api/patients', async (request, response) => {
  const result = getPatientInput(request.body);
  if (result.error) {
    response.status(400).json({ error: result.error });
    return;
  }

  const { patient } = result;
  const savedPatient = {
    ...patient,
    id: nextPatientId(),
    initials: patient.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(),
    lastVisit: dateOffset(0),
    status: 'Active'
  };
  database.prepare(`
    INSERT INTO patients
      (id, name, initials, email, phone, dob, gender, condition, last_visit, status,
       address, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
       allergies, medications, medical_history)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    savedPatient.id, savedPatient.name, savedPatient.initials, savedPatient.email,
    savedPatient.phone, savedPatient.dob, savedPatient.gender, savedPatient.condition,
    savedPatient.lastVisit, savedPatient.status, savedPatient.address,
    savedPatient.emergencyContactName, savedPatient.emergencyContactPhone,
    savedPatient.emergencyContactRelationship, savedPatient.allergies,
    savedPatient.medications, savedPatient.medicalHistory
  );
  const invite = await patientInvites.sendInvite({
    patientId: savedPatient.id, email: savedPatient.email, name: savedPatient.name
  });
  response.status(201).json({ ...savedPatient, portalInvite: invite.status });
});

app.patch('/api/patients/:id', async (request, response) => {
  const existing = database.prepare('SELECT * FROM patients WHERE id = ?').get(request.params.id);
  if (!existing) {
    response.status(404).json({ error: 'Patient not found.' });
    return;
  }
  const result = getPatientInput({
    ...existing,
    emergencyContactName: existing.emergency_contact_name,
    emergencyContactPhone: existing.emergency_contact_phone,
    emergencyContactRelationship: existing.emergency_contact_relationship,
    medicalHistory: existing.medical_history,
    primaryClinician: existing.primary_clinician,
    ...request.body
  });
  if (result.error) {
    response.status(400).json({ error: result.error });
    return;
  }

  const patient = result.patient;
  const initials = patient.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  database.prepare(`
    UPDATE patients
    SET name = ?, initials = ?, email = ?, phone = ?, dob = ?, gender = ?, condition = ?,
      address = ?, emergency_contact_name = ?, emergency_contact_phone = ?,
      emergency_contact_relationship = ?, allergies = ?, medications = ?, medical_history = ?,
      primary_clinician = ?, status = ?
    WHERE id = ?
  `).run(
    patient.name, initials, patient.email, patient.phone, patient.dob,
    patient.gender, patient.condition, patient.address, patient.emergencyContactName,
    patient.emergencyContactPhone, patient.emergencyContactRelationship,
    patient.allergies, patient.medications, patient.medicalHistory,
    patient.primaryClinician, patient.status, request.params.id
  );
  const savedPatient = database.prepare(`
    SELECT id, name, initials, email, phone, dob, gender, condition,
      last_visit AS lastVisit, status, address, emergency_contact_name, emergency_contact_phone,
      emergency_contact_relationship, allergies, medications, medical_history,
      primary_clinician AS primaryClinician
    FROM patients WHERE id = ?
  `).get(request.params.id);

  // A new email address means the old one loses portal access and the new one must confirm.
  if (existing.email.trim().toLowerCase() !== patient.email.trim().toLowerCase()) {
    await patientInvites.revokeAccess(request.params.id);
    const invite = await patientInvites.sendInvite({
      patientId: request.params.id, email: patient.email, name: patient.name
    });
    return response.json({ ...savedPatient, portalInvite: invite.status });
  }
  response.json(savedPatient);
});

app.post('/api/patients/:id/invite', async (request, response) => {
  const row = database.prepare('SELECT id, name, email FROM patients WHERE id = ?').get(request.params.id);
  if (!row) return response.status(404).json({ error: 'Patient not found.' });
  const invite = await patientInvites.sendInvite({ patientId: row.id, email: row.email, name: row.name });
  if (invite.status === 'cooldown') {
    return response.status(429).json({ error: 'A confirmation email was just sent. Please wait a minute before sending another.' });
  }
  response.json({ portalInvite: invite.status });
});

app.get('/api/medical-records', (request, response) => {
  const rows = database.prepare(`
    SELECT id, patient_id, clinician, diagnosis, treatment, clinical_notes,
      prescribed_exercises, created_at
    FROM medical_records
    ORDER BY created_at DESC, id DESC
  `).all();
  response.json(rows.map(medicalRecordFromRow));
});

app.post('/api/medical-records', (request, response) => {
  const result = getMedicalRecordInput(request.body);
  if (result.error) {
    response.status(400).json({ error: result.error });
    return;
  }
  const record = {
    ...result.record,
    id: nextMedicalRecordId(),
    createdAt: new Date().toISOString()
  };
  database.prepare(`
    INSERT INTO medical_records
      (id, patient_id, clinician, diagnosis, treatment, clinical_notes, prescribed_exercises, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id, record.patientId, record.clinician, record.diagnosis, record.treatment,
    record.clinicalNotes, record.prescribedExercises, record.createdAt
  );
  response.status(201).json(record);
});

app.get('/api/appointments/availability', (request, response) => {
  const slots = database.prepare(`
    SELECT date, time, status FROM appointments WHERE status != 'Cancelled'
  `).all();
  response.json(slots);
});

app.get('/api/appointments', (request, response) => {
  const rows = database.prepare(`
    SELECT id, date, time, patient_id, reason, provider, status, notes,
      location, cancellation_reason, cancelled_at
    FROM appointments
    ORDER BY date, time
  `).all();
  response.json(rows.map(appointmentFromRow));
});

app.get('/api/patient/appointments', (request, response) => {
  const patientId = String(request.query.patientId || '');
  if (!patientExists(patientId)) {
    response.status(404).json({ error: 'Patient not found.' });
    return;
  }
  const rows = database.prepare(`
    SELECT id, date, time, patient_id, reason, provider, status, notes,
      location, cancellation_reason, cancelled_at
    FROM appointments WHERE patient_id = ?
    ORDER BY date, time
  `).all(patientId);
  response.json(rows.map(appointmentFromRow));
});

app.post('/api/appointments', (request, response) => {
  const body = request.body && typeof request.body === 'object' && !Array.isArray(request.body)
    ? request.body
    : {};
  const appointment = {
    id: nextAppointmentId(),
    date: typeof body.date === 'string' ? body.date.trim() : '',
    time: typeof body.time === 'string' ? body.time.trim() : '',
    patientId: typeof body.patientId === 'string' ? body.patientId.trim() : '',
    reason: typeof body.reason === 'string' ? body.reason.trim() : '',
    provider: typeof body.provider === 'string' ? body.provider.trim() : '',
    status: 'Confirmed',
    notes: typeof body.notes === 'string' ? body.notes.trim() : '',
    location: 'Main clinic',
    cancellationReason: '',
    cancelledAt: ''
  };
  const error = validateAppointmentFields(appointment);
  if (error) {
    response.status(400).json({ error });
    return;
  }
  insertAppointment(appointment);
  response.status(201).json(appointment);
});

app.post('/api/patient/appointments', (request, response) => {
  const body = request.body && typeof request.body === 'object' && !Array.isArray(request.body)
    ? request.body
    : {};
  const appointment = {
    id: nextAppointmentId(),
    date: typeof body.date === 'string' ? body.date.trim() : '',
    time: typeof body.time === 'string' ? body.time.trim() : '',
    patientId: typeof body.patientId === 'string' ? body.patientId.trim() : '',
    reason: typeof body.type === 'string' ? body.type.trim() : '',
    provider: 'To be assigned',
    status: 'Pending',
    notes: typeof body.notes === 'string' ? body.notes.trim() : '',
    location: 'Clinic to confirm',
    cancellationReason: '',
    cancelledAt: ''
  };
  const error = validateAppointmentFields(appointment);
  if (error) {
    response.status(400).json({ error });
    return;
  }
  insertAppointment(appointment);
  response.status(201).json(appointment);
});

app.patch('/api/appointments/:id', (request, response) => {
  const existing = getAppointmentById(request.params.id);
  if (!existing) {
    response.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  const body = request.body && typeof request.body === 'object' && !Array.isArray(request.body)
    ? request.body
    : {};
  const appointment = {
    ...existing,
    date: typeof body.date === 'string' ? body.date.trim() : existing.date,
    time: typeof body.time === 'string' ? body.time.trim() : existing.time,
    patientId: typeof body.patientId === 'string' ? body.patientId.trim() : existing.patientId,
    reason: typeof body.reason === 'string' ? body.reason.trim() : existing.reason,
    provider: typeof body.provider === 'string' ? body.provider.trim() : existing.provider,
    status: typeof body.status === 'string' ? body.status.trim() : existing.status,
    notes: typeof body.notes === 'string' ? body.notes.trim() : existing.notes,
    location: typeof body.location === 'string' ? body.location.trim() : existing.location,
    cancellationReason: typeof body.cancellationReason === 'string'
      ? body.cancellationReason.trim()
      : existing.cancellationReason,
    cancelledAt: typeof body.cancelledAt === 'string' ? body.cancelledAt : existing.cancelledAt
  };
  const error = validateAppointmentFields(appointment, { allowPast: true, excludeId: existing.id });
  if (error) {
    response.status(400).json({ error });
    return;
  }
  if (appointment.status === 'Cancelled' && !appointment.cancelledAt) {
    appointment.cancelledAt = new Date().toISOString();
  }
  database.prepare(`
    UPDATE appointments
    SET date = ?, time = ?, patient_id = ?, reason = ?, provider = ?, status = ?,
      notes = ?, location = ?, cancellation_reason = ?, cancelled_at = ?
    WHERE id = ?
  `).run(
    appointment.date, appointment.time, appointment.patientId, appointment.reason,
    appointment.provider, appointment.status, appointment.notes, appointment.location,
    appointment.cancellationReason, appointment.cancelledAt, existing.id
  );
  response.json(getAppointmentById(existing.id));
});

app.patch('/api/patient/appointments/:id/cancel', (request, response) => {
  const existing = getAppointmentById(request.params.id);
  const body = request.body && typeof request.body === 'object' && !Array.isArray(request.body)
    ? request.body
    : {};
  if (!existing || existing.patientId !== body.patientId) {
    response.status(404).json({ error: 'Appointment not found for this patient.' });
    return;
  }
  if (existing.status === 'Cancelled' || existing.status === 'Completed' || appointmentIsPast(existing.date, existing.time)) {
    response.status(400).json({ error: 'This appointment can no longer be cancelled online.' });
    return;
  }
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (reason.length > 400) {
    response.status(400).json({ error: 'Cancellation reason cannot exceed 400 characters.' });
    return;
  }
  database.prepare(`
    UPDATE appointments
    SET status = 'Cancelled', cancellation_reason = ?, cancelled_at = ?
    WHERE id = ?
  `).run(reason, new Date().toISOString(), existing.id);
  response.json(getAppointmentById(existing.id));
});

app.post('/api/appointments/import', (request, response) => {
  const appointments = request.body && request.body.appointments;
  if (!Array.isArray(appointments)) {
    response.status(400).json({ error: 'Appointments must be sent as an array.' });
    return;
  }
  if (appointments.length > 2000) {
    response.status(413).json({ error: 'Too many appointments to import at once.' });
    return;
  }

  const normalized = appointments.map(item => {
    const body = item && typeof item === 'object' ? item : {};
    return {
      id: typeof body.id === 'string' ? body.id.trim() : '',
      date: typeof body.date === 'string' ? body.date.trim() : '',
      time: typeof body.time === 'string' ? body.time.trim() : '',
      patientId: typeof body.patientId === 'string'
        ? body.patientId.trim()
        : body.type && !body.reason ? 'PT-1048' : '',
      reason: typeof body.reason === 'string' ? body.reason.trim() : typeof body.type === 'string' ? body.type.trim() : '',
      provider: typeof body.provider === 'string' && body.provider.trim() ? body.provider.trim() : 'To be assigned',
      status: body.status === 'Pending confirmation' ? 'Pending' : body.status,
      notes: typeof body.notes === 'string' ? body.notes.trim() : '',
      location: typeof body.location === 'string' && body.location.trim()
        ? body.location.trim()
        : body.status === 'Pending confirmation' ? 'Clinic to confirm' : 'Main clinic',
      cancellationReason: typeof body.cancellationReason === 'string' ? body.cancellationReason.trim() : '',
      cancelledAt: typeof body.cancelledAt === 'string' ? body.cancelledAt : ''
    };
  });
  const ids = new Set();
  for (const appointment of normalized) {
    if (!/^(AP|REQ)-[A-Za-z0-9-]{1,60}$/.test(appointment.id) || ids.has(appointment.id)) {
      response.status(400).json({ error: 'An imported appointment has an invalid or duplicate ID.' });
      return;
    }
    ids.add(appointment.id);
    const error = validateAppointmentFields(appointment, { allowPast: true, excludeId: appointment.id });
    if (error) {
      response.status(400).json({ error: `Appointment ${appointment.id}: ${error}` });
      return;
    }
  }

  database.exec('BEGIN');
  try {
    normalized.forEach(appointment => insertAppointment(appointment, { ignoreExisting: true }));
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  response.json({ imported: normalized.length });
});

app.use('/api', (request, response) => {
  response.status(404).json({ error: 'API endpoint not found.' });
});

app.use((error, request, response, next) => {
  if (!request.path.startsWith('/api/')) {
    next(error);
    return;
  }
  console.error('Clinic API request failed.', error);
  const isInvalidJson = error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, 'body');
  response.status(isInvalidJson ? 400 : 500).json({
    error: isInvalidJson ? 'Request body must contain valid JSON.' : 'The clinic server could not complete the request.'
  });
});

app.use(express.static(webRoot));

mongoReady.then(() => {
  app.listen(port, '127.0.0.1', () => {
    console.log(`Clinic demo running at http://127.0.0.1:${port}/staff/stffunction.html`);
    console.log(`SQLite clinic data: ${databasePath}`);
  });
});