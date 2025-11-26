import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn

from modelos.recomendacao import RecomendadorProdutos
from modelos.precificacao import OtimizadorPrecos
from modelos.previsao_demanda import PrevisaoDemanda

app = FastAPI(title="Serviço de IA - ERP Vestuário", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inicializar modelos
recomendador = RecomendadorProdutos()
otimizador_precos = OtimizadorPrecos()
previsao_demanda = PrevisaoDemanda()

# ========================================
# SCHEMAS
# ========================================

class RecomendacaoRequest(BaseModel):
    cliente_id: str
    limite: int = 10
    categoria_id: Optional[str] = None

class PrecificacaoRequest(BaseModel):
    produto_id: str
    periodo_dias: int = 7

class PrevisaoDemandaRequest(BaseModel):
    produto_id: str
    dias_futuro: int = 30
    loja_id: Optional[str] = None

# ========================================
# ENDPOINTS
# ========================================

@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "IA Service",
        "modelos_carregados": {
            "recomendacao": recomendador.modelo_carregado,
            "precificacao": otimizador_precos.modelo_carregado,
            "previsao_demanda": previsao_demanda.modelo_carregado
        }
    }

@app.post("/recomendacoes")
async def obter_recomendacoes(request: RecomendacaoRequest):
    """
    Retorna recomendações personalizadas de produtos para um cliente
    """
    try:
        recomendacoes = recomendador.recomendar(
            cliente_id=request.cliente_id,
            limite=request.limite,
            categoria_id=request.categoria_id
        )
        
        return {
            "cliente_id": request.cliente_id,
            "recomendacoes": recomendacoes,
            "total": len(recomendacoes)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/precificacao/otimizar")
async def otimizar_preco(request: PrecificacaoRequest):
    """
    Sugere preço otimizado baseado em demanda e concorrência
    """
    try:
        resultado = otimizador_precos.otimizar(
            produto_id=request.produto_id,
            periodo_dias=request.periodo_dias
        )
        
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/demanda/prever")
async def prever_demanda(request: PrevisaoDemandaRequest):
    """
    Prevê demanda futura para um produto
    """
    try:
        previsao = previsao_demanda.prever(
            produto_id=request.produto_id,
            dias_futuro=request.dias_futuro,
            loja_id=request.loja_id
        )
        
        return previsao
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/modelos/treinar")
async def treinar_modelos():
    """
    Retreina todos os modelos com dados mais recentes
    """
    try:
        resultados = {
            "recomendacao": recomendador.treinar(),
            "precificacao": otimizador_precos.treinar(),
            "previsao_demanda": previsao_demanda.treinar()
        }
        
        return {
            "mensagem": "Modelos retreinados com sucesso",
            "resultados": resultados
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
