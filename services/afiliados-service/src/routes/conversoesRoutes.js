const express = require('express');
const conversoesController = require('../controllers/conversoesController');

const router = express.Router();

// Registrar conversão
router.post('/registrar', conversoesController.registrarConversao);

// Listar conversões (admin)
router.get('/', conversoesController.listarConversoes);

// Processar pagamento de comissões (admin)
router.post('/processar', conversoesController.processarComissoes);

module.exports = router;
