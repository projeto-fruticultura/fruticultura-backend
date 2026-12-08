jest.mock("../src/config/prisma", () => ({
  usuario: {
    findUnique: jest.fn(),
  },

  sensor: {
    findMany: jest.fn(),
  },

  leitura: {
    findFirst: jest.fn(),
  },
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");

const app = require("../src/app");

const prisma =
  require("../src/config/prisma");

const ROTA = "/api/alertas";

// Dono vindo do token: PRODUTOR id 6.
const ESCOPO_DONO = {
  lote: {
    propriedade: { usuarioId: 6 },
  },
};

function token() {
  return jwt.sign(
    {},
    process.env.JWT_SECRET,
    {
      subject: "6",
    }
  );
}

function whereUsado() {
  return prisma.sensor.findMany.mock
    .calls[0][0].where;
}

beforeEach(() => {
  jest.clearAllMocks();

  prisma.usuario.findUnique.mockResolvedValue({
    id: 6,
    nome: "Produtor de teste",
    email: "produtor@exemplo.com",
    perfil: "PRODUTOR",
    status: "ATIVO",
  });
});

test(
  "filtra alertas por culturaId (200), dentro do escopo do dono",
  async () => {
    prisma.sensor.findMany.mockResolvedValue([
      {
        id: 4,
        codigo: "SNS-04",
        lote: {
          id: 2,
          identificacao: "Lote A",
          propriedadeId: 1,
          cultura: {
            nome: "Manga",
            temperaturaMin: 10,
            temperaturaMax: 30,
            umidadeMin: 40,
            umidadeMax: 80,
          },
        },
      },
    ]);

    // Temperatura acima do máximo da cultura: gera um alerta.
    prisma.leitura.findFirst.mockResolvedValue({
      temperatura: 35,
      umidade: 60,
      dataHoraLeitura: new Date(),
    });

    const resposta = await request(app)
      .get(`${ROTA}?culturaId=3`)
      .set("Authorization", `Bearer ${token()}`);

    expect(resposta.status).toBe(200);
    expect(resposta.body.total).toBe(1);

    expect(resposta.body.alertas[0]).toMatchObject({
      tipo: "TEMPERATURA_ALTA",
      sensorId: 4,
      culturaNome: "Manga",
    });

    const where = whereUsado();

    expect(where.AND).toContainEqual({
      lote: { culturaId: 3 },
    });

    expect(where.AND).toContainEqual(
      ESCOPO_DONO
    );
  }
);

test.each([
  "abc",
  "0",
  "-1",
  "1.5",
  "0x10",
  "2147483648",
])(
  "culturaId inválido (%s) retorna 400 sem consultar o banco",
  async (valor) => {
    const resposta = await request(app)
      .get(ROTA)
      .query({ culturaId: valor })
      .set("Authorization", `Bearer ${token()}`);

    expect(resposta.status).toBe(400);

    expect(
      resposta.body.campos.culturaId
    ).toBe(
      "culturaId deve ser um número inteiro positivo."
    );

    expect(
      prisma.sensor.findMany
    ).not.toHaveBeenCalled();
  }
);

test(
  "culturaId de outra pessoa devolve lista vazia, sem erro",
  async () => {
    // O banco só devolve sensores que casam com culturaId E com o escopo do dono.
    prisma.sensor.findMany.mockResolvedValue([]);

    const resposta = await request(app)
      .get(ROTA)
      // usuarioId na query não troca o dono: ele vem sempre do token.
      .query({ culturaId: "99", usuarioId: "1" })
      .set("Authorization", `Bearer ${token()}`);

    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ total: 0, alertas: [] });

    const where = whereUsado();

    expect(where.AND).toContainEqual({
      lote: { culturaId: 99 },
    });

    expect(where.AND).toContainEqual(
      ESCOPO_DONO
    );

    expect(
      prisma.leitura.findFirst
    ).not.toHaveBeenCalled();
  }
);
