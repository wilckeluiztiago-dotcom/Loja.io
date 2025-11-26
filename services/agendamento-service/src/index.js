require('dotenv').config();
const express = require('express');
const agendamentosRoutes = require('./routes/agendamentosRoutes');
const disponibilidadeRoutes = require('./routes/disponibilidadeRoutes');

const app = express();
const PORT = process.env.PORT || 3006;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Agendamento Service' });
});

app.use('/agendamentos', agendamentosRoutes);
app.use('/disponibilidade', disponibilidadeRoutes);

app.listen(PORT, () => {
    console.log(`📅 Agendamento Service rodando na porta ${PORT}`);
});

module.exports = app;
