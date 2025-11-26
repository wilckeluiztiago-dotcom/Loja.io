const express = require('express');
const disponibilidadeController = require('../controllers/disponibilidadeController');

const router = express.Router();

router.get('/:loja_id', disponibilidadeController.verificarDisponibilidade);
router.post('/bloquear', disponibilidadeController.bloquearHorario);

module.exports = router;
