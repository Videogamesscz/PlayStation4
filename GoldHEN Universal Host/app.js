/*
 * GoldHEN Universal Host — lógica del selector de versión.
 * Este archivo NO contiene código de ningún exploit. Solo decide, según
 * versions.json, qué exploit corresponde al rango de versiones elegido y
 * cómo mostrar las instrucciones o lanzar el loader de ese exploit.
 *
 * versions.json agrupa las versiones de firmware en "rangos": todas las
 * subversiones que comparten exploit funcional aparecen como UN solo botón
 * (ej. "11.02–12.52"). El usuario escribe su subversión exacta para que la
 * página calcule la ruta del payload correcto; el exploit es el mismo para
 * todo el rango.
 *
 * Entrega del payload: 100% automática desde el propio navegador (sin USB).
 * No se pide al usuario copiar nada a una memoria externa: una vez el
 * exploit de entrada logra ejecución de código, el propio loader.js se
 * encarga de descargar el binario de GoldHEN y ejecutarlo en memoria.
 *
 * Contrato para añadir un exploit real:
 *   exploits/<id-del-rango>/loader.js debe exponer en window una función:
 *       window.goldhenExploitRun(payloadUrl, onSuccess, onError)
 *   payloadUrl -> ruta relativa (ej. "payloads/11.50/goldhen.bin") al
 *       binario de GoldHEN para la subversión exacta que escribió el
 *       usuario. El loader debe hacer fetch(payloadUrl) él mismo y cargar
 *       el binario en memoria tras el exploit de kernel; no hace falta
 *       ningún paso manual (ni USB, ni un segundo dispositivo) salvo que
 *       el método del rango sea "network" (ver panel-network).
 *   onSuccess() -> se llama cuando GoldHEN ya está activo en la consola
 *       (exploit + carga del payload completados).
 *   onError(mensaje) -> se llama si el exploit o la carga del payload
 *       fallan, para mostrarlo.
 */

const state = { ranges: [], byId: {}, selectedId: null, payloadPath: null };

async function loadVersions() {
  const res = await fetch('versions.json', { cache: 'no-store' }).catch(() => null);
  if (!res || !res.ok) {
    // Sin red: intenta servir desde caché offline (Service Worker ya
    // responde a este fetch si la página se cargó antes con éxito).
    throw new Error('No se pudo cargar versions.json ni desde caché.');
  }
  const data = await res.json();
  state.ranges = data.ranges;
  state.tips = data.tips || [];
  data.ranges.forEach(r => { state.byId[r.id] = r; });
}

function rangeLabel(r) {
  return r.fwFrom === r.fwTo ? r.fwFrom : `${r.fwFrom}–${r.fwTo}`;
}

function shortExploitLabel(r) {
  if (r.status === 'no-exploit') return 'sin exploit';
  // Toma solo el primer nombre de exploit (antes de " (" o " ·") para que
  // quepa bien dentro del botón.
  const entry = (r.entryExploit || '').split(/\s*[·(]/)[0].trim();
  return entry || r.kernelExploit || '';
}

function populateGrid() {
  const grid = document.getElementById('fw-grid');
  grid.innerHTML = '';
  state.ranges.forEach(r => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fw-btn';
    btn.dataset.id = r.id;
    btn.innerHTML = `${rangeLabel(r)}<span class="fw-btn-exploit">${shortExploitLabel(r)}</span>`;
    btn.addEventListener('click', () => selectRange(r.id));
    grid.appendChild(btn);
  });
}

function markSelectedButton(rangeId) {
  document.querySelectorAll('.fw-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.id === rangeId);
  });
}

function isFwInRange(fw, r) {
  const toNum = (v) => parseFloat(String(v).replace(',', '.'));
  const n = toNum(fw);
  if (Number.isNaN(n)) return false;
  return n >= toNum(r.fwFrom) && n <= toNum(r.fwTo);
}

function payloadPathFor(exactFw) {
  return `payloads/${exactFw}/goldhen.bin`;
}

function updateDelivery(r, exactFw) {
  state.payloadPath = payloadPathFor(exactFw);
  const autoPanel = document.getElementById('panel-auto-delivery');
  const pathEl = document.getElementById('auto-delivery-path');
  if (r.delivery === 'auto') {
    autoPanel.classList.remove('hidden');
    pathEl.textContent = state.payloadPath;
  } else {
    autoPanel.classList.add('hidden');
  }
}

function selectRange(rangeId) {
  state.selectedId = rangeId;
  markSelectedButton(rangeId);
  showResult(rangeId);
}

