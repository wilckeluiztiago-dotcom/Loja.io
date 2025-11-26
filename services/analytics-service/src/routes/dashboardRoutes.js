const express = require('express');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.get('/kpis', dashboardController.obterKPIs);
router.get('/vendas', dashboardController.obterVendas);
router.get('/produtos', dashboardController.obterTopProdutos);
router.get('/categorias', dashboardController.obterDistribuicaoCategorias);

module.exports = router;
