require('dotenv').config();
const express = require('express');
const planosRoutes = require('./routes/planosRoutes');
const assinaturasRoutes = require('./routes/assinaturasRoutes');

const app = express();
const PORT = process.env.PORT || 3004;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Assinaturas Service' });
});

app.use('/planos', planosRoutes);
app.use('/assinaturas', assinaturasRoutes);

app.listen(PORT, () => {
    console.log(`📋 Assinaturas Service rodando na porta ${PORT}`);
});

module.exports = app;
