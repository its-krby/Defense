(() => {
  const sessionKey = 'posture-perfect-demo-session';
  const termsVersion = '2.0';
  const termsAcceptanceKey = 'posture-perfect-demo-terms';
  const passwordStorageKey = 'posture-perfect-demo-passwords';
  const staffAccountsStorageKey = 'posture-perfect-demo-staff-accounts';
  const activityStorageKey = 'posture-perfect-activity';
  const profilePhotosStorageKey = 'posture-perfect-profile-photos';
  const lastActiveStorageKey = 'posture-perfect-last-active';
  const demoStaffAccessKey = 'posture-perfect-demo-staff-access';
  const passwordIterations = 310000;
  const appRoot = new URL('../', document.currentScript.src);
  const isLoginPage = /\/login\.html$/i.test(window.location.pathname);
  const isPatientPortal = /\/patient(?:\/|$)/i.test(window.location.pathname);
  const isAdminPortal = /\/admin(?:\/|$)/i.test(window.location.pathname);
  const requiredRole = isPatientPortal ? 'patient' : isAdminPortal ? 'admin' : 'staff';
  const accounts = {
    staff: { email: 'admin@postureperfect.demo', password: 'StaffDemo123!', displayName: 'Dr. Aria Morgan' },
    admin: { email: 'owner@postureperfect.demo', password: 'AdminDemo123!', displayName: 'Jessica Lee' },
    patient: { email: 'olivia.bennett@email.com', password: 'PatientDemo123!', displayName: 'Olivia Bennett', patientId: 'PT-1048' }
  };

  function readStoredPasswords() {
    try {
      return JSON.parse(localStorage.getItem(passwordStorageKey)) || {};
    } catch (error) {
      console.error('Could not read the demo password verifier.', error);
      throw new Error('Your browser could not read the saved password. Enable browser storage and try again.');
    }
  }

  function encodeBase64(bytes) {
    return btoa(String.fromCharCode(...new Uint8Array(bytes)));
  }

  function decodeBase64(value) {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
  }

  async function derivePassword(password, salt) {
    if (!window.crypto?.subtle) throw new Error('Secure password processing is unavailable in this browser. Open the clinic app over HTTPS or localhost.');
    const keyMaterial = await window.crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    return window.crypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt,
      iterations: passwordIterations,
      hash: 'SHA-256'
    }, keyMaterial, 256);
  }

  function readStaffAccounts() {
    try {
      const accounts = JSON.parse(localStorage.getItem(staffAccountsStorageKey) || '[]');
      if (!Array.isArray(accounts)) throw new TypeError('Saved staff accounts must be an array.');
      return accounts;
    } catch (error) {
      console.error('Could not read managed staff accounts.', error);
      throw new Error('Staff accounts could not be loaded from this browser.');
    }
  }

  function writeStaffAccounts(staffAccounts) {
    try {
      localStorage.setItem(staffAccountsStorageKey, JSON.stringify(staffAccounts));
    } catch (error) {
      console.error('Could not save managed staff accounts.', error);
      throw new Error('Staff accounts could not be saved in this browser.');
    }
  }

  function readObject(key, label) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '{}');
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object.`);
      return value;
    } catch (error) {
      console.error(`Could not read ${label}.`, error);
      throw new Error(`${label} could not be loaded from this browser.`);
    }
  }

  function identityKey(currentSession) {
    return currentSession.patientId || currentSession.staffAccountId || currentSession.role;
  }

  function writeActivity(action, details, currentSession, actorName = '') {
    const entries = JSON.parse(localStorage.getItem(activityStorageKey) || '[]');
    if (!Array.isArray(entries)) throw new TypeError('The activity log must be an array.');
    const entry = {
      id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      action,
      details,
      actor: actorName || currentSession?.displayName || 'Unknown user',
      role: currentSession?.role || 'system',
      createdAt: new Date().toISOString()
    };
    entries.unshift(entry);
    localStorage.setItem(activityStorageKey, JSON.stringify(entries.slice(0, 1000)));
  }

  function patientPortalIsEnabled() {
    try {
      const settings = JSON.parse(localStorage.getItem('posture-perfect-admin-settings') || '{}');
      return settings.portalEnabled !== false;
    } catch (error) {
      console.error('Could not read clinic portal settings.', error);
      throw new Error('Clinic portal settings could not be read from this browser.');
    }
  }

  function accountFor(role, email) {
    const normalizedEmail = email.trim().toLowerCase();
    const builtIn = accounts[role];
    if (builtIn) {
      const access = role === 'staff' ? readObject(demoStaffAccessKey, 'Demo staff access') : {};
      if ((access.email || builtIn.email) !== normalizedEmail) {
        if (role !== 'staff') return null;
      } else {
      if (role === 'staff' && access.disabled) return null;
      return { ...builtIn, ...access, role, email: access.email || builtIn.email, displayName: access.displayName || builtIn.displayName, passwordKey: role, builtIn: true };
      }
    }
    if (role !== 'staff') return null;
    return readStaffAccounts().find(account =>
      account.role === 'staff' &&
      account.status === 'Active' &&
      [account.email, account.username || account.email].some(identifier => identifier.toLowerCase() === normalizedEmail)
    ) || null;
  }

  async function passwordMatches(role, password, account = accounts[role]) {
    const storedPasswords = readStoredPasswords();
    const stored = storedPasswords[account.passwordKey || role];
    if (!stored) return account.builtIn === true && accounts[role]?.password === password;
    const salt = decodeBase64(stored.salt);
    const derived = await derivePassword(password, salt);
    const expected = decodeBase64(stored.verifier);
    const actual = new Uint8Array(derived);
    return actual.length === expected.length && actual.every((byte, index) => byte === expected[index]);
  }

  function readSession() {
    try {
      const session = JSON.parse(sessionStorage.getItem(sessionKey));
      return session &&
        session.authProvider === 'google' &&
        (session.role === 'staff' || session.role === 'admin' || session.role === 'patient') &&
        session.termsVersion === termsVersion &&
        (session.role !== 'patient' || typeof session.patientId === 'string') &&
        (session.role !== 'patient' || patientPortalIsEnabled()) ? session : null;
    } catch (error) {
      console.error('Could not read the demo sign-in session.', error);
      return null;
    }
  }

  function pageForRole(role) {
    if (role === 'patient') return 'patient/patfunction.html';
    if (role === 'admin') return 'admin/adminfunction.html';
    return 'staff/stffunction.html';
  }

  function loginUrl(role) {
    const url = new URL('Log%20in/login.html', appRoot);
    url.searchParams.set('role', role);
    return url;
  }

  function goToRole(role) {
    window.location.replace(new URL(pageForRole(role), appRoot));
  }

  let session = null;
  let accountMenu;
  let accountMenuTrigger;
  let accountMenuPanel;
  let signOutDialog;

  function initializeAccountMenu() {
    accountMenu = document.querySelector('[data-account-menu]');
    accountMenuTrigger = accountMenu?.querySelector('[data-action="toggle-account-menu"]');
    accountMenuPanel = accountMenu?.querySelector('.account-menu-panel');
    signOutDialog = document.getElementById('signOutDialog');
    if (!session) return;
    const name = document.querySelector('[data-session-name]');
    const role = document.querySelector('[data-session-role]');
    if (name) name.textContent = session.displayName;
    if (role) role.textContent = session.role === 'patient' ? 'Patient' : session.role === 'admin' ? 'Administrator' : 'Staff';
    const menu = document.querySelector('[data-account-menu]');
    if (menu) {
      let photoInput = menu.querySelector('[data-profile-photo-input]');
      if (!photoInput) {
        photoInput = document.createElement('input');
        photoInput.type = 'file';
        photoInput.accept = 'image/png,image/jpeg,image/webp';
        photoInput.hidden = true;
        photoInput.dataset.profilePhotoInput = 'true';
        photoInput.setAttribute('aria-label', 'Upload profile photo');
        menu.append(photoInput);
        const identity = menu.querySelector('.account-menu-identity');
        if (identity) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'account-menu-item';
          button.dataset.action = 'choose-profile-photo';
          button.textContent = 'Update profile photo';
          identity.after(button);
        }
      }
      const photo = readObject(profilePhotosStorageKey, 'Profile photos')[identityKey(session)];
      const initials = session.displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
      document.querySelectorAll('.avatar').forEach(avatar => {
        avatar.textContent = initials;
        avatar.style.backgroundImage = photo ? `url("${photo}")` : '';
        avatar.classList.toggle('has-profile-photo', Boolean(photo));
        avatar.setAttribute('aria-label', `${session.displayName} profile photo`);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAccountMenu, { once: true });
  } else {
    initializeAccountMenu();
  }

  function closeAccountMenu(restoreFocus = false) {
    if (!accountMenuPanel || !accountMenuTrigger) return;
    accountMenuPanel.hidden = true;
    accountMenuTrigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) accountMenuTrigger.focus();
  }

  function toggleAccountMenu() {
    if (!accountMenuPanel || !accountMenuTrigger) return;
    const isOpening = accountMenuPanel.hidden;
    accountMenuPanel.hidden = !isOpening;
    accountMenuTrigger.setAttribute('aria-expanded', String(isOpening));
  }

  window.ClinicAuth = {
    async signIn() {
      throw new Error('Password sign-in is unavailable. Continue with Google using an authorized clinic account.');
    },
    async changePassword(role, email, currentPassword, newPassword) {
      const account = accountFor(role, email);
      if (!account || !await passwordMatches(role, currentPassword, account)) {
        throw new Error('The current password does not match this demo account.');
      }
      if (newPassword.length < 12 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[^A-Za-z0-9]/.test(newPassword)) {
        throw new Error('Choose a password with at least 12 characters, including uppercase and lowercase letters, a number, and a special character.');
      }
      if (newPassword === currentPassword) throw new Error('Choose a new password that differs from your current password.');

      try {
        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        const verifier = await derivePassword(newPassword, salt);
        const storedPasswords = readStoredPasswords();
        storedPasswords[account.passwordKey || role] = {
          salt: encodeBase64(salt),
          verifier: encodeBase64(verifier),
          iterations: passwordIterations
        };
        localStorage.setItem(passwordStorageKey, JSON.stringify(storedPasswords));
      } catch (error) {
        console.error('Could not save the demo password verifier.', error);
        if (error instanceof Error && error.message.startsWith('Secure password processing')) throw error;
        throw new Error('Your browser could not save the changed password. Enable browser storage and try again.');
      }
    },
    listStaffAccounts() {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to manage staff accounts.');
      return [
        ...(!readObject(demoStaffAccessKey, 'Demo staff access').deleted ? [{
          id: 'demo-staff', role: 'staff', displayName: readObject(demoStaffAccessKey, 'Demo staff access').displayName || accounts.staff.displayName, email: readObject(demoStaffAccessKey, 'Demo staff access').email || accounts.staff.email,
          status: readObject(demoStaffAccessKey, 'Demo staff access').disabled ? 'Inactive' : 'Active',
          lastActiveAt: readObject(lastActiveStorageKey, 'Account activity').staff || '',
          lastUpdatedAt: readObject(demoStaffAccessKey, 'Demo staff access').lastUpdatedAt || '',
          username: readObject(demoStaffAccessKey, 'Demo staff access').username || readObject(demoStaffAccessKey, 'Demo staff access').email || accounts.staff.email,
          jobTitle: readObject(demoStaffAccessKey, 'Demo staff access').jobTitle || '',
          phone: readObject(demoStaffAccessKey, 'Demo staff access').phone || '',
          department: readObject(demoStaffAccessKey, 'Demo staff access').department || '',
          address: readObject(demoStaffAccessKey, 'Demo staff access').address || '', builtIn: true
        }] : []),
        ...readStaffAccounts().map(({ id, role, displayName, email, username, status, lastActiveAt, createdAt, lastUpdatedAt, jobTitle, phone, department, address, clinic, dob, dateHired, streetAddress, city, province, zipCode, emergencyContactName, emergencyContactRelationship, emergencyContactPhone }) => ({
          id, role, displayName, email, status, lastActiveAt: lastActiveAt || '',
          createdAt: createdAt || '', lastUpdatedAt: lastUpdatedAt || '',
          username: username || email, jobTitle: jobTitle || '', phone: phone || '', department: department || '', address: address || '',
          clinic: clinic || '', dob: dob || '', dateHired: dateHired || '', streetAddress: streetAddress || '',
          city: city || '', province: province || '', zipCode: zipCode || '',
          emergencyContactName: emergencyContactName || '', emergencyContactRelationship: emergencyContactRelationship || '',
          emergencyContactPhone: emergencyContactPhone || '', builtIn: false
        }))
      ];
    },
    async createStaffAccount(displayName, email, password, profile = {}) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to create staff accounts.');
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedName = displayName.trim();
      const normalizedUsername = String(profile.username || normalizedEmail).trim().toLowerCase();
      if (!normalizedName || normalizedName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new Error('Enter a staff name and a valid email address.');
      }
      if (!/^[a-z0-9._-]{3,30}$/.test(normalizedUsername)) {
        throw new Error('Enter a username with 3 to 30 letters, numbers, periods, underscores, or hyphens.');
      }
      if (!['', 'staff'].includes(String(profile.accessLevel || 'staff'))) {
        throw new Error('Only staff-level access can be assigned from this form.');
      }
      const dateHired = String(profile.dateHired || '');
      const dateHiredValue = new Date(`${dateHired}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateHired) ||
          Number.isNaN(dateHiredValue.getTime()) ||
          dateHiredValue.toISOString().slice(0, 10) !== dateHired) {
        throw new Error('Enter a valid hire date.');
      }
      const demoStaffEmail = readObject(demoStaffAccessKey, 'Demo staff access').email || accounts.staff.email;
      const reservedIdentifiers = [demoStaffEmail, accounts.admin.email, accounts.patient.email].map(identifier => identifier.toLowerCase());
      const existingStaffAccounts = readStaffAccounts();
      const hasIdentifierConflict = identifier => reservedIdentifiers.includes(identifier) ||
        existingStaffAccounts.some(account =>
          [account.email, account.username || account.email].some(existing => existing.toLowerCase() === identifier)
        );
      if (hasIdentifierConflict(normalizedEmail) || hasIdentifierConflict(normalizedUsername)) {
        throw new Error('That email address or username is already in use.');
      }
      if (password.length < 12 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
        throw new Error('Choose a password with at least 12 characters, including uppercase and lowercase letters, a number, and a special character.');
      }
      const id = `STAFF-${Date.now()}`;
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const verifier = await derivePassword(password, salt);
      const storedPasswords = readStoredPasswords();
      storedPasswords[id] = { salt: encodeBase64(salt), verifier: encodeBase64(verifier), iterations: passwordIterations };
      try {
        localStorage.setItem(passwordStorageKey, JSON.stringify(storedPasswords));
      } catch (error) {
        console.error('Could not save the staff password verifier.', error);
        throw new Error('Staff credentials could not be saved in this browser.');
      }
      const accountStatus = profile.status === 'Inactive' ? 'Inactive' : 'Active';
      const accountProfile = {
        username: normalizedUsername,
        clinic: typeof profile.clinic === 'string' ? profile.clinic.trim() : '',
        dob: typeof profile.dob === 'string' ? profile.dob.trim() : '',
        dateHired,
        accessLevel: 'staff',
        jobTitle: typeof profile.jobTitle === 'string' ? profile.jobTitle.trim() : '',
        gender: typeof profile.gender === 'string' ? profile.gender.trim() : '',
        phone: typeof profile.phone === 'string' ? profile.phone.trim() : '',
        department: typeof profile.department === 'string' ? profile.department.trim() : '',
        address: typeof profile.address === 'string' ? profile.address.trim() : '',
        streetAddress: typeof profile.streetAddress === 'string' ? profile.streetAddress.trim() : '',
        city: typeof profile.city === 'string' ? profile.city.trim() : '',
        province: typeof profile.province === 'string' ? profile.province.trim() : '',
        zipCode: typeof profile.zipCode === 'string' ? profile.zipCode.trim() : '',
        emergencyContactName: typeof profile.emergencyContactName === 'string' ? profile.emergencyContactName.trim() : '',
        emergencyContactRelationship: typeof profile.emergencyContactRelationship === 'string' ? profile.emergencyContactRelationship.trim() : '',
        emergencyContactPhone: typeof profile.emergencyContactPhone === 'string' ? profile.emergencyContactPhone.trim() : ''
      };
      writeStaffAccounts([...existingStaffAccounts, {
        id,
        role: 'staff',
        displayName: normalizedName,
        email: normalizedEmail,
        status: accountStatus,
        createdAt: new Date().toISOString(),
        lastUpdatedAt: '',
        ...accountProfile,
        passwordKey: id
      }]);
      if (profile.photoData) {
        const photos = readObject(profilePhotosStorageKey, 'Profile photos');
        photos[id] = profile.photoData;
        localStorage.setItem(profilePhotosStorageKey, JSON.stringify(photos));
      }
      writeActivity('Created staff account', `${normalizedName} · ${normalizedEmail}`, currentSession);
      return {
        id, role: 'staff', displayName: normalizedName, email: normalizedEmail, status: accountStatus,
        createdAt: new Date().toISOString(), lastUpdatedAt: '', ...accountProfile, builtIn: false
      };
    },
    updateStaffAccount(id, updates) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to update staff accounts.');
      if (id === 'demo-staff') {
        const access = readObject(demoStaffAccessKey, 'Demo staff access');
        if (access.deleted) throw new Error('The staff account could not be found.');
        const displayName = typeof updates.displayName === 'string' ? updates.displayName.trim() : access.displayName || accounts.staff.displayName;
        const email = typeof updates.email === 'string' ? updates.email.trim().toLowerCase() : access.email || accounts.staff.email;
        if (!displayName || displayName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a staff name and a valid email address.');
        if (email !== (readObject(demoStaffAccessKey, 'Demo staff access').email || accounts.staff.email) && email !== accounts.admin.email && email !== accounts.patient.email &&
            readStaffAccounts().some(item => item.email.toLowerCase() === email)) throw new Error('An account already uses that email address.');
        access.disabled = updates.status === 'Inactive';
        Object.assign(access, {
          displayName, email,
          lastUpdatedAt: new Date().toISOString(),
          jobTitle: typeof updates.jobTitle === 'string' ? updates.jobTitle.trim() : access.jobTitle || '',
          phone: typeof updates.phone === 'string' ? updates.phone.trim() : access.phone || '',
          department: typeof updates.department === 'string' ? updates.department.trim() : access.department || '',
          address: typeof updates.address === 'string' ? updates.address.trim() : access.address || ''
        });
        localStorage.setItem(demoStaffAccessKey, JSON.stringify(access));
        writeActivity('Updated staff account', `${displayName} · ${email} · ${access.disabled ? 'Inactive' : 'Active'}`, currentSession);
        return { id, role: 'staff', displayName, email, status: access.disabled ? 'Inactive' : 'Active', ...access, lastActiveAt: readObject(lastActiveStorageKey, 'Account activity').staff || '', builtIn: true };
      }
      const staffAccounts = readStaffAccounts();
      const account = staffAccounts.find(item => item.id === id);
      if (!account) throw new Error('The staff account could not be found or cannot be changed.');
      const displayName = typeof updates.displayName === 'string' ? updates.displayName.trim() : account.displayName;
      const email = typeof updates.email === 'string' ? updates.email.trim().toLowerCase() : account.email;
      const status = updates.status === 'Inactive' ? 'Inactive' : updates.status === 'Active' ? 'Active' : account.status;
      const profile = {
        jobTitle: typeof updates.jobTitle === 'string' ? updates.jobTitle.trim() : account.jobTitle || '',
        phone: typeof updates.phone === 'string' ? updates.phone.trim() : account.phone || '',
        department: typeof updates.department === 'string' ? updates.department.trim() : account.department || '',
        address: typeof updates.address === 'string' ? updates.address.trim() : account.address || ''
      };
      if (!displayName || displayName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Enter a staff name and a valid email address.');
      }
      const demoStaffEmail = readObject(demoStaffAccessKey, 'Demo staff access').email || accounts.staff.email;
      if (email === demoStaffEmail || email === accounts.admin.email || email === accounts.patient.email ||
          staffAccounts.some(item => item.id !== id && item.email.toLowerCase() === email)) {
        throw new Error('An account already uses that email address.');
      }
      Object.assign(account, { displayName, email, status, ...profile, lastUpdatedAt: new Date().toISOString() });
      writeStaffAccounts(staffAccounts);
      writeActivity('Updated staff account', `${displayName} · ${status}`, currentSession);
      return {
        id, role: 'staff', displayName, email, status, ...profile,
        lastActiveAt: account.lastActiveAt || '', createdAt: account.createdAt || '',
        lastUpdatedAt: account.lastUpdatedAt || '', username: account.username || email,
        clinic: account.clinic || '', gender: account.gender || '', dob: account.dob || '', dateHired: account.dateHired || '',
        streetAddress: account.streetAddress || '', city: account.city || '', province: account.province || '',
        zipCode: account.zipCode || '', emergencyContactName: account.emergencyContactName || '',
        emergencyContactRelationship: account.emergencyContactRelationship || '',
        emergencyContactPhone: account.emergencyContactPhone || '', builtIn: false
      };
    },
    getPatientPortalAccount(patientId) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to view patient account information.');
      const account = accounts.patient.patientId === patientId ? accounts.patient : null;
      return account ? {
        patientId: account.patientId,
        displayName: account.displayName,
        email: account.email
      } : null;
    },
    async resetPatientPassword(patientId, password) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to reset patient passwords.');
      const account = accounts.patient.patientId === patientId ? accounts.patient : null;
      if (!account) throw new Error('No patient portal account is linked to this patient.');
      if (typeof password !== 'string' || password.length < 12 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
        throw new Error('Choose a password with at least 12 characters, including uppercase and lowercase letters, a number, and a special character.');
      }
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const verifier = await derivePassword(password, salt);
      const storedPasswords = readStoredPasswords();
      storedPasswords.patient = {
        salt: encodeBase64(salt),
        verifier: encodeBase64(verifier),
        iterations: passwordIterations
      };
      try {
        localStorage.setItem(passwordStorageKey, JSON.stringify(storedPasswords));
      } catch (error) {
        console.error('Could not save the patient password verifier.', error);
        throw new Error('The new patient password could not be saved in this browser.');
      }
      writeActivity('Reset patient password', `${account.displayName} · ${account.email}`, currentSession);
    },
    async resetStaffPassword(id, password) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to reset staff passwords.');
      let account;
      if (id === 'demo-staff') {
        const access = readObject(demoStaffAccessKey, 'Demo staff access');
        if (access.deleted) throw new Error('The staff account could not be found.');
        account = {
          id,
          displayName: access.displayName || accounts.staff.displayName,
          email: access.email || accounts.staff.email,
          passwordKey: 'staff'
        };
      } else {
        account = readStaffAccounts().find(item => item.id === id && item.role === 'staff');
      }
      if (!account) throw new Error('The staff account could not be found.');
      if (typeof password !== 'string' || password.length < 12 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
        throw new Error('Choose a password with at least 12 characters, including uppercase and lowercase letters, a number, and a special character.');
      }
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const verifier = await derivePassword(password, salt);
      const storedPasswords = readStoredPasswords();
      storedPasswords[account.passwordKey || account.id] = {
        salt: encodeBase64(salt),
        verifier: encodeBase64(verifier),
        iterations: passwordIterations
      };
      try {
        localStorage.setItem(passwordStorageKey, JSON.stringify(storedPasswords));
      } catch (error) {
        console.error('Could not save the staff password verifier.', error);
        throw new Error('The new staff password could not be saved in this browser.');
      }
      writeActivity('Reset staff password', `${account.displayName} · ${account.email}`, currentSession);
    },
    deleteStaffAccount(id) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to delete staff accounts.');
      if (id === 'demo-staff') {
        const access = readObject(demoStaffAccessKey, 'Demo staff access');
        if (access.deleted) throw new Error('The staff account could not be found.');
        access.disabled = true;
        access.deleted = true;
        localStorage.setItem(demoStaffAccessKey, JSON.stringify(access));
        const photos = readObject(profilePhotosStorageKey, 'Profile photos');
        delete photos.staff;
        localStorage.setItem(profilePhotosStorageKey, JSON.stringify(photos));
        writeActivity('Deleted staff account', `${accounts.staff.displayName} · ${accounts.staff.email}`, currentSession);
        return { id, displayName: accounts.staff.displayName, email: accounts.staff.email };
      }
      const staffAccounts = readStaffAccounts();
      const account = staffAccounts.find(item => item.id === id);
      if (!account) throw new Error('The staff account could not be found or cannot be deleted.');
      const nextAccounts = staffAccounts.filter(item => item.id !== id);
      const passwords = readStoredPasswords();
      delete passwords[account.passwordKey || account.id];
      localStorage.setItem(passwordStorageKey, JSON.stringify(passwords));
      writeStaffAccounts(nextAccounts);
      const photos = readObject(profilePhotosStorageKey, 'Profile photos');
      delete photos[id];
      localStorage.setItem(profilePhotosStorageKey, JSON.stringify(photos));
      writeActivity('Deleted staff account', `${account.displayName} · ${account.email}`, currentSession);
      return account;
    },
    logActivity(action, details) {
      const currentSession = readSession();
      if (!currentSession) throw new Error('A signed-in account is required to record activity.');
      writeActivity(action, details, currentSession);
    },
    listActivity() {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to view activity.');
      const entries = JSON.parse(localStorage.getItem(activityStorageKey) || '[]');
      if (!Array.isArray(entries)) throw new TypeError('The activity log must be an array.');
      return entries;
    },
    getProfilePhoto() {
      const currentSession = readSession();
      if (!currentSession) return '';
      return readObject(profilePhotosStorageKey, 'Profile photos')[identityKey(currentSession)] || '';
    },
    getStaffProfilePhoto(id) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to view staff photos.');
      return readObject(profilePhotosStorageKey, 'Profile photos')[id === 'demo-staff' ? 'staff' : id] || '';
    },
    setStaffProfilePhoto(id, dataUrl) {
      const currentSession = readSession();
      if (!currentSession || currentSession.role !== 'admin') throw new Error('Administrator access is required to update staff photos.');
      if (typeof dataUrl !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(dataUrl) || dataUrl.length > 3 * 1024 * 1024) {
        throw new Error('Choose a PNG, JPEG, or WebP image smaller than 2 MB.');
      }
      const photos = readObject(profilePhotosStorageKey, 'Profile photos');
      photos[id === 'demo-staff' ? 'staff' : id] = dataUrl;
      localStorage.setItem(profilePhotosStorageKey, JSON.stringify(photos));
      writeActivity('Updated staff profile photo', `Staff account ${id}`, currentSession);
    },
    async setProfilePhoto(file) {
      const currentSession = readSession();
      if (!currentSession || !file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
        throw new Error('Choose a PNG, JPEG, or WebP image smaller than 2 MB.');
      }
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('The profile photo could not be read.'));
        reader.readAsDataURL(file);
      });
      if (typeof dataUrl !== 'string') throw new Error('The profile photo could not be read.');
      const photos = readObject(profilePhotosStorageKey, 'Profile photos');
      photos[identityKey(currentSession)] = dataUrl;
      localStorage.setItem(profilePhotosStorageKey, JSON.stringify(photos));
      writeActivity('Updated profile photo', 'Changed account profile photo.', currentSession);
      initializeAccountMenu();
    },
    async signOut() {
      const response = await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
      if (!response.ok) throw new Error('The server could not end your sign-in session.');
      session = null;
      sessionStorage.removeItem(sessionKey);
      window.location.replace(loginUrl(requiredRole));
    },
    getSession: readSession
  };

  window.ClinicAuthReady = (async () => {
    try {
      const response = await fetch('/auth/me', { credentials: 'same-origin' });
      if (response.status === 401) {
        sessionStorage.removeItem(sessionKey);
        if (!isLoginPage) {
          document.documentElement.classList.add('auth-redirecting');
          window.location.replace(loginUrl(requiredRole));
        }
        return false;
      }
      if (!response.ok) throw new Error(`Account verification failed (${response.status}).`);
      const account = await response.json();
      if (!['admin', 'staff', 'patient'].includes(account.role) || account.authProvider !== 'google') {
        throw new Error('The server returned an invalid clinic account.');
      }
      session = { ...account, termsVersion };
      sessionStorage.setItem(sessionKey, JSON.stringify(session));
      initializeAccountMenu();
      if (isLoginPage) {
        goToRole(session.role);
        return false;
      }
      if (session.role !== requiredRole) {
        window.location.replace(loginUrl(requiredRole));
        return false;
      }
      return true;
    } catch (error) {
      console.error('Could not verify the Google sign-in session.', error);
      session = null;
      sessionStorage.removeItem(sessionKey);
      if (!isLoginPage) {
        document.documentElement.classList.add('auth-redirecting');
        window.location.replace(loginUrl(requiredRole));
      }
      return false;
    }
  })();

  document.addEventListener('click', event => {
    const clickedElement = event.target instanceof Element ? event.target : null;
    if (!clickedElement) return;

    const actionTarget = clickedElement.closest('[data-action]');
    if (accountMenu && !accountMenu.contains(clickedElement)) closeAccountMenu();
    if (!actionTarget) return;

    if (actionTarget.dataset.action === 'toggle-account-menu') {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccountMenu();
      return;
    }

    if (actionTarget.dataset.action === 'choose-profile-photo') {
      accountMenu?.querySelector('[data-profile-photo-input]')?.click();
      return;
    }

    if (actionTarget.dataset.action === 'signout') {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeAccountMenu();
      if (!signOutDialog) {
        console.error('The sign-out confirmation dialog is missing.');
        return;
      }
      signOutDialog.showModal();
      return;
    }

    if (actionTarget.dataset.action === 'cancel-signout') {
      signOutDialog?.close();
      return;
    }

    if (actionTarget.dataset.action === 'confirm-signout') {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.ClinicAuth.signOut().catch(error => {
        console.error('Could not end the sign-in session.', error);
        window.alert(error.message || 'The sign-in session could not be ended.');
      });
      return;
    }

    if (actionTarget.dataset.action === 'notifications' || actionTarget.dataset.action === 'help') {
      closeAccountMenu();
    }
  });

  document.addEventListener('change', event => {
    const input = event.target instanceof HTMLInputElement && event.target.matches('[data-profile-photo-input]') ? event.target : null;
    if (!input || !input.files?.[0]) return;
    window.ClinicAuth.setProfilePhoto(input.files[0]).catch(error => {
      console.error('Could not update the profile photo.', error);
      window.alert(error.message || 'The profile photo could not be saved.');
    }).finally(() => { input.value = ''; });
  });

  window.addEventListener('storage', event => {
    if (event.key === profilePhotosStorageKey) initializeAccountMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && accountMenuPanel && !accountMenuPanel.hidden) {
      closeAccountMenu(true);
    }
  });
})();
