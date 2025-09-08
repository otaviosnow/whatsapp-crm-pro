const express = require('express');
const Chat = require('../models/Chat');
const User = require('../models/User');
const moment = require('moment');

const router = express.Router();

// @route   GET /api/analytics/overview
// @desc    Obter visão geral das analytics
// @access  Private
router.get('/overview', async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    // Calcular período
    let startDate;
    switch (period) {
      case '1d':
        startDate = moment().subtract(1, 'day').toDate();
        break;
      case '7d':
        startDate = moment().subtract(7, 'days').toDate();
        break;
      case '30d':
        startDate = moment().subtract(30, 'days').toDate();
        break;
      case '90d':
        startDate = moment().subtract(90, 'days').toDate();
        break;
      default:
        startDate = moment().subtract(7, 'days').toDate();
    }

    // Estatísticas gerais
    const totalChats = await Chat.countDocuments({ userId: req.userId });
    const activeChats = await Chat.countDocuments({
      userId: req.userId,
      lastActivity: { $gte: moment().subtract(24, 'hours').toDate() }
    });

    // Mensagens do período
    const messagesStats = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: '$messageCount.total' },
          sentMessages: { $sum: '$messageCount.sent' },
          receivedMessages: { $sum: '$messageCount.received' }
        }
      }
    ]);

    // Tempo médio de resposta
    const responseTimeStats = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: null,
          avgResponseTime: { $avg: '$responseTime.average' },
          totalResponseTime: { $sum: '$responseTime.total' },
          responseCount: { $sum: '$responseTime.count' }
        }
      }
    ]);

    // Satisfação
    const satisfactionStats = await Chat.aggregate([
      { 
        $match: { 
          userId: req.userId,
          'satisfaction.rating': { $exists: true, $ne: null }
        }
      },
      {
        $group: {
          _id: null,
          avgSatisfaction: { $avg: '$satisfaction.rating' },
          totalRatings: { $sum: 1 }
        }
      }
    ]);

    // Chats por status
    const chatsByStatus = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Chats por prioridade
    const chatsByPriority = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    // Mensagens por dia (últimos 7 dias)
    const messagesByDay = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$lastActivity'
            }
          },
          messages: { $sum: '$messageCount.total' }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 7 }
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalChats,
          activeChats,
          totalMessages: messagesStats[0]?.totalMessages || 0,
          sentMessages: messagesStats[0]?.sentMessages || 0,
          receivedMessages: messagesStats[0]?.receivedMessages || 0,
          avgResponseTime: Math.round(responseTimeStats[0]?.avgResponseTime || 0),
          avgSatisfaction: Math.round((satisfactionStats[0]?.avgSatisfaction || 0) * 100) / 100,
          totalRatings: satisfactionStats[0]?.totalRatings || 0
        },
        charts: {
          chatsByStatus: chatsByStatus.reduce((acc, item) => {
            acc[item._id] = item.count;
            return acc;
          }, {}),
          chatsByPriority: chatsByPriority.reduce((acc, item) => {
            acc[item._id] = item.count;
            return acc;
          }, {}),
          messagesByDay: messagesByDay.map(item => ({
            date: item._id,
            messages: item.messages
          }))
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/analytics/performance
// @desc    Obter métricas de performance
// @access  Private
router.get('/performance', async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let startDate;
    switch (period) {
      case '7d':
        startDate = moment().subtract(7, 'days').toDate();
        break;
      case '30d':
        startDate = moment().subtract(30, 'days').toDate();
        break;
      case '90d':
        startDate = moment().subtract(90, 'days').toDate();
        break;
      default:
        startDate = moment().subtract(30, 'days').toDate();
    }

    // Performance por hora do dia
    const performanceByHour = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: {
            hour: { $hour: '$lastActivity' }
          },
          avgResponseTime: { $avg: '$responseTime.average' },
          messageCount: { $sum: '$messageCount.total' },
          chatCount: { $sum: 1 }
        }
      },
      { $sort: { '_id.hour': 1 } }
    ]);

    // Performance por dia da semana
    const performanceByDay = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: {
            dayOfWeek: { $dayOfWeek: '$lastActivity' }
          },
          avgResponseTime: { $avg: '$responseTime.average' },
          messageCount: { $sum: '$messageCount.total' },
          chatCount: { $sum: 1 }
        }
      },
      { $sort: { '_id.dayOfWeek': 1 } }
    ]);

    // Top chats por mensagens
    const topChats = await Chat.find({ userId: req.userId })
      .sort({ 'messageCount.total': -1 })
      .limit(10)
      .select('contactName contactPhone messageCount.total responseTime.average satisfaction.rating');

    // Métricas de tempo de resposta
    const responseTimeMetrics = await Chat.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: null,
          minResponseTime: { $min: '$responseTime.average' },
          maxResponseTime: { $max: '$responseTime.average' },
          avgResponseTime: { $avg: '$responseTime.average' },
          medianResponseTime: { $percentile: { input: '$responseTime.average', p: [0.5] } }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        performanceByHour: performanceByHour.map(item => ({
          hour: item._id.hour,
          avgResponseTime: Math.round(item.avgResponseTime || 0),
          messageCount: item.messageCount,
          chatCount: item.chatCount
        })),
        performanceByDay: performanceByDay.map(item => ({
          dayOfWeek: item._id.dayOfWeek,
          dayName: moment().day(item._id.dayOfWeek - 1).format('dddd'),
          avgResponseTime: Math.round(item.avgResponseTime || 0),
          messageCount: item.messageCount,
          chatCount: item.chatCount
        })),
        topChats: topChats.map(chat => ({
          contactName: chat.contactName,
          contactPhone: chat.contactPhone,
          messageCount: chat.messageCount.total,
          avgResponseTime: chat.responseTime.average,
          satisfaction: chat.satisfaction.rating
        })),
        responseTimeMetrics: {
          min: responseTimeMetrics[0]?.minResponseTime || 0,
          max: responseTimeMetrics[0]?.maxResponseTime || 0,
          avg: Math.round(responseTimeMetrics[0]?.avgResponseTime || 0),
          median: Math.round(responseTimeMetrics[0]?.medianResponseTime?.[0] || 0)
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter performance:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   GET /api/analytics/satisfaction
// @desc    Obter métricas de satisfação
// @access  Private
router.get('/satisfaction', async (req, res) => {
  try {
    // Distribuição de ratings
    const satisfactionDistribution = await Chat.aggregate([
      { 
        $match: { 
          userId: req.userId,
          'satisfaction.rating': { $exists: true, $ne: null }
        }
      },
      {
        $group: {
          _id: '$satisfaction.rating',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Satisfação média por período
    const satisfactionByPeriod = await Chat.aggregate([
      { 
        $match: { 
          userId: req.userId,
          'satisfaction.rating': { $exists: true, $ne: null }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$satisfaction.date' },
            month: { $month: '$satisfaction.date' }
          },
          avgSatisfaction: { $avg: '$satisfaction.rating' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 }
    ]);

    // Chats com feedback
    const chatsWithFeedback = await Chat.find({
      userId: req.userId,
      'satisfaction.feedback': { $exists: true, $ne: null, $ne: '' }
    })
    .select('contactName satisfaction.rating satisfaction.feedback satisfaction.date')
    .sort({ 'satisfaction.date': -1 })
    .limit(20);

    // Estatísticas gerais
    const totalRatings = satisfactionDistribution.reduce((sum, item) => sum + item.count, 0);
    const avgSatisfaction = satisfactionDistribution.reduce((sum, item) => 
      sum + (item._id * item.count), 0) / totalRatings;

    res.json({
      success: true,
      data: {
        distribution: satisfactionDistribution.map(item => ({
          rating: item._id,
          count: item.count,
          percentage: totalRatings > 0 ? Math.round((item.count / totalRatings) * 100) : 0
        })),
        byPeriod: satisfactionByPeriod.map(item => ({
          period: `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`,
          avgSatisfaction: Math.round(item.avgSatisfaction * 100) / 100,
          count: item.count
        })),
        feedback: chatsWithFeedback.map(chat => ({
          contactName: chat.contactName,
          rating: chat.satisfaction.rating,
          feedback: chat.satisfaction.feedback,
          date: chat.satisfaction.date
        })),
        summary: {
          totalRatings,
          avgSatisfaction: Math.round(avgSatisfaction * 100) / 100,
          nps: calculateNPS(satisfactionDistribution)
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter satisfação:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// @route   POST /api/analytics
// @desc    Enviar dados de analytics
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { type, data } = req.body;

    // Atualizar estatísticas do usuário
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    switch (type) {
      case 'message':
        user.stats.totalMessages += 1;
        break;
      case 'chat':
        user.stats.totalChats += 1;
        break;
      case 'response_time':
        if (data.responseTime) {
          const currentAvg = user.stats.avgResponseTime;
          const totalMessages = user.stats.totalMessages;
          user.stats.avgResponseTime = Math.round(
            ((currentAvg * totalMessages) + data.responseTime) / (totalMessages + 1)
          );
        }
        break;
      case 'satisfaction':
        if (data.rating) {
          const currentSatisfaction = user.stats.satisfaction;
          const totalRatings = user.stats.totalMessages; // Aproximação
          user.stats.satisfaction = Math.round(
            ((currentSatisfaction * totalRatings) + data.rating) / (totalRatings + 1)
          );
        }
        break;
    }

    user.stats.lastActive = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Analytics atualizadas com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao enviar analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// Função auxiliar para calcular NPS
function calculateNPS(distribution) {
  const total = distribution.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) return 0;

  const promoters = distribution
    .filter(item => item._id >= 4)
    .reduce((sum, item) => sum + item.count, 0);
  
  const detractors = distribution
    .filter(item => item._id <= 2)
    .reduce((sum, item) => sum + item.count, 0);

  return Math.round(((promoters - detractors) / total) * 100);
}

module.exports = router;
