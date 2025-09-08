# 📊 WhatsApp CRM Pro - SaaS

Um CRM profissional para atendimento no WhatsApp Web, desenvolvido como extensão Chrome com backend Node.js completo.

## 🚀 Funcionalidades

### ✨ **Extensão Chrome**
- **Integração nativa** com WhatsApp Web
- **Sidebar CRM** com analytics em tempo real
- **Ações rápidas** para atendimento
- **Sistema de etiquetas** e notas
- **Templates de mensagem**
- **Automações básicas**

### 🔧 **Backend Node.js**
- **Autenticação JWT** completa
- **Sistema de assinaturas** com Stripe
- **Analytics avançadas** e relatórios
- **API RESTful** documentada
- **Webhooks** para integrações
- **Rate limiting** e segurança

### 📈 **Analytics & Relatórios**
- **Métricas de performance** em tempo real
- **Tempo médio de resposta**
- **Satisfação do cliente**
- **Relatórios por período**
- **Dashboard interativo**

### 💳 **Sistema de Assinaturas**
- **4 planos** (Gratuito, Básico, Pro, Empresarial)
- **Pagamentos via Stripe**
- **Webhooks automáticos**
- **Gestão de faturas**
- **Upgrade/downgrade**

## 🛠️ Tecnologias

### **Frontend (Extensão)**
- **Manifest V3** (Chrome Extension)
- **Vanilla JavaScript** (ES6+)
- **CSS3** com animações
- **Chrome APIs** (Storage, Tabs, Scripting)

### **Backend**
- **Node.js** + Express.js
- **MongoDB** + Mongoose
- **JWT** para autenticação
- **Stripe** para pagamentos
- **Bcrypt** para senhas
- **Helmet** para segurança

## 📦 Instalação

### **1. Backend**

```bash
cd backend
npm install
cp env.example .env
# Configure as variáveis de ambiente
npm run dev
```

### **2. Extensão Chrome**

1. Abra o Chrome e vá para `chrome://extensions/`
2. Ative o "Modo do desenvolvedor"
3. Clique em "Carregar sem compactação"
4. Selecione a pasta `chrome-extension`
5. A extensão será instalada

### **3. Configuração**

