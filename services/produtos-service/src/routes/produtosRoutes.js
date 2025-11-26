const express = require('express');
const produtosController = require('../controllers/produtosController');

const router = express.Router();

// Listagem pública (catálogo)
router.get('/catalogo', produtosController.listarCatalogo);

// Detalhe do produto
router.get('/:id', produtosController.obterProduto);

// Busca e filtros
router.post('/buscar', produtosController.buscar);

// CRUD completo (requer autenticação no gateway)
router.get('/', produtosController.listar);
router.post('/', produtosController.criar);
router.put('/:id', produtosController.atualizar);
router.delete('/:id', produtosController.deletar);

// Verificar disponibilidade
router.post('/:id/disponibilidade', produtosController.verificarDisponibilidade);

module.exports = router;
