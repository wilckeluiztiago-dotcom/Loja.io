const express = require('express');
const relatoriosController = require('../controllers/relatoriosController');

const router = express.Router();

router.get('/vendas', relatoriosController.relatorioVendas);
router.get('/estoque', relatoriosController.relatorioEstoque);
router.get('/clientes', relatoriosController.relatorioClientes);
router.get('/financeiro', relatoriosController.relatorioFinanceiro);

module.exports = router;
