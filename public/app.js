const $ = (id) => document.getElementById(id);
let history = [];

async function api(path, options = {}) {
  const response = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('toast-visible');
  clearTimeout(el.timer); el.timer = setTimeout(() => el.classList.remove('toast-visible'), 2200);
}

function fillConfig(config) {
  for (const name of ['mode','destinationUrl','comPort','baudRate','prefix','suffix']) $(name).value = config[name] ?? '';
  $('suppressHidTyping').checked = Boolean(config.suppressHidTyping);
}

function renderPorts(ports, selected) {
  const select = $('comPort'); select.innerHTML = '<option value="">Select port</option>';
  ports.forEach((port) => {
    const option = document.createElement('option');
    option.value = port.path; option.textContent = `${port.path}${port.manufacturer ? ' — ' + port.manufacturer : ''}`;
    select.appendChild(option);
  });
  if (selected) select.value = selected;
}

function renderHistory(items) {
  history = items || [];
  $('historyCount').textContent = history.length;
  if (!history.length) { $('history').innerHTML = '<p class="empty">No scans recorded</p>'; return; }
  $('history').innerHTML = history.map((item) => {
    const time = new Date(item.timestamp).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit', second:'2-digit' });
    return `<div class="history-item"><span class="history-value"></span><span class="history-meta">${time} · ${item.source}</span></div>`;
  }).join('');
  [...$('history').children].forEach((row, i) => row.querySelector('.history-value').textContent = history[i].value);
}

function renderState(state) {
  const running = Boolean(state.running);
  $('statusPill').classList.toggle('running', running);
  $('statusText').textContent = state.status?.message || (running ? 'Running' : 'Stopped');
  $('connectionText').textContent = state.status?.message || (running ? 'Running' : 'Stopped');
  if (state.lastBarcode) {
    $('latestBarcode').textContent = state.lastBarcode;
    $('scanMeta').textContent = state.lastScan ? `${state.lastScan.source} · ${new Date(state.lastScan.iso).toLocaleString()}` : '';
  }
  renderHistory(state.history);
}

async function load() {
  const [state, ports] = await Promise.all([api('/api/status'), api('/api/ports')]);
  fillConfig(state.config); renderPorts(ports, state.config.comPort); renderState(state);
}

$('settingsForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  try {
    const state = await api('/api/config', { method:'PUT', body:JSON.stringify({
      mode:data.get('mode'), destinationUrl:data.get('destinationUrl'), comPort:data.get('comPort'),
      baudRate:Number(data.get('baudRate')), prefix:data.get('prefix'), suffix:data.get('suffix') || 'ENTER',
      suppressHidTyping:$('suppressHidTyping').checked
    }) });
    renderState(state); toast('Settings saved');
  } catch (error) { toast(error.message); }
});

$('startButton').addEventListener('click', async () => { try { renderState(await api('/api/start',{method:'POST'})); } catch(e){toast(e.message);} });
$('stopButton').addEventListener('click', async () => { try { renderState(await api('/api/stop',{method:'POST'})); } catch(e){toast(e.message);} });
$('simulateButton').addEventListener('click', async () => {
  try { renderState(await api('/api/simulate',{method:'POST',body:JSON.stringify({barcode:$('barcodeInput').value})})); $('barcodeInput').select(); }
  catch(error){ toast(error.message); }
});
$('barcodeInput').addEventListener('keydown',(event)=>{ if(event.key==='Enter') $('simulateButton').click(); });

const events = new EventSource('/api/events');
events.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.type === 'scan') {
    $('latestBarcode').textContent = message.data.barcode;
    $('scanMeta').textContent = `${message.data.source} · ${new Date(message.data.timestamp).toLocaleString()}`;
  } else if (message.type === 'status') {
    renderState(message.data);
  }
};
events.onerror = () => { $('statusText').textContent = 'Connection lost'; $('statusPill').classList.remove('running'); };

load().catch((error)=>toast(error.message));
