const express = require('express');
const estoqueController = require('../controllers/estoqueController');

const router = express.Router();

// Listar estoque
router.get('/', estoqueController.listar);

// Adicionar item ao estoque
router.post('/', estoqueController.adicionar);

// Atualizar item do estoque
router.put('/:id', estoqueController.atualizar);

// Atualizar status do item
router.patch('/:id/status', estoqueController.atualizarStatus);

// Remover item (soft delete)
router.delete('/:id', estoqueController.remover);

// Relatório de estoque
router.get('/relatorio', estoqueController.relatorio);

module.exports = router;
