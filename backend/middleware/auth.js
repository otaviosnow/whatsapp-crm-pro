const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware de autenticação
const auth = async (req, res, next) => {
  try {
    // Verificar se o token existe no header
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: 'Token de acesso não fornecido'
      });
    }

    // Verificar se o token está no formato correto (Bearer token)
    const token = authHeader.startsWith('Bearer ') 
      ? authHeader.slice(7) 
      : authHeader;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Token de acesso inválido'
      });
    }

    // Verificar e decodificar o token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Buscar o usuário no banco de dados
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    // Verificar se o usuário está ativo
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'Conta desativada'
      });
    }

    // Verificar se a conta não está bloqueada
    if (user.isLocked) {
      return res.status(401).json({
        success: false,
        error: 'Conta temporariamente bloqueada. Tente novamente mais tarde.'
      });
    }

    // Adicionar o usuário ao objeto request
    req.user = user;
    req.userId = user._id;
    
    next();
  } catch (error) {
    console.error('❌ Erro na autenticação:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Token inválido'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expirado'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
};

// Middleware para verificar se é admin
const adminAuth = async (req, res, next) => {
  try {
    // Primeiro verificar autenticação básica
    await auth(req, res, () => {});
    
    // Verificar se o usuário é admin
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        error: 'Acesso negado. Permissões de administrador necessárias.'
      });
    }
    
    next();
  } catch (error) {
    console.error('❌ Erro na autenticação de admin:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
};

// Middleware para verificar se é super admin
const superAdminAuth = async (req, res, next) => {
  try {
    // Primeiro verificar autenticação básica
    await auth(req, res, () => {});
    
    // Verificar se o usuário é super admin
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        error: 'Acesso negado. Permissões de super administrador necessárias.'
      });
    }
    
    next();
  } catch (error) {
    console.error('❌ Erro na autenticação de super admin:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
};

// Middleware para verificar assinatura ativa
const subscriptionAuth = async (req, res, next) => {
  try {
    // Primeiro verificar autenticação básica
    await auth(req, res, () => {});
    
    // Verificar se tem assinatura ativa
    if (!req.user.hasActiveSubscription()) {
      return res.status(402).json({
        success: false,
        error: 'Assinatura necessária para acessar este recurso',
        subscription: {
          plan: req.user.subscription.plan,
          status: req.user.subscription.status,
          currentPeriodEnd: req.user.subscription.currentPeriodEnd
        }
      });
    }
    
    next();
  } catch (error) {
    console.error('❌ Erro na verificação de assinatura:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
};

// Middleware para verificar limite de mensagens
const messageLimitAuth = async (req, res, next) => {
  try {
    // Primeiro verificar autenticação básica
    await auth(req, res, () => {});
    
    // Verificar se pode enviar mensagem
    if (!req.user.canSendMessage()) {
      return res.status(429).json({
        success: false,
        error: 'Limite de mensagens atingido',
        limit: req.user.getMessageLimit(),
        used: req.user.stats.totalMessages
      });
    }
    
    next();
  } catch (error) {
    console.error('❌ Erro na verificação de limite de mensagens:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
};

// Middleware opcional de autenticação (não falha se não autenticado)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return next();
    }

    const token = authHeader.startsWith('Bearer ') 
      ? authHeader.slice(7) 
      : authHeader;

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (user && user.isActive && !user.isLocked) {
      req.user = user;
      req.userId = user._id;
    }
    
    next();
  } catch (error) {
    // Em caso de erro, continuar sem autenticação
    next();
  }
};

// Função para gerar token JWT
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Função para gerar token de refresh
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// Função para verificar token de refresh
const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.type !== 'refresh') {
      throw new Error('Token inválido');
    }
    
    return decoded;
  } catch (error) {
    throw new Error('Token de refresh inválido');
  }
};

module.exports = {
  auth,
  adminAuth,
  superAdminAuth,
  subscriptionAuth,
  messageLimitAuth,
  optionalAuth,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken
};
