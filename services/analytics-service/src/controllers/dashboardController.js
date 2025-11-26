const db = require('../config/database');

async function obterKPIs(req, res) {
    try {
        const { data_inicio, data_fim } = req.query;

        let whereClause = "WHERE status NOT IN ('cancelado')";
        const params = [];
        let paramIndex = 1;

        if (data_inicio) {
            whereClause += ` AND created_at >= $${paramIndex}`;
            params.push(data_inicio);
            paramIndex++;
        }

        if (data_fim) {
            whereClause += ` AND created_at <= $${paramIndex}`;
            params.push(data_fim);
        }

        // KPIs principais
        const pedidos = await db.query(
            `SELECT 
        COUNT(*) as total_pedidos,
        COUNT(*) FILTER (WHERE DATE_TRUNC('day', created_at) = CURRENT_DATE) as pedidos_hoje,
        COALESCE(SUM(valor_total), 0) as receita_total,
        COALESCE(AVG(valor_total), 0) as ticket_medio
      FROM pedidos ${whereClause}`,
            params
        );

        const estoque = await db.query(
            `SELECT 
        COUNT(*) as total_itens,
        COUNT(*) FILTER (WHERE status = 'alugado') as itens_alugados,
        ROUND((COUNT(*) FILTER (WHERE status = 'alugado')::DECIMAL / NULLIF(COUNT(*), 0)) * 100, 2) as taxa_ocupacao
      FROM estoque`
        );

        const clientes = await db.query(
            `SELECT 
        COUNT(DISTINCT id) as total_clientes,
        COUNT(DISTINCT id) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as novos_clientes_mes
      FROM clientes`
        );

        res.json({
            periodo: { inicio: data_inicio, fim: data_fim },
            kpis: {
                ...pedidos.rows[0],
                ...estoque.rows[0],
                ...clientes.rows[0]
            }
        });

    } catch (err) {
        console.error('Erro ao obter KPIs:', err);
        res.status(500).json({ erro: 'Erro ao buscar KPIs' });
    }
}

async function obterVendas(req, res) {
    try {
        const { agrupamento = 'dia', limite = 30 } = req.query;

        let truncFuncao = 'day';
        if (agrupamento === 'mes') truncFuncao = 'month';
        else if (agrupamento === 'semana') truncFuncao = 'week';

        const resultado = await db.query(
            `SELECT 
        DATE_TRUNC($1, created_at) as periodo,
        COUNT(*) as total_pedidos,
        COALESCE(SUM(valor_total), 0) as receita
      FROM pedidos
      WHERE status NOT IN ('cancelado')
        AND created_at >= CURRENT_DATE - INTERVAL '${limite} days'
      GROUP BY DATE_TRUNC($1, created_at)
      ORDER BY periodo DESC`,
            [truncFuncao]
        );

        res.json({
            agrupamento,
            dados: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao obter vendas:', err);
        res.status(500).json({ erro: 'Erro ao buscar vendas' });
    }
}

async function obterTopProdutos(req, res) {
    try {
        const { limite = 10 } = req.query;

        const resultado = await db.query(
            `SELECT 
        p.id,
        p.nome,
        p.slug,
        p.imagens,
        COUNT(pi.id) as total_alugueis,
        COALESCE(SUM(pi.preco_unitario * pi.quantidade), 0) as receita_total
      FROM pedidos_itens pi
      JOIN produtos p ON pi.produto_id = p.id
      JOIN pedidos ped ON pi.pedido_id = ped.id
      WHERE ped.status NOT IN ('cancelado')
      GROUP BY p.id, p.nome, p.slug, p.imagens
      ORDER BY total_alugueis DESC
      LIMIT $1`,
            [limite]
        );

        res.json({
            top_produtos: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao obter top produtos:', err);
        res.status(500).json({ erro: 'Erro ao buscar top produtos' });
    }
}

async function obterDistribuicaoCategorias(req, res) {
    try {
        const resultado = await db.query(
            `SELECT 
        c.nome as categoria,
        COUNT(pi.id) as total_alugueis,
        COALESCE(SUM(pi.preco_unitario * pi.quantidade), 0) as receita
      FROM pedidos_itens pi
      JOIN produtos p ON pi.produto_id = p.id
      JOIN categorias c ON p.categoria_id = c.id
      JOIN pedidos ped ON pi.pedido_id = ped.id
      WHERE ped.status NOT IN ('cancelado')
      GROUP BY c.id, c.nome
      ORDER BY total_alugueis DESC`
        );

        res.json({
            categorias: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao obter distribuição por categorias:', err);
        res.status(500).json({ erro: 'Erro ao buscar categorias' });
    }
}

module.exports = {
    obterKPIs,
    obterVendas,
    obterTopProdutos,
    obterDistribuicaoCategorias
};
