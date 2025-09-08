# 📱 Guia de Instalação da Extensão Chrome

## 🚀 Instalação Rápida

### **1. Preparar a Extensão**
```bash
# Navegue até a pasta do projeto
cd /Users/tavin/Desktop/whatsapp-crm-saas

# A pasta chrome-extension já está pronta para uso
```

### **2. Instalar no Chrome**

1. **Abra o Chrome** e digite na barra de endereços:
   ```
   chrome://extensions/
   ```

2. **Ative o Modo Desenvolvedor**:
   - Clique no botão "Modo do desenvolvedor" no canto superior direito
   - O botão ficará azul quando ativado

3. **Carregar a Extensão**:
   - Clique em "Carregar sem compactação"
   - Navegue até a pasta: `/Users/tavin/Desktop/whatsapp-crm-saas/chrome-extension`
   - Selecione a pasta e clique "Abrir"

4. **Verificar Instalação**:
   - A extensão "WhatsApp CRM Pro" aparecerá na lista
   - O ícone da extensão aparecerá na barra de ferramentas do Chrome

### **3. Configurar Permissões**

A extensão solicitará permissões para:
- ✅ **Acessar web.whatsapp.com** (necessário para integração)
- ✅ **Armazenar dados** (para configurações e cache)
- ✅ **Executar scripts** (para funcionalidades do CRM)

Clique em "Permitir" para todas as permissões.

## 🎯 Primeiro Uso

### **1. Acessar WhatsApp Web**
1. Abra uma nova aba no Chrome
2. Acesse: https://web.whatsapp.com
3. Faça login com seu WhatsApp

### **2. Ativar o CRM**
1. Clique no ícone da extensão na barra de ferramentas
2. Faça login ou crie uma conta
3. A sidebar CRM aparecerá automaticamente no WhatsApp Web

### **3. Funcionalidades Disponíveis**
- 📊 **Analytics em tempo real**
- ⚡ **Ações rápidas**
- 🏷️ **Sistema de etiquetas**
- 📝 **Notas do cliente**
- ⚙️ **Configurações**

## 🔧 Solução de Problemas

### **Extensão não aparece**
```bash
# Verificar se a pasta está correta
ls -la /Users/tavin/Desktop/whatsapp-crm-saas/chrome-extension/

# Deve conter:
# - manifest.json
# - js/
# - css/
# - popup/
```

### **Permissões negadas**
1. Vá para `chrome://extensions/`
2. Clique em "Detalhes" na extensão
3. Verifique se todas as permissões estão ativadas

### **Sidebar não aparece**
1. Recarregue a página do WhatsApp Web (F5)
2. Verifique se está logado na extensão
3. Abra o console do navegador (F12) para ver erros

### **Erro de conexão com API**
1. Verifique se o backend está rodando
2. Confirme a URL da API no arquivo `background.js`
3. Verifique as configurações de CORS

## 📱 Testando a Extensão

### **1. Teste Básico**
1. Acesse WhatsApp Web
2. Clique no ícone da extensão
3. Faça login
4. Verifique se a sidebar aparece

### **2. Teste de Funcionalidades**
1. **Analytics**: Envie/receba mensagens e veja as métricas
2. **Etiquetas**: Adicione etiquetas aos contatos
3. **Notas**: Adicione notas aos chats
4. **Ações**: Use os botões de ação rápida

### **3. Teste de Persistência**
1. Feche e reabra o Chrome
2. Acesse WhatsApp Web novamente
3. Verifique se o login persiste
4. Confirme se as configurações foram salvas

## 🚀 Desenvolvimento

### **Modo Desenvolvimento**
```bash
# Para fazer alterações na extensão:
1. Edite os arquivos na pasta chrome-extension/
2. Vá para chrome://extensions/
3. Clique no botão de atualizar (🔄) na extensão
4. Recarregue o WhatsApp Web
```

### **Debug**
```bash
# Console da extensão:
1. Vá para chrome://extensions/
2. Clique em "Detalhes" na extensão
3. Clique em "Inspecionar visualizações"
4. Selecione "background page" ou "popup"

# Console do WhatsApp Web:
1. Abra WhatsApp Web
2. Pressione F12
3. Vá para a aba "Console"
4. Veja os logs do content script
```

## 📋 Checklist de Instalação

- [ ] Chrome atualizado (versão 88+)
- [ ] Modo desenvolvedor ativado
- [ ] Extensão carregada sem erros
- [ ] Permissões concedidas
- [ ] WhatsApp Web acessível
- [ ] Login na extensão funcionando
- [ ] Sidebar CRM visível
- [ ] Analytics funcionando
- [ ] Ações rápidas funcionando

## 🆘 Suporte

Se encontrar problemas:

1. **Verifique o console** do navegador para erros
2. **Recarregue** a extensão e o WhatsApp Web
3. **Reinstale** a extensão se necessário
4. **Verifique** se o backend está rodando

---

**🎉 Sua extensão WhatsApp CRM Pro está pronta para uso!**
