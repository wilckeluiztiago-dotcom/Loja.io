require('dotenv').config();
const express = require('express');
const produtosRoutes = require('./routes/produtosRoutes');
const estoqueRoutes = require('./routes/estoqueRoutes');
const categoriasRoutes = require('./routes/categoriasRoutes');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Produtos Service' });
});

app.use('/produtos', produtosRoutes);
app.use('/estoque', estoqueRoutes);
app.use('/categorias', categoriasRoutes);

app.listen(PORT, () => {
    console.log(`👔 Produtos Service rodando na porta ${PORT}`);
});

module.exports = app;
