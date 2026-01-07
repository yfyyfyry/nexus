# Nexus Backend

Backend para StreamView Nexus Infinity - Red social de videos y chat en tiempo real.

## 🚀 Características

- ✅ Autenticación con JWT
- ✅ Upload de videos a Cloudinary
- ✅ Chat en tiempo real con Socket.IO
- ✅ Stories con expiración automática
- ✅ Sistema de likes y comentarios
- ✅ Seguimiento de usuarios
- ✅ Base de datos MongoDB
- ✅ Validación y seguridad

## 📋 Requisitos

- Node.js 16+
- MongoDB 4.4+
- Cuenta de Cloudinary

## 🛠️ Instalación

1. Clonar el repositorio
2. Instalar dependencias:
```bash
cd backend
npm install
```

3. Configurar variables de entorno en `.env`:
```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/nexus_db
JWT_SECRET=super_secreto_nexus_jwt_key_2024
JWT_EXPIRE=7d
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret
NODE_ENV=development
```

4. Iniciar MongoDB
5. Iniciar servidor:
```bash
npm run dev
```

## 📡 API Endpoints

### Autenticación
- `POST /api/auth/register` - Registrar usuario
- `POST /api/auth/login` - Iniciar sesión
- `GET /api/auth/me` - Obtener usuario actual
- `PUT /api/auth/profile` - Actualizar perfil
- `POST /api/auth/logout` - Cerrar sesión

### Videos
- `POST /api/videos/upload` - Subir video
- `GET /api/videos` - Obtener feed de videos
- `GET /api/videos/:id` - Obtener video por ID
- `POST /api/videos/:id/like` - Dar/quitar like
- `POST /api/videos/:id/comment` - Agregar comentario
- `DELETE /api/videos/:id` - Eliminar video
- `GET /api/videos/user/:userId` - Videos de usuario

### Stories
- `POST /api/stories/upload` - Subir historia
- `GET /api/stories` - Obtener historias activas
- `POST /api/stories/:id/view` - Marcar como vista
- `DELETE /api/stories/:id` - Eliminar historia

### Usuarios
- `GET /api/users?q=query` - Buscar usuarios
- `GET /api/users/:id` - Perfil de usuario
- `POST /api/users/:id/follow` - Seguir/dejar de seguir
- `GET /api/users/:id/followers` - Seguidores
- `GET /api/users/:id/following` - Siguiendo

### Chat
- `GET /api/chats` - Lista de chats
- `GET /api/chats/:userId` - Mensajes con usuario
- `POST /api/chats/:userId/message` - Enviar mensaje
- `PUT /api/chats/:messageId/read` - Marcar como leído
- `DELETE /api/chats/:messageId` - Eliminar mensaje

## 🔧 Estructura del Proyecto

```
backend/
├── models/          # Modelos de Mongoose
├── routes/          # Rutas de la API
├── middleware/      # Middleware personalizado
├── server.js        # Servidor principal
├── package.json     # Dependencias
└── .env            # Variables de entorno
```

## 🛡️ Seguridad

- Helmet para headers de seguridad
- Rate limiting para prevenir abusos
- Validación de entrada sanitizada
- JWT con expiración
- Password hashing con bcrypt
- CORS configurado

## 📱 Socket.IO Events

- `join-chat` - Unirse a sala de chat
- `send-message` - Enviar mensaje en tiempo real
- `typing` - Indicador de escritura
- `new-message` - Recibir nuevo mensaje
- `user-typing` - Usuario escribiendo

## 🚀 Deployment

Para producción:
1. Configurar `NODE_ENV=production`
2. Usar MongoDB Atlas
3. Configurar Cloudinary production
4. Implementar HTTPS
5. Configurar reverse proxy (nginx)

## 📝 Notas

- Los videos se procesan automáticamente en Cloudinary
- Las historias expiran automáticamente en 24h
- Los mensajes se marcan como leídos en tiempo real
- El sistema de likes es optimizado con índices
