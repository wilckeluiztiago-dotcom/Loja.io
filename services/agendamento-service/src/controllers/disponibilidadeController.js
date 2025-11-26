const db = require('../config/database');

async function verificarDisponibilidade(req, res) {
    try {
        const { loja_id } = req.params;
        const { data, duracao_minutos = 60 } = req.query;

        const dataInicio = new Date(data);
        const dataFim = new Date(dataInicio);
        dataFim.setHours(23, 59, 59);

        // Horário de funcionamento padrão: 9h às 18h
        const horarios = [];
        for (let hora = 9; hora <= 17; hora++) {
            const horario = new Date(dataInicio);
            horario.setHours(hora, 0, 0, 0);
            horarios.push(horario.toISOString());
        }

        // Buscar agendamentos existentes
        const agendamentos = await db.query(
            `SELECT data_hora, duracao_minutos
       FROM agendamentos
       WHERE loja_id = $1
         AND data_hora >= $2
         AND data_hora < $3
         AND status NOT IN ('cancelado', 'finalizado')`,
            [loja_id, dataInicio.toISOString(), dataFim.toISOString()]
        );

        // Filtrar horários disponíveis
        const horariosDisponiveis = horarios.filter(horario => {
            const horarioDate = new Date(horario);
            return !agendamentos.rows.some(agendamento => {
                const agendamentoInicio = new Date(agendamento.data_hora);
                const agendamentoFim = new Date(agendamentoInicio);
                agendamentoFim.setMinutes(agendamentoFim.getMinutes() + agendamento.duracao_minutos);

                const horarioFim = new Date(horarioDate);
                horarioFim.setMinutes(horarioFim.getMinutes() + parseInt(duracao_minutos));

                return (horarioDate < agendamentoFim && horarioFim > agendamentoInicio);
            });
        });

        res.json({
            loja_id,
            data,
            horarios_disponiveis: horariosDisponiveis,
            total_disponiveis: horariosDisponiveis.length
        });

    } catch (err) {
        console.error('Erro ao verificar disponibilidade:', err);
        res.status(500).json({ erro: 'Erro ao verificar disponibilidade' });
    }
}

async function bloquearHorario(req, res) {
    try {
        const { loja_id, data_hora, duracao_minutos, motivo } = req.body;

        const resultado = await db.query(
            `INSERT INTO agendamentos (
        loja_id, tipo, data_hora, duracao_minutos,
        observacoes, status
      ) VALUES ($1, 'bloqueio', $2, $3, $4, 'bloqueado')
      RETURNING *`,
            [loja_id, data_hora, duracao_minutos, motivo]
        );

        res.status(201).json({
            mensagem: 'Horário bloqueado com sucesso',
            agendamento: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao bloquear horário:', err);
        res.status(500).json({ erro: 'Erro ao bloquear horário' });
    }
}

module.exports = {
    verificarDisponibilidade,
    bloquearHorario
};
