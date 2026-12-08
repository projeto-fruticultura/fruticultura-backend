jest.mock("../src/config/prisma", () => ({
  usuario: {
    findUnique: jest.fn(),
  },
}));

const fs = require("node:fs");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const prisma = require("../src/config/prisma");
const app = require("../src/app");

const ENDPOINT = "/api/mercado/previsao-preco";
const ARQUIVO_METRICAS = "metricas_modelo_1_goiaba.json";

function token() {
  return jwt.sign(
    {},
    process.env.JWT_SECRET,
    { subject: "1" }
  );
}

function usuario(perfil, status = "ATIVO") {
  return {
    id: 1,
    nome: "Usuário de teste",
    email: "teste@exemplo.com",
    perfil,
    status,
  };
}

// Substitui só a leitura do arquivo de métricas; o resto do fs segue real.
function simularArquivoMetricas(implementacao) {
  const original = fs.readFileSync;

  return jest
    .spyOn(fs, "readFileSync")
    .mockImplementation((caminho, ...args) =>
      String(caminho).endsWith(ARQUIVO_METRICAS)
        ? implementacao(caminho)
        : original(caminho, ...args)
    );
}

// A resposta de erro não pode vazar caminho, código de sistema ou stack.
function expectErroSemDetalhesInternos(resposta) {
  const corpo = JSON.stringify(resposta.body);

  expect(resposta.body).toEqual({
    erro: expect.stringMatching(/indispon[ií]vel/i),
  });
  expect(corpo).not.toMatch(
    /artefatos_ia|metricas_modelo|ml[\\/]+preco|ENOENT|[A-Z]:[\\/]|\.js:\d+/i
  );
}

let consoleError;

