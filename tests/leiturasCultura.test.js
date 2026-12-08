jest.mock("../src/config/prisma", () => ({
  usuario: {
    findUnique: jest.fn(),
  },

  sensor: {
    findFirst: jest.fn(),
  },

  lote: {
    findFirst: jest.fn(),
  },

  leitura: {
    findMany: jest.fn(),
    count: jest.fn(),
  },

  $transaction: jest.fn(),
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");

const app = require("../src/app");

const prisma =
  require("../src/config/prisma");

const ROTA = "/api/leituras";

// Dono vindo do token: PRODUTOR id 6.
const ESCOPO_DONO = {
  sensor: {
    lote: {
      propriedade: { usuarioId: 6 },
    },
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
  return prisma.leitura.findMany.mock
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

  prisma.$transaction.mockImplementation(
    async (itens) =>
      Promise.all(itens)
  );
});

test(
  "filtra leituras por culturaId (200), dentro do escopo do dono",
  async () => {
    prisma.leitura.findMany.mockResolvedValue([
      {
        id: 10,
        sensorId: 4,
        temperatura: 24.5,
        umidade: 61,
        dataHoraLeitura: new Date(
          "2026-12-01T10:00:00Z"
        ),
      },
    ]);
    prisma.leitura.count.mockResolvedValue(1);

    const resposta = await request(app)
      .get(`${ROTA}?culturaId=3`)
      .set("Authorization", `Bearer ${token()}`);

    expect(resposta.status).toBe(200);

    expect(resposta.body.dados).toEqual([
      {
        id: 10,
        sensorId: 4,
        temperatura: 24.5,
        umidade: 61,
        dataHoraLeitura:
          "2026-12-01T10:00:00.000Z",
      },
    ]);

    expect(resposta.body.paginacao.total).toBe(1);

    const where = whereUsado();

    expect(where.AND).toContainEqual({
      sensor: { lote: { culturaId: 3 } },
    });

    expect(where.AND).toContainEqual(
      ESCOPO_DONO
    );

    // Lista e contagem usam o mesmo where.
    expect(
      prisma.leitura.count
    ).toHaveBeenCalledWith({ where });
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
      prisma.leitura.findMany
    ).not.toHaveBeenCalled();
  }
);

test(
  "culturaId de outra pessoa devolve lista vazia, sem erro",
  async () => {
    // O banco só devolve o que casa com culturaId E com o escopo do dono:
    // cultura usada só em lotes de outro produtor não traz nenhuma leitura.
    prisma.leitura.findMany.mockResolvedValue([]);
    prisma.leitura.count.mockResolvedValue(0);

    const resposta = await request(app)
      .get(ROTA)
      // usuarioId na query não troca o dono: ele vem sempre do token.
      .query({ culturaId: "99", usuarioId: "1" })
      .set("Authorization", `Bearer ${token()}`);

    expect(resposta.status).toBe(200);

    expect(resposta.body).toEqual({
      dados: [],
      paginacao: {
        pagina: 1,
        limite: 20,
        total: 0,
        totalPaginas: 0,
      },
    });

    const where = whereUsado();

    expect(where.AND).toContainEqual({
      sensor: { lote: { culturaId: 99 } },
    });

    expect(where.AND).toContainEqual(
      ESCOPO_DONO
    );

    // Como o propriedadeId: nada de 404 por id, então não há consulta de existência.
    expect(
      prisma.sensor.findFirst
    ).not.toHaveBeenCalled();

    expect(
      prisma.lote.findFirst
    ).not.toHaveBeenCalled();
  }
);
