# 🚀 Como Executar Localmente - WhatsApp CRM Pro

## 📋 Pré-requisitos

### **1. Node.js**
```bash
# Verificar se está instalado
node --version
npm --version

# Se não estiver, instale:
# https://nodejs.org/
```

### **2. MongoDB**
**Opção A: MongoDB Local**
```bash
# Instalar MongoDB
brew install mongodb-community

# Iniciar MongoDB
brew services start mongodb-community
```

**Opção B: MongoDB Atlas (Recomendado)**
1. Acesse: https://www.mongodb.com/atlas
2. Crie uma conta gratuita
3. Crie um cluster
4. Obtenha a string de conexão

## 🔧 Configuração

### **1. Configurar Variáveis de Ambiente**
```bash
cd backend
cp env.example .env
```

### **2. Editar arquivo .env**
```env
# Configurações do Servidor
NODE_ENV=development
PORT=3000

# MongoDB (escolha uma opção)
MONGODB_URI=mongodb://localhost:27017/whatsapp-crm
# OU
MONGODB_URI=mongodb+srv://usuario:senha@cluster.mongodb.net/whatsapp-crm

# JWT (mude para algo seguro)
JWT_SECRET=seu_jwt_secret_super_seguro_123456789

# Stripe (opcional para testes)
STRIPE_SECRET_KEY=sk_test_sua_chave_stripe
STRIPE_PUBLISHABLE_KEY=pk_test_sua_chave_stripe
```

## 🚀 Executar o Backend

### **1. Instalar Dependências**
```bash
cd backend
npm install
```

### **2. Iniciar o Servidor**
```bash
# Modo desenvolvimento (com nodemon)
npm run dev

# OU modo produção
npm start
```

### **3. Verificar se está funcionando**
```bash
# Abra o navegador em:
http://localhost:3000

# Deve aparecer:
{
  "message": "WhatsApp CRM API",
  "version": "1.0.0",
  "status": "online"
}
```

## 🧪 Testar as Rotas

### **1. Health Check**
```bash
curl http://localhost:3000/health
```

### **2. Registrar Usuário**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao@teste.com",
    "password": "MinhaSenh@123"
  }'
```

### **3. Fazer Login**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "joao@teste.com",
    "password": "MinhaSenh@123"
  }'
```

### **4. Testar com Token**
```bash
# Use o token retornado no login
curl -X GET http://localhost:3000/api/user/profile \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

## 📱 Testar a Extensão

### **1. Carregar Extensão no Chrome**
1. Abra `chrome://extensions/`
2. Ative "Modo desenvolvedor"
3. Clique "Carregar sem compactação"
4. Selecione a pasta `chrome-extension`

### **2. Configurar URL da API**
Edite o arquivo `chrome-extension/js/background.js`:
```javascript
// Linha 4, altere para:
const API_BASE_URL = 'http://localhost:3000';
```

### **3. Testar no WhatsApp Web**
1. Acesse https://web.whatsapp.com
2. Clique no ícone da extensão
3. Faça login
4. Teste as funcionalidades

## 🔍 Debug e Logs

### **1. Logs do Backend**
```bash
# O servidor mostra logs no terminal
🚀 Servidor rodando na porta 3000
✅ Conectado ao MongoDB
```

### **2. Logs da Extensão**
1. Vá para `chrome://extensions/`
2. Clique "Detalhes" na extensão
3. Clique "Inspecionar visualizações"
4. Veja os logs no console

### **3. Logs do WhatsApp Web**
1. Abra WhatsApp Web
2. Pressione F12
3. Vá para a aba "Console"
4. Veja os logs do content script

## 🛠️ Comandos Úteis

### **Backend**
```bash
# Instalar dependências
npm install

# Executar em desenvolvimento
npm run dev

# Executar em produção
npm start

# Verificar sintaxe
node -c server.js

# Limpar cache
npm cache clean --force
```

### **MongoDB**
```bash
# Conectar ao MongoDB
mongosh

# Listar bancos
show dbs

# Usar banco
use whatsapp-crm

# Listar coleções
show collections

# Ver usuários
db.users.find()
```

## 🚨 Solução de Problemas

### **Erro de Conexão MongoDB**
```bash
# Verificar se MongoDB está rodando
brew services list | grep mongodb

# Reiniciar MongoDB
brew services restart mongodb-community
```

### **Erro de Porta em Uso**
```bash
# Verificar processo na porta 3000
lsof -i :3000

# Matar processo
kill -9 PID_DO_PROCESSO
```

### **Erro de Dependências**
```bash
# Limpar e reinstalar
rm -rf node_modules package-lock.json
npm install
```

### **Erro de CORS**
```bash
# Verificar configuração CORS no server.js
# Adicionar localhost nas origens permitidas
```

## 📊 Testes Automatizados

### **1. Testar Todas as Rotas**
```bash
# Criar arquivo de teste
cat > test-routes.js << 'EOF'
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testRoutes() {
  try {
    // Testar health check
    const health = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health check:', health.data);
    
    // Testar registro
    const register = await axios.post(`${BASE_URL}/api/auth/register`, {
      name: 'Teste User',
      email: 'teste@teste.com',
      password: 'Teste123'
    });
    console.log('✅ Registro:', register.data);
    
    // Testar login
    const login = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: 'teste@teste.com',
      password: 'Teste123'
    });
    console.log('✅ Login:', login.data);
    
  } catch (error) {
    console.error('❌ Erro:', error.response?.data || error.message);
  }
}

testRoutes();
EOF

# Executar teste
node test-routes.js
```

## 🎯 Próximos Passos

1. **Testar todas as funcionalidades**
2. **Configurar Stripe para pagamentos**
3. **Configurar email para notificações**
4. **Fazer deploy para produção**

---

## 🎉 Sucesso!

Se tudo estiver funcionando, você verá:

- ✅ **Backend rodando** em http://localhost:3000
- ✅ **MongoDB conectado**
- ✅ **Extensão carregada** no Chrome
- ✅ **WhatsApp Web** com sidebar CRM
- ✅ **Login funcionando**
- ✅ **Analytics em tempo real**

**🚀 Seu WhatsApp CRM Pro está funcionando localmente!**
