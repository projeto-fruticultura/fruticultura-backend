const fs = require("node:fs");
const path = require("node:path");
const { ErroHttp } = require("../middlewares/erros");

// Caminho fixo, montado só no servidor: nada vem da requisição.
const CAMINHO_METRICAS = path.join(
  __dirname,
  "../../ml/preco/artefatos_ia/metricas_modelo_1_goiaba.json"
);

const MENSAGEM_INDISPONIVEL =
  "Previsão de preço indisponível no momento. Tente novamente mais tarde.";

const textoValido = (valor) =>
  typeof valor === "string" && valor.trim().length > 0;

const numeroValido = (valor) =>
  typeof valor === "number" && Number.isFinite(valor);

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function indisponivel(motivo) {
  // Registra só o motivo; caminho e stack trace não saem do servidor.
  console.error(
    JSON.stringify({ evento: "previsao_preco_indisponivel", motivo })
  );
  return new ErroHttp(503, MENSAGEM_INDISPONIVEL);
}

function lerArquivo() {
  let conteudo;
  try {
    conteudo = fs.readFileSync(CAMINHO_METRICAS, "utf8");
  } catch (erro) {
    throw indisponivel(erro.code || "LEITURA");
  }

  try {
    return JSON.parse(conteudo.replace(/^﻿/, ""));
  } catch {
    throw indisponivel("JSON_INVALIDO");
  }
}

function converterMetrica(item) {
  if (
    !item ||
    !textoValido(item.modelo) ||
    !numeroValido(item.MAE_R_kg) ||
    !numeroValido(item.RMSE_R_kg) ||
    !numeroValido(item.MAPE_pct) ||
    !numeroValido(item.R2)
  ) {
    return null;
  }

  return {
    algoritmo: item.modelo,
    maeRKg: item.MAE_R_kg,
    rmseRKg: item.RMSE_R_kg,
    mapePct: item.MAPE_pct,
    r2: item.R2,
  };
}

function obterPrevisao() {
  const dados = lerArquivo();
  const previsao = dados?.previsao_proxima_semana;
  const comparativo = dados?.comparativo_algoritmos;

  const metricas = Array.isArray(comparativo)
    ? comparativo.map(converterMetrica)
    : [];

  const vencedor = metricas.find(
    (metrica) => metrica && metrica.algoritmo === dados?.algoritmo_vencedor
  );

  if (
    !textoValido(dados?.modelo) ||
    !Number.isInteger(dados?.total_semanas_uteis) ||
    !textoValido(dados?.divisao_temporal?.treino) ||
    !textoValido(dados?.divisao_temporal?.teste) ||
    metricas.length === 0 ||
    metricas.includes(null) ||
    !vencedor ||
    !previsao ||
    typeof previsao.data_ultima_cotacao !== "string" ||
    !DATA_ISO.test(previsao.data_ultima_cotacao) ||
    !numeroValido(previsao.preco_atual_r_kg) ||
    !numeroValido(previsao.preco_previsto_r_kg) ||
    !numeroValido(previsao.variacao_prevista_pct)
  ) {
    throw indisponivel("ESTRUTURA_INVALIDA");
  }

  return {
    modelo: dados.modelo,
    algoritmoVencedor: vencedor.algoritmo,
    totalSemanas: dados.total_semanas_uteis,
    divisaoTemporal: {
      treino: dados.divisao_temporal.treino,
      teste: dados.divisao_temporal.teste,
    },
    metricasVencedor: vencedor,
    comparativoAlgoritmos: metricas,
    previsaoProximaSemana: {
      dataUltimaCotacao: previsao.data_ultima_cotacao,
      precoAtualRKg: previsao.preco_atual_r_kg,
      precoPrevistoRKg: previsao.preco_previsto_r_kg,
      variacaoPrevistaPct: previsao.variacao_prevista_pct,
    },
    status: "EXPERIMENTAL",
  };
}

module.exports = {
  obterPrevisao,
};
