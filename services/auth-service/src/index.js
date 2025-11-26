require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Auth Service' });
});

// Rotas de autenticação
app.use('/', authRoutes);

app.listen(PORT, () => {
    console.log(`🔐 Auth Service rodando na porta ${PORT}`);
});

module.exports = app;
