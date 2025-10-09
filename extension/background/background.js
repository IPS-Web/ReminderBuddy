// ReminderBuddy CLEAN - Version 4.0 - FUNCIONES COMPLETAS
// ABSOLUTAMENTE SIN alwaysOnTop
console.log('🔔 ReminderBuddy v4.1 FRESH - Ready');
console.log('🔔 Cache should be completely cleared now!');

const STORAGE_KEYS = {
  REMINDERS: 'reminders',
  PENDING_COUNT: 'pendingCount',
  HISTORY: 'history',
};

const bubbleWindows = new Map();
const dismissedReminders = new Set(); // ids ya descontados por interacción

// FUNCIONES DE ALMACENAMIENTO
async function getStorage(key) {
  const result = await chrome.storage.local.get(key);
  return result[key];
}

async function setStorage(data) {
  await chrome.storage.local.set(data);
}

function generateId() {
  return 'r_' + Math.random().toString(36).substr(2, 9);
}

// BADGE / PENDIENTES
async function updateBadge() {
  const count = (await getStorage(STORAGE_KEYS.PENDING_COUNT)) || 0;
  if (count > 0) {
    chrome.action.setBadgeText({ text: String(count) });
    chrome.action.setBadgeBackgroundColor({ color: '#d35400' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

async function incrementPending(delta) {
  const current = (await getStorage(STORAGE_KEYS.PENDING_COUNT)) || 0;
  const next = Math.max(0, current + delta);
  await setStorage({ [STORAGE_KEYS.PENDING_COUNT]: next });
  await updateBadge();
}

// FUNCIONES DE RECORDATORIOS
function buildNotificationOptions(reminder) {
  console.log('🧹 CLEAN notification options');
  return {
    type: 'basic',
    title: reminder.title || 'Recordatorio',
    message: reminder.message || 'Mensaje',
    iconUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' // Pixel transparente
  };
}

async function openBubble(reminder) {
  console.log('🧹 CLEAN openBubble - NO alwaysOnTop');
  
  const url = new URL(chrome.runtime.getURL('bubble/bubble.html'));
  url.searchParams.set('id', reminder.id);
  url.searchParams.set('title', reminder.title || 'Recordatorio');
  url.searchParams.set('message', reminder.message || '');
  url.searchParams.set('color', reminder.color || '#bdc3c7');
  
  chrome.windows.create({
    url: url.toString(),
    type: 'popup',
    width: 350,
    height: 150,
    focused: true,
    top: 100,
    left: 200
  }, function(win) {
    console.log('🧹 CLEAN window created:', win ? win.id : 'error');
    if (win && win.id) {
      bubbleWindows.set(reminder.id, win.id);
    }
  });

  // Contabilizar pendiente al mostrar bocadillo
  await incrementPending(1);
}

async function notifyReminder(reminder) {
  console.log('🧹 CLEAN notify:', reminder.title);
  
  const mode = reminder.displayMode || 'notification';
  if (mode === 'bubble' || mode === 'discrete') {
    await openBubble(reminder);
  } else {
    const options = buildNotificationOptions(reminder);
    chrome.notifications.create('clean-' + Date.now(), options, async (notifId) => {
      console.log('🧹 CLEAN notification created:', notifId);
      await incrementPending(1);
    });
  }
}

async function scheduleReminderAlarm(reminder) {
  const alarmName = `reminder:${reminder.id}`;
  const delayMs = (reminder.everyMinutes || 45) * 60 * 1000;
  
  chrome.alarms.create(alarmName, {
    when: Date.now() + delayMs
  });
  
  console.log('🧹 CLEAN alarm scheduled:', alarmName, 'in', reminder.everyMinutes, 'minutes');
}

// ALARMAS
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log('🧹 CLEAN alarm triggered:', alarm.name);
  
  if (!alarm.name.startsWith('reminder:')) return;
  
  const id = alarm.name.split(':')[1];
  const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
  const reminder = reminders.find(r => r.id === id);
  
  if (reminder && reminder.active) {
    await notifyReminder(reminder);
    
    // Reprogramar si es recurrente
    if (reminder.repeat) {
      await scheduleReminderAlarm(reminder);
    }
  }
});

// MESSAGE LISTENER COMPLETO
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // console.log('📨', msg.type); // Uncomment for debugging
  
  (async () => {
    try {
      if (msg.type === 'listReminders') {
        const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
        sendResponse({ reminders });
        
      } else if (msg.type === 'getPending') {
        const count = (await getStorage(STORAGE_KEYS.PENDING_COUNT)) || 0;
        sendResponse({ count });
        
      } else if (msg.type === 'createReminder') {
        console.log('📝 Creating reminder:', msg.title);
        
        try {
          const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
          
          const id = generateId();
          const newReminder = {
            id,
            title: msg.title || 'Recordatorio',
            message: msg.message || '',
            everyMinutes: Number(msg.everyMinutes) || 45,
            repeat: msg.repeat !== false,
            displayMode: msg.displayMode || 'notification',
            color: msg.color || '#bdc3c7',
            stubborn: msg.stubborn || false,
            soundEnabled: msg.soundEnabled || false,
            bubbleShape: msg.bubbleShape || 'rounded',
            echoEnabled: msg.echoEnabled || false,
            echoMinutes: Number(msg.echoMinutes) || 2,
            echoMax: Number(msg.echoMax) || 3,
            active: true
          };
          
          reminders.push(newReminder);
          await setStorage({ [STORAGE_KEYS.REMINDERS]: reminders });
          await scheduleReminderAlarm(newReminder);
          
          console.log('✅ Reminder created:', id);
          sendResponse({ ok: true, id });
          
        } catch (createError) {
          console.error('❌ Error creating reminder:', createError);
          sendResponse({ ok: false, error: createError.message });
        }
        
      } else if (msg.type === 'deleteReminder') {
        const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
        const reminderToDelete = reminders.find(r => r.id === msg.id);
        const newReminders = reminders.filter(r => r.id !== msg.id);
        
        await setStorage({ [STORAGE_KEYS.REMINDERS]: newReminders });
        
        // Guardar en historial si el recordatorio existía
        if (reminderToDelete) {
          const history = (await getStorage(STORAGE_KEYS.HISTORY)) || [];
          const historyEntry = {
            id: reminderToDelete.id,
            title: reminderToDelete.title,
            message: reminderToDelete.message,
            completedAt: Date.now(),
            action: 'deleted'
          };
          
          history.unshift(historyEntry); // Añadir al principio
          // Mantener solo los últimos 50 registros
          if (history.length > 50) {
            history.splice(50);
          }
          
          await setStorage({ [STORAGE_KEYS.HISTORY]: history });
          console.log('📜 ADDED TO HISTORY:', reminderToDelete.title);
        } else {
          console.log('⚠️ Reminder not found for deletion:', msg.id);
        }
        
        // Cancelar alarma
        chrome.alarms.clear(`reminder:${msg.id}`);
        
        console.log('🗑️ Reminder deleted:', msg.id);
        sendResponse({ ok: true });
        
      } else if (msg.type === 'updateReminder') {
        const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
        const index = reminders.findIndex(r => r.id === msg.id);
        
        if (index !== -1) {
          reminders[index] = { ...reminders[index], ...msg.update };
          await setStorage({ [STORAGE_KEYS.REMINDERS]: reminders });
          console.log('🧹 CLEAN reminder updated:', msg.id, 'changes:', msg.update);
          sendResponse({ ok: true });
        } else {
          console.log('🧹 CLEAN reminder not found for update:', msg.id);
          sendResponse({ ok: false, error: 'Reminder not found' });
        }
        
      } else if (msg.type === 'rescheduleAll') {
        const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
        
        // Cancelar todas las alarmas existentes
        const alarms = await chrome.alarms.getAll();
        for (const alarm of alarms) {
          if (alarm.name.startsWith('reminder:')) {
            await chrome.alarms.clear(alarm.name);
          }
        }
        
        // Reprogramar solo las activas
        for (const reminder of reminders) {
          if (reminder.active) {
            await scheduleReminderAlarm(reminder);
          }
        }
        
        console.log('🧹 CLEAN all alarms rescheduled');
        sendResponse({ ok: true });
        
      } else if (msg.type === 'clearHistory') {
        await setStorage({ [STORAGE_KEYS.HISTORY]: [] });
        console.log('🧹 CLEAN history cleared');
        sendResponse({ ok: true });
        
      } else if (msg.type === 'testNotification') {
        const testReminder = {
          id: 'test-' + Date.now(),
          title: 'Test Clean',
          message: 'Clean test message',
          displayMode: msg.mode || 'notification',
          color: '#2563eb'
        };
        await notifyReminder(testReminder);
        sendResponse({ ok: true });
        
      } else if (msg.type === 'getHistory') {
        const history = (await getStorage(STORAGE_KEYS.HISTORY)) || [];
        sendResponse({ history });
        
      } else if (msg.type === 'ping') {
        sendResponse({ ok: true, message: 'CLEAN service worker active', timestamp: Date.now() });
      
      } else if (msg.type === 'bubbleAction') {
        // Acciones desde el bocadillo (ventana popup)
        const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
        const r = reminders.find(r => r.id === msg.id);
        if (!r) return sendResponse({ ok: false });
        dismissedReminders.add(r.id);
        if (msg.action === 'snooze') {
          // Pausa 5 minutos
          r.pausedUntil = Date.now() + 5 * 60 * 1000;
          await setStorage({ [STORAGE_KEYS.REMINDERS]: reminders });
          chrome.alarms.create(`reminder:${r.id}`, { when: r.pausedUntil });
        } else if (msg.action === 'done') {
          // Si no es recurrente, desactivar
          if (r.repeat === false) {
            r.active = false;
            await chrome.alarms.clear(`reminder:${r.id}`);
          }
          await setStorage({ [STORAGE_KEYS.REMINDERS]: reminders });
        }
        await incrementPending(-1);
        sendResponse({ ok: true });
      } else if (msg.type === 'bubbleDismiss') {
        // Cierre por clic general en el bocadillo
        if (msg.id) dismissedReminders.add(msg.id);
        await incrementPending(-1);
        sendResponse({ ok: true });
      }
      
    } catch (error) {
      console.error('🧹 CLEAN error:', error);
      sendResponse({ ok: false, error: error.message });
    }
  })();
  
  return true;
});

