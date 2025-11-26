const db = require('../config/database');

async function listarAgendamentos(req, res) {
    try {
        const { cliente_id, loja_id, status, data_inicio, data_fim } = req.query;

        let query = `
      SELECT 
        a.*,
        c.nome as cliente_nome,
        c.email as cliente_email,
        l.nome as loja_nome,
        l.endereco as loja_endereco
      FROM agendamentos a
      LEFT JOIN clientes c ON a.cliente_id = c.id
      LEFT JOIN lojas l ON a.loja_id = l.id
      WHERE 1=1
    `;

        const params = [];
        let paramIndex = 1;

        if (cliente_id) {
            query += ` AND a.cliente_id = $${paramIndex}`;
            params.push(cliente_id);
            paramIndex++;
        }

        if (loja_id) {
            query += ` AND a.loja_id = $${paramIndex}`;
            params.push(loja_id);
            paramIndex++;
        }

        if (status) {
            query += ` AND a.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (data_inicio) {
            query += ` AND a.data_hora >= $${paramIndex}`;
            params.push(data_inicio);
            paramIndex++;
        }

        if (data_fim) {
            query += ` AND a.data_hora <= $${paramIndex}`;
            params.push(data_fim);
            paramIndex++;
        }

        query += ' ORDER BY a.data_hora ASC';

        const resultado = await db.query(query, params);

        res.json({ agendamentos: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar agendamentos:', err);
        res.status(500).json({ erro: 'Erro ao buscar agendamentos' });
    }
}

async function criarAgendamento(req, res) {
    try {
        const {
            cliente_id, loja_id, tipo, data_hora,
            duracao_minutos = 60, observacoes
        } = req.body;

        // Verificar disponibilidade do horário
        const conflito = await db.query(
            `SELECT id FROM agendamentos
       WHERE loja_id = $1
         AND data_hora <= $2
         AND (data_hora + (duracao_minutos || ' minutes')::INTERVAL) > $2
         AND status NOT IN ('cancelado', 'finalizado')`,
            [loja_id, data_hora]
        );

        if (conflito.rows.length > 0) {
            return res.status(409).json({ erro: 'Horário não disponível' });
        }

        const resultado = await db.query(
            `INSERT INTO agendamentos (
        cliente_id, loja_id, tipo, data_hora,
        duracao_minutos, observacoes, status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'agendado')
      RETURNING *`,
            [cliente_id, loja_id, tipo, data_hora, duracao_minutos, observacoes]
        );

        res.status(201).json({
            mensagem: 'Agendamento criado com sucesso',
            agendamento: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar agendamento:', err);
        res.status(500).json({ erro: 'Erro ao criar agendamento' });
    }
}

async function cancelarAgendamento(req, res) {
    try {
        const { id } = req.params;
        const { motivo } = req.body;

        const resultado = await db.query(
            `UPDATE agendamentos
       SET status = 'cancelado',
           observacoes = COALESCE(observacoes, '') || ' | Cancelado: ' || $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND status = 'agendado'
       RETURNING *`,
            [motivo || 'Sem motivo informado', id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Agendamento não encontrado ou já cancelado' });
        }

        res.json({
            mensagem: 'Agendamento cancelado com sucesso',
            agendamento: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao cancelar agendamento:', err);
        res.status(500).json({ erro: 'Erro ao cancelar agendamento' });
    }
}

async function confirmarAgendamento(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            `UPDATE agendamentos
       SET status = 'confirmado',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'agendado'
       RETURNING *`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Agendamento não encontrado' });
        }

        res.json({
            mensagem: 'Presença confirmada com sucesso',
            agendamento: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao confirmar agendamento:', err);
        res.status(500).json({ erro: 'Erro ao confirmar agendamento' });
    }
}

module.exports = {
    listarAgendamentos,
    criarAgendamento,
    cancelarAgendamento,
    confirmarAgendamento
};
