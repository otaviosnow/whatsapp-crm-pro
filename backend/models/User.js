const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nome é obrigatório'],
    trim: true,
    maxlength: [100, 'Nome deve ter no máximo 100 caracteres']
  },
  
  email: {
    type: String,
    required: [true, 'Email é obrigatório'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  
  password: {
    type: String,
    required: [true, 'Senha é obrigatória'],
    minlength: [6, 'Senha deve ter no mínimo 6 caracteres'],
    select: false // Não incluir senha nas consultas por padrão
  },
  
  avatar: {
    type: String,
    default: null
  },
  
  role: {
    type: String,
    enum: ['user', 'admin', 'super_admin'],
    default: 'user'
  },
  
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'pro', 'enterprise'],
      default: 'free'
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'cancelled', 'past_due'],
      default: 'inactive'
    },
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    }
  },
  
  settings: {
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: false
      }
    },
    businessHours: {
      enabled: {
        type: Boolean,
        default: false
      },
      timezone: {
        type: String,
        default: 'America/Sao_Paulo'
      },
      schedule: [{
        day: {
          type: String,
          enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        },
        start: String, // HH:MM
        end: String,   // HH:MM
        enabled: {
          type: Boolean,
          default: true
        }
      }]
    },
    autoReply: {
      enabled: {
        type: Boolean,
        default: false
      },
      message: {
        type: String,
        default: 'Olá! Estou fora do horário comercial. Responderei assim que possível.'
      }
    },
    crm: {
      tags: [String],
      customFields: [{
        name: String,
        type: {
          type: String,
          enum: ['text', 'number', 'date', 'select', 'multiselect']
        },
        options: [String], // Para select e multiselect
        required: {
          type: Boolean,
          default: false
        }
      }]
    }
  },
  
  stats: {
    totalMessages: {
      type: Number,
      default: 0
    },
    totalChats: {
      type: Number,
      default: 0
    },
    avgResponseTime: {
      type: Number,
      default: 0 // em segundos
    },
    satisfaction: {
      type: Number,
      default: 0 // porcentagem
    },
    lastActive: {
      type: Date,
      default: Date.now
    }
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  emailVerified: {
    type: Boolean,
    default: false
  },
  
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  lastLogin: {
    type: Date,
    default: Date.now
  },
  
  loginAttempts: {
    type: Number,
    default: 0
  },
  
  lockUntil: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices
userSchema.index({ email: 1 });
userSchema.index({ 'subscription.stripeCustomerId': 1 });
userSchema.index({ createdAt: -1 });

// Virtual para verificar se a conta está bloqueada
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Middleware para hash da senha antes de salvar
userSchema.pre('save', async function(next) {
  // Só fazer hash se a senha foi modificada
  if (!this.isModified('password')) return next();
  
  try {
    // Hash da senha com salt de 12 rounds
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Método para comparar senhas
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Método para incrementar tentativas de login
userSchema.methods.incLoginAttempts = function() {
  // Se já está bloqueado e o tempo de bloqueio expirou
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  
  // Bloquear conta após 5 tentativas por 2 horas
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 horas
  }
  
  return this.updateOne(updates);
};

// Método para resetar tentativas de login
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 }
  });
};

// Método para atualizar última atividade
userSchema.methods.updateLastActive = function() {
  this.stats.lastActive = new Date();
  return this.save();
};

// Método para verificar se tem plano ativo
userSchema.methods.hasActiveSubscription = function() {
  return this.subscription.status === 'active' && 
         this.subscription.currentPeriodEnd > new Date();
};

// Método para obter limite de mensagens baseado no plano
userSchema.methods.getMessageLimit = function() {
  const limits = {
    free: 100,
    basic: 1000,
    pro: 5000,
    enterprise: -1 // ilimitado
  };
  
  return limits[this.subscription.plan] || limits.free;
};

// Método para verificar se pode enviar mensagem
userSchema.methods.canSendMessage = function() {
  if (!this.hasActiveSubscription()) {
    return this.stats.totalMessages < this.getMessageLimit();
  }
  return true;
};

// Método para obter dados públicos do usuário
userSchema.methods.getPublicData = function() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    avatar: this.avatar,
    role: this.role,
    subscription: {
      plan: this.subscription.plan,
      status: this.subscription.status,
      currentPeriodEnd: this.subscription.currentPeriodEnd
    },
    stats: {
      totalMessages: this.stats.totalMessages,
      totalChats: this.stats.totalChats,
      avgResponseTime: this.stats.avgResponseTime,
      satisfaction: this.stats.satisfaction
    },
    isActive: this.isActive,
    emailVerified: this.emailVerified,
    lastLogin: this.lastLogin,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);
