import os
import numpy as np
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime, timedelta

class OtimizadorPrecos:
    """
    Otimização dinâmica de preços baseada em demanda e sazonalidade
    """
    
    def __init__(self):
        self.modelo_carregado = True  # Modelo baseado em regras
        self.db_url = os.getenv('DATABASE_URL')
    
    def _conectar_db(self):
        return psycopg2.connect(self.db_url, cursor_factory=RealDictCursor)
    
    def treinar(self):
        """Modelo baseado em regras, não requer treinamento"""
        return {"sucesso": True, "mensagem": "Modelo de precificação ativo"}
    
    def otimizar(self, produto_id: str, periodo_dias: int = 7) -> dict:
        """
        Calcula preço otimizado baseado em:
        - Demanda histórica
        - Sazonalidade
        - Taxa de ocupação
        - Concorrência (produtos similares)
        """
        try:
            conn = self._conectar_db()
            cursor = conn.cursor()
            
            # Buscar informações do produto
            cursor.execute("""
                SELECT preco_diaria, preco_final_semana, categoria_id
                FROM produtos
                WHERE id = %s
            """, (produto_id,))
            
            produto = cursor.fetchone()
            if not produto:
                return {"erro": "Produto não encontrado"}
            
            preco_atual = float(produto['preco_diaria'])
            
            # Calcular demanda recente (últimos 30 dias)
            data_limite = (datetime.now() - timedelta(days=30)).date()
            
            cursor.execute("""
                SELECT COUNT(*) as total_pedidos
                FROM pedidos p
                JOIN pedidos_itens pi ON pi.pedido_id = p.id
                WHERE pi.produto_id = %s
                  AND p.created_at >= %s
                  AND p.status NOT IN ('cancelado')
            """, (produto_id, data_limite))
            
            demanda = cursor.fetchone()['total_pedidos']
            
            # Calcular taxa de ocupação
            cursor.execute("""
                SELECT 
                    COUNT(*) as total_estoque,
                    COUNT(*) FILTER (WHERE status = 'disponivel') as disponiveis
                FROM estoque
                WHERE produto_id = %s
            """, (produto_id,))
            
            estoque_info = cursor.fetchone()
            taxa_ocupacao = 1 - (estoque_info['disponiveis'] / max(estoque_info['total_estoque'], 1))
            
            # Calcular preço médio da categoria
            cursor.execute("""
                SELECT AVG(preco_diaria) as preco_medio
                FROM produtos
                WHERE categoria_id = %s AND ativo = true
            """, (produto['categoria_id'],))
            
            preco_medio_categoria = float(cursor.fetchone()['preco_medio'] or preco_atual)
            
            cursor.close()
            conn.close()
            
            # ALGORITMO DE PRECIFICAÇÃO
            
            # Fator de demanda (0.8 a 1.2)
            fator_demanda = 1.0
            if demanda > 10:
                fator_demanda = 1.15
            elif demanda > 5:
                fator_demanda = 1.08
            elif demanda < 2:
                fator_demanda = 0.90
            
            # Fator de ocupação (0.9 a 1.3)
            fator_ocupacao = 1.0 + (taxa_ocupacao * 0.4)
            
            # Ajuste de mercado (comparação com categoria)
            diferenca_mercado = (preco_atual - preco_medio_categoria) / preco_medio_categoria
            fator_mercado = 1.0
            if diferenca_mercado > 0.2:  # Muito mais caro
                fator_mercado = 0.95
            elif diferenca_mercado < -0.2:  # Muito mais barato
                fator_mercado = 1.05
            
            # Calcular preço otimizado
            preco_otimizado = preco_atual * fator_demanda * fator_ocupacao * fator_mercado
            
            # Limitar variação a ±25%
            preco_minimo = preco_atual * 0.75
            preco_maximo = preco_atual * 1.25
            preco_otimizado = max(preco_minimo, min(preco_maximo, preco_otimizado))
            
            # Arredondar para .90 ou .00
            preco_otimizado = round(preco_otimizado / 10) * 10 - 0.10
            
            return {
                "produto_id": produto_id,
                "preco_atual": preco_atual,
                "preco_sugerido": round(preco_otimizado, 2),
                "variacao_percentual": round(((preco_otimizado - preco_atual) / preco_atual) * 100, 2),
                "metricas": {
                    "demanda_recente": demanda,
                    "taxa_ocupacao": round(taxa_ocupacao * 100, 2),
                    "preco_medio_categoria": round(preco_medio_categoria, 2),
                    "fator_demanda": round(fator_demanda, 2),
                    "fator_ocupacao": round(fator_ocupacao, 2),
                    "fator_mercado": round(fator_mercado, 2)
                },
                "recomendacao": self._gerar_recomendacao(preco_atual, preco_otimizado)
            }
            
        except Exception as e:
            print(f"❌ Erro na otimização de preço: {e}")
            return {"erro": str(e)}
    
    def _gerar_recomendacao(self, preco_atual: float, preco_otimizado: float) -> str:
        """Gera recomendação textual"""
        diferenca = preco_otimizado - preco_atual
        percentual = abs((diferenca / preco_atual) * 100)
        
        if abs(diferenca) < 5:
            return "Preço está bem ajustado. Manter valor atual."
        elif diferenca > 0:
            return f"Aumentar preço em {percentual:.1f}% para maximizar receita devido à alta demanda."
        else:
            return f"Reduzir preço em {percentual:.1f}% para aumentar competitividade e ocupação."
