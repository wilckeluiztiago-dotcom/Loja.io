-- Dados iniciais para desenvolvimento e testes

-- ========================================
-- USUÁRIOS DE TESTE
-- ========================================

-- Senha padrão para todos: Test@123 (hash bcrypt)
-- $2b$10$YourHashHere... será gerado no código

INSERT INTO usuarios (id, nome, email, senha_hash, tipo_usuario, email_verificado) VALUES
('11111111-1111-1111-1111-111111111111', 'Admin Sistema', 'admin@erpvestuario.com', '$2b$10$placeholder', 'admin', true),
('22222222-2222-2222-2222-222222222222', 'Maria Silva', 'maria.silva@example.com', '$2b$10$placeholder', 'gerente', true),
('33333333-3333-3333-3333-333333333333', 'João Santos', 'joao.santos@example.com', '$2b$10$placeholder', 'vendedor', true),
('44444444-4444-4444-4444-444444444444', 'Ana Costa', 'ana.costa@example.com', '$2b$10$placeholder', 'cliente', true),
('55555555-5555-5555-5555-555555555555', 'Pedro Oliveira', 'pedro.oliveira@example.com', '$2b$10$placeholder', 'cliente', true);

-- ========================================
-- LOJAS
-- ========================================

INSERT INTO lojas (id, nome, slug, cnpj, endereco, cidade, estado, cep, telefone, email, horario_funcionamento, ativa) VALUES
('10000000-0000-0000-0000-000000000001', 'Loja Centro', 'loja-centro', '12.345.678/0001-90', 'Rua das Flores, 123', 'São Paulo', 'SP', '01234-567', '(11) 3456-7890', 'centro@erpvestuario.com', '{"seg-sex": "9:00-19:00", "sab": "9:00-15:00"}', true),
('10000000-0000-0000-0000-000000000002', 'Loja Shopping Norte', 'loja-shopping-norte', '12.345.678/0002-71', 'Av. Norte, 456 - Shopping Norte, Loja 234', 'São Paulo', 'SP', '02345-678', '(11) 3456-7891', 'norte@erpvestuario.com', '{"seg-sab": "10:00-22:00", "dom": "12:00-20:00"}', true),
('10000000-0000-0000-0000-000000000003', 'Loja Jardins', 'loja-jardins', '12.345.678/0003-52', 'Rua Augusta, 789', 'São Paulo', 'SP', '01305-100', '(11) 3456-7892', 'jardins@erpvestuario.com', '{"seg-sex": "10:00-20:00", "sab": "10:00-16:00"}', true);

-- ========================================
-- RELAÇÃO USUÁRIOS-LOJAS
-- ========================================

INSERT INTO usuarios_lojas (usuario_id, loja_id, funcao) VALUES
('22222222-2222-2222-2222-222222222222', '10000000-0000-0000-0000-000000000001', 'gerente'),
('33333333-3333-3333-3333-333333333333', '10000000-0000-0000-0000-000000000001', 'vendedor');

-- ========================================
-- CATEGORIAS
-- ========================================

INSERT INTO categorias (id, nome, slug, descricao, ordem) VALUES
('20000000-0000-0000-0000-000000000001', 'Trajes Masculinos', 'trajes-masculinos', 'Ternos, smokings e trajes formais masculinos', 1),
('20000000-0000-0000-0000-000000000002', 'Vestidos de Festa', 'vestidos-festa', 'Vestidos para eventos especiais', 2),
('20000000-0000-0000-0000-000000000003', 'Trajes de Casamento', 'trajes-casamento', 'Vestidos de noiva e trajes para casamento', 3),
('20000000-0000-0000-0000-000000000004', 'Acessórios', 'acessorios', 'Gravatas, sapatos, clutches e acessórios', 4),
('20000000-0000-0000-0000-000000000005', 'Infantil', 'infantil', 'Trajes formais infantis', 5);

-- ========================================
-- PRODUTOS
-- ========================================

