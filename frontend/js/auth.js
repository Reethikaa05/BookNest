(function () {
  if (Auth.isLoggedIn()) {
    window.location.href = 'dashboard.html';
    return;
  }

  const tabs = document.querySelectorAll('.tab-switch button');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const formTitle = document.getElementById('formTitle');
  const formSub = document.getElementById('formSub');
  const alertBox = document.getElementById('authAlert');

  function showAlert(msg) {
    alertBox.textContent = msg;
    alertBox.classList.add('show');
  }
  function hideAlert() {
    alertBox.classList.remove('show');
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      hideAlert();
      if (tab.dataset.tab === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        formTitle.textContent = 'Welcome back';
        formSub.textContent = 'Sign in to manage services & bookings.';
      } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        formTitle.textContent = 'Create your account';
        formSub.textContent = 'Set up access to manage services & bookings.';
      }
    });
  });

  document.getElementById('fillDemo').addEventListener('click', () => {
    tabs[0].click();
    document.getElementById('loginEmail').value = 'admin@en2h.com';
    document.getElementById('loginPassword').value = 'Admin@123';
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const session = await API.login({
        email: document.getElementById('loginEmail').value.trim(),
        password: document.getElementById('loginPassword').value,
      });
      Auth.save(session);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showAlert(err.message || 'Login failed');
      btn.disabled = false;
      btn.textContent = 'Sign in';
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();
    const btn = document.getElementById('registerBtn');
    btn.disabled = true;
    btn.textContent = 'Creating account…';
    try {
      const session = await API.register({
        name: document.getElementById('regName').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        password: document.getElementById('regPassword').value,
      });
      Auth.save(session);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showAlert(err.message || 'Registration failed');
      btn.disabled = false;
      btn.textContent = 'Create account';
    }
  });
})();
