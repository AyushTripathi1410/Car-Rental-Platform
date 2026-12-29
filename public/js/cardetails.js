const list = document.getElementById('cars');

const line = (label, value) => el('h2', {}, `${label} : `, el('span', { textContent: value }));

function carBox(car) {
  return el(
    'div',
    { className: 'box' },
    el('img', { src: `/images/${car.image}`, alt: car.name }),
    el(
      'div',
      {},
      el('h1', { textContent: car.name }),
      line('Fuel Type', car.fuelType),
      line('CAPACITY', car.capacity),
      line('Rent Per Day', rupees(car.price)),
      el('a', { className: 'btn', href: `/booking.html?id=${car._id}`, textContent: 'book' })
    )
  );
}

api('GET', '/api/cars')
  .then((cars) => {
    list.replaceChildren(...cars.map(carBox));
    if (!cars.length) list.append(el('p', { className: 'empty', textContent: 'All our cars are rented out right now. Please check again soon.' }));
  })
  .catch((err) => list.replaceChildren(el('p', { className: 'empty', textContent: err.message })));
