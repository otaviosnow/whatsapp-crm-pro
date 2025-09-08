const express = require('express');
const User = require('../models/User');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const router = express.Router();

// Middleware para processar webhooks do Stripe
const processStripeWebhook = async (req, res, next) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('❌ Erro na verificação do webhook:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  req.stripeEvent = event;
  next();
};

// @route   POST /api/webhooks/stripe
// @desc    Webhook do Stripe para eventos de assinatura
// @access  Public
router.post('/stripe', express.raw({ type: 'application/json' }), processStripeWebhook, async (req, res) => {
  try {
    const event = req.stripeEvent;

    console.log(`🔔 Webhook recebido: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object);
        break;

      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;

      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;

      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;

      default:
        console.log(`⚠️ Evento não tratado: ${event.type}`);
    }

    res.json({ received: true });

  } catch (error) {
    console.error('❌ Erro ao processar webhook:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Handler para checkout completado
async function handleCheckoutCompleted(session) {
  try {
    const userId = session.metadata.userId;
    const planId = session.metadata.planId;

    if (!userId || !planId) {
      console.error('❌ Metadata ausente no checkout session');
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      console.error('❌ Usuário não encontrado:', userId);
      return;
    }

    // Atualizar customer ID se necessário
    if (!user.subscription.stripeCustomerId) {
      user.subscription.stripeCustomerId = session.customer;
    }

    await user.save();

    console.log(`✅ Checkout completado para usuário ${userId}, plano ${planId}`);

  } catch (error) {
    console.error('❌ Erro ao processar checkout completado:', error);
  }
}

// Handler para assinatura criada
async function handleSubscriptionCreated(subscription) {
  try {
    const customerId = subscription.customer;
    const user = await User.findOne({ 'subscription.stripeCustomerId': customerId });

    if (!user) {
      console.error('❌ Usuário não encontrado para customer:', customerId);
      return;
    }

    // Determinar o plano baseado no price ID
    const priceId = subscription.items.data[0].price.id;
    let planId = 'free';

    // Definir planos disponíveis
    const PLANS = {
      free: { stripePriceId: null },
      basic: { stripePriceId: 'price_basic_monthly' },
      pro: { stripePriceId: 'price_pro_monthly' },
      enterprise: { stripePriceId: 'price_enterprise_monthly' }
    };

    Object.keys(PLANS).forEach(plan => {
      if (PLANS[plan].stripePriceId === priceId) {
        planId = plan;
      }
    });

    // Atualizar assinatura
    user.subscription.plan = planId;
    user.subscription.status = 'active';
    user.subscription.stripeSubscriptionId = subscription.id;
    user.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
    user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    user.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;

    await user.save();

    console.log(`✅ Assinatura criada para usuário ${user._id}, plano ${planId}`);

  } catch (error) {
    console.error('❌ Erro ao processar assinatura criada:', error);
  }
}

// Handler para assinatura atualizada
async function handleSubscriptionUpdated(subscription) {
  try {
    const user = await User.findOne({ 'subscription.stripeSubscriptionId': subscription.id });

    if (!user) {
      console.error('❌ Usuário não encontrado para subscription:', subscription.id);
      return;
    }

    // Atualizar dados da assinatura
    user.subscription.status = subscription.status;
    user.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
    user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    user.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;

    // Se a assinatura foi cancelada, mudar para plano gratuito
    if (subscription.status === 'canceled') {
      user.subscription.plan = 'free';
      user.subscription.status = 'cancelled';
    }

    await user.save();

    console.log(`✅ Assinatura atualizada para usuário ${user._id}, status: ${subscription.status}`);

  } catch (error) {
    console.error('❌ Erro ao processar assinatura atualizada:', error);
  }
}

// Handler para assinatura deletada
async function handleSubscriptionDeleted(subscription) {
  try {
    const user = await User.findOne({ 'subscription.stripeSubscriptionId': subscription.id });

    if (!user) {
      console.error('❌ Usuário não encontrado para subscription:', subscription.id);
      return;
    }

    // Reverter para plano gratuito
    user.subscription.plan = 'free';
    user.subscription.status = 'cancelled';
    user.subscription.stripeSubscriptionId = null;
    user.subscription.currentPeriodStart = null;
    user.subscription.currentPeriodEnd = null;
    user.subscription.cancelAtPeriodEnd = false;

    await user.save();

    console.log(`✅ Assinatura cancelada para usuário ${user._id}`);

  } catch (error) {
    console.error('❌ Erro ao processar assinatura deletada:', error);
  }
}

// Handler para pagamento bem-sucedido
async function handlePaymentSucceeded(invoice) {
  try {
    const customerId = invoice.customer;
    const user = await User.findOne({ 'subscription.stripeCustomerId': customerId });

    if (!user) {
      console.error('❌ Usuário não encontrado para customer:', customerId);
      return;
    }

    // Atualizar status da assinatura
    user.subscription.status = 'active';

    await user.save();

    console.log(`✅ Pagamento processado para usuário ${user._id}`);

  } catch (error) {
    console.error('❌ Erro ao processar pagamento bem-sucedido:', error);
  }
}

// Handler para pagamento falhado
async function handlePaymentFailed(invoice) {
  try {
    const customerId = invoice.customer;
    const user = await User.findOne({ 'subscription.stripeCustomerId': customerId });

    if (!user) {
      console.error('❌ Usuário não encontrado para customer:', customerId);
      return;
    }

    // Atualizar status da assinatura
    user.subscription.status = 'past_due';

    await user.save();

    console.log(`⚠️ Pagamento falhou para usuário ${user._id}`);

  } catch (error) {
    console.error('❌ Erro ao processar pagamento falhado:', error);
  }
}

// @route   POST /api/webhooks/whatsapp
// @desc    Webhook para eventos do WhatsApp (futuro)
// @access  Public
router.post('/whatsapp', async (req, res) => {
  try {
    const { type, data } = req.body;

    console.log(`🔔 Webhook WhatsApp recebido: ${type}`);

    switch (type) {
      case 'message':
        await handleWhatsAppMessage(data);
        break;
      case 'status':
        await handleWhatsAppStatus(data);
        break;
      default:
        console.log(`⚠️ Evento WhatsApp não tratado: ${type}`);
    }

    res.json({ received: true });

  } catch (error) {
    console.error('❌ Erro ao processar webhook WhatsApp:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Handler para mensagens do WhatsApp
async function handleWhatsAppMessage(data) {
  try {
    // Implementar lógica para processar mensagens do WhatsApp
    console.log('📨 Mensagem WhatsApp recebida:', data);
  } catch (error) {
    console.error('❌ Erro ao processar mensagem WhatsApp:', error);
  }
}

// Handler para status do WhatsApp
async function handleWhatsAppStatus(data) {
  try {
    // Implementar lógica para processar status do WhatsApp
    console.log('📊 Status WhatsApp recebido:', data);
  } catch (error) {
    console.error('❌ Erro ao processar status WhatsApp:', error);
  }
}

// @route   GET /api/webhooks/health
// @desc    Health check para webhooks
// @access  Public
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Webhooks funcionando',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
