(() => {
  const signup = new URLSearchParams(location.search).get('mode') === 'register';
  const login = document.getElementById('login-form');
  const register = document.getElementById('register-form');
  login.hidden = signup;
  register.hidden = !signup;
  document.getElementById('register-link').hidden = signup;
  document.getElementById('login-link').hidden = !signup;
  if (signup) {
    document.getElementById('account-auth-title').textContent = 'Регистрация';
    document.querySelector('.account-auth-intro').textContent = 'Создайте аккаунт, чтобы открыть личный кабинет.';
    document.getElementById('account-mode-path').textContent = 'account / register';
  }

  for (const [form, feedback] of [[login, 'login-feedback'], [register, 'register-feedback']]) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const english = document.documentElement.lang === 'en';
      const message = form === login
        ? (english ? 'Sign-in is unavailable on GitHub Pages.' : 'Вход недоступен на GitHub Pages.')
        : (english ? 'Registration is unavailable on GitHub Pages.' : 'Регистрация недоступна на GitHub Pages.');
      const status = document.getElementById(feedback);
      status.setAttribute('data-error', '');
      status.textContent = message;
      form.querySelector('input[type=password]').value = '';
    });
  }
})();
