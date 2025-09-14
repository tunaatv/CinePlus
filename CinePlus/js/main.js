/*Utilidades*/
const LS_MOVIES = 'cp_movies_v1';
const LS_CART   = 'cp_cart_v1';
const LS_TAKEN  = 'cp_taken_v1'; // { "<movieId>|YYYY-MM-DD|HH:mm": ["A1","A2", ...] }

const $ = (sel,root=document)=>root.querySelector(sel);
const $$= (sel,root=document)=>[...root.querySelectorAll(sel)];

const money = n => n.toLocaleString('es-MX',{style:'currency',currency:'MXN'});
const todayISO = () => new Date().toISOString().slice(0,10);
const showKey = (movieId, date, time) => `${movieId}|${date}|${time}`;

/*Storage*/
const getMovies = () => JSON.parse(localStorage.getItem(LS_MOVIES)||'[]');
const saveMovies= v => localStorage.setItem(LS_MOVIES, JSON.stringify(v));
const getCart   = () => JSON.parse(localStorage.getItem(LS_CART)||'[]');
const saveCart  = v => localStorage.setItem(LS_CART, JSON.stringify(v));
const getTaken  = () => JSON.parse(localStorage.getItem(LS_TAKEN)||'{}');
const saveTaken = v => localStorage.setItem(LS_TAKEN, JSON.stringify(v));

/*Películas*/
function seedIfEmpty(){
  const movies = [
  { id:'el-conjuro-4', title:'El Conjuro 4', genre:'Terror', duration:112, price:95,
    poster:'img/posters/el-conjuro-4.jpg', trailer:'nXObaGjH4Pc', // sin tráiler = ocultar iframe
    synopsis:'La familia Warren enfrenta el caso más oscuro de posesión y engaño.' },

  { id:'demon-slayer-castillo-infinito', title:'Demon Slayer: Kimetsu no Yaiba – Castillo Infinito', genre:'Anime', duration:115, price:90,
    poster:'img/posters/demon-slayer-castillo-infinito.jpg', trailer:'1iBnWJKbvHI',
    synopsis:'Tanjiro y los Pilares se adentran en la fortaleza del enemigo para un combate decisivo.' },

  { id:'bluey-chef', title:'Bluey: Juguemos A Ser Chef', genre:'Infantil', duration:45, price:60,
    poster:'img/posters/bluey-chef.jpg', trailer:'VDByiRvWpxg',
    synopsis:'Bluey y Bingo montan un restaurante en casa y aprenden jugando.' },

  { id:'otro-viernes-de-locos', title:'Otro Viernes De Locos', genre:'Comedia', duration:110, price:85,
    poster:'img/posters/otro-viernes-de-locos.jpeg', trailer:'z1_pDPoXuxY',
    synopsis:'Una madre y su hija intercambian cuerpos en el peor (o mejor) día posible.' },

  { id:'mirreyes-vs-godinez-las-vegas', title:'Mirreyes vs Godínez: Las Vegas', genre:'Comedia', duration:103, price:80,
    poster:'img/posters/mirreyes-vs-godinez-las-vegas.jpg', trailer:'MdA0smZSVaY',
    synopsis:'El choque de tribus llega a Las Vegas con apuestas, enredos y mucha fiesta.' },

  { id:'la-hora-de-la-desaparicion', title:'La Hora De La Desaparición', genre:'Suspenso', duration:108, price:85,
    poster:'img/posters/la-hora-de-la-desaparicion.jpg', trailer:'J3R3DyQZ1e8',
    synopsis:'Un detective sigue señales crípticas para encontrar a una mujer que se esfumó sin rastro.' },

  { id:'toy-story-30', title:'Toy Story (30 Aniversario)', genre:'Animación', duration:100, price:80,
    poster:'img/posters/toy-story-30.jpg', trailer:'Uedw58LhJts',
    synopsis:'Vuelve la aventura que inició todo, celebrando tres décadas con Woody y Buzz.' },

  { id:'4-fantasticos-primeros-pasos', title:'Los 4 fantásticos: Primeros pasos', genre:'Acción', duration:124, price:95,
    poster:'img/posters/4-fantasticos-primeros-pasos.jpg', trailer:'6NNwtpzrFTs',
    synopsis:'El origen del equipo más extraordinario y su primer choque con un enemigo colosal.' },
  ];

  saveMovies(movies);
  if(!localStorage.getItem(LS_TAKEN)) saveTaken({});
}

