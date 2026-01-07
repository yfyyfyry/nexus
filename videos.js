const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const Video = require('../models/Video');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Configurar Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configurar Multer para upload en memoria
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de video'), false);
    }
  }
});

// @route   POST /api/videos/upload
// @desc    Subir nuevo video
router.post('/upload', auth, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No se proporcionó ningún archivo de video'
      });
    }

    const { title, description, type = 'video', tags } = req.body;

    // Subir video a Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          resource_type: 'video',
          folder: 'nexus/videos',
          transformation: [
            { quality: 'auto' },
            { fetch_format: 'auto' }
          ]
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(req.file.buffer);
    });

    // Crear thumbnail automáticamente
    const thumbnailUrl = cloudinary.url(result.public_id, {
      resource_type: 'video',
      format: 'jpg',
      transformation: [
        { width: 640, height: 360, crop: 'fill' },
        { quality: 'auto' }
      ]
    });

    // Crear documento de video
    const video = new Video({
      title,
      description,
      videoUrl: result.secure_url,
      thumbnailUrl,
      type,
      author: req.user._id,
      duration: result.duration || 0,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : []
    });

    await video.save();

    // Populate author info
    await video.populate('author', 'name avatar color');

    res.status(201).json({
      success: true,
      message: 'Video subido exitosamente',
      data: {
        video
      }
    });
  } catch (error) {
    console.error('Error subiendo video:', error);
    res.status(500).json({
      success: false,
      message: 'Error subiendo el video',
      error: error.message
    });
  }
});

// @route   GET /api/videos
// @desc    Obtener videos (feed)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const type = req.query.type || 'video';
    const skip = (page - 1) * limit;

    const videos = await Video.find({ 
      type,
      isPublic: true,
      isProcessed: true 
    })
    .populate('author', 'name avatar color')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    const total = await Video.countDocuments({ 
      type,
      isPublic: true,
      isProcessed: true 
    });

    res.json({
      success: true,
      data: {
        videos,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo videos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo videos',
      error: error.message
    });
  }
});

// @route   GET /api/videos/:id
// @desc    Obtener video por ID
router.get('/:id', async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('author', 'name avatar color')
      .populate('comments.user', 'name avatar color');

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video no encontrado'
      });
    }

    // Incrementar vistas
    video.views += 1;
    await video.save();

    res.json({
      success: true,
      data: {
        video
      }
    });
  } catch (error) {
    console.error('Error obteniendo video:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo video',
      error: error.message
    });
  }
});

// @route   POST /api/videos/:id/like
// @desc    Dar/quitar like a video
router.post('/:id/like', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video no encontrado'
      });
    }

    const userId = req.user._id;
    const likeIndex = video.likes.indexOf(userId);

    if (likeIndex > -1) {
      // Quitar like
      video.likes.splice(likeIndex, 1);
    } else {
      // Agregar like
      video.likes.push(userId);
    }

    await video.save();

    res.json({
      success: true,
      message: likeIndex > -1 ? 'Like quitado' : 'Like agregado',
      data: {
        liked: likeIndex === -1,
        likesCount: video.likes.length
      }
    });
  } catch (error) {
    console.error('Error en like:', error);
    res.status(500).json({
      success: false,
      message: 'Error procesando like',
      error: error.message
    });
  }
});

// @route   POST /api/videos/:id/comment
// @desc    Agregar comentario a video
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'El comentario no puede estar vacío'
      });
    }

    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video no encontrado'
      });
    }

    const comment = {
      user: req.user._id,
      text: text.trim(),
      createdAt: new Date()
    };

    video.comments.push(comment);
    await video.save();

    // Populate el comentario agregado
    await video.populate('comments.user', 'name avatar color');

    const newComment = video.comments[video.comments.length - 1];

    res.status(201).json({
      success: true,
      message: 'Comentario agregado',
      data: {
        comment: newComment
      }
    });
  } catch (error) {
    console.error('Error agregando comentario:', error);
    res.status(500).json({
      success: false,
      message: 'Error agregando comentario',
      error: error.message
    });
  }
});

// @route   DELETE /api/videos/:id
// @desc    Eliminar video (solo autor o admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video no encontrado'
      });
    }

    // Verificar si es el autor o admin
    if (video.author.toString() !== req.user._id.toString() && req.user.email !== 'admin@nexus.com') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar este video'
      });
    }

    // Eliminar de Cloudinary
    const publicId = video.videoUrl.split('/').pop().split('.')[0];
    await cloudinary.uploader.destroy(`nexus/videos/${publicId}`, {
      resource_type: 'video'
    });

    // Eliminar de la base de datos
    await Video.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Video eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error eliminando video:', error);
    res.status(500).json({
      success: false,
      message: 'Error eliminando video',
      error: error.message
    });
  }
});

// @route   GET /api/videos/user/:userId
// @desc    Obtener videos de un usuario
router.get('/user/:userId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const videos = await Video.find({ 
      author: req.params.userId,
      isPublic: true,
      isProcessed: true 
    })
    .populate('author', 'name avatar color')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    const total = await Video.countDocuments({ 
      author: req.params.userId,
      isPublic: true,
      isProcessed: true 
    });

    res.json({
      success: true,
      data: {
        videos,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo videos del usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo videos del usuario',
      error: error.message
    });
  }
});

module.exports = router;
