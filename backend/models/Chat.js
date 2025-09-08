const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  contactId: {
    type: String,
    required: true,
    index: true
  },
  
  contactName: {
    type: String,
    required: true,
    trim: true
  },
  
  contactPhone: {
    type: String,
    required: true,
    trim: true
  },
  
  contactAvatar: {
    type: String,
    default: null
  },
  
  status: {
    type: String,
    enum: ['active', 'archived', 'blocked', 'deleted'],
    default: 'active'
  },
  
  tags: [{
    type: String,
    trim: true
  }],
  
  customFields: [{
    name: String,
    value: mongoose.Schema.Types.Mixed,
    type: {
      type: String,
      enum: ['text', 'number', 'date', 'select', 'multiselect']
    }
  }],
  
  notes: [{
    content: {
      type: String,
      required: true,
      trim: true
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  lastMessage: {
    content: String,
    timestamp: Date,
    isOutgoing: Boolean,
    messageType: {
      type: String,
      enum: ['text', 'image', 'video', 'audio', 'document', 'location', 'contact'],
      default: 'text'
    }
  },
  
  messageCount: {
    total: {
      type: Number,
      default: 0
    },
    sent: {
      type: Number,
      default: 0
    },
    received: {
      type: Number,
      default: 0
    }
  },
  
  responseTime: {
    total: {
      type: Number,
      default: 0 // em segundos
    },
    count: {
      type: Number,
      default: 0
    },
    average: {
      type: Number,
      default: 0
    }
  },
  
  satisfaction: {
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    feedback: String,
    date: Date
  },
  
  businessHours: {
    firstContact: Date,
    lastContact: Date,
    totalContacts: {
      type: Number,
      default: 0
    }
  },
  
  automation: {
    autoReplyEnabled: {
      type: Boolean,
      default: false
    },
    autoReplyMessage: String,
    lastAutoReply: Date,
    autoReplyCount: {
      type: Number,
      default: 0
    }
  },
  
  transfer: {
    transferred: {
      type: Boolean,
      default: false
    },
    transferredTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    transferredAt: Date,
    transferredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String
  },
  
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  
  isImportant: {
    type: Boolean,
    default: false
  },
  
  isStarred: {
    type: Boolean,
    default: false
  },
  
  lastActivity: {
    type: Date,
    default: Date.now
  },
  
  // Metadados
  source: {
    type: String,
    enum: ['whatsapp', 'import', 'api'],
    default: 'whatsapp'
  },
  
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices compostos
chatSchema.index({ userId: 1, contactId: 1 }, { unique: true });
chatSchema.index({ userId: 1, status: 1 });
chatSchema.index({ userId: 1, lastActivity: -1 });
chatSchema.index({ userId: 1, priority: 1 });
chatSchema.index({ userId: 1, isImportant: 1 });
chatSchema.index({ userId: 1, tags: 1 });

// Virtual para calcular tempo médio de resposta
chatSchema.virtual('avgResponseTime').get(function() {
  if (this.responseTime.count === 0) return 0;
  return Math.round(this.responseTime.total / this.responseTime.count);
});

// Virtual para verificar se está ativo (última atividade nas últimas 24h)
chatSchema.virtual('isActive').get(function() {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return this.lastActivity > oneDayAgo;
});

// Virtual para obter última nota
chatSchema.virtual('lastNote').get(function() {
  if (this.notes.length === 0) return null;
  return this.notes[this.notes.length - 1];
});

// Middleware para atualizar lastActivity antes de salvar
chatSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

// Método para adicionar mensagem
chatSchema.methods.addMessage = function(messageData) {
  this.lastMessage = {
    content: messageData.content,
    timestamp: messageData.timestamp || new Date(),
    isOutgoing: messageData.isOutgoing,
    messageType: messageData.messageType || 'text'
  };
  
  this.messageCount.total += 1;
  if (messageData.isOutgoing) {
    this.messageCount.sent += 1;
  } else {
    this.messageCount.received += 1;
  }
  
  return this.save();
};

// Método para adicionar nota
chatSchema.methods.addNote = function(content, authorId) {
  this.notes.push({
    content,
    author: authorId,
    createdAt: new Date()
  });
  
  return this.save();
};

// Método para adicionar tag
chatSchema.methods.addTag = function(tag) {
  if (!this.tags.includes(tag)) {
    this.tags.push(tag);
  }
  return this.save();
};

// Método para remover tag
chatSchema.methods.removeTag = function(tag) {
  this.tags = this.tags.filter(t => t !== tag);
  return this.save();
};

// Método para atualizar tempo de resposta
chatSchema.methods.updateResponseTime = function(responseTimeInSeconds) {
  this.responseTime.total += responseTimeInSeconds;
  this.responseTime.count += 1;
  this.responseTime.average = Math.round(this.responseTime.total / this.responseTime.count);
  
  return this.save();
};

// Método para definir satisfação
chatSchema.methods.setSatisfaction = function(rating, feedback = null) {
  this.satisfaction = {
    rating,
    feedback,
    date: new Date()
  };
  
  return this.save();
};

// Método para transferir chat
chatSchema.methods.transferChat = function(toUserId, byUserId, reason = null) {
  this.transfer = {
    transferred: true,
    transferredTo: toUserId,
    transferredAt: new Date(),
    transferredBy: byUserId,
    reason
  };
  
  return this.save();
};

// Método para arquivar chat
chatSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};

// Método para desarquivar chat
chatSchema.methods.unarchive = function() {
  this.status = 'active';
  return this.save();
};

// Método para bloquear chat
chatSchema.methods.block = function() {
  this.status = 'blocked';
  return this.save();
};

// Método para desbloquear chat
chatSchema.methods.unblock = function() {
  this.status = 'active';
  return this.save();
};

// Método para marcar como importante
chatSchema.methods.markAsImportant = function() {
  this.isImportant = true;
  return this.save();
};

// Método para desmarcar como importante
chatSchema.methods.unmarkAsImportant = function() {
  this.isImportant = false;
  return this.save();
};

// Método para favoritar
chatSchema.methods.star = function() {
  this.isStarred = true;
  return this.save();
};

// Método para desfavoritar
chatSchema.methods.unstar = function() {
  this.isStarred = false;
  return this.save();
};

// Método para obter dados resumidos
chatSchema.methods.getSummary = function() {
  return {
    id: this._id,
    contactName: this.contactName,
    contactPhone: this.contactPhone,
    contactAvatar: this.contactAvatar,
    status: this.status,
    tags: this.tags,
    lastMessage: this.lastMessage,
    messageCount: this.messageCount,
    avgResponseTime: this.avgResponseTime,
    satisfaction: this.satisfaction,
    priority: this.priority,
    isImportant: this.isImportant,
    isStarred: this.isStarred,
    isActive: this.isActive,
    lastActivity: this.lastActivity,
    createdAt: this.createdAt
  };
};

// Método estático para buscar chats do usuário
chatSchema.statics.findByUser = function(userId, options = {}) {
  const query = { userId };
  
  if (options.status) {
    query.status = options.status;
  }
  
  if (options.tags && options.tags.length > 0) {
    query.tags = { $in: options.tags };
  }
  
  if (options.priority) {
    query.priority = options.priority;
  }
  
  if (options.isImportant !== undefined) {
    query.isImportant = options.isImportant;
  }
  
  if (options.isStarred !== undefined) {
    query.isStarred = options.isStarred;
  }
  
  if (options.search) {
    query.$or = [
      { contactName: { $regex: options.search, $options: 'i' } },
      { contactPhone: { $regex: options.search, $options: 'i' } },
      { 'lastMessage.content': { $regex: options.search, $options: 'i' } }
    ];
  }
  
  return this.find(query)
    .sort({ lastActivity: -1 })
    .limit(options.limit || 50)
    .skip(options.skip || 0);
};

module.exports = mongoose.model('Chat', chatSchema);
