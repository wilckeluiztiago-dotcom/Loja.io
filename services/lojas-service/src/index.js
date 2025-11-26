require('dotenv').config();
const express = require('express');
const lojasRoutes = require('./routes/lojasRoutes');
const transferenciasRoutes = require('./routes/transferenciasRoutes');

const app = express();
const PORT = process.env.PORT || 3007;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Lojas Service' });
});

app.use('/lojas', lojasRoutes);
app.use('/transferencias', transferenciasRoutes);

app.listen(PORT, () => {
    console.log(`🏪 Lojas Service rodando na porta ${PORT}`);
});

module.exports = app;