console.log('✅ ReminderBuddy v4.1 FRESH - Loaded & Ready!');

// Listeners de notificaciones del sistema
chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  if (!notificationId.startsWith('clean-')) return;
  const reminders = (await getStorage(STORAGE_KEYS.REMINDERS)) || [];
  // No conocemos el id desde notif simple; en v4.1 mantenemos sólo el decremento
  if (buttonIndex === 0) {
    // Snooze genérico: bajar contador
    await incrementPending(-1);
  } else if (buttonIndex === 1) {
    await incrementPending(-1);
  }
});

chrome.notifications.onClosed.addListener(async (notificationId, byUser) => {
  if (!notificationId.startsWith('clean-')) return;
  if (byUser) {
    await incrementPending(-1);
  }
});

// Ajuste de badge al cerrar la ventana del bocadillo
chrome.windows.onRemoved.addListener(async (windowId) => {
  for (const [reminderId, winId] of bubbleWindows.entries()) {
    if (winId === windowId) {
      bubbleWindows.delete(reminderId);
      if (dismissedReminders.has(reminderId)) {
        dismissedReminders.delete(reminderId);
      } else {
        await incrementPending(-1);
      }
      break;
    }
  }
});

// Inicializa contador/badge si no existe
(async () => {
  const exists = await getStorage(STORAGE_KEYS.PENDING_COUNT);
  if (typeof exists !== 'number') {
    await setStorage({ [STORAGE_KEYS.PENDING_COUNT]: 0 });
  }
  await updateBadge();
})();