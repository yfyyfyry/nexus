const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'El título es requerido'],
    trim: true,
    maxlength: [100, 'El título no puede exceder 100 caracteres']
  },
  description: {
    type: String,
    maxlength: [500, 'La descripción no puede exceder 500 caracteres']
  },
  videoUrl: {
    type: String,
    required: [true, 'La URL del video es requerida']
  },
  thumbnailUrl: {
    type: String
  },
  type: {
    type: String,
    enum: ['video', 'short'],
    default: 'video'
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: [300, 'El comentario no puede exceder 300 caracteres']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  shares: {
    type: Number,
    default: 0
  },
  views: {
    type: Number,
    default: 0
  },
  duration: {
    type: Number, // en segundos
    required: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  isPublic: {
    type: Boolean,
    default: true
  },
  isProcessed: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Índices para mejor rendimiento
videoSchema.index({ author: 1, createdAt: -1 });
videoSchema.index({ type: 1, createdAt: -1 });
videoSchema.index({ likes: -1 });
videoSchema.index({ views: -1 });

// Método para obtener estadísticas
videoSchema.methods.getStats = function() {
  return {
    likes: this.likes.length,
    comments: this.comments.length,
    shares: this.shares,
    views: this.views
  };
};

// Método para verificar si usuario dio like
videoSchema.methods.isLikedBy = function(userId) {
  return this.likes.includes(userId);
};

module.exports = mongoose.model('Video', videoSchema);
