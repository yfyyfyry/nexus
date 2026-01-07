const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const Message = require('../models/Message');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Configurar Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configurar Multer
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  }
});

// @route   GET /api/chats
// @desc    Obtener lista de chats del usuario
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Obtener todos los mensajes donde el usuario es participante
    const messages = await Message.find({
      $or: [
        { sender: userId },
        { 'chat.participants': userId }
      ]
    })
    .populate('sender', 'name avatar color')
    .sort({ createdAt: -1 });

    // Agrupar por chat y obtener último mensaje
    const chatsMap = new Map();
    
    messages.forEach(msg => {
      const otherParticipant = msg.sender._id.toString() === userId.toString() 
        ? msg.chat.participants.find(p => p.toString() !== userId.toString())
        : msg.sender._id;

      if (!chatsMap.has(otherParticipant.toString())) {
        chatsMap.set(otherParticipant.toString(), {
          _id: otherParticipant,
          lastMessage: msg,
          unreadCount: 0
        });
      }
    });

    // Contar mensajes no leídos
    for (const [chatId, chat] of chatsMap) {
      const unreadCount = await Message.countDocuments({
        $or: [
          { sender: chatId, 'chat.participants': userId },
          { sender: userId, 'chat.participants': chatId }
        ],
        sender: { $ne: userId },
        isRead: false
      });
      
      chat.unreadCount = unreadCount;
    }

    // Obtener información de los usuarios
    const chatIds = Array.from(chatsMap.keys());
    const users = await User.find({ _id: { $in: chatIds } })
      .select('name avatar color lastOnline');

    const chats = Array.from(chatsMap.values()).map(chat => {
      const user = users.find(u => u._id.toString() === chat._id.toString());
      return {
        _id: chat._id,
        user: user,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount
      };
    });

    res.json({
      success: true,
      data: {
        chats: chats.sort((a, b) => 
          new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt)
        )
      }
    });
  } catch (error) {
    console.error('Error obteniendo chats:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo chats',
      error: error.message
    });
  }
});

// @route   GET /api/chats/:userId
// @desc    Obtener mensajes con un usuario específico
router.get('/:userId', auth, async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const otherUserId = req.params.userId;
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, 'chat.participants': otherUserId },
        { sender: otherUserId, 'chat.participants': currentUserId }
      ]
    })
    .populate('sender', 'name avatar color')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    // Marcar mensajes como leídos
    await Message.updateMany(
      {
        sender: otherUserId,
        'chat.participants': currentUserId,
        isRead: false
      },
      {
        $set: { isRead: true },
        $push: {
          readBy: {
            user: currentUserId,
            readAt: new Date()
          }
        }
      }
    );

    const total = await Message.countDocuments({
      $or: [
        { sender: currentUserId, 'chat.participants': otherUserId },
        { sender: otherUserId, 'chat.participants': currentUserId }
      ]
    });

    res.json({
      success: true,
      data: {
        messages: messages.reverse(), // Orden cronológico
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo mensajes:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo mensajes',
      error: error.message
    });
  }
});

// @route   POST /api/chats/:userId/message
// @desc    Enviar mensaje a usuario
router.post('/:userId/message', auth, upload.single('file'), async (req, res) => {
  try {
    const { content, type = 'text' } = req.body;
    const receiverId = req.params.userId;
    const senderId = req.user._id;

    // Verificar que el receptor existe
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    let fileUrl = null;
    let fileName = null;
    let fileSize = null;

    // Si hay archivo, subirlo a Cloudinary
    if (req.file) {
      const isImage = req.file.mimetype.startsWith('image/');
      const isVideo = req.file.mimetype.startsWith('video/');
      const resourceType = isVideo ? 'video' : 'auto';
      
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: resourceType,
            folder: `nexus/chats/${isImage ? 'images' : isVideo ? 'videos' : 'files'}`,
            resource_type: resourceType
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(req.file.buffer);
      });

      fileUrl = result.secure_url;
      fileName = req.file.originalname;
      fileSize = req.file.size;
    }

    // Crear mensaje
    const message = new Message({
      chat: {
        participants: [senderId, receiverId]
      },
      sender: senderId,
      content: type === 'text' ? content : null,
      type,
      fileUrl,
      fileName,
      fileSize
    });

    await message.save();
    await message.populate('sender', 'name avatar color');

    // Aquí podrías emitir el mensaje via Socket.IO
    // req.app.get('io').to(receiverId.toString()).emit('new-message', message);

    res.status(201).json({
      success: true,
      message: 'Mensaje enviado',
      data: {
        message
      }
    });
  } catch (error) {
    console.error('Error enviando mensaje:', error);
    res.status(500).json({
      success: false,
      message: 'Error enviando mensaje',
      error: error.message
    });
  }
});

// @route   PUT /api/chats/:messageId/read
// @desc    Marcar mensaje como leído
router.put('/:messageId/read', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Mensaje no encontrado'
      });
    }

    await message.markAsRead(req.user._id);

    res.json({
      success: true,
      message: 'Mensaje marcado como leído'
    });
  } catch (error) {
    console.error('Error marcando mensaje como leído:', error);
    res.status(500).json({
      success: false,
      message: 'Error marcando mensaje como leído',
      error: error.message
    });
  }
});

// @route   DELETE /api/chats/:messageId
// @desc    Eliminar mensaje
router.delete('/:messageId', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Mensaje no encontrado'
      });
    }

    // Solo el remitente puede eliminar el mensaje
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar este mensaje'
      });
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    await message.save();

    res.json({
      success: true,
      message: 'Mensaje eliminado'
    });
  } catch (error) {
    console.error('Error eliminando mensaje:', error);
    res.status(500).json({
      success: false,
      message: 'Error eliminando mensaje',
      error: error.message
    });
  }
});

module.exports = router;
