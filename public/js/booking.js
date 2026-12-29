const carId = new URLSearchParams(location.search).get('id');

api('GET', `/api/cars/${encodeURIComponent(carId)}`)
  .then((car) => (document.getElementById('carName').textContent = car.name))
  .catch((err) => {
    alert(err.message);
    location.replace('/cardetails.html');
  });

// Date as YYYY-MM-DD in the visitor's own time zone
function localDate(daysFromToday) {
  const day = new Date();
  day.setDate(day.getDate() + daysFromToday);
  const pad = (number) => String(number).padStart(2, '0');
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

// As in the original project, a car is booked for today and returned on a later day
const bookDate = document.getElementById('bookDate');
bookDate.min = bookDate.max = bookDate.value = localDate(0);
document.getElementById('returnDate').min = localDate(1);

onSubmit(document.getElementById('booking'), async (form) => {
  await api('POST', '/api/bookings', { ...formData(form), carId });
  location.href = '/payment.html';
});
