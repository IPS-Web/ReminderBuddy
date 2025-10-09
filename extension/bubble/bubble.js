// Ventana de aviso tipo "bocadillo" (popup sin barra)
// - Recibe parámetros vía querystring (id, title, message, color, shape)
// - Envía acciones al background: bubbleAction (snooze/done) o bubbleDismiss
// - Se cierra al hacer clic en cualquier parte del bocadillo o con Escape

const params = new URLSearchParams(location.search);
const reminderId = params.get('id');
const title = params.get('title') || 'Recordatorio';
const message = params.get('message') || '';
const color = params.get('color') || '#bdc3c7';
const shape = params.get('shape') || 'rounded';
const soundEnabled = params.get('sound') === 'true';
const isDiscrete = params.get('discrete') === 'true';

// Auto-close para modo discreto después de 8 segundos
if (isDiscrete) {
  setTimeout(() => {
    try { 
      chrome.runtime.sendMessage({ type: 'bubbleDismiss', id: reminderId }); 
    } catch {}
    window.close();
  }, 8000);
}

// Reproducir sonido si está habilitado
if (soundEnabled) {
  // Usar Web Audio API para generar un tono simple
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800; // Tono agudo
    gainNode.gain.value = 0.1; // Volumen bajo
    
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2); // 200ms
  } catch (e) {
    console.log('No se pudo reproducir sonido:', e);
  }
}

document.getElementById('title').textContent = title;
document.getElementById('message').textContent = message;
const bubble = document.getElementById('bubble');

// Aplicar color personalizado si no es el por defecto
if (color && color !== '#bdc3c7') {
  bubble.style.background = color;
} else {
  // Usar gradiente por defecto si es el color estándar
  bubble.style.background = 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)';
}

bubble.classList.remove('bubble-rounded', 'bubble-sharp', 'bubble-pill');
bubble.classList.add(`bubble-${shape}`);

// Helper para enviar mensajes sin esperar respuesta
function send(msg) {
  chrome.runtime.sendMessage(msg);
}

// Botones de acción
document.getElementById('snooze').addEventListener('click', () => {
  send({ type: 'bubbleAction', action: 'snooze', id: reminderId });
  window.close();
});

document.getElementById('done').addEventListener('click', () => {
  send({ type: 'bubbleAction', action: 'done', id: reminderId });
  window.close();
});

// Permitir cerrar al hacer click fuera (no hay fondo, pero por si acaso)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.close();
});

// Cerrar al hacer click sobre el propio bocadillo (si se quiere descartar rápido)
bubble.addEventListener('click', (e) => {
  // Evitar doble acción si se hace click en botones
  if (e.target.id === 'snooze' || e.target.id === 'done') return;
  try { chrome.runtime.sendMessage({ type: 'bubbleDismiss', id: reminderId }); } catch {}
  window.close();
});

// En caso de cierre de ventana sin pulsar botones
window.addEventListener('beforeunload', () => {
  try { chrome.runtime.sendMessage({ type: 'bubbleDismiss', id: reminderId }); } catch {}
});


