import os
import numpy as np
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime, timedelta
from sklearn.linear_model import LinearRegression
import pickle

class PrevisaoDemanda:
    """
    Previsão de demanda usando séries temporais e ML
    """
    
    def __init__(self):
        self.modelo_carregado = False
        self.modelos = {}  # Um modelo por produto
        self.db_url = os.getenv('DATABASE_URL')
        
        self._carregar_modelos()
    
    def _conectar_db(self):
        return psycopg2.connect(self.db_url, cursor_factory=RealDictCursor)
    
    def _carregar_modelos(self):
        """Carrega modelos salvos"""
        caminho = '/app/modelos_treinados/previsao_demanda.pkl'
        if os.path.exists(caminho):
            try:
                with open(caminho, 'rb') as f:
                    self.modelos = pickle.load(f)
                    self.modelo_carregado = True
                    print("✅ Modelos de previsão carregados")
            except Exception as e:
                print(f"⚠️  Erro ao carregar modelos: {e}")
    
    def treinar(self):
        """Treina modelos de previsão para produtos populares"""
        try:
            conn = self._conectar_db()
            cursor = conn.cursor()
            
            # Buscar produtos com histórico suficiente
            cursor.execute("""
                SELECT produto_id, COUNT(*) as total
                FROM pedidos_itens pi
                JOIN pedidos p ON p.id = pi.pedido_id
                WHERE p.created_at >= CURRENT_DATE - INTERVAL '6 months'
                GROUP BY produto_id
                HAVING COUNT(*) >= 10
            """)
            
            produtos = cursor.fetchall()
            
            for produto in produtos:
                produto_id = produto['produto_id']
                
                # Buscar série temporal de pedidos
                cursor.execute("""
                    SELECT 
                        DATE(p.created_at) as data,
                        COUNT(*) as quantidade
                    FROM pedidos p
                    JOIN pedidos_itens pi ON pi.pedido_id = p.id
                    WHERE pi.produto_id = %s
                      AND p.created_at >= CURRENT_DATE - INTERVAL '6 months'
                    GROUP BY DATE(p.created_at)
                    ORDER BY data
                """, (produto_id,))
                
                dados = cursor.fetchall()
                if len(dados) < 10:
                    continue
                
                # Preparar dados
                df = pd.DataFrame(dados)
                df['dia_sequencial'] = range(len(df))
                df['dia_semana'] = pd.to_datetime(df['data']).dt.dayofweek
                df['dia_mes'] = pd.to_datetime(df['data']).dt.day
                
                # Features
                X = df[['dia_sequencial', 'dia_semana', 'dia_mes']].values
                y = df['quantidade'].values
                
                # Treinar modelo
                modelo = LinearRegression()
                modelo.fit(X, y)
                
                self.modelos[produto_id] = modelo
            
            # Salvar modelos
            with open('/app/modelos_treinados/previsao_demanda.pkl', 'wb') as f:
                pickle.dump(self.modelos, f)
            
            self.modelo_carregado = True
            
            cursor.close()
            conn.close()
            
            return {
                "sucesso": True,
                "total_modelos": len(self.modelos),
                "produtos": list(self.modelos.keys())
            }
            
        except Exception as e:
            print(f"❌ Erro ao treinar previsão: {e}")
            return {"sucesso": False, "erro": str(e)}
    
    def prever(self, produto_id: str, dias_futuro: int = 30, loja_id: str = None) -> dict:
        """
        Prevê demanda futura para um produto
        """
        try:
            if produto_id not in self.modelos:
                # Se não há modelo, usar média histórica
                return self._previsao_media_historica(produto_id, dias_futuro)
            
            modelo = self.modelos[produto_id]
            
            # Gerar previsões
            hoje = datetime.now()
            previsoes = []
            
            for i in range(dias_futuro):
                data_futura = hoje + timedelta(days=i)
                dia_sequencial = 180 + i  # Após 6 meses de histórico
                dia_semana = data_futura.weekday()
                dia_mes = data_futura.day
                
                X_pred = np.array([[dia_sequencial, dia_semana, dia_mes]])
                demanda_prevista = max(0, modelo.predict(X_pred)[0])
                
                previsoes.append({
                    "data": data_futura.strftime('%Y-%m-%d'),
                    "demanda_prevista": round(demanda_prevista, 2),
                    "dia_semana": data_futura.strftime('%A')
                })
            
            # Calcular estatísticas
            demandas = [p['demanda_prevista'] for p in previsoes]
            
            return {
                "produto_id": produto_id,
                "periodo": f"{dias_futuro} dias",
                "previsoes": previsoes,
                "estatisticas": {
                    "demanda_total": round(sum(demandas), 2),
                    "demanda_media_diaria": round(np.mean(demandas), 2),
                    "pico_demanda": round(max(demandas), 2),
                    "dia_pico": previsoes[demandas.index(max(demandas))]['data']
                }
            }
            
        except Exception as e:
            print(f"❌ Erro na previsão: {e}")
            return {"erro": str(e)}
    
    def _previsao_media_historica(self, produto_id: str, dias_futuro: int) -> dict:
        """Fallback: usa média histórica quando não há modelo treinado"""
        try:
            conn = self._conectar_db()
            cursor = conn.cursor()
            
            cursor.execute("""
                SELECT AVG(contagem_diaria) as media_diaria
                FROM (
                    SELECT DATE(p.created_at) as data, COUNT(*) as contagem_diaria
                    FROM pedidos p
                    JOIN pedidos_itens pi ON pi.pedido_id = p.id
                    WHERE pi.produto_id = %s
                      AND p.created_at >= CURRENT_DATE - INTERVAL '90 days'
                    GROUP BY DATE(p.created_at)
                ) subquery
            """, (produto_id,))
            
            resultado = cursor.fetchone()
            media_diaria = resultado['media_diaria'] or 1.0
            
            cursor.close()
            conn.close()
            
            return {
                "produto_id": produto_id,
                "metodo": "media_historica",
                "demanda_media_diaria": round(float(media_diaria), 2),
                "demanda_total_periodo": round(float(media_diaria) * dias_futuro, 2)
            }
            
        except Exception as e:
            return {"erro": str(e)}
