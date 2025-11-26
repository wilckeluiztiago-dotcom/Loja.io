const express = require('express');
const pedidosController = require('../controllers/pedidosController');

const router = express.Router();

// Listar pedidos
router.get('/', pedidosController.listar);

// Obter pedido por ID
router.get('/:id', pedidosController.obter);

// Criar novo pedido
router.post('/', pedidosController.criar);

// Atualizar pedido
router.put('/:id', pedidosController.atualizar);

// Atualizar status do pedido (workflow)
router.patch('/:id/status', pedidosController.atualizarStatus);

// Cancelar pedido
router.post('/:id/cancelar', pedidosController.cancelar);

// Processar devolução
router.post('/:id/devolver', pedidosController.devolver);

// Histórico do pedido
router.get('/:id/historico', pedidosController.historico);

module.exports = router;
