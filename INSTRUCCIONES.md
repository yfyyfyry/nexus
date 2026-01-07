# 🚀 Nexus - Instrucciones de Instalación

## 📋 Requisitos Previos

1. **Node.js 16+** - [Descargar aquí](https://nodejs.org/)
2. **MongoDB** - [Descargar aquí](https://www.mongodb.com/try/download/community)
3. **Cuenta de Cloudinary** - [Crear cuenta gratuita](https://cloudinary.com/users/register/free)

## 🛠️ Configuración del Backend

### 1. Instalar dependencias
```bash
cd backend
npm install
```

### 2. Configurar variables de entorno
Edita el archivo `backend/.env` con tus datos:

```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/nexus_db
JWT_SECRET=super_secreto_nexus_jwt_key_2024
JWT_EXPIRE=7d

# Configuración de Cloudinary (obtener de tu cuenta)
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret

NODE_ENV=development
```

### 3. Iniciar MongoDB
```bash
# En Windows (si está instalado en el path)
mongod

# O usando MongoDB Compass
```

### 4. Iniciar el backend
```bash
cd backend
npm run dev
```

El backend debería iniciar en `http://localhost:3001`

## 🌐 Configuración del Frontend

### 1. Estructura de archivos
Asegúrate de tener esta estructura:
```
g/
├── index.html              # Archivo principal
├── js/
│   ├── api.js            # Cliente de API
│   └── app-api.js        # Aplicación principal
└── backend/              # Backend completo
```

### 2. Abrir la aplicación
Abre `index.html` en tu navegador o usa un servidor local:

```bash
# Usando Python 3
python -m http.server 3000

# Usando Node.js
npx serve .

# O simplemente abre index.html en el navegador
```

## 🔧 Probar la Aplicación

### 1. Registro de Usuarios
- Abre `http://localhost:3000` (o donde sirvas el frontend)
- Crea una cuenta nueva
- Verifica que el backend reciba la petición en la consola

### 2. Subir Videos
- Inicia sesión
- Haz clic en el botón `+`
- Sube un video (máximo 100MB)
- Verifica que aparezca en Cloudinary y en el feed

### 3. Chat en Tiempo Real
- Abre la aplicación en dos ventanas/incógnito
- Inicia sesión con dos usuarios diferentes
- Envía mensajes y verifica que lleguen en tiempo real

### 4. Stories
- Sube una imagen/video como story
- Verifica que aparezca en la barra de stories
- Las stories expiran automáticamente en 24 horas

## 🐛 Solución de Problemas

### Backend no inicia
```bash
# Verificar que MongoDB esté corriendo
mongo --eval "db.adminCommand('ismaster')"

# Verificar puerto
netstat -ano | findstr :3001
```

### Error de conexión a MongoDB
- Asegúrate que MongoDB esté corriendo
- Verifica la cadena de conexión en `.env`
- Intenta con `mongodb://127.0.0.1:27017/nexus_db`

### Error de Cloudinary
- Verifica tus credenciales en el dashboard de Cloudinary
- Asegúrate de tener suficiente espacio gratuito
- Revisa el nombre del cloud (cloud_name)

### Frontend no conecta con backend
- Verifica que el backend esté corriendo en `localhost:3001`
- Revisa la consola del navegador para errores de CORS
- Asegúrate que las URLs en `js/api.js` sean correctas

## 📱 Características Implementadas

✅ **Autenticación** con JWT  
✅ **Upload de videos** a Cloudinary  
✅ **Chat en tiempo real** con Socket.IO  
✅ **Stories** con expiración automática  
✅ **Sistema de likes** y comentarios  
✅ **Seguimiento** de usuarios  
✅ **Búsqueda** de usuarios y videos  
✅ **Feed** de videos y shorts  
✅ **Perfil** con estadísticas  

## 🚀 Deployment (Producción)

### Backend
1. Configurar `NODE_ENV=production`
2. Usar MongoDB Atlas
3. Configurar dominios en CORS
4. Implementar HTTPS

### Frontend
1. Subir a hosting estático (Vercel, Netlify)
2. Actualizar URL de la API en `js/api.js`
3. Configurar dominios en Cloudinary

## 📞 Soporte

Si tienes problemas:
1. Revisa la consola del navegador
2. Revisa la terminal del backend
3. Verifica las variables de entorno
4. Asegúrate que todos los servicios estén corriendos

¡Disfruta de tu red social Nexus! 🎉
