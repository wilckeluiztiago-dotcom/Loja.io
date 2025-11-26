const express = require('express');
const planosController = require('../controllers/planosController');

const router = express.Router();

// Rotas públicas
router.get('/', planosController.listarPlanos);
router.get('/:id', planosController.obterPlano);

// Rotas admin (autenticação no gateway)
router.post('/', planosController.criarPlano);
router.put('/:id', planosController.atualizarPlano);
router.delete('/:id', planosController.desativarPlano);

module.exports = router;
