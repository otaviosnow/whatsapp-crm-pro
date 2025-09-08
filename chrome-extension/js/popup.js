// WhatsApp CRM Pro - Popup Script
console.log('🚀 WhatsApp CRM Pro - Popup Script Iniciado');

class PopupManager {
  constructor() {
    this.isAuthenticated = false;
    this.userData = null;
    this.init();
  }

  async init() {
    console.log('🔄 Inicializando popup...');
    
    // Verificar status de autenticação
    await this.checkAuthenticationStatus();
    
    // Configurar event listeners
    this.setupEventListeners();
    
    // Atualizar interface
    this.updateUI();
    
    console.log('✅ Popup inicializado com sucesso!');
  }

  async checkAuthenticationStatus() {
    try {
      const result = await chrome.storage.sync.get(['isAuthenticated', 'userData', 'token']);
      
      this.isAuthenticated = result.isAuthenticated || false;
      this.userData = result.userData || null;
      
      console.log('🔐 Status de autenticação:', this.isAuthenticated);
      
      if (this.isAuthenticated) {
        // Verificar se o token ainda é válido
        await this.validateToken();
      }
    } catch (error) {
      console.error('❌ Erro ao verificar autenticação:', error);
      this.isAuthenticated = false;
    }
  }

  async validateToken() {
    try {
      const response = await this.sendMessageToBackground({
        action: 'getUserData'
      });
      
      if (!response.success) {
        // Token inválido, fazer logout
        await this.logout();
      } else {
        // Atualizar dados do usuário
        this.userData = response.data;
        await chrome.storage.sync.set({ userData: response.data });
      }
    } catch (error) {
      console.error('❌ Erro ao validar token:', error);
      await this.logout();
    }
  }

  setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.logout());
    }

    // Action buttons
    const actionButtons = [
      'open-dashboard',
      'open-settings', 
      'open-templates',
      'open-analytics',
      'upgrade-btn'
    ];

    actionButtons.forEach(buttonId => {
      const button = document.getElementById(buttonId);
      if (button) {
        button.addEventListener('click', () => this.handleActionClick(buttonId));
      }
    });

    // Forgot password
    const forgotPassword = document.getElementById('forgot-password');
    if (forgotPassword) {
      forgotPassword.addEventListener('click', (e) => {
        e.preventDefault();
        this.showForgotPassword();
      });
    }

    // Create account
    const createAccount = document.getElementById('create-account');
    if (createAccount) {
      createAccount.addEventListener('click', (e) => {
        e.preventDefault();
        this.showCreateAccount();
      });
    }
  }

  async handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const loginBtn = document.getElementById('login-btn');
    const btnText = loginBtn.querySelector('.btn-text');
    const btnLoading = loginBtn.querySelector('.btn-loading');

    // Mostrar loading
    btnText.style.display = 'none';
    btnLoading.style.display = 'inline';
    loginBtn.disabled = true;

    try {
      const response = await this.sendMessageToBackground({
        action: 'authenticate',
        data: { email, password }
      });

      if (response.success) {
        this.isAuthenticated = true;
        this.userData = response.data.user;
        
        // Salvar dados
        await chrome.storage.sync.set({
          isAuthenticated: true,
          userData: response.data.user,
          token: response.data.token
        });

        this.showSuccess('Login realizado com sucesso!');
        this.updateUI();
        
        // Fechar popup após 1 segundo
        setTimeout(() => {
          window.close();
        }, 1000);
        
      } else {
        this.showError(response.error || 'Erro no login');
      }
    } catch (error) {
      console.error('❌ Erro no login:', error);
      this.showError('Erro de conexão. Tente novamente.');
    } finally {
      // Esconder loading
      btnText.style.display = 'inline';
      btnLoading.style.display = 'none';
      loginBtn.disabled = false;
    }
  }

  async logout() {
    try {
      // Limpar dados locais
      await chrome.storage.sync.clear();
      
      this.isAuthenticated = false;
      this.userData = null;
      
      this.updateUI();
      this.showSuccess('Logout realizado com sucesso!');
      
    } catch (error) {
      console.error('❌ Erro no logout:', error);
    }
  }

  handleActionClick(action) {
    console.log('🔘 Ação clicada:', action);
    
    switch (action) {
      case 'open-dashboard':
        this.openDashboard();
        break;
      case 'open-settings':
        this.openSettings();
        break;
      case 'open-templates':
        this.openTemplates();
        break;
      case 'open-analytics':
        this.openAnalytics();
        break;
      case 'upgrade-btn':
        this.openUpgrade();
        break;
    }
  }

  openDashboard() {
    // Abrir dashboard em nova aba
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com'
    });
  }

  openSettings() {
    // Abrir configurações em nova aba
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com/settings'
    });
  }

  openTemplates() {
    // Abrir templates em nova aba
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com/templates'
    });
  }

  openAnalytics() {
    // Abrir analytics em nova aba
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com/analytics'
    });
  }

  openUpgrade() {
    // Abrir página de upgrade
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com/upgrade'
    });
  }

  showForgotPassword() {
    // Abrir página de recuperação de senha
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com/forgot-password'
    });
  }

  showCreateAccount() {
    // Abrir página de criação de conta
    chrome.tabs.create({
      url: 'https://whatsapp-crm-dashboard.onrender.com/register'
    });
  }

  updateUI() {
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const statusIndicator = document.getElementById('status-indicator');
    const statusDot = statusIndicator.querySelector('.status-dot');
    const statusText = statusIndicator.querySelector('.status-text');

    if (this.isAuthenticated) {
      // Mostrar dashboard
      loginSection.style.display = 'none';
      dashboardSection.style.display = 'block';
      
      // Atualizar status
      statusDot.className = 'status-dot authenticated';
      statusText.textContent = 'Online';
      
      // Atualizar dados do usuário
      this.updateUserInfo();
      
      // Carregar estatísticas
      this.loadStats();
      
    } else {
      // Mostrar login
      loginSection.style.display = 'block';
      dashboardSection.style.display = 'none';
      
      // Atualizar status
      statusDot.className = 'status-dot offline';
      statusText.textContent = 'Offline';
    }
  }

  updateUserInfo() {
    if (!this.userData) return;

    // Atualizar nome
    const userName = document.getElementById('user-name');
    if (userName) {
      userName.textContent = this.userData.name || 'Usuário';
    }

    // Atualizar iniciais do avatar
    const userInitials = document.getElementById('user-initials');
    if (userInitials) {
      const initials = this.userData.name
        ? this.userData.name.split(' ').map(n => n[0]).join('').toUpperCase()
        : 'U';
      userInitials.textContent = initials;
    }

    // Atualizar plano
    const userPlan = document.getElementById('user-plan');
    if (userPlan) {
      userPlan.textContent = this.userData.plan || 'Plano Básico';
    }
  }

  async loadStats() {
    try {
      // Carregar estatísticas do dia
      const response = await this.sendMessageToBackground({
        action: 'sendAnalytics',
        data: { type: 'getStats' }
      });

      if (response.success) {
        this.updateStats(response.data);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar estatísticas:', error);
    }
  }

  updateStats(stats) {
    // Atualizar mensagens do dia
    const messagesToday = document.getElementById('messages-today');
    if (messagesToday) {
      messagesToday.textContent = stats.messagesToday || 0;
    }

    // Atualizar tempo médio de resposta
    const avgResponse = document.getElementById('avg-response');
    if (avgResponse) {
      avgResponse.textContent = stats.avgResponseTime || '0s';
    }

    // Atualizar chats ativos
    const activeChats = document.getElementById('active-chats');
    if (activeChats) {
      activeChats.textContent = stats.activeChats || 0;
    }

    // Atualizar satisfação
    const satisfaction = document.getElementById('satisfaction');
    if (satisfaction) {
      satisfaction.textContent = stats.satisfaction || '0%';
    }
  }

  showError(message) {
    this.hideMessages();
    
    const errorMessage = document.getElementById('error-message');
    const errorText = errorMessage.querySelector('.error-text');
    
    errorText.textContent = message;
    errorMessage.style.display = 'flex';
    
    // Esconder após 5 segundos
    setTimeout(() => {
      errorMessage.style.display = 'none';
    }, 5000);
  }

  showSuccess(message) {
    this.hideMessages();
    
    // Criar elemento de sucesso se não existir
    let successMessage = document.getElementById('success-message');
    if (!successMessage) {
      successMessage = document.createElement('div');
      successMessage.id = 'success-message';
      successMessage.className = 'success-message';
      successMessage.innerHTML = '<span class="success-icon">✅</span><span class="success-text"></span>';
      document.querySelector('.popup-container').appendChild(successMessage);
    }
    
    const successText = successMessage.querySelector('.success-text');
    successText.textContent = message;
    successMessage.style.display = 'flex';
    
    // Esconder após 3 segundos
    setTimeout(() => {
      successMessage.style.display = 'none';
    }, 3000);
  }

  hideMessages() {
    const errorMessage = document.getElementById('error-message');
    const successMessage = document.getElementById('success-message');
    
    if (errorMessage) errorMessage.style.display = 'none';
    if (successMessage) successMessage.style.display = 'none';
  }

  sendMessageToBackground(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        resolve(response || { success: false, error: 'Sem resposta' });
      });
    });
  }
}

// Inicializar quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});

console.log('✅ Popup script carregado com sucesso!');
