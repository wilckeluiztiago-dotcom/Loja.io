const express = require('express');
const assinaturasController = require('../controllers/assinaturasController');

const router = express.Router();

// Listar assinaturas
router.get('/', assinaturasController.listarAssinaturas);

// Criar nova assinatura
router.post('/', assinaturasController.criarAssinatura);

// Cancelar assinatura
router.patch('/:id/cancelar', assinaturasController.cancelarAssinatura);

// Pausar assinatura
router.patch('/:id/pausar', assinaturasController.pausarAssinatura);

// Reativar assinatura
router.patch('/:id/reativar', assinaturasController.reativarAssinatura);

// Processar renovações (cron job)
router.post('/renovar', assinaturasController.processarRenovacoes);

module.exports = router;
