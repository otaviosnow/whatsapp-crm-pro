// Teste local do servidor
const express = require('express');
const app = express();

// Middleware básico
app.use(express.json());

// Rota de teste
app.get('/', (req, res) => {
  res.json({
    message: 'WhatsApp CRM API - Teste Local',
    status: 'online',
    timestamp: new Date().toISOString()
  });
});

// Health check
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

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor de teste rodando na porta ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  console.log(`🔐 Teste: http://localhost:${PORT}/api/auth/test`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Encerrando servidor de teste...');
  process.exit(0);
});
