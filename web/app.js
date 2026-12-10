// AguaManta — interfaz, Supabase y Realtime.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import {
  PARROQUIA_PRUEBAS, estadoInicial, aplicarReporte, textoEstado, claseEstado,
  textoDetalle, textoConexion, conteosAMapa, sumarConteo, ordenarBarrios,
} from './logica.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const lista = document.getElementById('barrios');
const conexion = document.getElementById('conexion');
const aviso = document.getElementById('aviso');
const plantilla = document.getElementById('plantilla-barrio');

let estados = new Map();
let conteos = new Map();
const tarjetas = new Map();
let cargado = false;
const pendientes = [];

function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.hidden = !texto;
}

function pintar(id, { resaltar = false } = {}) {
  const barrio = estados.get(id);
  const tarjeta = tarjetas.get(id);
  if (!barrio || !tarjeta) return;
  tarjeta.className = `barrio ${claseEstado(barrio.estado)}`;
  tarjeta.querySelector('.estado').textContent = textoEstado(barrio.estado);
  tarjeta.querySelector('.detalle').textContent =
    textoDetalle(barrio.creado_en, conteos.get(id) ?? 0);
  if (resaltar) {
    tarjeta.classList.add('recien');
    setTimeout(() => tarjeta.classList.remove('recien'), 1500);
  }
}

async function reportar(barrioId, estado, botones) {
  botones.forEach((b) => { b.disabled = true; });
  const { error } = await sb.from('reportes_agua').insert({ barrio_id: barrioId, estado });
  botones.forEach((b) => { b.disabled = false; });
  mostrarAviso(error ? `No se pudo enviar el reporte: ${error.message}` : '');
}

function crearTarjetas() {
  tarjetas.clear();
  const elementos = ordenarBarrios(estados).map((barrio) => {
    const tarjeta = plantilla.content.firstElementChild.cloneNode(true);
    tarjeta.dataset.id = barrio.id;
    tarjeta.querySelector('.nombre').textContent = barrio.nombre;
    const botones = [...tarjeta.querySelectorAll('button')];
    botones.forEach((boton) => {
      boton.setAttribute('aria-label', `${boton.textContent} en ${barrio.nombre}`);
      boton.addEventListener('click', () => reportar(barrio.id, boton.dataset.estado, botones));
    });
    tarjetas.set(barrio.id, tarjeta);
    return tarjeta;
  });
  lista.replaceChildren(...elementos);
  for (const id of tarjetas.keys()) pintar(id);
}

async function cargar() {
  const [barrios, conteo] = await Promise.all([
    sb.from('barrios')
      .select('id, nombre, parroquia, reportes_agua(estado, creado_en)')
      .neq('parroquia', PARROQUIA_PRUEBAS)
      .order('creado_en', { referencedTable: 'reportes_agua', ascending: false })
      .limit(1, { referencedTable: 'reportes_agua' }),
    sb.rpc('conteo_reportes_hoy'),
  ]);
  if (barrios.error || conteo.error) {
    mostrarAviso('No se pudieron cargar los barrios. Revisa tu conexión y recarga la página.');
    return;
  }
  estados = estadoInicial(barrios.data);
  conteos = conteosAMapa(conteo.data);
  // Reportes que llegaron por Realtime mientras se cargaba.
  for (const reporte of pendientes.splice(0)) estados = aplicarReporte(estados, reporte);
  crearTarjetas();
  cargado = true;
}

function alRecibir(reporte) {
  if (!cargado) { pendientes.push(reporte); return; }
  const antes = estados;
  estados = aplicarReporte(estados, reporte);
  if (!estados.has(reporte.barrio_id)) return;
  conteos = sumarConteo(conteos, reporte.barrio_id);
  pintar(reporte.barrio_id, { resaltar: estados !== antes });
}

function alCambiarConexion(estadoCanal) {
  conexion.textContent = textoConexion(estadoCanal);
  conexion.classList.toggle('en-vivo', estadoCanal === 'SUBSCRIBED');
  conexion.classList.toggle('desconectado', textoConexion(estadoCanal) === 'Desconectado');
  // Al reconectar se recarga para no perder reportes enviados mientras tanto.
  if (estadoCanal === 'SUBSCRIBED' && cargado) cargar();
}

sb.channel('reportes-agua')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reportes_agua' },
    (cambio) => alRecibir(cambio.new))
  .subscribe(alCambiarConexion);

cargar();
// Actualiza los "hace X min" cada 30 segundos.
setInterval(() => { for (const id of tarjetas.keys()) pintar(id); }, 30_000);
