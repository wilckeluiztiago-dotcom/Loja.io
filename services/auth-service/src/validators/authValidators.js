const Joi = require('joi');

/**
 * Validação de dados de registro
 */
function validarRegistro(dados) {
    const schema = Joi.object({
        nome: Joi.string().min(3).max(255).required()
            .messages({
                'string.empty': 'Nome é obrigatório',
                'string.min': 'Nome deve ter no mínimo 3 caracteres'
            }),

        email: Joi.string().email().required()
            .messages({
                'string.empty': 'Email é obrigatório',
                'string.email': 'Email inválido'
            }),

        senha: Joi.string().min(6).required()
            .messages({
                'string.empty': 'Senha é obrigatória',
                'string.min': 'Senha deve ter no mínimo 6 caracteres'
            }),

        telefone: Joi.string().optional(),

        tipo_usuario: Joi.string()
            .valid('admin', 'gerente', 'vendedor', 'cliente')
            .optional()
    });

    return schema.validate(dados);
}

/**
 * Validação de dados de login
 */
function validarLogin(dados) {
    const schema = Joi.object({
        email: Joi.string().email().required()
            .messages({
                'string.empty': 'Email é obrigatório',
                'string.email': 'Email inválido'
            }),

        senha: Joi.string().required()
            .messages({
                'string.empty': 'Senha é obrigatória'
            })
    });

    return schema.validate(dados);
}

module.exports = {
    validarRegistro,
    validarLogin
};
