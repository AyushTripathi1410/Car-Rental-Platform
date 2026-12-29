let bookingId;

// Show the price of the newest booking
api('GET', '/api/bookings/latest')
  .then((booking) => {
    if (booking.paid) return location.replace('/bookingstatus.html');
    bookingId = booking._id;
    document.getElementById('total').textContent = rupees(booking.price);
  })
  .catch((err) => {
    alert(err.message);
    location.replace('/cardetails.html');
  });

// Card number: groups of four and the logo of the card company
const BRANDS = [
  [/^4/, 'fab fa-cc-visa'],
  [/^(5[1-5]|2[2-7])/, 'fab fa-cc-mastercard'],
  [/^3[47]/, 'fab fa-cc-amex'],
  [/^3[068]/, 'fab fa-cc-diners-club'],
  [/^35/, 'fab fa-cc-jcb'],
  [/^6(011|4[4-9]|5)/, 'fab fa-cc-discover'],
];
const cardNumber = document.getElementById('cardNumber');
cardNumber.addEventListener('input', () => {
  const digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
  cardNumber.value = digits.replace(/(\d{4})(?=\d)/g, '$1-');
  const brand = BRANDS.find(([pattern]) => pattern.test(digits));
  document.getElementById('cardBrand').className = brand ? brand[1] : '';
});

// Expiry date: add the "/" after the month
const expiry = document.getElementById('expiry');
expiry.addEventListener('input', () => {
  const digits = expiry.value.replace(/\D/g, '').slice(0, 4);
  expiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

const cvv = document.getElementById('cvv');
cvv.addEventListener('input', () => (cvv.value = cvv.value.replace(/\D/g, '')));

onSubmit(document.getElementById('payment'), async (form) => {
  await api('POST', '/api/payments', { ...formData(form), bookingId });
  location.replace('/paymentsuccess.html');
});
