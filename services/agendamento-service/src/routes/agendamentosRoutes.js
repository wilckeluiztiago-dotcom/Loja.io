const express = require('express');
const agendamentosController = require('../controllers/agendamentosController');

const router = express.Router();

router.get('/', agendamentosController.listarAgendamentos);
router.post('/', agendamentosController.criarAgendamento);
router.patch('/:id/cancelar', agendamentosController.cancelarAgendamento);
router.patch('/:id/confirmar', agendamentosController.confirmarAgendamento);

module.exports = router;
