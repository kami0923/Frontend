// Shared by the login and signup pages. Nothing here sends or saves what is typed.

const form = document.querySelector('form');
const message = document.getElementById('message');
const doorway = document.querySelector('.doorway');
const steps = document.getElementById('steps');
const fields = [...form.querySelectorAll('input, select, textarea')];
const isSignup = form.id === 'signup';

const PASSWORD_RULES = {
  length: (v) => v.length >= 8,
  letter: (v) => /\p{L}/u.test(v),
  number: (v) => /\d/.test(v),
};

// Local date, because toISOString() can give yesterday or tomorrow.
function today() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

const CHECKS = {
  username: (v) => {
    if (!isSignup) return '';
    if (v.length < 3) return 'Use at least 3 characters.';
    return /^[\w.-]+$/.test(v) ? '' : 'Use only letters, numbers, dots, dashes and underscores.';
  },
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.'),
  phone: (v) => {
    const digits = v.replace(/\D/g, '').length;
    return /^\+?[\d\s()-]+$/.test(v) && digits >= 7 && digits <= 15
      ? ''
      : 'Enter a phone number with 7 to 15 digits, such as +92 300 1234567.';
  },
  dob: (v) => (v < '1900-01-01' || v > today() ? 'Enter a date between 1900 and today.' : ''),
  password: (v) =>
    !isSignup || Object.values(PASSWORD_RULES).every((rule) => rule(v))
      ? ''
      : 'Use at least 8 characters, with a letter and a number.',
};

// Returns the problem with a field in words, or an empty string when it is fine.
function problemWith(field) {
  // A half-typed date reads as empty, so ask the browser about it first.
  if (field.validity.badInput) return 'Enter a full, valid date.';
  // Spaces can be a real part of a password, so only other fields are trimmed.
  const value = field.id === 'password' ? field.value : field.value.trim();
  if (!value) return field.dataset.missing;
  return CHECKS[field.id]?.(value) ?? '';
}

function showProblem(field) {
  const problem = problemWith(field);
  document.getElementById(`${field.id}-error`).textContent = problem;
  field.setAttribute('aria-invalid', String(Boolean(problem)));
  return problem;
}

function updateDoor() {
  const done = fields.filter((field) => !problemWith(field)).length;
  doorway.style.setProperty('--open', (0.06 + 0.94 * (done / fields.length)).toFixed(3));
  steps.textContent = done === fields.length ? 'Everything is filled in' : `${done} of ${fields.length} filled in`;
}

function showMessage(kind, title, text) {
  const strong = document.createElement('strong');
  const p = document.createElement('p');
  strong.textContent = title;
  p.textContent = text;
  message.className = `message ${kind}`;
  message.replaceChildren(strong, p);
  message.hidden = false;
}

for (const field of fields) {
  // Check when the person leaves a field, then keep the message current as they fix it.
  field.addEventListener('blur', () => {
    if (field.value || field.validity.badInput) showProblem(field);
  });
  field.addEventListener('input', () => {
    message.hidden = true;
    if (field.getAttribute('aria-invalid') === 'true') showProblem(field);
    updateDoor();
  });
}

const password = document.getElementById('password');
const toggle = document.getElementById('toggle-password');
toggle.hidden = false;
toggle.addEventListener('click', () => {
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  toggle.textContent = show ? 'Hide' : 'Show';
  toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
});

const caps = document.getElementById('caps');
password.addEventListener('keyup', (event) => {
  caps.hidden = !event.getModifierState?.('CapsLock');
});
password.addEventListener('blur', () => {
  caps.hidden = true;
});

if (isSignup) {
  document.getElementById('dob').max = today();
  password.addEventListener('input', () => {
    for (const [name, rule] of Object.entries(PASSWORD_RULES)) {
      document.getElementById(`rule-${name}`).classList.toggle('met', rule(password.value));
    }
  });
}

form.noValidate = true;
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const wrong = fields.filter(showProblem);
  if (wrong.length) {
    showMessage(
      'bad',
      wrong.length === 1 ? 'One field needs your attention' : `${wrong.length} fields need your attention`,
      'Each one is marked in the form.'
    );
    wrong[0].focus();
    return;
  }
  showMessage(
    'good',
    'Every field passed its check',
    isSignup
      ? 'This is a front-end demo, so no account was created and nothing was sent or saved.'
      : 'This is a front-end demo, so you were not logged in and nothing was sent or saved.'
  );
  message.scrollIntoView({ block: 'nearest' });
});

// Browsers may restore or autofill values, so read them once the page has settled.
window.addEventListener('pageshow', updateDoor);
updateDoor();
