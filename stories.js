const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const Story = require('../models/Story');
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
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen o video'), false);
    }
  }
});

// @route   POST /api/stories/upload
// @desc    Subir nueva historia
router.post('/upload', auth, upload.single('media'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No se proporcionó ningún archivo'
      });
    }

    const isVideo = req.file.mimetype.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';
    const folder = `nexus/stories/${resourceType}s`;

    // Subir a Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          resource_type: resourceType,
          folder,
          transformation: isVideo ? [
            { quality: 'auto' },
            { fetch_format: 'auto' }
          ] : [
            { quality: 'auto' },
            { fetch_format: 'auto' },
            { width: 1080, height: 1920, crop: 'fill' }
          ]
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(req.file.buffer);
    });

    // Crear historia
    const story = new Story({
      author: req.user._id,
      imageUrl: result.secure_url,
      type: isVideo ? 'video' : 'image',
      videoUrl: isVideo ? result.secure_url : undefined,
      duration: isVideo ? (result.duration || 10) * 1000 : 5000, // Convertir a ms
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 horas
    });

    await story.save();
    await story.populate('author', 'name avatar color');

    res.status(201).json({
      success: true,
      message: 'Historia subida exitosamente',
      data: {
        story
      }
    });
  } catch (error) {
    console.error('Error subiendo historia:', error);
    res.status(500).json({
      success: false,
      message: 'Error subiendo la historia',
      error: error.message
    });
  }
});

// @route   GET /api/stories
// @desc    Obtener historias activas
router.get('/', async (req, res) => {
  try {
    const stories = await Story.find({
      expiresAt: { $gt: new Date() },
      isExpired: false
    })
    .populate('author', 'name avatar color')
    .sort({ createdAt: -1 });

    // Agrupar por usuario
    const storiesByUser = {};
    stories.forEach(story => {
      const userId = story.author._id.toString();
      if (!storiesByUser[userId]) {
        storiesByUser[userId] = {
          user: story.author,
          stories: []
        };
      }
      storiesByUser[userId].stories.push(story);
    });

    res.json({
      success: true,
      data: {
        stories: Object.values(storiesByUser)
      }
    });
  } catch (error) {
    console.error('Error obteniendo historias:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo historias',
      error: error.message
    });
  }
});

// @route   POST /api/stories/:id/view
// @desc    Marcar historia como vista
router.post('/:id/view', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Historia no encontrada'
      });
    }

    await story.markAsViewed(req.user._id);

    res.json({
      success: true,
      message: 'Historia marcada como vista',
      data: {
        viewers: story.viewers.length
      }
    });
  } catch (error) {
    console.error('Error marcando historia como vista:', error);
    res.status(500).json({
      success: false,
      message: 'Error marcando historia como vista',
      error: error.message
    });
  }
});

// @route   DELETE /api/stories/:id
// @desc    Eliminar historia
router.delete('/:id', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Historia no encontrada'
      });
    }

    // Verificar si es el autor
    if (story.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar esta historia'
      });
    }

    // Eliminar de Cloudinary
    const publicId = story.imageUrl.split('/').pop().split('.')[0];
    const resourceType = story.type === 'video' ? 'video' : 'image';
    await cloudinary.uploader.destroy(`nexus/stories/${resourceType}s/${publicId}`, {
      resource_type: resourceType
    });

    // Eliminar de la base de datos
    await Story.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Historia eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error eliminando historia:', error);
    res.status(500).json({
      success: false,
      message: 'Error eliminando historia',
      error: error.message
    });
  }
});

module.exports = router;
