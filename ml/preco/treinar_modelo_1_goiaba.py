import json
import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from lightgbm import LGBMRegressor


def preparar_dados_goiaba(caminho_csv: str = "goiaba_semanal_limpo.csv") -> pd.DataFrame:
    df = pd.read_csv(caminho_csv)
    df["data"] = pd.to_datetime(df["data"])
    df = df.sort_values("data").reset_index(drop=True)

    # Variável alvo: preço da goiaba na semana seguinte (t + 1)
    df["target_preco_prox_semana"] = df["preco"].shift(-1)

    # Defasagens (lags) históricas sem vazamento de dados futuros
    for lag in [1, 2, 3, 4, 8, 12]:
        df[f"lag_{lag}s"] = df["preco"].shift(lag)

    # Médias móveis, volatilidade e variação percentual
    df["media_movel_4s"] = df["preco"].rolling(window=4).mean()
    df["media_movel_12s"] = df["preco"].rolling(window=12).mean()
    df["desvio_movel_4s"] = df["preco"].rolling(window=4).std().fillna(0.0)
    df["variacao_1s"] = df["preco"].pct_change(1).fillna(0.0)

    # Sazonalidade anual (encoding cíclico da semana ISO)
    semana_ano = df["data"].dt.isocalendar().week.astype(int)
    df["semana_sin"] = np.sin(2 * np.pi * semana_ano / 52.0)
    df["semana_cos"] = np.cos(2 * np.pi * semana_ano / 52.0)

    return df.dropna().reset_index(drop=True)


def executar_modelo_1():
    Path("artefatos_ia").mkdir(exist_ok=True)

    df = preparar_dados_goiaba("goiaba_semanal_limpo.csv")
    features = [
        "preco", "lag_1s", "lag_2s", "lag_3s", "lag_4s", "lag_8s", "lag_12s",
        "media_movel_4s", "media_movel_12s", "desvio_movel_4s", "variacao_1s",
        "semana_sin", "semana_cos",
    ]
    target = "target_preco_prox_semana"

    # Divisão temporal: 80% mais antigos treinam, 20% mais recentes testam
    idx_corte = int(len(df) * 0.80)
    treino = df.iloc[:idx_corte]
    teste = df.iloc[idx_corte:]

    X_train, y_train = treino[features], treino[target]
    X_test, y_test = teste[features], teste[target]

    algoritmos = {
        "Regressao_Linear": LinearRegression(),
        "Random_Forest": RandomForestRegressor(
            n_estimators=200, max_depth=8, min_samples_leaf=2, random_state=42
        ),
        "LightGBM": LGBMRegressor(
            n_estimators=150,
            learning_rate=0.05,
            num_leaves=15,
            min_child_samples=5,
            random_state=42,
            verbose=-1,
        ),
    }

    resultados = []
    melhor_rmse = float("inf")
    melhor_nome = None
    melhor_modelo = None

    for nome, estimador in algoritmos.items():
        estimador.fit(X_train, y_train)
        pred = estimador.predict(X_test)

        mae = float(mean_absolute_error(y_test, pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, pred)))
        mape = float(np.mean(np.abs((y_test - pred) / np.maximum(y_test, 1e-6))) * 100)
        r2 = float(r2_score(y_test, pred))

        resultados.append(
            {
                "modelo": nome,
                "MAE_R_kg": round(mae, 4),
                "RMSE_R_kg": round(rmse, 4),
                "MAPE_pct": round(mape, 2),
                "R2": round(r2, 4),
            }
        )

        if rmse < melhor_rmse:
            melhor_rmse = rmse
            melhor_nome = nome
            melhor_modelo = estimador

    # Re-treina o campeão com 100% da série histórica para produção
    melhor_modelo.fit(df[features], df[target])
    joblib.dump(melhor_modelo, "artefatos_ia/modelo_1_preco_goiaba.joblib")

    # Previsão para a próxima semana a partir do último registro disponível
    ultima_semana = df.iloc[-1]
    preco_previsto = float(melhor_modelo.predict(df.iloc[[-1]][features])[0])
    variacao_pct = ((preco_previsto - ultima_semana["preco"]) / ultima_semana["preco"]) * 100

    relatorio = {
        "modelo": "Modelo 1 - Preço Semanal da Goiaba (AMA/BA - Juazeiro)",
        "total_semanas_uteis": len(df),
        "divisao_temporal": {
            "treino": f"{treino['data'].min().date()} a {treino['data'].max().date()} ({len(treino)} semanas)",
            "teste": f"{teste['data'].min().date()} a {teste['data'].max().date()} ({len(teste)} semanas)",
        },
        "comparativo_algoritmos": resultados,
        "algoritmo_vencedor": melhor_nome,
        "previsao_proxima_semana": {
            "data_ultima_cotacao": str(ultima_semana["data"].date()),
            "preco_atual_r_kg": round(float(ultima_semana["preco"]), 2),
            "preco_previsto_r_kg": round(preco_previsto, 2),
            "variacao_prevista_pct": round(variacao_pct, 2),
        },
    }

    with open("artefatos_ia/metricas_modelo_1_goiaba.json", "w", encoding="utf-8") as f:
        json.dump(relatorio, f, ensure_ascii=False, indent=2)

    print(json.dumps(relatorio, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    executar_modelo_1()