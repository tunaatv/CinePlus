// Configuración
const ROWS = 8;
const COLS = 12;
let PRICE = 0; // Se establecerá dinámicamente según la película
let movieData = null; // Almacenará los datos de la película

// Estado
let selectedSeats = new Set();
let busySeats = new Set(['A1', 'A2', 'B5', 'C7', 'C8', 'E10', 'F3', 'G11', 'G12']);

// Utilidades
function seatCode(row, col) {
  return String.fromCharCode(65 + row) + (col + 1);
}

function money(amount) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(amount);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Función para obtener parámetros de la URL
function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

// Función para cargar datos de películas desde localStorage
function getMoviesFromStorage() {
  try {
    const movies = localStorage.getItem('cp_movies_v1');
    return movies ? JSON.parse(movies) : [];
  } catch (error) {
    console.error('Error al cargar películas:', error);
    return [];
  }
}

// Inicialización
function init() {
  // Obtener ID de la película desde la URL
  const movieId = getQueryParam('id');
  
  if (!movieId) {
    showAlert('No se ha seleccionado una película', 'danger');
    return;
  }
  
  // Cargar datos de la película
  const movies = getMoviesFromStorage();
  movieData = movies.find(m => m.id === movieId);
  
  if (!movieData) {
    showAlert('Película no encontrada', 'danger');
    return;
  }
  
  // Actualizar UI con datos de la película
  document.getElementById('movieTitle').textContent = movieData.title;
  document.getElementById('movieInfo').textContent = 
    `${movieData.genre} · ${movieData.duration} min · ${money(movieData.price)}`;
  document.getElementById('moviePoster').src = movieData.poster;
  document.getElementById('moviePoster').alt = movieData.title;
  document.getElementById('precioUnit').textContent = money(movieData.price);
  
  PRICE = movieData.price; // Establecer precio dinámico

  // Configurar fecha mínima
  document.getElementById('fecha').min = todayISO();
  document.getElementById('fecha').value = todayISO();

  // Eventos
  document.getElementById('fecha').addEventListener('change', updateSummary);
  document.getElementById('hora').addEventListener('change', updateSummary);
  document.getElementById('btnAgregar').addEventListener('click', addToCart);

  // Renderizar asientos
  renderSeats();
  updateSummary();
}

function renderSeats() {
  const seatMap = document.getElementById('seatMap');
  seatMap.innerHTML = '';

  for (let row = 0; row < ROWS; row++) {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'seat-row';

    // Etiqueta de fila
    const label = document.createElement('div');
    label.className = 'row-label';
    label.textContent = String.fromCharCode(65 + row);
    rowDiv.appendChild(label);

    // Container de asientos con pasillo
    const seatsContainer = document.createElement('div');
    seatsContainer.className = 'seats-container';

    // Asientos izquierda (1-5)
    const leftSeats = document.createElement('div');
    leftSeats.className = 'seats-left';
    for (let col = 0; col < 5; col++) {
      leftSeats.appendChild(createSeat(row, col));
    }
    seatsContainer.appendChild(leftSeats);

    // Pasillo
    const aisle = document.createElement('div');
    aisle.className = 'aisle';
    seatsContainer.appendChild(aisle);

    // Asientos derecha (6-12)
    const rightSeats = document.createElement('div');
    rightSeats.className = 'seats-right';
    for (let col = 5; col < COLS; col++) {
      rightSeats.appendChild(createSeat(row, col));
    }
    seatsContainer.appendChild(rightSeats);

    rowDiv.appendChild(seatsContainer);
    seatMap.appendChild(rowDiv);
  }
}

function createSeat(row, col) {
  const code = seatCode(row, col);
  const seat = document.createElement('button');
  seat.type = 'button';
  seat.className = 'seat';
  seat.textContent = code;
  seat.setAttribute('data-seat', code);

  if (busySeats.has(code)) {
    seat.classList.add('busy');
    seat.disabled = true;
  } else {
    seat.classList.add('free');
    seat.addEventListener('click', () => toggleSeat(seat, code));
  }

  return seat;
}

function toggleSeat(seatElement, code) {
  if (seatElement.classList.contains('busy')) return;

  if (selectedSeats.has(code)) {
    // Deseleccionar
    selectedSeats.delete(code);
    seatElement.classList.remove('selected');
    seatElement.classList.add('free');
  } else {
    // Seleccionar
    selectedSeats.add(code);
    seatElement.classList.remove('free');
    seatElement.classList.add('selected');
  }

  updateSummary();
}

