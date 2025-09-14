/*Carrito / Confirmación*/
const { getCart, saveCart, getTaken, saveTaken, showKey, money, cartCountBadge } = window.CinePlus;

const CUPONES = { 'CINE10': 0.10 };

function render(){
  const tbody = $('#cartBody'); const empty = $('#emptyCart'); const sum = $('#sumario');
  const cart = getCart();
  cartCountBadge();

  if(!cart.length){
    empty.hidden = false; sum.hidden = true; tbody.innerHTML='';
    return;
  }
  empty.hidden = true; sum.hidden = false;

  let subtotal = 0;
  tbody.innerHTML = cart.map((item, idx)=>{
    const st = item.seats.length;
    const sub = item.price * st; subtotal += sub;
    return `<tr>
      <td><strong>${item.movieTitle}</strong><div class="small text-secondary">${item.date} · ${item.time}</div></td>
      <td class="text-center">${st}</td>
      <td class="text-center">${item.seats.join(', ')}</td>
      <td class="text-end">${money(item.price)}</td>
      <td class="text-end">${money(sub)}</td>
      <td class="text-center"><button class="btn btn-sm btn-outline-danger" data-del="${idx}"><i class="bi bi-trash"></i></button></td>
    </tr>`;
  }).join('');

  $('#subtotal').textContent = money(subtotal);
  recalc();
  // bind deletes
  $$('button[data-del]').forEach(b=> b.addEventListener('click', ()=>{
    const idx = +b.dataset.del; const c = getCart(); c.splice(idx,1); saveCart(c); render();
  }));
}

function recalc(){
  const subtotal = parseMoney($('#subtotal').textContent);
  const code = $('#cupon').value.trim().toUpperCase();
  const descRate = CUPONES[code] || 0;
  const descuento = subtotal * descRate;
  const total = subtotal - descuento;
  $('#descLabel').textContent = descRate ? `Cupón aplicado (${code})` : 'Cupón aplicado (ninguno)';
  $('#descuento').textContent = `-${money(descuento)}`;
  $('#total').textContent = money(total);
}

function parseMoney(str){
  // elimina cualquier caracter no dígito/punto/menos
  const n = Number(str.replace(/[^\d.-]/g,''));
  return isNaN(n) ? 0 : n;
}

function confirmarCompra(){
  const cart = getCart();
  if(!cart.length){ alert('No hay boletos en el carrito.'); return; }

  // 1) Marcar asientos como ocupados en LS_TAKEN
  const takenAll = getTaken();
  for(const it of cart){
    const key = showKey(it.movieId, it.date, it.time);
    const arr = new Set(takenAll[key]||[]);
    it.seats.forEach(s=> arr.add(s));
    takenAll[key] = [...arr];
  }
  saveTaken(takenAll);

  // 2) Generar comprobante .txt (una sola transacción)
  const subtotal = parseMoney($('#subtotal').textContent);
  const total = parseMoney($('#total').textContent);
  const cuponTxt = $('#descLabel').textContent.includes('ninguno') ? 'NO' : 'SÍ';

  const lines = [
    'CinePlus – Confirmación de Compra',
    '----------------------------------------',
    ...cart.flatMap(it=>[
      `Película: ${it.movieTitle}`,
      `Función: ${it.date} – ${it.time} hrs`,
      `Asientos: ${it.seats.join(', ')}`,
      `Cantidad: ${it.seats.length} boletos`,
      `Precio Unitario: ${money(it.price)}`,
      `Subtotal: ${money(it.price * it.seats.length)}`,
      '----------------------------------------'
    ]),
    `Total: ${money(total)}`,
    `Cupón aplicado: ${cuponTxt}`,
    '',
    'Gracias por su compra en CinePlus.'
  ].join('\n');

  const blob = new Blob([lines], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download='boletos.txt'; a.click();
  URL.revokeObjectURL(url);

  // 3) Vaciar carrito y refrescar
  saveCart([]);
  cartCountBadge();
  render();

  const ok = document.createElement('div');
  ok.className='alert alert-success mt-3';
  ok.textContent='¡Compra confirmada! Tus asientos han sido ocupados y se descargó el comprobante.';
  $('#flash').innerHTML=''; $('#flash').appendChild(ok);
}

document.addEventListener('DOMContentLoaded', ()=>{
  render();
  $('#cupon').addEventListener('input', recalc);
  $('#btnConfirmar').addEventListener('click', confirmarCompra);
});
