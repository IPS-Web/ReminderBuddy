// Popup de la extensión
// - Muestra el número de pendientes y la lista de recordatorios
// - Permite pausar/reanudar rápidamente cada recordatorio
// - Se actualiza automáticamente cuando cambian los datos en storage

// Helper para enviar mensajes al service worker
async function sendMessage(msg) {
  return new Promise((resolve, reject) => {
    try {
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Error en sendMessage:', chrome.runtime.lastError);
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    } catch (error) {
      console.error('Error enviando mensaje:', error);
      reject(error);
    }
  });
}

// Carga/repinta el estado del popup (pendientes + lista + estadísticas)
async function refresh() {
  const { reminders } = (await sendMessage({ type: 'listReminders' })) || { reminders: [] };
  const { count } = (await sendMessage({ type: 'getPending' })) || { count: 0 };
  const { history } = (await sendMessage({ type: 'getHistory' })) || { history: [] };
  
  // Estadísticas
  const activeCount = reminders.filter(r => r.active).length;
  const today = new Date().toDateString();
  const todayCompletions = history.filter(h => 
    new Date(h.completedAt).toDateString() === today
  ).length;
  
  document.getElementById('pending').textContent = count;
  document.getElementById('active').textContent = activeCount;
  document.getElementById('today').textContent = todayCompletions;

  const list = document.getElementById('list');
  list.innerHTML = '';

  // Construcción de cada item de la lista
  reminders.forEach((r) => {
    const li = document.createElement('li');
    const left = document.createElement('div');
    const right = document.createElement('div');
    const title = document.createElement('div');
    const meta = document.createElement('div');

    title.textContent = r.title;
    title.className = 'title';
    meta.textContent = `${r.everyMinutes} min • ${r.repeat ? 'Repite' : 'Único'}${r.stubborn ? ' • Insistente' : ''}`;
    meta.className = 'muted';
    left.appendChild(title);
    left.appendChild(meta);

    // Botón Pausar/Reanudar: actualiza active/pausedUntil y reprograma
    const toggle = document.createElement('button');
    toggle.textContent = r.active ? 'Pausar' : 'Reanudar';
    toggle.onclick = async () => {
      const update = r.active
        ? { active: false, pausedUntil: Date.now() + 15 * 60 * 1000 }
        : { active: true, pausedUntil: null };
      await sendMessage({ type: 'updateReminder', id: r.id, update });
      await sendMessage({ type: 'rescheduleAll' });
      refresh();
    };

    right.appendChild(toggle);
    li.appendChild(left);
    li.appendChild(right);
    list.appendChild(li);
  });

  // Mensaje vacío si no hay elementos
  if (!reminders.length) {
    const li = document.createElement('li');
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'No hay recordatorios. Crea uno en Opciones.';
    li.appendChild(empty);
    list.appendChild(li);
  }
}

// Acciones de cabecera del popup
document.getElementById('openOptions').onclick = () => chrome.runtime.openOptionsPage();
document.getElementById('refresh').onclick = refresh;

refresh();

// Refresco automático cuando cambian recordatorios o el contador en storage
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.reminders || changes.pendingCount)) {
    refresh();
  }
});


