const db = require('../config/database');
const crypto = require('crypto');

/**
 * Listar todos os afiliados (admin)
 */
async function listarAfiliados(req, res) {
    try {
        const resultado = await db.query(
            `SELECT 
        a.*,
        COUNT(DISTINCT ac.id) as total_conversoes,
        COALESCE(SUM(ac.comissao), 0) as comissoes_total,
        COALESCE(SUM(CASE WHEN ac.pago = false THEN ac.comissao ELSE 0 END), 0) as comissoes_pendentes
      FROM afiliados a
      LEFT JOIN afiliados_conversoes ac ON a.id = ac.afiliado_id
      GROUP BY a.id
      ORDER BY a.created_at DESC`
        );

        res.json({ afiliados: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar afiliados:', err);
        res.status(500).json({ erro: 'Erro ao buscar afiliados' });
    }
}

/**
 * Cadastrar novo afiliado
 */
async function cadastrarAfiliado(req, res) {
    try {
        const {
            nome, email, telefone, cpf,
            taxa_comissao = 10,
            banco_nome, banco_agencia, banco_conta
        } = req.body;

        // Gerar código único de afiliado
        const codigoAfiliado = crypto.randomBytes(4).toString('hex').toUpperCase();

        const resultado = await db.query(
            `INSERT INTO afiliados (
        nome, email, telefone, cpf, codigo_afiliado,
        taxa_comissao, banco_nome, banco_agencia, banco_conta
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
            [nome, email, telefone, cpf, codigoAfiliado,
                taxa_comissao, banco_nome, banco_agencia, banco_conta]
        );

        res.status(201).json({
            mensagem: 'Afiliado cadastrado com sucesso',
            afiliado: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao cadastrar afiliado:', err);

        if (err.code === '23505') {
            return res.status(409).json({ erro: 'Email ou CPF já cadastrado' });
        }

        res.status(500).json({ erro: 'Erro ao cadastrar afiliado' });
    }
}

/**
 * Obter estatísticas do afiliado
 */
async function obterEstatisticas(req, res) {
    try {
        const { id } = req.params;

        const afiliado = await db.query(
            'SELECT * FROM afiliados WHERE id = $1',
            [id]
        );

        if (afiliado.rows.length === 0) {
            return res.status(404).json({ erro: 'Afiliado não encontrado' });
        }

        // Estatísticas de conversões
        const stats = await db.query(
            `SELECT 
        COUNT(*) as total_conversoes,
        COUNT(*) FILTER (WHERE DATE_TRUNC('month', data_conversao) = DATE_TRUNC('month', CURRENT_DATE)) as conversoes_mes,
        COALESCE(SUM(comissao), 0) as comissoes_total,
        COALESCE(SUM(CASE WHEN pago = false THEN comissao ELSE 0 END), 0) as comissoes_pendentes,
        COALESCE(SUM(CASE WHEN pago = true THEN comissao ELSE 0 END), 0) as comissoes_pagas,
        COALESCE(SUM(valor_pedido), 0) as valor_total_gerado
      FROM afiliados_conversoes
      WHERE afiliado_id = $1`,
            [id]
        );

        res.json({
            afiliado: afiliado.rows[0],
            estatisticas: stats.rows[0]
        });

    } catch (err) {
        console.error('Erro ao obter estatísticas:', err);
        res.status(500).json({ erro: 'Erro ao buscar estatísticas' });
    }
}

/**
 * Listar conversões do afiliado
 */
async function obterConversoes(req, res) {
    try {
        const { id } = req.params;
        const { limite = 50, pagina = 1 } = req.query;

        const offset = (pagina - 1) * limite;

        const resultado = await db.query(
            `SELECT 
        ac.*,
        c.nome as cliente_nome,
        c.email as cliente_email,
        p.numero_pedido
      FROM afiliados_conversoes ac
      LEFT JOIN clientes c ON ac.cliente_id = c.id
      LEFT JOIN pedidos p ON ac.pedido_id = p.id
      WHERE ac.afiliado_id = $1
      ORDER BY ac.data_conversao DESC
      LIMIT $2 OFFSET $3`,
            [id, limite, offset]
        );

        const totalResult = await db.query(
            'SELECT COUNT(*) FROM afiliados_conversoes WHERE afiliado_id = $1',
            [id]
        );

        const total = parseInt(totalResult.rows[0].count);

        res.json({
            conversoes: resultado.rows,
            paginacao: {
                pagina: parseInt(pagina),
                limite: parseInt(limite),
                total,
                paginas: Math.ceil(total / limite)
            }
        });

    } catch (err) {
        console.error('Erro ao obter conversões:', err);
        res.status(500).json({ erro: 'Erro ao buscar conversões' });
    }
}

module.exports = {
    listarAfiliados,
    cadastrarAfiliado,
    obterEstatisticas,
    obterConversoes
};
