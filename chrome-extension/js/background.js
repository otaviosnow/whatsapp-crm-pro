// Background script para WhatsApp CRM Pro
console.log('🚀 WhatsApp CRM Pro - Background Script Iniciado');

// Configurações da API
const API_BASE_URL = 'https://whatsapp-crm-api.onrender.com';

// Listener para instalação da extensão
chrome.runtime.onInstalled.addListener((details) => {
  console.log('📦 Extensão instalada:', details.reason);
  
  if (details.reason === 'install') {
    // Configurações iniciais
    chrome.storage.sync.set({
      isAuthenticated: false,
      userData: null,
      crmSettings: {
        autoReply: false,
        businessHours: {
          enabled: false,
          start: '09:00',
          end: '18:00',
          timezone: 'America/Sao_Paulo'
        },
        notifications: true,
        analytics: true
      }
    });
  }
});

// Listener para mensagens entre scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Mensagem recebida:', request);
  
  switch (request.action) {
    case 'authenticate':
      handleAuthentication(request.data, sendResponse);
      return true; // Mantém o canal aberto para resposta assíncrona
      
    case 'getUserData':
      handleGetUserData(sendResponse);
      return true;
      
    case 'updateSettings':
      handleUpdateSettings(request.data, sendResponse);
      return true;
      
    case 'sendAnalytics':
      handleSendAnalytics(request.data, sendResponse);
      return true;
      
    case 'checkSubscription':
      handleCheckSubscription(sendResponse);
      return true;
      
    default:
      sendResponse({ success: false, error: 'Ação não reconhecida' });
  }
});

// Função de autenticação
async function handleAuthentication(credentials, sendResponse) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials)
    });
    
    const data = await response.json();
    
    if (response.ok) {
      // Salvar dados do usuário
      await chrome.storage.sync.set({
        isAuthenticated: true,
        userData: data.user,
        token: data.token
      });
      
      sendResponse({ success: true, data });
    } else {
      sendResponse({ success: false, error: data.message });
    }
  } catch (error) {
    console.error('❌ Erro na autenticação:', error);
    sendResponse({ success: false, error: 'Erro de conexão' });
  }
}

// Função para obter dados do usuário
async function handleGetUserData(sendResponse) {
  try {
    const { token } = await chrome.storage.sync.get(['token']);
    
    if (!token) {
      sendResponse({ success: false, error: 'Não autenticado' });
      return;
    }
    
    const response = await fetch(`${API_BASE_URL}/api/user/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const data = await response.json();
    sendResponse({ success: response.ok, data });
  } catch (error) {
    console.error('❌ Erro ao obter dados do usuário:', error);
    sendResponse({ success: false, error: 'Erro de conexão' });
  }
}

// Função para atualizar configurações
async function handleUpdateSettings(settings, sendResponse) {
  try {
    const { token } = await chrome.storage.sync.get(['token']);
    
    if (!token) {
      sendResponse({ success: false, error: 'Não autenticado' });
      return;
    }
    
    const response = await fetch(`${API_BASE_URL}/api/user/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(settings)
    });
    
    const data = await response.json();
    
    if (response.ok) {
      // Atualizar configurações locais
      await chrome.storage.sync.set({ crmSettings: settings });
    }
    
    sendResponse({ success: response.ok, data });
  } catch (error) {
    console.error('❌ Erro ao atualizar configurações:', error);
    sendResponse({ success: false, error: 'Erro de conexão' });
  }
}

// Função para enviar analytics
async function handleSendAnalytics(analyticsData, sendResponse) {
  try {
    const { token } = await chrome.storage.sync.get(['token']);
    
    if (!token) {
      sendResponse({ success: false, error: 'Não autenticado' });
      return;
    }
    
    const response = await fetch(`${API_BASE_URL}/api/analytics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(analyticsData)
    });
    
    const data = await response.json();
    sendResponse({ success: response.ok, data });
  } catch (error) {
    console.error('❌ Erro ao enviar analytics:', error);
    sendResponse({ success: false, error: 'Erro de conexão' });
  }
}

// Função para verificar assinatura
async function handleCheckSubscription(sendResponse) {
  try {
    const { token } = await chrome.storage.sync.get(['token']);
    
    if (!token) {
      sendResponse({ success: false, error: 'Não autenticado' });
      return;
    }
    
    const response = await fetch(`${API_BASE_URL}/api/subscription/status`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const data = await response.json();
    sendResponse({ success: response.ok, data });
  } catch (error) {
    console.error('❌ Erro ao verificar assinatura:', error);
    sendResponse({ success: false, error: 'Erro de conexão' });
  }
}

// Listener para mudanças de abas
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.includes('web.whatsapp.com')) {
    console.log('🔄 WhatsApp Web carregado, injetando CRM...');
    
    // Injetar script de conteúdo se necessário
    chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['js/content.js']
    }).catch(err => console.log('Script já injetado ou erro:', err));
  }
});

console.log('✅ Background script carregado com sucesso!');
