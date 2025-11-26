require('dotenv').config();
const express = require('express');
const pedidosRoutes = require('./routes/pedidosRoutes');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Pedidos Service' });
});

app.use('/', pedidosRoutes);

app.listen(PORT, () => {
    console.log(`📦 Pedidos Service rodando na porta ${PORT}`);
});

module.exports = app;
