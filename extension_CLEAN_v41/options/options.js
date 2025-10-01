// Página de opciones
// - Permite crear, activar/desactivar y eliminar recordatorios
// - Refresca la lista tras cada operación

// Helper de mensajería con el service worker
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

// Pequeña utilidad para crear elementos DOM
function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'className') e.className = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v);
  });
  children.forEach((c) => e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return e;
}

// Carga la lista de recordatorios en el panel inferior
async function load() {
  try {
    const response = await sendMessage({ type: 'listReminders' });
    const { reminders } = response || { reminders: [] };
    
    const list = document.getElementById('list');
    if (!list) {
      console.error('ERROR: list element not found!');
      return;
    }
    
    list.innerHTML = '';
    
    if (!reminders.length) {
      const li = el('li', {}, [
        el('div', { className: 'muted' }, ['No hay recordatorios. Crea uno arriba.'])
      ]);
      list.appendChild(li);
      return;
    }
    
    reminders.forEach((r, index) => {
      const left = el('div', {}, [
        el('div', { className: 'title' }, [r.title]),
        el('div', { className: 'muted' }, [`${r.everyMinutes} min • ${r.repeat ? 'Repite' : 'Único'}${r.stubborn ? ' • Insistente' : ''}${r.echoEnabled ? ' • Eco' : ''}${r.soundEnabled ? ' • 🔊' : ''}`]),
      ]);
      const right = el('div', { className: 'actions' }, [
        // Activar/Desactivar un recordatorio
        el('button', { 
          className: r.active ? 'btn-secondary' : 'btn-primary',
          onClick: async () => { 
            await sendMessage({ type: 'updateReminder', id: r.id, update: { active: !r.active } }); 
            await sendMessage({ type: 'rescheduleAll' }); 
            load(); 
          } 
        }, [r.active ? 'Desactivar' : 'Activar']),
        // Eliminar con confirmación
        el('button', { 
          className: 'btn-danger',
          onClick: async () => { 
            if (confirm(`¿Seguro que quieres eliminar "${r.title}"?`)) {
              await sendMessage({ type: 'deleteReminder', id: r.id }); 
              load();
              loadHistory(); // También actualizar historial
              // Mostrar confirmación
              const toast = document.createElement('div');
              toast.className = 'toast info';
              toast.textContent = '🗑️ Recordatorio eliminado';
              document.body.appendChild(toast);
              setTimeout(() => toast.remove(), 3000);
            }
          } 
        }, ['Eliminar']),
      ]);
      const li = el('li', {}, [left, right]);
      list.appendChild(li);
    });
    
  } catch (error) {
    console.error('Error loading reminders:', error);
  }
}

// Cargar y mostrar historial de completados
async function loadHistory() {
  const { history } = (await sendMessage({ type: 'getHistory' })) || { history: [] };
  const historyList = document.getElementById('historyList');
  historyList.innerHTML = '';
  
  if (!history.length) {
    const li = el('li', {}, [
      el('div', { className: 'muted' }, ['No hay historial aún.'])
    ]);
    historyList.appendChild(li);
    return;
  }
  
  history.slice(0, 10).forEach((h) => { // Solo mostrar los últimos 10
    const date = new Date(h.completedAt).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit', 
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const li = el('li', {}, [
      el('div', {}, [
        el('div', { className: 'title' }, [h.title]),
        el('div', { className: 'muted' }, [date])
      ])
    ]);
    historyList.appendChild(li);
  });
}

// Limpiar historial
async function clearHistory() {
  if (confirm('¿Seguro que quieres limpiar todo el historial?')) {
    await sendMessage({ type: 'clearHistory' });
    await loadHistory();
    
    const toast = document.createElement('div');
    toast.className = 'toast info';
    toast.textContent = '🗑️ Historial limpiado';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}

// Creación de recordatorio: toma valores del formulario y envía al SW
document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const form = e.currentTarget;
  const fd = new FormData(form);
  
  // Validaciones
  const title = fd.get('title')?.trim();
  
  if (!title || title.length > 100) {
    alert('El título es obligatorio y debe tener máximo 100 caracteres');
    return;
  }
  
  const message = fd.get('message')?.trim();
  if (message && message.length > 200) {
    alert('El mensaje debe tener máximo 200 caracteres');
    return;
  }
  
  const everyMinutes = Number(fd.get('everyMinutes'));
  if (everyMinutes < 0.5 || everyMinutes > 10080) {
    alert('El intervalo debe estar entre 0.5 minutos (30 segundos) y 1 semana (10080 minutos)');
    return;
  }
  
  const echoMinutes = Number(fd.get('echoMinutes')) || 2;
  if (echoMinutes < 1 || echoMinutes > 60) {
    alert('El intervalo de eco debe estar entre 1 y 60 minutos');
    return;
  }
  
  const payload = {
    title,
    message,
    everyMinutes,
    repeat: fd.get('repeat') === 'on',
    stubborn: fd.get('stubborn') === 'on',
    soundEnabled: fd.get('soundEnabled') === 'on',
    color: fd.get('color'),
    displayMode: fd.get('displayMode') || 'notification',
    bubbleShape: fd.get('bubbleShape') || 'rounded',
    echoEnabled: fd.get('echoEnabled') === 'on',
    echoMinutes,
    echoMax: 3,
  };
  
  try {
    const response = await sendMessage({ type: 'createReminder', ...payload });
    
    if (response && response.ok) {
      form.reset();
      await load();
      await loadHistory();
      
      // Mostrar confirmación
      const toast = document.createElement('div');
      toast.className = 'toast success';
      toast.textContent = '✅ Recordatorio creado exitosamente';
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 3000);
    } else {
      console.error('Error en respuesta:', response);
      alert('Error: respuesta inesperada del sistema - ' + JSON.stringify(response));
    }
  } catch (error) {
    console.error('Error creando recordatorio:', error);
    alert('Error al crear recordatorio: ' + error.message);
  }
});

