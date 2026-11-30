const HOME = 'eli.html'; // where to go after login
const recovering = location.hash.includes('type=recovery'); // arrived from a reset-password email

const $ = id => document.getElementById(id);
const cfg = window.SUPABASE_CONFIG || {};
const configured = !!(cfg.url && cfg.key && !cfg.url.startsWith('YOUR_') && window.supabase);
const sb = configured ? window.supabase.createClient(cfg.url, cfg.key) : null;

const forms = { login: $('login-form'), signup: $('signup-form'), reset: $('reset-form') };
const tabs = { login: $('login-tab-btn'), signup: $('signup-tab-btn') };

if (!configured) $('config-warning').hidden = false;

// ---------- helpers ----------
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function safeNext() { // only allow redirects to pages on this site
  const n = new URLSearchParams(location.search).get('next');
  return n && /^[\w\-./]+(\?[\w\-=&%.]*)?$/.test(n) && !n.startsWith('//') ? n : HOME;
}
function setError(id, msg) {
  const input = $(id), out = $(id + '-error');
  if (out) out.textContent = msg || '';
  if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}
function message(id, text, type = 'error') {
  const el = $(id); el.textContent = text; el.className = 'form-message ' + (text ? type : '');
}
function clearAll() {
  document.querySelectorAll('.error-message').forEach(e => (e.textContent = ''));
  document.querySelectorAll('input').forEach(i => i.setAttribute('aria-invalid', 'false'));
  document.querySelectorAll('.form-message').forEach(m => { m.textContent = ''; m.className = 'form-message'; });
}
function busy(btn, on) {
  btn.disabled = on; btn.classList.toggle('loading', on);
}
function show(name) {
  Object.entries(forms).forEach(([k, f]) => f.classList.toggle('hidden', k !== name));
  Object.entries(tabs).forEach(([k, t]) => {
    t.classList.toggle('active', k === name);
    t.setAttribute('aria-selected', k === name);
  });
  document.querySelector('.tabs').classList.toggle('hidden', name === 'reset');
  clearAll();
}
function friendly(err) {
  const m = (err.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'Wrong email or password.';
  if (m.includes('not confirmed')) return 'Please confirm your email first. Check your inbox.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
  if (m.includes('already registered')) return 'An account with this email already exists. Try logging in.';
  if (m.includes('fetch') || m.includes('network')) return 'Network problem. Check your connection and try again.';
  return err.message || 'Something went wrong. Please try again.';
}
function needConfig(msgId) {
  if (configured) return false;
  message(msgId, 'This site is not connected to Supabase yet.'); return true;
}

// ---------- tabs / password toggles ----------
tabs.login.onclick = () => show('login');
tabs.signup.onclick = () => show('signup');
if (location.hash === '#signup') show('signup');

document.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => {
  const input = $(b.dataset.toggle), showing = input.type === 'text';
  input.type = showing ? 'password' : 'text';
  b.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  b.firstElementChild.className = showing ? 'fa-regular fa-eye' : 'fa-regular fa-eye-slash';
});

// ---------- password strength ----------
function strength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(s, 4);
}
$('signup-password').addEventListener('input', e => {
  const p = e.target.value, s = p ? Math.max(1, strength(p)) : 0;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#c0392b', '#e67e22', '#c9a100', '#1e7d4f'];
  $('meter-bar').style.width = s * 25 + '%';
  $('meter-bar').style.background = colors[s];
  $('meter-text').textContent = s ? 'Password strength: ' + labels[s] : '';
});

// ---------- login ----------
forms.login.addEventListener('submit', async e => {
  e.preventDefault(); clearAll();
  const email = $('login-email').value.trim(), password = $('login-password').value;
  const ok = setError('login-email', !email ? 'Enter your email.' : !isEmail(email) ? 'Enter a valid email.' : '')
           & setError('login-password', password ? '' : 'Enter your password.');
  if (!ok || needConfig('login-message')) return;
  busy($('login-btn'), true);
  try {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return message('login-message', friendly(error));
    message('login-message', 'Welcome back! Redirecting…', 'success');
    setTimeout(() => (location.href = safeNext()), 600);
  } catch (err) { message('login-message', friendly(err)); }
  finally { busy($('login-btn'), false); }
});

// ---------- sign up ----------
forms.signup.addEventListener('submit', async e => {
  e.preventDefault(); clearAll();
  const username = $('signup-username').value.trim(), email = $('signup-email').value.trim();
  const password = $('signup-password').value, confirm = $('signup-confirm-password').value;
  const ok = setError('signup-username', username.length < 3 ? 'Username must be at least 3 characters.' : '')
    & setError('signup-email', !email ? 'Enter your email.' : !isEmail(email) ? 'Enter a valid email.' : '')
    & setError('signup-password', password.length < 8 ? 'Use at least 8 characters.' : '')
    & setError('signup-confirm-password', password !== confirm ? 'Passwords do not match.' : '');
  if (!ok || needConfig('signup-message')) return;
  busy($('signup-btn'), true);
  try {
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
    if (error) return message('signup-message', friendly(error));
    if (data.user && data.user.identities && data.user.identities.length === 0)
      return message('signup-message', 'An account with this email already exists. Try logging in.');
    if (data.session) { // email confirmation is off: already logged in
      message('signup-message', 'Account created! Redirecting…', 'success');
      return setTimeout(() => (location.href = safeNext()), 700);
    }
    message('signup-message', 'Account created! Check your email to confirm, then log in.', 'success');
    setTimeout(() => { show('login'); $('login-email').value = email; forms.signup.reset(); $('meter-bar').style.width = 0; }, 2200);
  } catch (err) { message('signup-message', friendly(err)); }
  finally { busy($('signup-btn'), false); }
});

// ---------- forgot / reset password ----------
$('forgot-btn').onclick = async () => {
  clearAll();
  const email = $('login-email').value.trim();
  if (!setError('login-email', !email ? 'Enter your email above first.' : !isEmail(email) ? 'Enter a valid email.' : '') || needConfig('login-message')) return;
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  error ? message('login-message', friendly(error))
        : message('login-message', 'If that email has an account, a reset link is on its way.', 'success');
};
forms.reset.addEventListener('submit', async e => {
  e.preventDefault(); clearAll();
  const p = $('reset-password').value;
  if (!setError('reset-password', p.length < 8 ? 'Use at least 8 characters.' : '')) return;
  busy($('reset-btn'), true);
  const { error } = await sb.auth.updateUser({ password: p });
  busy($('reset-btn'), false);
  if (error) return message('reset-message', friendly(error));
  message('reset-message', 'Password updated! Redirecting…', 'success');
  setTimeout(() => (location.href = HOME), 800);
});

// ---------- session ----------
if (sb) {
  sb.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') show('reset'); });
  sb.auth.getSession().then(({ data }) => {
    if (data.session && !recovering) location.href = safeNext();
  });
}