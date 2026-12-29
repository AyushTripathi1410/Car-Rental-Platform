// Helpers shared by every page

// Call the backend. Throws an Error holding the server's message when it fails.
async function api(method, url, body) {
  const options = { method };
  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;

  if (data.login) location.replace(data.login); // the session has ended
  throw new Error(data.error || 'Something went wrong. Please try again.');
}

// Run an async handler when a form is submitted; block double clicks and show errors
function onSubmit(form, handler) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      await handler(form);
    } catch (err) {
      alert(err.message);
    } finally {
      button.disabled = false;
    }
  });
}

const formData = (form) => Object.fromEntries(new FormData(form));

// Create an element. Text is set with textContent, so user input can never run as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const rupees = (amount) => `₹${Number(amount).toLocaleString('en-IN')}/-`;

document.querySelectorAll('[data-logout]').forEach((button) => {
  button.addEventListener('click', async () => {
    try {
      await api('POST', '/api/logout');
      location.replace('/');
    } catch (err) {
      alert(err.message);
    }
  });
});

// Show the logged-in user's name where the page has a place for it
const nameSlot = document.querySelector('[data-username]');
if (nameSlot) {
  api('GET', '/api/me')
    .then((user) => (nameSlot.textContent = `${user.firstName} ${user.lastName}`))
    .catch(() => {});
}