#### **Variáveis de Ambiente (.env)**
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/whatsapp-crm
JWT_SECRET=seu_jwt_secret_super_seguro
STRIPE_SECRET_KEY=sk_test_sua_chave_stripe
STRIPE_WEBHOOK_SECRET=whsec_sua_chave_webhook
```

## 🎯 Como Usar

### **1. Primeiro Uso**
1. Instale a extensão no Chrome
2. Acesse o WhatsApp Web
3. Clique no ícone da extensão
4. Faça login ou crie uma conta
5. A sidebar CRM aparecerá automaticamente

### **2. Funcionalidades Principais**

#### **📊 Analytics em Tempo Real**
- Mensagens enviadas/recebidas
- Tempo médio de resposta
- Chats ativos
- Satisfação do cliente

#### **⚡ Ações Rápidas**
- Respostas rápidas
- Transferir chat
- Adicionar notas
- Marcar como importante

#### **🏷️ Sistema de Etiquetas**
- Cliente
- Prospecto
- Suporte
- Vendas
- Personalizadas

#### **📝 Notas do Cliente**
- Histórico de atendimento
- Informações importantes
- Contexto da conversa

## 🔐 Autenticação

### **Registro**
```javascript
POST /api/auth/register
{
  "name": "João Silva",
  "email": "joao@email.com",
  "password": "MinhaSenh@123"
}
```

### **Login**
```javascript
POST /api/auth/login
{
  "email": "joao@email.com",
  "password": "MinhaSenh@123"
}
```

### **Token JWT**
```javascript
Authorization: Bearer <token>
```

## 💰 Planos de Assinatura

| Plano | Preço | Mensagens | Usuários | Recursos |
|-------|-------|-----------|----------|----------|
| **Gratuito** | R$ 0 | 100/mês | 1 | Básico |
| **Básico** | R$ 29,90 | 1.000/mês | 1 | Completo |
| **Pro** | R$ 79,90 | 5.000/mês | 3 | Avançado |
| **Empresarial** | R$ 199,90 | Ilimitado | Ilimitado | Premium |

## 📊 API Endpoints

### **Autenticação**
- `POST /api/auth/register` - Registrar usuário
- `POST /api/auth/login` - Fazer login
- `POST /api/auth/refresh` - Renovar token
- `GET /api/auth/me` - Dados do usuário

### **Usuário**
- `GET /api/user/profile` - Perfil do usuário
- `PUT /api/user/profile` - Atualizar perfil
- `GET /api/user/settings` - Configurações
- `PUT /api/user/settings` - Atualizar configurações

### **Analytics**
- `GET /api/analytics/overview` - Visão geral
- `GET /api/analytics/performance` - Performance
- `GET /api/analytics/satisfaction` - Satisfação
- `POST /api/analytics` - Enviar dados

### **Assinaturas**
- `GET /api/subscription/plans` - Planos disponíveis
- `GET /api/subscription/status` - Status da assinatura
- `POST /api/subscription/create-checkout` - Criar checkout
- `POST /api/subscription/cancel` - Cancelar assinatura

## 🔧 Desenvolvimento

### **Estrutura do Projeto**
```
whatsapp-crm-saas/
├── chrome-extension/          # Extensão Chrome
│   ├── manifest.json         # Configuração da extensão
│   ├── js/
│   │   ├── background.js     # Service Worker
│   │   ├── content.js        # Script de conteúdo
│   │   └── popup.js          # Popup da extensão
│   ├── css/
│   │   ├── whatsapp-crm.css  # Estilos da integração
│   │   └── popup.css         # Estilos do popup
│   └── popup/
│       └── index.html        # HTML do popup
├── backend/                   # Backend Node.js
│   ├── server.js             # Servidor principal
│   ├── models/               # Modelos do banco
│   ├── routes/               # Rotas da API
│   ├── middleware/           # Middlewares
│   └── package.json          # Dependências
└── README.md                 # Documentação
```

### **Scripts Disponíveis**
```bash
# Backend
npm run dev          # Desenvolvimento
npm start           # Produção
npm test            # Testes

# Extensão
# Carregar no Chrome em modo desenvolvedor
```

## 🚀 Deploy

### **Backend (Render)**
1. Conecte o repositório ao Render
2. Configure as variáveis de ambiente
3. Deploy automático

### **Extensão (Chrome Web Store)**
1. Compacte a pasta `chrome-extension`
2. Faça upload no Chrome Web Store
3. Configure preços e descrições

## 🔒 Segurança

- **JWT** com expiração
- **Rate limiting** por IP
- **Helmet** para headers de segurança
- **Validação** de dados com express-validator
- **CORS** configurado
- **Sanitização** de inputs

## 📈 Monitoramento

- **Logs** estruturados
- **Health checks** automáticos
- **Métricas** de performance
- **Alertas** de erro

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 🆘 Suporte

- **Email**: suporte@whatsappcrm.com
- **Documentação**: [docs.whatsappcrm.com](https://docs.whatsappcrm.com)
- **Issues**: [GitHub Issues](https://github.com/seu-usuario/whatsapp-crm-saas/issues)

## 🎉 Próximas Funcionalidades

- [ ] **IA para sugestões** de resposta
- [ ] **Integração com WhatsApp Business API**
- [ ] **App mobile** para iOS/Android
- [ ] **Integrações** com outros CRMs
- [ ] **Relatórios** personalizados
- [ ] **Automações** avançadas
- [ ] **Multi-idiomas**
- [ ] **API pública** para desenvolvedores

---

**Desenvolvido com ❤️ para revolucionar o atendimento no WhatsApp**