// Funciones de exportar/importar
async function exportReminders() {
  const { reminders } = (await sendMessage({ type: 'listReminders' })) || { reminders: [] };
  const data = {
    version: "1.0.0",
    exportDate: new Date().toISOString(),
    reminders: reminders.map(r => ({
      title: r.title,
      message: r.message,
      everyMinutes: r.everyMinutes,
      repeat: r.repeat,
      stubborn: r.stubborn,
      soundEnabled: r.soundEnabled,
      color: r.color,
      displayMode: r.displayMode,
      bubbleShape: r.bubbleShape,
      echoEnabled: r.echoEnabled,
      echoMinutes: r.echoMinutes,
      echoMax: r.echoMax
    }))
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reminder-buddy-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function importReminders() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (!data.reminders || !Array.isArray(data.reminders)) {
        throw new Error('Formato de archivo inválido');
      }
      
      let imported = 0;
      for (const r of data.reminders) {
        if (r.title) {
          await sendMessage({ type: 'createReminder', ...r });
          imported++;
        }
      }
      
      await load();
      
      const toast = document.createElement('div');
      toast.className = 'toast success';
      toast.textContent = `✅ ${imported} recordatorios importados exitosamente`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 4000);
      
    } catch (error) {
      alert('Error al importar: ' + error.message);
    }
  };
  input.click();
}

// Conectar botones de exportar/importar
document.getElementById('exportBtn').addEventListener('click', exportReminders);
document.getElementById('importBtn').addEventListener('click', importReminders);
document.getElementById('clearHistory').addEventListener('click', clearHistory);

// Botones de prueba
document.getElementById('testNotificationBtn').addEventListener('click', async () => {
  console.log('🧪 Probando notificación...');
  try {
    await sendMessage({ type: 'testNotification', mode: 'notification' });
    console.log('✅ Prueba de notificación enviada');
  } catch (error) {
    console.error('❌ Error en prueba:', error);
    alert('Error probando notificación: ' + error.message);
  }
});

document.getElementById('testBubbleBtn').addEventListener('click', async () => {
  console.log('🧪 Probando bocadillo...');
  
  try {
    const response = await sendMessage({ type: 'testNotification', mode: 'bubble' });
    console.log('✅ Respuesta del background para bocadillo:', response);
    
    if (response?.ok) {
      console.log('✅ Prueba de bocadillo enviada exitosamente');
      // Esperar un poco para ver si la ventana se abre
      setTimeout(() => {
        console.log('🔍 Verificando si se abrió la ventana bocadillo...');
      }, 1000);
    } else {
      console.warn('⚠️ Respuesta inesperada para bocadillo:', response);
    }
  } catch (error) {
    console.error('❌ Error en prueba de bocadillo:', error);
    alert('Error probando bocadillo: ' + error.message);
  }
});

// Nuevo botón de debug completo
document.getElementById('debugBtn').addEventListener('click', async () => {
  console.log('🔍 === DEBUG COMPLETO INICIADO ===');
  
  // 1. Verificar permisos
  const notificationPermission = await Notification.requestPermission();
  console.log('🔐 Permisos de notificación:', notificationPermission);
  
  // 2. Verificar conexión con service worker
  try {
    const response = await sendMessage({ type: 'ping' });
    console.log('🏓 Ping al service worker:', response);
  } catch (error) {
    console.error('❌ No se puede conectar al service worker:', error);
  }
  
  // 3. Probar notificación nativa del navegador
  if (notificationPermission === 'granted') {
    new Notification('Test Directo', {
      body: 'Esta es una notificación directa del navegador',
      tag: 'test-direct'
    });
    console.log('🔔 Notificación directa enviada');
  }
  
  // 4. Probar ventana popup
  try {
    const popup = window.open('bubble/bubble.html?title=Test&message=Debug', 'debugtest', 'width=350,height=150');
    if (popup) {
      console.log('✅ Popup abierto directamente');
      setTimeout(() => popup.close(), 3000);
    } else {
      console.warn('❌ No se pudo abrir popup - ¿Bloqueador activo?');
    }
  } catch (error) {
    console.error('❌ Error abriendo popup:', error);
  }
  
  // 5. Probar ambos tipos de test
  console.log('🧪 Probando notificación via service worker...');
  await sendMessage({ type: 'testNotification' });
  
  console.log('🧪 Probando bocadillo via service worker...');
  await sendMessage({ type: 'testNotification', mode: 'bubble' });
  
  console.log('🔍 === DEBUG COMPLETO TERMINADO ===');
  alert('Debug completo ejecutado. Revisa la consola para ver todos los logs.');
});

load();
loadHistory();


