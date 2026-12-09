const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const termsAccepted = document.getElementById('termsAccepted');
const termsStatus = document.getElementById('termsStatus');
const termsDialog = document.getElementById('termsDialog');
const roleButtons = [...document.querySelectorAll('[data-role]')];
const submitButton = document.getElementById('googleSignIn');
const requestedRole = new URLSearchParams(window.location.search).get('role');
let selectedRole = ['staff', 'admin', 'patient'].includes(requestedRole) ? requestedRole : 'staff';

function resetTermsAcknowledgement() {
  termsAccepted.checked = false;
  termsAccepted.disabled = false;
  termsAccepted.required = true;
  termsStatus.textContent = 'Required for every sign-in.';
}

function updateRoleSelection() {
  const roleLabels = { staff: 'Staff', admin: 'Admin', patient: 'Patient' };
  document.getElementById('loginPageLabel').textContent = `${roleLabels[selectedRole]} login`;
  document.getElementById('loginTitle').textContent = selectedRole === 'staff'
    ? 'Welcome back'
    : `Sign in to your ${roleLabels[selectedRole].toLowerCase()} account`;
  roleButtons.forEach(button => {
    const selected = button.dataset.role === selectedRole;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  loginError.hidden = true;
  loginError.textContent = '';
  resetTermsAcknowledgement();
}

const authErrors = {
  'not-authorized': 'This Google account has not been assigned an active clinic portal. Contact your clinic administrator.',
  'role-mismatch': 'This Google account is assigned to a different portal. Choose the correct portal and try again.',
  'pending-approval': 'Your portal access is waiting for email confirmation. Open the confirmation email the clinic sent to this Google address, or ask the clinic to send it again.',
  'sign-in-expired': 'Your sign-in attempt expired. Please try again.'
};
const authError = new URLSearchParams(window.location.search).get('error');
if (authErrors[authError]) {
  loginError.textContent = authErrors[authError];
  loginError.hidden = false;
}

window.addEventListener('pageshow', resetTermsAcknowledgement);

roleButtons.forEach(button => {
  button.addEventListener('click', () => {
    selectedRole = button.dataset.role;
    updateRoleSelection();
  });
});

function closeTermsDialog() {
  termsDialog.close();
}

document.getElementById('openTerms').addEventListener('click', () => termsDialog.showModal());
document.getElementById('closeTerms').addEventListener('click', closeTermsDialog);
document.getElementById('doneTerms').addEventListener('click', closeTermsDialog);

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginError.hidden = true;
  submitButton.disabled = true;
  try {
    const response = await fetch('/auth/google/start', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: selectedRole, termsAccepted: termsAccepted.checked })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Could not start Google sign-in (${response.status}).`);
    window.location.assign(result.authorizationUrl);
  } catch (error) {
    loginError.textContent = error.message || 'Google sign-in could not be started. Please try again.';
    loginError.hidden = false;
    submitButton.disabled = false;
  }
});

updateRoleSelection();