function showResult(rangeId) {
  const r = state.byId[rangeId];
  const result = document.getElementById('result');
  if (!r) { result.classList.add('hidden'); return; }
  result.classList.remove('hidden');

  document.getElementById('result-fw').textContent = `Sistema ${rangeLabel(r)}`;
  const exploitText = r.status === 'no-exploit'
    ? 'Sin exploit asignado'
    : `Entrada: ${r.entryExploit}  ·  Kernel: ${r.kernelExploit}`;
  document.getElementById('result-exploit').textContent = exploitText;
  document.getElementById('result-notes').textContent = r.recommendation || '';

  const panels = ['panel-no-exploit', 'panel-browser', 'panel-network', 'panel-auto-delivery'];
  panels.forEach(id => document.getElementById(id).classList.add('hidden'));
  const exactWrap = document.getElementById('exact-fw-wrap');
  exactWrap.classList.add('hidden');

  if (r.status === 'no-exploit') {
    document.getElementById('panel-no-exploit').classList.remove('hidden');
    return;
  }

  if (r.method === 'browser') {
    document.getElementById('panel-browser').classList.remove('hidden');
  } else if (r.method === 'network') {
    document.getElementById('panel-network').classList.remove('hidden');
  }

  exactWrap.classList.remove('hidden');
  const input = document.getElementById('exact-fw-input');
  input.placeholder = `ej. ${r.fwFrom}`;
  if (!input.value || !isFwInRange(input.value, r)) {
    input.value = r.fwFrom;
  }
  updateDelivery(r, input.value);
}

function launchBrowserExploit(rangeId) {
  const statusEl = document.getElementById('browser-exploit-status');
  const scriptPath = `exploits/${rangeId}/loader.js`;
  const payloadPath = state.payloadPath || payloadPathFor(state.byId[rangeId]?.fwFrom);
  statusEl.textContent = `Cargando ${scriptPath}…`;

  const script = document.createElement('script');
  script.src = scriptPath;
  script.onerror = () => {
    statusEl.textContent = `No se encontró ${scriptPath}. Añade el loader de este exploit en esa ruta (ver README del proyecto).`;
  };
  script.onload = () => {
    if (typeof window.goldhenExploitRun !== 'function') {
      statusEl.textContent = `${scriptPath} no define window.goldhenExploitRun(payloadUrl, onSuccess, onError). Revisa el contrato en app.js.`;
      return;
    }
    statusEl.textContent = 'Exploit en marcha… esto puede tardar unos segundos. No cierres el navegador.';
    window.goldhenExploitRun(
      payloadPath,
      () => { statusEl.textContent = '✅ GoldHEN activo. El payload se descargó y se ejecutó automáticamente, no hacía falta ningún USB.'; },
      (msg) => { statusEl.textContent = `❌ Exploit fallido: ${msg || 'sin detalle'}`; }
    );
  };
  document.body.appendChild(script);
}

function populateTips() {
  if (!state.tips || !state.tips.length) return;
  const section = document.getElementById('tips');
  const list = document.getElementById('tips-list');
  list.innerHTML = '';
  state.tips.forEach(tip => {
    const li = document.createElement('li');
    const sep = tip.indexOf('. ');
    if (sep > -1 && sep < 60) {
      li.innerHTML = `<strong>${tip.slice(0, sep + 1)}</strong> ${tip.slice(sep + 2)}`;
    } else {
      li.textContent = tip;
    }
    list.appendChild(li);
  });
  section.classList.remove('hidden');
}

function registerServiceWorker() {
  const statusEl = document.getElementById('cache-status');
  if (!('serviceWorker' in navigator)) {
    statusEl.textContent = 'Este navegador no soporta caché offline (Service Worker).';
    return;
  }
  navigator.serviceWorker.register('sw.js').then(() => {
    statusEl.textContent = 'Caché offline activa: esta página funcionará sin internet tras la primera carga.';
    statusEl.classList.add('ready');
  }).catch(() => {
    statusEl.textContent = 'No se pudo activar la caché offline en esta carga.';
    statusEl.classList.add('offline');
  });
}

/* ---------- Fondo animado tipo Matrix ---------- */
function startMatrixRain() {
  const canvas = document.getElementById('matrix-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const chars = 'アカサタナハマヤラワ0123456789GOLDHENPS4♦';
  const fontSize = 16;
  let columns, drops;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    columns = Math.floor(canvas.width / fontSize);
    drops = new Array(columns).fill(0).map(() => Math.random() * -40);
  }
  resize();
  window.addEventListener('resize', resize);

  function draw() {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ff6a';
    ctx.font = fontSize + 'px monospace';
    for (let i = 0; i < columns; i++) {
      const char = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillText(char, i * fontSize, drops[i] * fontSize);
      if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    draw();
    return;
  }
  setInterval(draw, 50);
}

async function init() {
  startMatrixRain();
  registerServiceWorker();
  try {
    await loadVersions();
  } catch (e) {
    document.getElementById('cache-status').textContent = 'Sin conexión y sin caché previa: no se pudo cargar la tabla de versiones.';
    document.getElementById('cache-status').classList.add('offline');
    return;
  }
  populateGrid();
  populateTips();

  document.getElementById('exact-fw-input').addEventListener('input', (e) => {
    const r = state.byId[state.selectedId];
    if (r) updateDelivery(r, e.target.value || r.fwFrom);
  });

  document.getElementById('btn-launch-browser').addEventListener('click', () => {
    if (state.selectedId) launchBrowserExploit(state.selectedId);
  });
}

init();
