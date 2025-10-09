# 🔔 ReminderBuddy

> Una extensión de Chrome moderna y elegante para gestionar recordatorios personalizables con múltiples modos de notificación.

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chrome.google.com/webstore)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-green?style=for-the-badge)](https://developer.chrome.com/docs/extensions/mv3/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Version](https://img.shields.io/badge/Version-4.1.0-blue?style=for-the-badge)](https://github.com/IPS-Web/ReminderBuddy)

## ✨ Características Principales

### 🎯 **Múltiples Modos de Notificación**
- **📢 Notificaciones del Sistema**: Notificaciones nativas de Chrome
- **💬 Bocadillos Emergentes**: Ventanas popup personalizables con colores
- **🤫 Modo Discreto**: Notificaciones sutiles y no intrusivas

### ⚙️ **Configuración Avanzada**
- **⏰ Intervalos Flexibles**: Desde 30 segundos hasta 1 semana
- **🔄 Repetición Inteligente**: Recordatorios únicos o recurrentes
- **🎨 Personalización Visual**: Colores y formas personalizables
- **🔊 Control de Sonido**: Activar/desactivar alertas sonoras

### 📱 **Gestión Completa**
- **📝 Creación Rápida**: Formulario intuitivo y validado
- **📋 Lista Organizada**: Vista completa de todos los recordatorios
- **🗂️ Historial**: Registro de recordatorios completados y eliminados
- **📤📥 Exportar/Importar**: Backup y sincronización de datos

## 🚀 Instalación

### Método 1: Desarrollo Local
```bash
# Clonar el repositorio
git clone https://github.com/IPS-Web/ReminderBuddy.git
cd ReminderBuddy

# Abrir Chrome Extensions
# Ve a chrome://extensions/
# Activa "Modo de desarrollador"
# Haz clic en "Cargar extensión sin empaquetar"
# Selecciona la carpeta: extension_CLEAN_v41/
```

### Método 2: Chrome Web Store
*Próximamente disponible en Chrome Web Store*

## 📖 Uso

### 1️⃣ **Crear un Recordatorio**
1. Haz clic en el icono de ReminderBuddy
2. Selecciona "Opciones" o abre la página de configuración
3. Completa el formulario:
   - **Título**: Nombre del recordatorio (obligatorio)
   - **Mensaje**: Descripción adicional (opcional)
   - **Intervalo**: Frecuencia en minutos
   - **Modo**: Tipo de notificación
   - **Configuraciones adicionales**: Repetición, sonido, etc.

### 2️⃣ **Gestionar Recordatorios**
- **✅ Activar/Desactivar**: Toggle rápido sin eliminar
- **🗑️ Eliminar**: Elimina permanentemente (se guarda en historial)
- **📊 Monitorear**: Ve el estado y configuración en tiempo real

### 3️⃣ **Personalización**
```javascript
// Ejemplo de configuración avanzada
{
  title: "Beber agua",
  message: "Mantente hidratado",
  everyMinutes: 30,
  displayMode: "bubble",
  color: "#3498db",
  repeat: true,
  stubborn: false,
  echoEnabled: true
}
```

## 🎨 Modos de Visualización

| Modo | Descripción | Características |
|------|-------------|-----------------|
| **Notificación** | Notificación estándar del sistema | • Integrada con Chrome<br>• Sonido opcional<br>• Persistente |
| **Bocadillo** | Ventana popup personalizada | • Colores personalizables<br>• Formas variadas<br>• Posicionamiento inteligente |
| **Discreto** | Versión sutil del bocadillo | • Menos intrusivo<br>• Ideal para trabajo<br>• Aparición suave |

## 🛠️ Arquitectura Técnica

### **Estructura del Proyecto**
```
extension_CLEAN_v41/
├── 📁 background/
│   └── background.js     # Service Worker principal
├── 📁 options/
│   ├── options.html      # Interfaz de configuración
│   ├── options.css       # Estilos de la interfaz
│   └── options.js        # Lógica de opciones
├── 📁 popup/
│   ├── popup.html        # Popup de la extensión
│   ├── popup.css         # Estilos del popup
│   └── popup.js          # Lógica del popup
├── 📁 bubble/
│   ├── bubble.html       # Ventana de notificación
│   ├── bubble.css        # Estilos del bocadillo
│   └── bubble.js         # Lógica del bocadillo
└── manifest.json         # Configuración de la extensión
```

### **APIs Utilizadas**
- **`chrome.alarms`**: Programación de recordatorios
- **`chrome.notifications`**: Notificaciones del sistema
- **`chrome.storage.local`**: Almacenamiento de datos
- **`chrome.windows`**: Gestión de ventanas popup
- **`chrome.runtime`**: Comunicación entre componentes

### **Tecnologías**
- **Manifest V3**: Última versión de extensiones de Chrome
- **Service Workers**: Background processing moderno
- **ES6+ JavaScript**: Sintaxis moderna y async/await
- **CSS Grid/Flexbox**: Layout responsive
- **Chrome Extension APIs**: Integración nativa

## 🔧 Desarrollo

### **Requisitos**
- Chrome 88+ (Manifest V3 compatible)
- Conocimientos básicos de JavaScript
- Editor de código (recomendado: VS Code)

### **Configuración del Entorno**
```bash
# Estructura recomendada para desarrollo
git clone https://github.com/IPS-Web/ReminderBuddy.git
cd ReminderBuddy

# Activar modo desarrollador en Chrome
# chrome://extensions/ > Developer mode ON

# Cargar extensión sin empaquetar
# Load unpacked > Seleccionar carpeta extension_CLEAN_v41/
```

### **Debugging**
```javascript
// Habilitar logs de debug en background.js
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log('📨', msg.type); // Descomentar para debugging
  // ... resto del código
});
```

## 📊 Características Avanzadas

### **🔄 Sistema de Eco**
Los recordatorios pueden configurarse para repetirse automáticamente si no son atendidos:
```javascript
{
  echoEnabled: true,
  echoMinutes: 2,    // Repetir cada 2 minutos
  echoMax: 3         // Máximo 3 repeticiones
}
```

### **💾 Almacenamiento Inteligente**
- **Persistencia**: Los datos se mantienen entre sesiones
- **Límites**: Máximo 50 entradas en historial
- **Optimización**: Limpieza automática de datos antiguos

### **🎯 Validación Robusta**
- Títulos: 1-100 caracteres
- Mensajes: Máximo 200 caracteres
- Intervalos: 0.5 minutos a 1 semana
- Eco: 1-60 minutos

## 🤝 Contribución

¡Las contribuciones son bienvenidas! Por favor sigue estos pasos:

1. **Fork** el repositorio
2. Crea una **rama** para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. **Commit** tus cambios (`git commit -am 'Añadir nueva funcionalidad'`)
4. **Push** a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un **Pull Request**

### **Estándares de Código**
- Usar ES6+ JavaScript
- Comentarios en español
- Nombres descriptivos para variables y funciones
- Validación de entrada en todos los formularios

## 📝 Changelog

### **v4.1.0** (2025-10-09)
- ✅ Sistema de historial completamente funcional
- 🧹 Logs de debug optimizados
- 🐛 Corrección de problemas de cache
- 💬 Mejoras en notificaciones bocadillo

### **v4.0.0** (2025-09-25)
- 🚀 Migración completa a Manifest V3
- 🔧 Refactorización del service worker
- 🎨 Interfaz de usuario renovada
- 📊 Sistema de gestión de recordatorios mejorado

## 📄 Licencia

Este proyecto está licenciado bajo la **MIT License** - ve el archivo [LICENSE](LICENSE) para más detalles.

## 🆘 Soporte

¿Tienes problemas o sugerencias?

- 📧 **Email**: [soporte@reminderbuddy.com](mailto:soporte@reminderbuddy.com)
- 🐛 **Issues**: [GitHub Issues](https://github.com/IPS-Web/ReminderBuddy/issues)
- 💬 **Discusiones**: [GitHub Discussions](https://github.com/IPS-Web/ReminderBuddy/discussions)

## ⭐ Agradecimientos

- **Chrome Extensions Team** por la documentación de Manifest V3
- **MDN Web Docs** por las referencias de APIs
- **Comunidad Open Source** por inspiración y feedback

---

<div align="center">

**🔔 ¡Nunca olvides lo importante con ReminderBuddy! 🔔**

[⬆ Volver arriba](#-reminderbuddy)

</div>