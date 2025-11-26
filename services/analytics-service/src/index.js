require('dotenv').config();
const express = require('express');
const dashboardRoutes = require('./routes/dashboardRoutes');
const metricasRoutes = require('./routes/metricasRoutes');
const relatoriosRoutes = require('./routes/relatoriosRoutes');

const app = express();
const PORT = process.env.PORT || 3008;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Analytics Service' });
});

app.use('/dashboard', dashboardRoutes);
app.use('/metricas', metricasRoutes);
app.use('/relatorios', relatoriosRoutes);

app.listen(PORT, () => {
    console.log(`📊 Analytics Service rodando na porta ${PORT}`);
});

module.exports = app;
