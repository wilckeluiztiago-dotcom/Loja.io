const express = require('express');
const afiliadosController = require('../controllers/afiliadosController');

const router = express.Router();

// Listar afiliados (admin)
router.get('/', afiliadosController.listarAfiliados);

// Cadastrar afiliado
router.post('/', afiliadosController.cadastrarAfiliado);

// Estatísticas do afiliado
router.get('/:id/estatisticas', afiliadosController.obterEstatisticas);

// Conversões do afiliado
router.get('/:id/conversoes', afiliadosController.obterConversoes);

module.exports = router;
