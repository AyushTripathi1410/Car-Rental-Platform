// Fill the table on an admin page. toCells turns one record into a list of cell values.
async function showTable(url, toCells) {
  const body = document.getElementById('rows');
  const columns = document.querySelectorAll('th').length;
  const messageRow = (text) => el('tr', {}, el('td', { colSpan: columns, textContent: text }));

  try {
    const records = await api('GET', url);
    const rows = records.map((record) => el('tr', {}, ...toCells(record).map((value) => el('td', {}, value ?? ''))));
    body.replaceChildren(...(rows.length ? rows : [messageRow('Nothing here yet')]));
  } catch (err) {
    body.replaceChildren(messageRow(err.message));
  }
}

// A button that calls the backend, shows the answer and reloads the table
function actionButton(label, method, url, question) {
  const button = el('button', { type: 'button', textContent: label });
  button.addEventListener('click', async () => {
    if (question && !confirm(question)) return;
    button.disabled = true;
    try {
      const { message } = await api(method, url);
      alert(message);
    } catch (err) {
      alert(err.message);
    }
    location.reload();
  });
  return button;
}
