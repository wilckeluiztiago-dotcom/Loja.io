const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { authenticateToken } = require('./middleware/auth');

const router = express.Router();

// URLs dos microservices
const SERVICES = {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    produtos: process.env.PRODUTOS_SERVICE_URL || 'http://localhost:3002',
    pedidos: process.env.PEDIDOS_SERVICE_URL || 'http://localhost:3003',
    assinaturas: process.env.ASSINATURAS_SERVICE_URL || 'http://localhost:3004',
    afiliados: process.env.AFILIADOS_SERVICE_URL || 'http://localhost:3005',
    agendamento: process.env.AGENDAMENTO_SERVICE_URL || 'http://localhost:3006',
    lojas: process.env.LOJAS_SERVICE_URL || 'http://localhost:3007',
    analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3008',
    ia: process.env.IA_SERVICE_URL || 'http://localhost:8000'
};

// Configuração padrão do proxy
const proxyOptions = (target) => ({
    target,
    changeOrigin: true,
    pathRewrite: {
        '^/api/[^/]+': '', // Remove o prefixo /api/service
    },
    onError: (err, req, res) => {
        console.error(`Erro ao conectar com ${target}:`, err.message);
        res.status(503).json({
            erro: 'Serviço temporariamente indisponível',
            detalhes: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// ========================================
// ROTAS PÚBLICAS (sem autenticação)
// ========================================

// Autenticação
router.use('/auth', createProxyMiddleware(proxyOptions(SERVICES.auth)));

// Catálogo público de produtos
router.get('/produtos/catalogo', createProxyMiddleware(proxyOptions(SERVICES.produtos)));
router.get('/produtos/:id', createProxyMiddleware(proxyOptions(SERVICES.produtos)));

// Lojas (informações públicas)
router.get('/lojas', createProxyMiddleware(proxyOptions(SERVICES.lojas)));
router.get('/lojas/:slug', createProxyMiddleware(proxyOptions(SERVICES.lojas)));

// Planos de assinatura (visualização pública)
router.get('/assinaturas/planos', createProxyMiddleware(proxyOptions(SERVICES.assinaturas)));

// ========================================
// ROTAS PROTEGIDAS (requerem autenticação)
// ========================================

// Produtos (gestão)
router.use('/produtos', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.produtos)));

// Pedidos
router.use('/pedidos', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.pedidos)));

// Assinaturas
router.use('/assinaturas', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.assinaturas)));

// Afiliados
router.use('/afiliados', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.afiliados)));

// Agendamento
router.use('/agendamento', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.agendamento)));

// Lojas (gestão)
router.use('/lojas', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.lojas)));

// Analytics
router.use('/analytics', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.analytics)));

// IA (recomendações, previsões)
router.use('/ia', authenticateToken, createProxyMiddleware(proxyOptions(SERVICES.ia)));

module.exports = router;
