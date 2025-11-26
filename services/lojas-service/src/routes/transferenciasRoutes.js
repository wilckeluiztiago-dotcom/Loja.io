const express = require('express');
const transferenciasController = require('../controllers/transferenciasController');

const router = express.Router();

router.post('/', transferenciasController.criarTransferencia);
router.get('/', transferenciasController.listarTransferencias);
router.patch('/:id/confirmar', transferenciasController.confirmarTransferencia);

module.exports = router;
