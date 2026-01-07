const mongoose = require('mongoose');

const storySchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  imageUrl: {
    type: String,
    required: [true, 'La imagen de la historia es requerida']
  },
  type: {
    type: String,
    enum: ['image', 'video'],
    default: 'image'
  },
  videoUrl: {
    type: String
  },
  duration: {
    type: Number,
    default: 5000 // 5 segundos por defecto
  },
  viewers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    viewedAt: {
      type: Date,
      default: Date.now
    }
  }],
  expiresAt: {
    type: Date,
    default: Date.now + 24 * 60 * 60 * 1000 // 24 horas
  },
  isExpired: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Índice para expiración automática
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Método para verificar si usuario vio la historia
storySchema.methods.isViewedBy = function(userId) {
  return this.viewers.some(viewer => viewer.user.toString() === userId.toString());
};

// Método para marcar como vista
storySchema.methods.markAsViewed = function(userId) {
  if (!this.isViewedBy(userId)) {
    this.viewers.push({ user: userId });
  }
  return this.save();
};

// Método para obtener estadísticas
storySchema.methods.getStats = function() {
  return {
    views: this.viewers.length,
    expiresAt: this.expiresAt,
    isExpired: this.isExpired
  };
};

module.exports = mongoose.model('Story', storySchema);
