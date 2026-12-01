/*
 * GoldHEN Universal Host — lógica del selector de versión.
 * Este archivo NO contiene código de ningún exploit. Solo decide, según
 * versions.json, qué exploit corresponde a la versión elegida y cómo
 * mostrar las instrucciones o lanzar el loader de ese exploit.
 *
 * Contrato para añadir un exploit real:
 *   exploits/<fw>/loader.js debe exponer en window una función:
 *       window.goldhenExploitRun(onSuccess, onError)
 *   onSuccess() -> se llama cuando el exploit ha dejado la consola en
 *       estado de ejecutar código propio (justo antes de cargar el payload).
 *   onError(mensaje) -> se llama si el exploit falla, para mostrarlo.
 */

const state = { versions: [], byFw: {} };

async function loadVersions() {
  const res = await fetch('versions.json', { cache: 'no-store' }).catch(() => null);
  if (!res || !res.ok) {
    // Sin red: intenta servir desde caché offline (Service Worker ya
    // responde a este fetch si la página se cargó antes con éxito).
    throw new Error('No se pudo cargar versions.json ni desde caché.');
  }
  const data = await res.json();
  state.versions = data.versions;
  data.versions.forEach(v => { state.byFw[v.fw] = v; });
}

function populateSelect() {
  const select = document.getElementById('fw-select');
  state.versions.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v.fw;
    opt.textContent = v.status === 'no-exploit' ? `${v.fw} (sin exploit público)` : `${v.fw} — ${v.exploitName}`;
    select.appendChild(opt);
  });
}

function showResult(fw) {
  const v = state.byFw[fw];
  const result = document.getElementById('result');
  if (!v) { result.classList.add('hidden'); return; }
  result.classList.remove('hidden');

  document.getElementById('result-fw').textContent = `Sistema ${v.fw}`;
  document.getElementById('result-exploit').textContent = v.exploitName || 'Sin exploit asignado';
  document.getElementById('result-notes').textContent = v.notes || '';

  const panels = ['panel-no-exploit', 'panel-browser', 'panel-network', 'panel-delivery'];
  panels.forEach(id => document.getElementById(id).classList.add('hidden'));

  if (v.status === 'no-exploit') {
    document.getElementById('panel-no-exploit').classList.remove('hidden');
    return;
  }

  if (v.method === 'browser') {
    document.getElementById('panel-browser').classList.remove('hidden');
  } else if (v.method === 'network') {
    document.getElementById('panel-network').classList.remove('hidden');
  }

  const deliveryPanel = document.getElementById('panel-delivery');
  deliveryPanel.classList.remove('hidden');
  document.getElementById('delivery-usb').classList.add('hidden');
  document.getElementById('delivery-pppwn').classList.add('hidden');

  if (v.delivery === 'usb') {
    document.getElementById('delivery-usb').classList.remove('hidden');
    document.getElementById('delivery-usb-path').textContent = v.payloadPath;
  } else if (v.delivery === 'pppwn') {
    document.getElementById('delivery-pppwn').classList.remove('hidden');
    document.getElementById('delivery-pppwn-path').textContent = v.payloadPath;
  }
}

function launchBrowserExploit(fw) {
  const statusEl = document.getElementById('browser-exploit-status');
  const scriptPath = `exploits/${fw}/loader.js`;
  statusEl.textContent = `Cargando ${scriptPath}…`;

  const script = document.createElement('script');
  script.src = scriptPath;
  script.onerror = () => {
    statusEl.textContent = `No se encontró ${scriptPath}. Añade el loader de este exploit en esa ruta (ver README del proyecto).`;
  };
  script.onload = () => {
    if (typeof window.goldhenExploitRun !== 'function') {
      statusEl.textContent = `${scriptPath} no define window.goldhenExploitRun(onSuccess, onError). Revisa el contrato en app.js.`;
      return;
    }
    statusEl.textContent = 'Exploit en marcha…';
    window.goldhenExploitRun(
      () => { statusEl.textContent = '✅ Exploit completado. Sigue las instrucciones de entrega del payload de arriba.'; },
      (msg) => { statusEl.textContent = `❌ Exploit fallido: ${msg || 'sin detalle'}`; }
    );
  };
  document.body.appendChild(script);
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

async function init() {
  registerServiceWorker();
  try {
    await loadVersions();
  } catch (e) {
    document.getElementById('cache-status').textContent = 'Sin conexión y sin caché previa: no se pudo cargar la tabla de versiones.';
    document.getElementById('cache-status').classList.add('offline');
    return;
  }
  populateSelect();

  document.getElementById('fw-select').addEventListener('change', (e) => {
    showResult(e.target.value);
  });

  document.getElementById('btn-launch-browser').addEventListener('click', () => {
    const fw = document.getElementById('fw-select').value;
    if (fw) launchBrowserExploit(fw);
  });
}

init();