INSERT INTO produtos (id, nome, slug, descricao, categoria_id, marca, genero, ocasioes, preco_diaria, preco_final_semana, deposito_caucao, cores, tamanhos, materiais, estilo, ativo, destaque, imagens) VALUES

('30000000-0000-0000-0000-000000000001', 
'Terno Slim Fit Azul Marinho', 
'terno-slim-fit-azul-marinho',
'Terno moderno de corte slim, ideal para eventos corporativos e casamentos. Tecido de alta qualidade com acabamento impecável.',
'20000000-0000-0000-0000-000000000001',
'Hugo Boss',
'masculino',
ARRAY['casamento', 'formatura', 'corporativo'],
89.90,
249.90,
500.00,
ARRAY['azul marinho'],
ARRAY['38', '40', '42', '44', '46', '48'],
ARRAY['lã', 'poliéster'],
'moderno',
true,
true,
ARRAY['https://placehold.co/600x800/1a365d/ffffff?text=Terno+Azul+Marinho']
),

('30000000-0000-0000-0000-000000000002',
'Smoking Clássico Preto',
'smoking-classico-preto',
'Smoking tradicional preto com lapela em cetim. Perfeito para eventos de gala e casamentos noturnos.',
'20000000-0000-0000-0000-000000000001',
'Armani',
'masculino',
ARRAY['casamento', 'gala', 'festa'],
129.90,
359.90,
700.00,
ARRAY['preto'],
ARRAY['38', '40', '42', '44', '46', '48', '50'],
ARRAY['lã', 'cetim'],
'clássico',
true,
true,
ARRAY['https://placehold.co/600x800/000000/ffffff?text=Smoking+Preto']
),

('30000000-0000-0000-0000-000000000003',
'Vestido Longo Vermelho',
'vestido-longo-vermelho',
'Vestido de festa longo em tom vermelho vibrante, com caimento elegante e detalhes sofisticados.',
'20000000-0000-0000-0000-000000000002',
'Valentino',
'feminino',
ARRAY['festa', 'gala', 'formatura'],
99.90,
279.90,
600.00,
ARRAY['vermelho'],
ARRAY['PP', 'P', 'M', 'G'],
ARRAY['seda', 'cetim'],
'elegante',
true,
true,
ARRAY['https://placehold.co/600x800/dc143c/ffffff?text=Vestido+Vermelho']
),

('30000000-0000-0000-0000-000000000004',
'Vestido de Noiva Princesa',
'vestido-noiva-princesa',
'Vestido de noiva estilo princesa com saia volumosa e bordados delicados. Um sonho realizado.',
'20000000-0000-0000-0000-000000000003',
'Vera Wang',
'feminino',
ARRAY['casamento'],
299.90,
899.90,
1500.00,
ARRAY['branco', 'off-white'],
ARRAY['PP', 'P', 'M', 'G', 'GG'],
ARRAY['tule', 'renda', 'cetim'],
'romântico',
true,
true,
ARRAY['https://placehold.co/600x800/ffffff/000000?text=Vestido+de+Noiva']
),

('30000000-0000-0000-0000-000000000005',
'Terno Infantil Cinza',
'terno-infantil-cinza',
'Terno infantil completo em tom cinza, perfeito para pajens e daminhas de honra.',
'20000000-0000-0000-0000-000000000005',
'Mini Boss',
'masculino',
ARRAY['casamento', 'festa'],
59.90,
169.90,
300.00,
ARRAY['cinza'],
ARRAY['2', '4', '6', '8', '10', '12'],
ARRAY['algodão', 'poliéster'],
'clássico',
true,
false,
ARRAY['https://placehold.co/600x800/808080/ffffff?text=Terno+Infantil']
);

-- ========================================
-- ESTOQUE
-- ========================================