/*Navbar activo*/
function markActiveLink(){
  const path = location.pathname.split('/').pop() || 'index.html';
  $$('.navbar a').forEach(a=>{
    if(a.getAttribute('href')===path) a.classList.add('active');
  });
}

/*Cartelera (index)*/
function renderCartelera(){
  const grid = $('#gridCartelera');
  if(!grid) return;
  
  const movies = getMovies();
  const generoSel = $('#filtroGenero').value;
  const q = $('#busqueda').value.trim().toLowerCase();

  const filtered = movies.filter(m =>
    (generoSel==='todos' || m.genre===generoSel) &&
    (q==='' || m.title.toLowerCase().includes(q))
  );

  grid.innerHTML = '';
  if(!filtered.length){
    grid.innerHTML = `<div class="col-12 text-center text-secondary">Sin resultados.</div>`;
    return;
  }
  filtered.forEach(m=>{
    const col = document.createElement('div');
    col.className='col-12 col-sm-6 col-lg-3';
    col.innerHTML = `
      <div class="card h-100">
        <img class="card-img-top" src="${m.poster}" alt="${m.title}"
             onerror="this.src='https://picsum.photos/400/600?random=${m.id}'">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title mb-1" style="color:white">${m.title}</h5>
          <div class="small mb-2">
            <span class="badge badge-genre">${m.genre}</span>
            <span class="ms-2 text-secondary">${m.duration} min</span>
          </div>
          <div class="mt-auto d-grid gap-2">
            <button class="btn btn-outline-info" data-trailer="${m.trailer}" data-title="${m.title}" data-synopsis="${m.synopsis}">
              Ver sinopsis / tráiler
            </button>
            <a class="btn btn-success" href="funciones.html?id=${m.id}">
              Elegir función
            </a>
          </div>
        </div>
      </div>`;
    grid.appendChild(col);
  });

  // eventos modal
  grid.querySelectorAll('button[data-trailer]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      $('#synTitle').textContent = btn.dataset.title;
      $('#synText').textContent = btn.dataset.synopsis;
      const yid = btn.dataset.trailer;
      $('#ytFrame').src = `https://www.youtube.com/embed/${yid}?rel=0`;
      const modal = new bootstrap.Modal($('#modalSyn'));
      modal.show();
    });
  });
}

/*Helpers de carrito*/
function cartCountBadge(){
  const b = $('#cartCount');
  if(!b) return;
  const n = getCart().reduce((acc,i)=>acc+i.seats.length,0);
  b.textContent = n;
}

/*Inicio*/
document.addEventListener('DOMContentLoaded', ()=>{
  seedIfEmpty();
  markActiveLink();
  cartCountBadge();

  // index.html
  if($('#gridCartelera')){
    // popular select de géneros
    const genres = [...new Set(getMovies().map(m=>m.genre))].sort();
    $('#filtroGenero').innerHTML = `<option value="todos">Todos</option>`
      + genres.map(g=>`<option value="${g}">${g}</option>`).join('');
    renderCartelera();
    $('#filtroGenero').addEventListener('change', renderCartelera);
    $('#busqueda').addEventListener('input', renderCartelera);
    $('#modalSyn')?.addEventListener('hidden.bs.modal', ()=> $('#ytFrame').src='');
  }
});

/*API pública usada por otras páginas*/
window.CinePlus = {
  getMovies, saveMovies, getCart, saveCart,
  getTaken, saveTaken, showKey, money, cartCountBadge, todayISO
};
