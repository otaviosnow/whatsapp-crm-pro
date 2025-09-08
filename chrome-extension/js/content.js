// Content script para integração com WhatsApp Web
console.log('🚀 WhatsApp CRM Pro - Content Script Iniciado');

class WhatsAppCRM {
  constructor() {
    this.isInitialized = false;
    this.currentChat = null;
    this.chatHistory = [];
    this.analytics = {
      messagesSent: 0,
      messagesReceived: 0,
      responseTime: [],
      activeChats: new Set()
    };
    
    this.init();
  }

  async init() {
    console.log('🔄 Inicializando WhatsApp CRM...');
    
    // Aguardar carregamento completo do WhatsApp Web
    await this.waitForWhatsApp();
    
    // Verificar autenticação
    const isAuthenticated = await this.checkAuthentication();
    if (!isAuthenticated) {
      console.log('❌ Usuário não autenticado');
      return;
    }
    
    // Injetar interface CRM
    this.injectCRMInterface();
    
    // Configurar listeners
    this.setupEventListeners();
    
    // Iniciar monitoramento
    this.startMonitoring();
    
    this.isInitialized = true;
    console.log('✅ WhatsApp CRM inicializado com sucesso!');
  }

  async waitForWhatsApp() {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const chatList = document.querySelector('[data-testid="chat-list"]');
        const chatPanel = document.querySelector('[data-testid="conversation-panel-wrapper"]');
        
        if (chatList && chatPanel) {
          clearInterval(checkInterval);
          console.log('✅ WhatsApp Web detectado');
          resolve();
        }
      }, 1000);
    });
  }

  async checkAuthentication() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getUserData' }, (response) => {
        resolve(response.success);
      });
    });
  }

  injectCRMInterface() {
    // Criar sidebar CRM
    this.createCRMSidebar();
    
    // Adicionar botões de ação
    this.addActionButtons();
    
    // Adicionar indicadores de status
    this.addStatusIndicators();
  }

  createCRMSidebar() {
    // Verificar se já existe
    if (document.getElementById('whatsapp-crm-sidebar')) return;

    const sidebar = document.createElement('div');
    sidebar.id = 'whatsapp-crm-sidebar';
    sidebar.className = 'whatsapp-crm-sidebar';
    
    sidebar.innerHTML = `
      <div class="crm-header">
        <h3>📊 CRM Pro</h3>
        <button id="crm-toggle" class="crm-toggle">−</button>
      </div>
      
      <div class="crm-content">
        <div class="crm-section">
          <h4>📈 Analytics</h4>
          <div class="crm-stats">
            <div class="stat-item">
              <span class="stat-label">Mensagens Hoje:</span>
              <span class="stat-value" id="messages-today">0</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Tempo Médio:</span>
              <span class="stat-value" id="avg-response-time">0s</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Chats Ativos:</span>
              <span class="stat-value" id="active-chats">0</span>
            </div>
          </div>
        </div>
        
        <div class="crm-section">
          <h4>⚡ Ações Rápidas</h4>
          <div class="crm-actions">
            <button class="crm-btn" id="quick-reply-btn">Resposta Rápida</button>
            <button class="crm-btn" id="transfer-chat-btn">Transferir Chat</button>
            <button class="crm-btn" id="add-note-btn">Adicionar Nota</button>
            <button class="crm-btn" id="mark-important-btn">Marcar Importante</button>
          </div>
        </div>
        
        <div class="crm-section">
          <h4>🏷️ Etiquetas</h4>
          <div class="crm-tags">
            <button class="tag-btn" data-tag="cliente">Cliente</button>
            <button class="tag-btn" data-tag="prospecto">Prospecto</button>
            <button class="tag-btn" data-tag="suporte">Suporte</button>
            <button class="tag-btn" data-tag="vendas">Vendas</button>
          </div>
        </div>
        
        <div class="crm-section">
          <h4>📝 Notas do Cliente</h4>
          <textarea id="client-notes" placeholder="Adicione notas sobre este cliente..."></textarea>
        </div>
      </div>
    `;

    // Inserir no DOM
    const mainPanel = document.querySelector('[data-testid="conversation-panel-wrapper"]');
    if (mainPanel) {
      mainPanel.appendChild(sidebar);
    }
  }

  addActionButtons() {
    // Adicionar botões na barra de mensagens
    const messageInput = document.querySelector('[data-testid="conversation-compose-box-input"]');
    if (messageInput && !document.getElementById('crm-action-buttons')) {
      const actionContainer = document.createElement('div');
      actionContainer.id = 'crm-action-buttons';
      actionContainer.className = 'crm-action-buttons';
      
      actionContainer.innerHTML = `
        <button class="crm-action-btn" id="crm-template-btn" title="Templates">
          📝
        </button>
        <button class="crm-action-btn" id="crm-schedule-btn" title="Agendar">
          ⏰
        </button>
        <button class="crm-action-btn" id="crm-analytics-btn" title="Analytics">
          📊
        </button>
      `;
      
      messageInput.parentNode.appendChild(actionContainer);
    }
  }

  addStatusIndicators() {
    // Adicionar indicadores de status nos chats
    const chatItems = document.querySelectorAll('[data-testid="cell-frame-container"]');
    chatItems.forEach(chat => {
      if (!chat.querySelector('.crm-status-indicator')) {
        const indicator = document.createElement('div');
        indicator.className = 'crm-status-indicator';
        indicator.innerHTML = '🟢';
        chat.appendChild(indicator);
      }
    });
  }

  setupEventListeners() {
    // Listener para mudança de chat
    this.setupChatChangeListener();
    
    // Listener para mensagens
    this.setupMessageListener();
    
    // Listener para botões CRM
    this.setupCRMButtonListeners();
  }

  setupChatChangeListener() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          const activeChat = document.querySelector('[data-testid="conversation-panel-wrapper"] [data-testid="conversation-header"]');
          if (activeChat && activeChat !== this.currentChat) {
            this.currentChat = activeChat;
            this.onChatChange();
          }
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  setupMessageListener() {
    const messageObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          const newMessages = mutation.addedNodes;
          newMessages.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const message = node.querySelector('[data-testid="msg-container"]');
              if (message) {
                this.onNewMessage(message);
              }
            }
          });
        }
      });
    });

    const chatPanel = document.querySelector('[data-testid="conversation-panel-wrapper"]');
    if (chatPanel) {
      messageObserver.observe(chatPanel, {
        childList: true,
        subtree: true
      });
    }
  }

  setupCRMButtonListeners() {
    // Toggle sidebar
    document.addEventListener('click', (e) => {
      if (e.target.id === 'crm-toggle') {
        this.toggleSidebar();
      }
      
      if (e.target.id === 'quick-reply-btn') {
        this.showQuickReplyModal();
      }
      
      if (e.target.id === 'transfer-chat-btn') {
        this.showTransferModal();
      }
      
      if (e.target.id === 'add-note-btn') {
        this.addNoteToChat();
      }
      
      if (e.target.id === 'mark-important-btn') {
        this.markChatAsImportant();
      }
      
      if (e.target.classList.contains('tag-btn')) {
        this.addTagToChat(e.target.dataset.tag);
      }
    });
  }

  onChatChange() {
    console.log('🔄 Chat alterado');
    this.updateChatInfo();
    this.loadChatHistory();
  }

  onNewMessage(message) {
    console.log('📨 Nova mensagem detectada');
    
    // Determinar se é mensagem recebida ou enviada
    const isOutgoing = message.querySelector('[data-testid="msg-check"]');
    
    if (isOutgoing) {
      this.analytics.messagesSent++;
    } else {
      this.analytics.messagesReceived++;
      this.analytics.activeChats.add(this.getCurrentChatId());
    }
    
    this.updateAnalytics();
    this.saveMessageToHistory(message);
  }

  updateChatInfo() {
    const chatHeader = document.querySelector('[data-testid="conversation-header"]');
    if (chatHeader) {
      const contactName = chatHeader.querySelector('[data-testid="conversation-header"] span')?.textContent;
      console.log('👤 Chat com:', contactName);
    }
  }

  loadChatHistory() {
    // Carregar histórico do chat atual
    const messages = document.querySelectorAll('[data-testid="msg-container"]');
    this.chatHistory = Array.from(messages).map(msg => ({
      content: msg.textContent,
      timestamp: new Date(),
      isOutgoing: !!msg.querySelector('[data-testid="msg-check"]')
    }));
  }

  saveMessageToHistory(message) {
    const messageData = {
      content: message.textContent,
      timestamp: new Date(),
      isOutgoing: !!message.querySelector('[data-testid="msg-check"]'),
      chatId: this.getCurrentChatId()
    };
    
    this.chatHistory.push(messageData);
    
    // Enviar para analytics
    chrome.runtime.sendMessage({
      action: 'sendAnalytics',
      data: {
        type: 'message',
        data: messageData
      }
    });
  }

  getCurrentChatId() {
    const chatHeader = document.querySelector('[data-testid="conversation-header"]');
    return chatHeader ? chatHeader.textContent.trim() : 'unknown';
  }

  updateAnalytics() {
    document.getElementById('messages-today')?.textContent = 
      this.analytics.messagesSent + this.analytics.messagesReceived;
    document.getElementById('active-chats')?.textContent = 
      this.analytics.activeChats.size;
  }

  toggleSidebar() {
    const sidebar = document.getElementById('whatsapp-crm-sidebar');
    const toggle = document.getElementById('crm-toggle');
    
    if (sidebar.classList.contains('collapsed')) {
      sidebar.classList.remove('collapsed');
      toggle.textContent = '−';
    } else {
      sidebar.classList.add('collapsed');
      toggle.textContent = '+';
    }
  }

  showQuickReplyModal() {
    // Implementar modal de respostas rápidas
    console.log('📝 Mostrando respostas rápidas');
  }

  showTransferModal() {
    // Implementar modal de transferência
    console.log('🔄 Mostrando transferência de chat');
  }

  addNoteToChat() {
    const notes = document.getElementById('client-notes');
    if (notes) {
      notes.focus();
    }
  }

  markChatAsImportant() {
    console.log('⭐ Marcando chat como importante');
  }

  addTagToChat(tag) {
    console.log('🏷️ Adicionando tag:', tag);
  }

  startMonitoring() {
    // Iniciar monitoramento contínuo
    setInterval(() => {
      this.updateAnalytics();
    }, 30000); // A cada 30 segundos
  }
}

// Inicializar quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new WhatsAppCRM();
  });
} else {
  new WhatsAppCRM();
}

console.log('✅ Content script carregado com sucesso!');