-- Terno Azul Marinho - Loja Centro
INSERT INTO estoque (produto_id, loja_id, tamanho, cor, codigo_item, status, condicao, data_aquisicao, custo_aquisicao) VALUES
('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '40', 'azul marinho', 'TRJAM-40-001', 'disponivel', 'excelente', '2024-01-15', 800.00),
('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '42', 'azul marinho', 'TRJAM-42-001', 'disponivel', 'excelente', '2024-01-15', 800.00),
('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '44', 'azul marinho', 'TRJAM-44-001', 'disponivel', 'bom', '2024-01-15', 800.00),
('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '42', 'azul marinho', 'TRJAM-42-002', 'disponivel', 'excelente', '2024-01-15', 800.00);

-- Smoking Preto
INSERT INTO estoque (produto_id, loja_id, tamanho, cor, codigo_item, status, condicao, data_aquisicao, custo_aquisicao) VALUES
('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '42', 'preto', 'SMKG-42-001', 'disponivel', 'excelente', '2024-01-20', 1200.00),
('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '44', 'preto', 'SMKG-44-001', 'disponivel', 'excelente', '2024-01-20', 1200.00),
('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', '42', 'preto', 'SMKG-42-002', 'disponivel', 'bom', '2024-01-20', 1200.00);

-- Vestido Vermelho
INSERT INTO estoque (produto_id, loja_id, tamanho, cor, codigo_item, status, condicao, data_aquisicao, custo_aquisicao) VALUES
('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'P', 'vermelho', 'VSTVM-P-001', 'disponivel', 'excelente', '2024-02-01', 900.00),
('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'M', 'vermelho', 'VSTVM-M-001', 'disponivel', 'excelente', '2024-02-01', 900.00),
('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'P', 'vermelho', 'VSTVM-P-002', 'disponivel', 'bom', '2024-02-01', 900.00);

-- Vestido de Noiva
INSERT INTO estoque (produto_id, loja_id, tamanho, cor, codigo_item, status, condicao, data_aquisicao, custo_aquisicao) VALUES
('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'P', 'branco', 'VSNV-P-001', 'disponivel', 'excelente', '2024-02-15', 3000.00),
('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', 'M', 'branco', 'VSNV-M-001', 'disponivel', 'excelente', '2024-02-15', 3000.00);

-- ========================================
-- CLIENTES
-- ========================================

INSERT INTO clientes (id, usuario_id, cpf, data_nascimento, endereco, cidade, estado, cep, tamanho_preferido) VALUES
('44444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', '123.456.789-00', '1990-05-15', 'Rua das Acácias, 100', 'São Paulo', 'SP', '01234-000', 'P'),
('55555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555', '987.654.321-00', '1985-08-20', 'Av. Paulista, 1000', 'São Paulo', 'SP', '01310-100', '42');

-- ========================================
-- PLANOS DE ASSINATURA
-- ========================================

INSERT INTO planos_assinatura (id, nome, descricao, periodicidade, valor, quantidade_alugueis_mes, desconto_percentual, frete_gratis) VALUES
('60000000-0000-0000-0000-000000000001', 'Plano Básico', 'Perfeito para quem aluga eventualmente', 'mensal', 49.90, 2, 10.00, false),
('60000000-0000-0000-0000-000000000002', 'Plano Premium', 'Para quem ama eventos!', 'mensal', 89.90, 4, 15.00, true),
('60000000-0000-0000-0000-000000000003', 'Plano VIP Anual', 'Melhor custo-benefício', 'anual', 899.90, 6, 20.00, true);

-- ========================================
-- AFILIADOS
-- ========================================

INSERT INTO afiliados (id, codigo_afiliado, nome_completo, email, telefone, taxa_comissao, status) VALUES
('70000000-0000-0000-0000-000000000001', 'INFLUECER01', 'Carla Influencer', 'carla@influencer.com', '(11) 99999-0001', 15.00, 'ativo'),
('70000000-0000-0000-0000-000000000002', 'BLOGUEIRA02', 'Julia Blogueira', 'julia@blog.com', '(11) 99999-0002', 12.00, 'ativo');

-- Fim dos dados de seed
