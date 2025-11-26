require('dotenv').config();
const express = require('express');
const afiliadosRoutes = require('./routes/afiliadosRoutes');
const conversoesRoutes = require('./routes/conversoesRoutes');

const app = express();
const PORT = process.env.PORT || 3005;

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Afiliados Service' });
});

app.use('/afiliados', afiliadosRoutes);
app.use('/conversoes', conversoesRoutes);

app.listen(PORT, () => {
    console.log(`🤝 Afiliados Service rodando na porta ${PORT}`);
});

module.exports = app;