beforeEach(() => {
  jest.clearAllMocks();
  prisma.usuario.findUnique.mockResolvedValue(usuario("PRODUTOR"));
  consoleError = jest
    .spyOn(console, "error")
    .mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("rejeita consulta sem token", async () => {
  const resposta = await request(app).get(ENDPOINT);

  expect(resposta.status).toBe(401);
  expect(prisma.usuario.findUnique).not.toHaveBeenCalled();
});

test("rejeita token inválido", async () => {
  const resposta = await request(app)
    .get(ENDPOINT)
    .set("Authorization", "Bearer token-invalido");

  expect(resposta.status).toBe(401);
});

test("rejeita usuário inativo", async () => {
  prisma.usuario.findUnique.mockResolvedValue(
    usuario("PRODUTOR", "INATIVO")
  );

  const resposta = await request(app)
    .get(ENDPOINT)
    .set("Authorization", `Bearer ${token()}`);

  expect(resposta.status).toBe(401);
});

test.each(["ADMIN", "TECNICO", "PRODUTOR"])(
  "retorna métricas e previsão para perfil %s",
  async (perfil) => {
    prisma.usuario.findUnique.mockResolvedValue(usuario(perfil));

    const resposta = await request(app)
      .get(ENDPOINT)
      .set("Authorization", `Bearer ${token()}`);

    expect(resposta.status).toBe(200);
    expect(resposta.body).toMatchObject({
      modelo: expect.stringMatching(/goiaba/i),
      algoritmoVencedor: expect.any(String),
      totalSemanas: expect.any(Number),
      divisaoTemporal: {
        treino: expect.any(String),
        teste: expect.any(String),
      },
      metricasVencedor: {
        algoritmo: resposta.body.algoritmoVencedor,
        maeRKg: expect.any(Number),
        rmseRKg: expect.any(Number),
        mapePct: expect.any(Number),
        r2: expect.any(Number),
      },
      previsaoProximaSemana: {
        dataUltimaCotacao: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        precoAtualRKg: expect.any(Number),
        precoPrevistoRKg: expect.any(Number),
        variacaoPrevistaPct: expect.any(Number),
      },
      status: "EXPERIMENTAL",
      unidade: "R$/kg",
    });

    expect(resposta.body.comparativoAlgoritmos.length).toBeGreaterThan(0);
    expect(resposta.body.aviso).toMatch(/experimental/i);
  }
);

test("converte os valores do JSON gerado pelo treino", async () => {
  simularArquivoMetricas(() =>
    JSON.stringify({
      modelo: "Modelo 1 - Preço Semanal da Goiaba",
      total_semanas_uteis: 10,
      divisao_temporal: { treino: "a", teste: "b" },
      comparativo_algoritmos: [
        { modelo: "A", MAE_R_kg: 0.3, RMSE_R_kg: 0.4, MAPE_pct: 10, R2: 0.5 },
        { modelo: "B", MAE_R_kg: 0.2, RMSE_R_kg: 0.3, MAPE_pct: 8, R2: 0.6 },
      ],
      algoritmo_vencedor: "B",
      previsao_proxima_semana: {
        data_ultima_cotacao: "2026-11-01",
        preco_atual_r_kg: 4.5,
        preco_previsto_r_kg: 4.06,
        variacao_prevista_pct: -9.72,
      },
    })
  );

  const resposta = await request(app)
    .get(ENDPOINT)
    .set("Authorization", `Bearer ${token()}`);

  expect(resposta.status).toBe(200);
  expect(resposta.body.metricasVencedor).toEqual({
    algoritmo: "B",
    maeRKg: 0.2,
    rmseRKg: 0.3,
    mapePct: 8,
    r2: 0.6,
  });
  expect(resposta.body.previsaoProximaSemana).toEqual({
    dataUltimaCotacao: "2026-11-01",
    precoAtualRKg: 4.5,
    precoPrevistoRKg: 4.06,
    variacaoPrevistaPct: -9.72,
  });
});

test("retorna 503 tratado quando o arquivo não existe", async () => {
  simularArquivoMetricas((caminho) => {
    const erro = new Error(
      `ENOENT: no such file or directory, open '${caminho}'`
    );
    erro.code = "ENOENT";
    throw erro;
  });

  const resposta = await request(app)
    .get(ENDPOINT)
    .set("Authorization", `Bearer ${token()}`);

  expect(resposta.status).toBe(503);
  expectErroSemDetalhesInternos(resposta);

  // O log interno também não leva o caminho do servidor.
  expect(JSON.stringify(consoleError.mock.calls)).not.toMatch(
    /artefatos_ia|metricas_modelo/
  );
});

test("retorna 503 tratado quando o JSON está corrompido", async () => {
  simularArquivoMetricas(() => "{ isso não é json");

  const resposta = await request(app)
    .get(ENDPOINT)
    .set("Authorization", `Bearer ${token()}`);

  expect(resposta.status).toBe(503);
  expectErroSemDetalhesInternos(resposta);
});

test("retorna 503 tratado quando o JSON não tem a estrutura esperada", async () => {
  simularArquivoMetricas(() =>
    JSON.stringify({ modelo: "x", previsao_proxima_semana: null })
  );

  const resposta = await request(app)
    .get(ENDPOINT)
    .set("Authorization", `Bearer ${token()}`);

  expect(resposta.status).toBe(503);
  expectErroSemDetalhesInternos(resposta);
});

test("ignora parâmetros de caminho enviados pelo usuário", async () => {
  const lidos = [];
  const original = fs.readFileSync;
  jest.spyOn(fs, "readFileSync").mockImplementation((caminho, ...args) => {
    lidos.push(String(caminho));
    return original(caminho, ...args);
  });

  const resposta = await request(app)
    .get(ENDPOINT)
    .query({ arquivo: "../../../.env", caminho: "/etc/passwd" })
    .set("Authorization", `Bearer ${token()}`);

  expect(resposta.status).toBe(200);
  expect(lidos.some((c) => c.endsWith(ARQUIVO_METRICAS))).toBe(true);
  expect(lidos.some((c) => /\.env|passwd/.test(c))).toBe(false);
});
