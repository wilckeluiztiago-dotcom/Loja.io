import os
import pickle
import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Optional
import psycopg2
from psycopg2.extras import RealDictCursor

class RecomendadorProdutos:
    """
    Sistema de recomendação colaborativa baseado em histórico de aluguéis
    """
    
    def __init__(self):
        self.modelo_carregado = False
        self.matriz_similaridade = None
        self.produtos_ids = []
        self.db_url = os.getenv('DATABASE_URL')
        
        # Tentar carregar modelo salvo
        self._carregar_modelo()
    
    def _conectar_db(self):
        """Conecta ao banco de dados"""
        return psycopg2.connect(self.db_url, cursor_factory=RealDictCursor)
    
    def _carregar_modelo(self):
        """Carrega modelo treinado se existir"""
        caminho_modelo = '/app/modelos_treinados/recomendacao.pkl'
        
        if os.path.exists(caminho_modelo):
            try:
                with open(caminho_modelo, 'rb') as f:
                    dados = pickle.load(f)
                    self.matriz_similaridade = dados['matriz']
                    self.produtos_ids = dados['produtos_ids']
                    self.modelo_carregado = True
                    print("✅ Modelo de recomendação carregado")
            except Exception as e:
                print(f"⚠️  Erro ao carregar modelo: {e}")
    
    def treinar(self):
        """
        Treina o modelo de recomendação baseado em dados históricos
        """
        try:
            conn = self._conectar_db()
            cursor = conn.cursor()
            
            # Buscar matriz de interações cliente-produto
            query = """
                SELECT 
                    c.id as cliente_id,
                    p.id as produto_id,
                    COUNT(*) as total_alugueis,
                    AVG(CASE WHEN a.nota IS NOT NULL THEN a.nota ELSE 3 END) as avaliacao_media
                FROM pedidos ped
                JOIN clientes c ON ped.cliente_id = c.id
                JOIN pedidos_itens pi ON pi.pedido_id = ped.id
                JOIN produtos p ON pi.produto_id = p.id
                LEFT JOIN avaliacoes a ON a.pedido_id = ped.id AND a.produto_id = p.id
                WHERE ped.status IN ('finalizado', 'alugado', 'devolvido')
                GROUP BY c.id, p.id
            """
            
            cursor.execute(query)
            dados = cursor.fetchall()
            
            if not dados:
                print("⚠️  Sem dados suficientes para treinar")
                return {"sucesso": False, "mensagem": "Dados insuficientes"}
            
            # Converter para DataFrame
            df = pd.DataFrame(dados)
            
            # Criar matriz pivot (clientes x produtos)
            matriz_interacoes = df.pivot_table(
                index='cliente_id',
                columns='produto_id',
                values='avaliacao_media',
                fill_value=0
            )
            
            # Calcular similaridade entre produtos
            self.matriz_similaridade = cosine_similarity(matriz_interacoes.T)
            self.produtos_ids = list(matriz_interacoes.columns)
            
            # Salvar modelo
            caminho_modelo = '/app/modelos_treinados/recomendacao.pkl'
            with open(caminho_modelo, 'wb') as f:
                pickle.dump({
                    'matriz': self.matriz_similaridade,
                    'produtos_ids': self.produtos_ids
                }, f)
            
            self.modelo_carregado = True
            
            cursor.close()
            conn.close()
            
            return {
                "sucesso": True,
                "total_produtos": len(self.produtos_ids),
                "mensagem": "Modelo treinado com sucesso"
            }
            
        except Exception as e:
            print(f"❌ Erro ao treinar modelo: {e}")
            return {"sucesso": False, "erro": str(e)}
    
    def recomendar(self, cliente_id: str, limite: int = 10, categoria_id: Optional[str] = None) -> List[dict]:
        """
        Gera recomendações personalizadas para um cliente
        """
        try:
            conn = self._conectar_db()
            cursor = conn.cursor()
            
            # Buscar produtos já alugados pelo cliente
            cursor.execute("""
                SELECT DISTINCT pi.produto_id
                FROM pedidos ped
                JOIN pedidos_itens pi ON pi.pedido_id = ped.id
                WHERE ped.cliente_id = %s
            """, (cliente_id,))
            
            produtos_alugados = [row['produto_id'] for row in cursor.fetchall()]
            
            if not produtos_alugados or not self.modelo_carregado:
                # Se não há histórico ou modelo, retornar produtos populares
                query = """
                    SELECT 
                        p.id, p.nome, p.slug, p.preco_diaria,
                        p.imagens, p.avaliacao_media, p.total_alugueis
                    FROM produtos p
                    WHERE p.ativo = true
                """
                
                if categoria_id:
                    query += " AND p.categoria_id = %s"
                    cursor.execute(query + " ORDER BY p.total_alugueis DESC, p.avaliacao_media DESC LIMIT %s", 
                                 (categoria_id, limite))
                else:
                    cursor.execute(query + " ORDER BY p.total_alugueis DESC, p.avaliacao_media DESC LIMIT %s", 
                                 (limite,))
                
                recomendacoes = cursor.fetchall()
                
            else:
                # Calcular produtos similares baseado no histórico
                scores_produtos = {}
                
                for produto_alugado in produtos_alugados:
                    if produto_alugado in self.produtos_ids:
                        idx = self.produtos_ids.index(produto_alugado)
                        similaridades = self.matriz_similaridade[idx]
                        
                        for i, similaridade in enumerate(similaridades):
                            produto_id = self.produtos_ids[i]
                            if produto_id not in produtos_alugados:
                                scores_produtos[produto_id] = scores_produtos.get(produto_id, 0) + similaridade
                
                # Ordenar por score
                produtos_recomendados = sorted(scores_produtos.items(), key=lambda x: x[1], reverse=True)[:limite]
                produto_ids = [p[0] for p in produtos_recomendados]
                
                # Buscar detalhes dos produtos
                if produto_ids:
                    placeholders = ','.join(['%s'] * len(produto_ids))
                    cursor.execute(f"""
                        SELECT 
                            p.id, p.nome, p.slug, p.preco_diaria,
                            p.imagens, p.avaliacao_media
                        FROM produtos p
                        WHERE p.id IN ({placeholders}) AND p.ativo = true
                    """, produto_ids)
                    
                    recomendacoes = cursor.fetchall()
                else:
                    recomendacoes = []
            
            cursor.close()
            conn.close()
            
            return [dict(r) for r in recomendacoes]
            
        except Exception as e:
            print(f"❌ Erro ao gerar recomendações: {e}")
            return []
