const password = document.getElementById('password');
const message = document.getElementById('message');

// Live checklist while typing the password
password.addEventListener('focus', () => (message.hidden = false));
password.addEventListener('blur', () => (message.hidden = true));
password.addEventListener('input', () => {
  for (const line of message.querySelectorAll('[data-rule]')) {
    line.classList.toggle('valid', new RegExp(line.dataset.rule).test(password.value));
  }
});

// Only digits in the phone number
const phone = document.getElementById('phone');
phone.addEventListener('input', () => (phone.value = phone.value.replace(/\D/g, '')));

onSubmit(document.getElementById('register'), async (form) => {
  const data = formData(form);
  if (data.password !== data.confirmPassword) throw new Error('PASSWORD DID NOT MATCH');
  await api('POST', '/api/register', data);
  alert('Registration Successful. Press ok to login');
  location.replace('/');
});
