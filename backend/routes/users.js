const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Chat = require('../models/Chat');

const router = express.Router();

// @route   GET /api/user/profile
// @desc    Obter perfil do usuário
// @access  Private
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        user: user.getPublicData()
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter perfil:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   PUT /api/user/profile
// @desc    Atualizar perfil do usuário
// @access  Private
router.put('/profile', [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  
  body('avatar')
    .optional()
    .isURL()
    .withMessage('Avatar deve ser uma URL válida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Dados inválidos',
        details: errors.array()
      });
    }

    const { name, avatar } = req.body;
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    // Atualizar campos
    if (name) user.name = name;
    if (avatar) user.avatar = avatar;

    await user.save();

    res.json({
      success: true,
      message: 'Perfil atualizado com sucesso',
      data: {
        user: user.getPublicData()
      }
    });

  } catch (error) {
    console.error('❌ Erro ao atualizar perfil:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   PUT /api/user/password
// @desc    Alterar senha
// @access  Private
router.put('/password', [
  body('currentPassword')
    .notEmpty()
    .withMessage('Senha atual é obrigatória'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Nova senha deve ter no mínimo 6 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Nova senha deve conter pelo menos uma letra minúscula, uma maiúscula e um número')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Dados inválidos',
        details: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    // Verificar senha atual
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Senha atual incorreta'
      });
    }

    // Atualizar senha
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Senha alterada com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao alterar senha:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/user/settings
// @desc    Obter configurações do usuário
// @access  Private
router.get('/settings', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        settings: user.settings
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter configurações:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   PUT /api/user/settings
// @desc    Atualizar configurações do usuário
// @access  Private
router.put('/settings', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    const { settings } = req.body;

    // Atualizar configurações
    if (settings.notifications) {
      user.settings.notifications = {
        ...user.settings.notifications,
        ...settings.notifications
      };
    }

    if (settings.businessHours) {
      user.settings.businessHours = {
        ...user.settings.businessHours,
        ...settings.businessHours
      };
    }

    if (settings.autoReply) {
      user.settings.autoReply = {
        ...user.settings.autoReply,
        ...settings.autoReply
      };
    }

    if (settings.crm) {
      user.settings.crm = {
        ...user.settings.crm,
        ...settings.crm
      };
    }

    await user.save();

    res.json({
      success: true,
      message: 'Configurações atualizadas com sucesso',
      data: {
        settings: user.settings
      }
    });

  } catch (error) {
    console.error('❌ Erro ao atualizar configurações:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/user/stats
// @desc    Obter estatísticas do usuário
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    // Buscar estatísticas dos chats
    const chatStats = await Chat.aggregate([
      { $match: { userId: user._id } },
      {
        $group: {
          _id: null,
          totalChats: { $sum: 1 },
          totalMessages: { $sum: '$messageCount.total' },
          avgResponseTime: { $avg: '$responseTime.average' },
          totalSatisfaction: { $avg: '$satisfaction.rating' }
        }
      }
    ]);

    const stats = chatStats[0] || {
      totalChats: 0,
      totalMessages: 0,
      avgResponseTime: 0,
      totalSatisfaction: 0
    };

    res.json({
      success: true,
      data: {
        stats: {
          ...stats,
          satisfaction: Math.round(stats.totalSatisfaction || 0)
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter estatísticas:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/user/chats
// @desc    Obter chats do usuário
// @access  Private
router.get('/chats', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      tags,
      priority,
      isImportant,
      isStarred,
      search
    } = req.query;

    const options = {
      limit: parseInt(limit),
      skip: (parseInt(page) - 1) * parseInt(limit),
      status,
      tags: tags ? tags.split(',') : undefined,
      priority,
      isImportant: isImportant === 'true',
      isStarred: isStarred === 'true',
      search
    };

    const chats = await Chat.findByUser(req.userId, options);
    const total = await Chat.countDocuments({ userId: req.userId });

    res.json({
      success: true,
      data: {
        chats: chats.map(chat => chat.getSummary()),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter chats:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/user/chats/:chatId
// @desc    Obter chat específico
// @access  Private
router.get('/chats/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;
    
    const chat = await Chat.findOne({
      _id: chatId,
      userId: req.userId
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat não encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        chat
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter chat:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   PUT /api/user/chats/:chatId
// @desc    Atualizar chat
// @access  Private
router.put('/chats/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;
    const updates = req.body;
    
    const chat = await Chat.findOne({
      _id: chatId,
      userId: req.userId
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat não encontrado'
      });
    }

    // Atualizar campos permitidos
    const allowedUpdates = ['tags', 'notes', 'priority', 'isImportant', 'isStarred', 'customFields'];
    
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        chat[field] = updates[field];
      }
    });

    await chat.save();

    res.json({
      success: true,
      message: 'Chat atualizado com sucesso',
      data: {
        chat: chat.getSummary()
      }
    });

  } catch (error) {
    console.error('❌ Erro ao atualizar chat:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   DELETE /api/user/account
// @desc    Deletar conta do usuário
// @access  Private
router.delete('/account', [
  body('password')
    .notEmpty()
    .withMessage('Senha é obrigatória para confirmar a exclusão')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Dados inválidos',
        details: errors.array()
      });
    }

    const { password } = req.body;
    const user = await User.findById(req.userId).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    // Verificar senha
    const isPasswordValid = await user.comparePassword(password);
    
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Senha incorreta'
      });
    }

    // Deletar chats do usuário
    await Chat.deleteMany({ userId: req.userId });

    // Deletar usuário
    await User.findByIdAndDelete(req.userId);

    res.json({
      success: true,
      message: 'Conta deletada com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao deletar conta:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

module.exports = router;
