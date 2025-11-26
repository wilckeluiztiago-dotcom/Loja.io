const db = require('../config/database');

async function coletarMetricas(req, res) {
    try {
        const data = new Date();
        const dataStr = data.toISOString().split('T')[0];

        // Coletar métricas do dia
        const metricas = await db.query(
            `INSERT INTO metricas_diarias (data, pedidos_total, receita_total)
       SELECT 
         $1::DATE,
         COUNT(*),
         COALESCE(SUM(valor_total), 0)
       FROM pedidos
       WHERE DATE(created_at) = $1::DATE
         AND status NOT IN ('cancelado')
       ON CONFLICT (data) DO UPDATE
       SET pedidos_total = EXCLUDED.pedidos_total,
           receita_total = EXCLUDED.receita_total
       RETURNING *`,
            [dataStr]
        );

        res.json({
            mensagem: 'Métricas coletadas com sucesso',
            metricas: metricas.rows[0]
        });

    } catch (err) {
        console.error('Erro ao coletar métricas:', err);
        res.status(500).json({ erro: 'Erro ao coletar métricas' });
    }
}

async function obterTaxaConversao(req, res) {
    try {
        const { periodo_dias = 30 } = req.query;

        const resultado = await db.query(
            `SELECT 
        COUNT(DISTINCT c.id) as total_clientes,
        COUNT(DISTINCT p.cliente_id) as clientes_com_pedido,
        ROUND((COUNT(DISTINCT p.cliente_id)::DECIMAL / NULLIF(COUNT(DISTINCT c.id), 0)) * 100, 2) as taxa_conversao
      FROM clientes c
      LEFT JOIN pedidos p ON c.id = p.cliente_id 
        AND p.created_at >= CURRENT_DATE - INTERVAL '${periodo_dias} days'
        AND p.status NOT IN ('cancelado')
      WHERE c.created_at >= CURRENT_DATE - INTERVAL '${periodo_dias} days'`
        );

        res.json({
            periodo_dias,
            taxa_conversao: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao obter taxa de conversão:', err);
        res.status(500).json({ erro: 'Erro ao buscar taxa de conversão' });
    }
}

async function obterLTV(req, res) {
    try {
        const resultado = await db.query(
            `SELECT 
        c.id,
        c.nome,
        COUNT(p.id) as total_pedidos,
        COALESCE(SUM(p.valor_total), 0) as lifetime_value,
        ROUND(COALESCE(AVG(p.valor_total), 0), 2) as ticket_medio
      FROM clientes c
      LEFT JOIN pedidos p ON c.id = p.cliente_id AND p.status NOT IN ('cancelado')
      GROUP BY c.id, c.nome
      HAVING COUNT(p.id) > 0
      ORDER BY lifetime_value DESC
      LIMIT 100`
        );

        const ltvMedio = await db.query(
            `SELECT ROUND(AVG(lifetime_value), 2) as ltv_medio
       FROM (
         SELECT COALESCE(SUM(valor_total), 0) as lifetime_value
         FROM pedidos
         WHERE status NOT IN ('cancelado')
         GROUP BY cliente_id
       ) subquery`
        );

        res.json({
            ltv_medio: ltvMedio.rows[0].ltv_medio,
            top_clientes: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao obter LTV:', err);
        res.status(500).json({ erro: 'Erro ao buscar LTV' });
    }
}

module.exports = {
    coletarMetricas,
    obterTaxaConversao,
    obterLTV
};