function updateSummary() {
  const date = document.getElementById('fecha').value;
  const time = document.getElementById('hora').value;
  const selectedCount = selectedSeats.size;
  const total = selectedCount * PRICE;

  // Actualizar resumen
  document.getElementById('resumenFuncion').textContent = `${date} · ${time}`;
  document.getElementById('precioUnit').textContent = money(PRICE);
  document.getElementById('totalSel').textContent = money(total);
  
  // Actualizar contador del carrito en el navbar
  const cartCountElement = document.getElementById('cartCount');
  if (cartCountElement) {
    cartCountElement.textContent = selectedCount;
  }

  // Actualizar lista de asientos
  if (selectedCount > 0) {
    const sortedSeats = Array.from(selectedSeats).sort();
    document.getElementById('listaAsientos').textContent = sortedSeats.join(', ');
    document.getElementById('btnAgregar').disabled = false;
  } else {
    document.getElementById('listaAsientos').textContent = 'Ninguno';
    document.getElementById('btnAgregar').disabled = true;
  }
}

function addToCart() {
  if (selectedSeats.size === 0) {
    showAlert('Selecciona al menos un asiento', 'warning');
    return;
  }

  const date = document.getElementById('fecha').value;
  const time = document.getElementById('hora').value;
  const selectedArray = Array.from(selectedSeats).sort();

  // Obtener carrito actual
  let cart = [];
  try {
    const cartData = localStorage.getItem('cp_cart_v1');
    cart = cartData ? JSON.parse(cartData) : [];
  } catch (error) {
    console.error('Error al cargar carrito:', error);
    cart = [];
  }
  
  // Agregar nueva entrada al carrito
  cart.push({
    movieId: movieData.id,
    movieTitle: movieData.title,
    date: date,
    time: time,
    price: PRICE,
    seats: selectedArray
  });
  
  // Guardar carrito actualizado
  try {
    localStorage.setItem('cp_cart_v1', JSON.stringify(cart));
    
    // Actualizar contador de carrito
    const cartCountElement = document.getElementById('cartCount');
    if (cartCountElement) {
      const totalItems = cart.reduce((acc, item) => acc + item.seats.length, 0);
      cartCountElement.textContent = totalItems;
    }
  } catch (error) {
    console.error('Error al guardar carrito:', error);
    showAlert('Error al agregar al carrito', 'danger');
    return;
  }

  // Generar boleto
  generateTicket(selectedArray, date, time);

  // Marcar asientos como ocupados
  selectedArray.forEach(seat => busySeats.add(seat));

  // Limpiar selección
  selectedSeats.clear();

  // Volver a renderizar
  renderSeats();
  updateSummary();

  showAlert(`¡${selectedArray.length} boleto(s) agregado(s) al carrito!`, 'success');
}

function generateTicket(seats, date, time) {
  const ticketContent = [
    '=================================',
    '        🎬 CINEPLUS TICKET',
    '=================================',
    '',
    `PELÍCULA: ${movieData.title}`,
    `GÉNERO: ${movieData.genre}`,
    `DURACIÓN: ${movieData.duration} min`,
    '',
    `FECHA: ${date}`,
    `HORA: ${time}`,
    `SALA: Premium`,
    '',
    `ASIENTOS: ${seats.join(', ')}`,
    `CANTIDAD: ${seats.length} boleto(s)`,
    `PRECIO UNITARIO: ${money(movieData.price)}`,
    `TOTAL: ${money(seats.length * movieData.price)}`,
    '',
    '=================================',
    `GENERADO: ${new Date().toLocaleString('es-MX')}`,
    `ID TRANSACCIÓN: ${Date.now()}`,
    '=================================',
    '',
    '¡Gracias por elegir CinePlus!',
    'Presenta este boleto en la entrada.',
    'Disfruta tu función.'
  ].join('\n');

  // Crear y descargar archivo
  const blob = new Blob([ticketContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CinePlus-Boleto-${date}-${time.replace(':', '')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function showAlert(message, type = 'info') {
  const alertBox = document.getElementById('alertBox');
  alertBox.className = `alert alert-${type}`;
  alertBox.textContent = message;
  alertBox.style.display = 'block';

  setTimeout(() => {
    alertBox.style.display = 'none';
  }, 3000);
}

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', init);