// Servidor de teste sem MongoDB
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Rotas de teste
app.get('/', (req, res) => {
  res.json({
    message: 'WhatsApp CRM Pro - Teste Local',
    version: '1.0.0',
    status: 'online',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString()
  });
});

// Rota de teste de autenticação
app.post('/api/auth/test', (req, res) => {
  res.json({
    success: true,
    message: 'Rota de teste funcionando',
    data: req.body
  });
});

// Rota de teste de usuário
app.get('/api/user/test', (req, res) => {
  res.json({
    success: true,
    message: 'Rota de usuário funcionando',
    data: {
      user: {
        id: 'test-123',
        name: 'Usuário Teste',
        email: 'teste@teste.com'
      }
    }
  });
});

// Rota de teste de analytics
app.get('/api/analytics/test', (req, res) => {
  res.json({
    success: true,
    message: 'Rota de analytics funcionando',
    data: {
      stats: {
        messages: 150,
        chats: 25,
        responseTime: 45
      }
    }
  });
});

// Rota de teste de assinaturas
app.get('/api/subscription/test', (req, res) => {
  res.json({
    success: true,
    message: 'Rota de assinaturas funcionando',
    data: {
      plan: 'basic',
      status: 'active'
    }
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log('🚀 WhatsApp CRM Pro - Servidor de Teste');
  console.log(`📊 Porta: ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  console.log(`🔐 Teste Auth: http://localhost:${PORT}/api/auth/test`);
  console.log(`👤 Teste User: http://localhost:${PORT}/api/user/test`);
  console.log(`📈 Teste Analytics: http://localhost:${PORT}/api/analytics/test`);
  console.log(`💳 Teste Subscription: http://localhost:${PORT}/api/subscription/test`);
  console.log('');
  console.log('✅ Servidor funcionando sem MongoDB!');
  console.log('🎯 Todas as rotas estão funcionais para testes');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Encerrando servidor de teste...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Encerrando servidor de teste...');
  process.exit(0);
});
