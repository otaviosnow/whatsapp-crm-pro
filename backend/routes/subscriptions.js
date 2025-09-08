const express = require('express');
const User = require('../models/User');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const router = express.Router();

// Planos disponíveis
const PLANS = {
  free: {
    name: 'Gratuito',
    price: 0,
    features: [
      'Até 100 mensagens/mês',
      '1 usuário',
      'Suporte por email',
      'Analytics básicas'
    ],
    limits: {
      messages: 100,
      users: 1,
      chats: 50
    }
  },
  basic: {
    name: 'Básico',
    price: 29.90,
    stripePriceId: 'price_basic_monthly',
    features: [
      'Até 1.000 mensagens/mês',
      '1 usuário',
      'Suporte prioritário',
      'Analytics avançadas',
      'Templates de mensagem',
      'Respostas automáticas'
    ],
    limits: {
      messages: 1000,
      users: 1,
      chats: 500
    }
  },
  pro: {
    name: 'Profissional',
    price: 79.90,
    stripePriceId: 'price_pro_monthly',
    features: [
      'Até 5.000 mensagens/mês',
      'Até 3 usuários',
      'Suporte prioritário',
      'Analytics completas',
      'Templates ilimitados',
      'Automações avançadas',
      'Integrações',
      'API access'
    ],
    limits: {
      messages: 5000,
      users: 3,
      chats: 2000
    }
  },
  enterprise: {
    name: 'Empresarial',
    price: 199.90,
    stripePriceId: 'price_enterprise_monthly',
    features: [
      'Mensagens ilimitadas',
      'Usuários ilimitados',
      'Suporte dedicado',
      'Analytics personalizadas',
      'Templates personalizados',
      'Automações complexas',
      'Integrações customizadas',
      'API completa',
      'Treinamento incluído'
    ],
    limits: {
      messages: -1, // ilimitado
      users: -1,
      chats: -1
    }
  }
};

// @route   GET /api/subscription/plans
// @desc    Obter planos disponíveis
// @access  Public
router.get('/plans', (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        plans: PLANS
      }
    });
  } catch (error) {
    console.error('❌ Erro ao obter planos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/subscription/status
// @desc    Obter status da assinatura
// @access  Private
router.get('/status', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    const currentPlan = PLANS[user.subscription.plan];
    const isActive = user.hasActiveSubscription();

    res.json({
      success: true,
      data: {
        subscription: {
          plan: user.subscription.plan,
          planName: currentPlan.name,
          status: user.subscription.status,
          isActive,
          currentPeriodStart: user.subscription.currentPeriodStart,
          currentPeriodEnd: user.subscription.currentPeriodEnd,
          cancelAtPeriodEnd: user.subscription.cancelAtPeriodEnd,
          features: currentPlan.features,
          limits: currentPlan.limits
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter status da assinatura:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   POST /api/subscription/create-checkout
// @desc    Criar sessão de checkout do Stripe
// @access  Private
router.post('/create-checkout', async (req, res) => {
  try {
    const { planId } = req.body;
    
    if (!PLANS[planId] || planId === 'free') {
      return res.status(400).json({
        success: false,
        error: 'Plano inválido'
      });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    const plan = PLANS[planId];
    
    // Criar ou obter customer do Stripe
    let customerId = user.subscription.stripeCustomerId;
    
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          userId: user._id.toString()
        }
      });
      
      customerId = customer.id;
      user.subscription.stripeCustomerId = customerId;
      await user.save();
    }

    // Criar sessão de checkout
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.stripePriceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL}/dashboard?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/pricing?canceled=true`,
      metadata: {
        userId: user._id.toString(),
        planId: planId
      }
    });

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url
      }
    });

  } catch (error) {
    console.error('❌ Erro ao criar checkout:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   POST /api/subscription/cancel
// @desc    Cancelar assinatura
// @access  Private
router.post('/cancel', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    if (!user.subscription.stripeSubscriptionId) {
      return res.status(400).json({
        success: false,
        error: 'Nenhuma assinatura ativa encontrada'
      });
    }

    // Cancelar no Stripe
    await stripe.subscriptions.update(user.subscription.stripeSubscriptionId, {
      cancel_at_period_end: true
    });

    // Atualizar no banco
    user.subscription.cancelAtPeriodEnd = true;
    await user.save();

    res.json({
      success: true,
      message: 'Assinatura será cancelada no final do período atual'
    });

  } catch (error) {
    console.error('❌ Erro ao cancelar assinatura:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   POST /api/subscription/reactivate
// @desc    Reativar assinatura cancelada
// @access  Private
router.post('/reactivate', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    if (!user.subscription.stripeSubscriptionId) {
      return res.status(400).json({
        success: false,
        error: 'Nenhuma assinatura encontrada'
      });
    }

    // Reativar no Stripe
    await stripe.subscriptions.update(user.subscription.stripeSubscriptionId, {
      cancel_at_period_end: false
    });

    // Atualizar no banco
    user.subscription.cancelAtPeriodEnd = false;
    await user.save();

    res.json({
      success: true,
      message: 'Assinatura reativada com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao reativar assinatura:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/subscription/usage
// @desc    Obter uso atual da assinatura
// @access  Private
router.get('/usage', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    const currentPlan = PLANS[user.subscription.plan];
    const limits = currentPlan.limits;

    // Calcular uso atual
    const usage = {
      messages: {
        used: user.stats.totalMessages,
        limit: limits.messages,
        percentage: limits.messages === -1 ? 0 : Math.round((user.stats.totalMessages / limits.messages) * 100)
      },
      chats: {
        used: user.stats.totalChats,
        limit: limits.chats,
        percentage: limits.chats === -1 ? 0 : Math.round((user.stats.totalChats / limits.chats) * 100)
      }
    };

    res.json({
      success: true,
      data: {
        usage,
        plan: {
          name: currentPlan.name,
          limits
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter uso:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/subscription/invoices
// @desc    Obter faturas da assinatura
// @access  Private
router.get('/invoices', async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user || !user.subscription.stripeCustomerId) {
      return res.status(404).json({
        success: false,
        error: 'Cliente não encontrado'
      });
    }

    // Buscar faturas no Stripe
    const invoices = await stripe.invoices.list({
      customer: user.subscription.stripeCustomerId,
      limit: 10
    });

    const formattedInvoices = invoices.data.map(invoice => ({
      id: invoice.id,
      number: invoice.number,
      amount: invoice.amount_paid,
      currency: invoice.currency,
      status: invoice.status,
      date: new Date(invoice.created * 1000),
      periodStart: new Date(invoice.period_start * 1000),
      periodEnd: new Date(invoice.period_end * 1000),
      downloadUrl: invoice.invoice_pdf
    }));

    res.json({
      success: true,
      data: {
        invoices: formattedInvoices
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter faturas:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

module.exports = router;
