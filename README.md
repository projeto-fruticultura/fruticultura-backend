# PI Vale do São Francisco — Backend/API REST

Backend principal da plataforma de monitoramento climático e logístico da fruticultura do Vale do São Francisco.

## Sobre o projeto

Este repositório contém a API REST responsável por centralizar:

- autenticação;
- autorização;
- regras de negócio;
- cadastros;
- recebimento das leituras IoT;
- integração com a NASA POWER API;
- acesso ao PostgreSQL;
- fornecimento de dados ao frontend.

Além da API em Node.js, este repositório reúne o serviço Python de recomendações (`python-service/`) e as rotinas de Data Science (`analise/`, `ml/produtividade/` e `ml/preco/`).

Guia do backend (como rodar, regras do banco e padrão das tarefas): [docs/GUIA-BACKEND-VALESAFRA.md](docs/GUIA-BACKEND-VALESAFRA.md).

## Objetivo

Disponibilizar uma API segura e organizada para conectar:

- frontend PWA hospedado na Vercel;
- sensores IoT (ESP32 com DHT11), com leituras recebidas pelo ThingSpeak;
- APIs externas de clima, produção e preços (Open-Meteo, NASA POWER, IBGE e CONAB);
- banco PostgreSQL no Neon (ambiente principal) e no Amazon RDS (ambiente AWS).

## Arquitetura

Ambiente principal (oficial):

```text
Frontend PWA na Vercel
        ↕ HTTPS/REST/JSON
Backend Node.js no Render (HTTPS)
        ↕ Prisma ORM (SSL)
PostgreSQL no Neon
```

Ambiente AWS (disciplina de Cloud Computing), com o serviço Python:

```text
Amazon CloudFront (HTTPS)
        ↕ HTTP, porta 3000
Backend Node.js na AWS (EC2)
   ↕ Prisma ORM          ↕ HTTP local, com token
PostgreSQL no Amazon RDS   Serviço Python (FastAPI),
(rede privada)             na mesma EC2, só em localhost
```

Detalhes dos dois ambientes na seção [Deploy](#deploy).

Fontes de dados:

```text
ESP32 + DHT11 → ThingSpeak → agendador do backend → PostgreSQL
Backend ↔ Open-Meteo, NASA POWER, IBGE e CONAB
```

Diagrama completo da arquitetura (sensor, ThingSpeak, API e banco): [docs/arquitetura.md](docs/arquitetura.md).

## Tecnologias

- Node.js;
- Express 5;
- JavaScript (CommonJS);
- Prisma ORM 6.19.3 (versão fixa);
- PostgreSQL;
- JWT;
- bcrypt;
- NASA POWER API;
- Python 3.12 e FastAPI (serviço de recomendações de colheita e exportação);
- Vercel (frontend), Render (API) e Neon (PostgreSQL) no ambiente principal;
- AWS (EC2, RDS, CloudFront, Systems Manager e IAM) no ambiente da disciplina de Cloud Computing;
- Git e GitHub, com GitHub Actions (testes e deploy);
- Jest (testes do Node) e unittest (testes do Python).

## Responsabilidades do backend

- receber requisições;
- validar dados;
- aplicar regras de negócio;
- autenticar usuários;
- verificar permissões;
- cadastrar e consultar informações;
- receber leituras simuladas;
- consultar dados meteorológicos externos;
- armazenar dados no PostgreSQL;
- responder ao frontend em JSON;
- tratar erros;
- registrar ações importantes.

## Estrutura do projeto

```text
src/
├── config/          # Prisma (com auditoria), autenticação, contexto da requisição
├── controllers/     # recebem a requisição e montam a resposta
├── middlewares/     # autenticação, erros e monitoramento
├── routes/          # caminhos da API, autenticação e perfis
├── services/        # regras de negócio, filtro por dono e integrações
├── validators/      # validação das entradas
├── app.js
└── server.js

prisma/              # schema.prisma, migrations e seed
tests/               # testes do Node (Jest + Supertest)
python-service/      # serviço Python (FastAPI) de recomendações e seus testes
analise/             # pipeline de dados e análise climática (Python)
ml/produtividade/    # modelo de produtividade: notebook, dados e avaliação
ml/preco/            # modelo de preço da goiaba: script, dados e métricas
docs/                # arquitetura, guia do backend e especificação OpenAPI
scripts/             # verificação de segredos, validação do OpenAPI e utilitários
```

## Entidades principais

- usuário;
- produtor ou empresa;
- propriedade;
- cultura;
- lote;
- sensor;
- leitura climática;
- dado meteorológico da NASA;
- dado de mercado;
- informação logística;
- registro de auditoria.

## Endpoints

A lista completa e atualizada dos endpoints está no Swagger, em `/api-docs` (por exemplo, https://valesafra-backend.onrender.com/api-docs). Estão prontos, entre outros: Propriedades, Culturas, Sensores, Lotes, Logística, `GET /api/leituras`, `GET /api/alertas`, `GET /api/dashboard/resumo`, `GET /api/dashboard/medias`, `GET /api/produtividade/previsoes`, `GET /api/mercado/previsao-preco`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/usuarios`, `POST /api/usuarios`, `PUT /api/usuarios/:id`, `DELETE /api/usuarios/:id`, `GET /api/usuarios/:id/propriedades` e `PUT /api/usuarios/:id/propriedades` (veja [Endpoints prontos: Autenticação e usuários](#endpoints-prontos-autenticação-e-usuários)).

### Autenticação

```text
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

### Usuários

```text
GET    /api/usuarios
POST   /api/usuarios
GET    /api/usuarios/:id
PUT    /api/usuarios/:id
DELETE /api/usuarios/:id
GET    /api/usuarios/:id/propriedades
PUT    /api/usuarios/:id/propriedades
```

### Propriedades

```text
GET    /api/propriedades
POST   /api/propriedades
GET    /api/propriedades/:id
PUT    /api/propriedades/:id
DELETE /api/propriedades/:id
```

### Culturas

```text
GET    /api/culturas
POST   /api/culturas
GET    /api/culturas/:id
PUT    /api/culturas/:id
DELETE /api/culturas/:id
```

Os `GET` de culturas são abertos (sem login). `POST`, `PUT` e `DELETE` exigem login com perfil ADMIN.

### Lotes

```text
GET    /api/lotes
POST   /api/lotes
GET    /api/lotes/:id
PUT    /api/lotes/:id
DELETE /api/lotes/:id
```

### Sensores

```text
GET    /api/sensores
POST   /api/sensores
GET    /api/sensores/:id
PUT    /api/sensores/:id
DELETE /api/sensores/:id
POST   /api/sensores/config
```

### Logística

```text
GET    /api/logistica
POST   /api/logistica
GET    /api/logistica/:id
PUT    /api/logistica/:id
DELETE /api/logistica/:id
```

### Leituras

```text
GET /api/leituras
```

Filtros opcionais: `sensorId`, `loteId`, `propriedadeId` e `culturaId` (inteiros positivos; um `culturaId` de outra pessoa devolve lista vazia) e o período, por `periodo=24h|7d|30d` **ou** por `de`/`ate` (`AAAA-MM-DD`, dia em UTC), sem combinar os dois.

### Alertas

```text
GET /api/alertas
```

### Dados da NASA

```text
GET /api/clima/nasa
GET /api/clima/nasa/propriedades/:propriedadeId
```

## Exemplo de leitura IoT

```json
{
  "sensorId": 1,
  "temperatura": 29.5,
  "umidade": 62,
  "dataHora": "2026-09-01T10:00:00"
}
```

## Integração com a NASA POWER

O backend consulta a NASA POWER API com a latitude e a longitude cadastradas da propriedade (`GET /api/propriedades/:id/clima`).

```text
Frontend solicita os dados
        ↓
Backend consulta as coordenadas
        ↓
Backend chama a NASA POWER API
        ↓
Backend valida e organiza a resposta
        ↓
Dados são armazenados ou enviados ao frontend
```

A NASA POWER é uma fonte meteorológica externa. Ela complementa, e não substitui, as leituras dos sensores IoT.

## Autenticação e autorização

A autenticação usa JWT e o login já está pronto (veja [Endpoints prontos: Autenticação e usuários](#endpoints-prontos-autenticação-e-usuários)). Exigem token: `GET /api/auth/me`, `POST /api/auth/logout`, `/api/usuarios`, `/api/propriedades`, `/api/sensores`, `/api/lotes`, `/api/leituras`, `/api/logistica`, `/api/alertas` e `/api/dashboard`. Cada usuário vê só o que é dele; o técnico, só o das propriedades vinculadas a ele (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)). Em `/api/culturas`, só `POST`, `PUT` e `DELETE` exigem token (perfil ADMIN); os `GET` de culturas e `/api/precos` continuam abertos por enquanto.

Fluxo:

```text
Usuário envia e-mail e senha
        ↓
Backend verifica a senha com bcrypt
        ↓
Backend gera o JWT
        ↓
Frontend envia o token nas próximas requisições
        ↓
RBAC verifica as permissões do usuário
```

Perfis implementados:

- `ADMIN`: acesso a tudo, incluindo usuários, auditoria e métricas;
- `PRODUTOR`: vê e altera só as próprias propriedades, lotes e sensores;
- `TECNICO`: só lê as propriedades vinculadas a ele e configura sensores IoT.

Qualquer outro perfil é negado por padrão.

## Responsáveis principais

- **Arthur Filipe:** backend, API REST e regras de negócio;
- **Igor Alves:** autenticação, integração IoT e nuvem (AWS e Render);
- **Filipe Xavier e Maria Eduarda:** modelos de Data Science e serviço de previsão;
- **Maria Clara Moutinho:** levantamento e preparação dos dados;
- **Matheus Alves:** frontend e integração com a API.

## Como rodar localmente

> [!WARNING]
> **Não rode `npm run db:migrar`, `npm run db:seed` nem `npx prisma migrate reset` no banco compartilhado do grupo.**
> Quando o banco tem tabelas ou migrations que não batem com a sua cópia do projeto, o Prisma pode propor um *reset*, que apaga **todos** os dados do banco, e isso não tem volta. No banco compartilhado, só se testa a conexão e roda o servidor.

Existem três formas de rodar o projeto:

- **Opção 1: banco compartilhado do grupo**, para quem vai desenvolver ou testar endpoints sem mexer no `schema.prisma`;
- **Opção 2: banco próprio e vazio**, para quem vai mexer no `schema.prisma` (criar ou alterar tabelas);
- **Opção 3: ambiente de teste local**, para testar migration, seed e endpoints num banco na sua máquina, sem encostar no compartilhado.

### Pré-requisitos

- Node.js 18.18 ou superior;
- npm;
- Git.

Os comandos abaixo são para o **cmd** do Windows, que é o terminal padrão do VS Code do grupo.

### Opção 1: banco compartilhado do grupo

1. Clone o repositório e instale as dependências:

   ```cmd
   git clone https://github.com/projeto-fruticultura/fruticultura-backend.git
   cd fruticultura-backend
   npm install
   ```

2. Coloque na raiz do projeto (a mesma pasta do `package.json`) o arquivo `.env` que o Igor mandou no privado. Não reenvie e não publique esse arquivo.

   Acrescente nele o **seu próprio** `JWT_SECRET` (cada pessoa gera o seu; veja [Variáveis de ambiente](#variáveis-de-ambiente)). Sem ele, o servidor não sobe.

3. Teste a conexão com o banco (só lê, não altera nada):

   ```cmd
   npm run db:testar
   ```

   No banco compartilhado, o esperado é **aparecerem models** (`Usuario`, `Propriedade`, `Cultura`, `Lote`, `Sensor`, `Leitura`): o banco já tem as tabelas. **Não rode `db:migrar` nem `db:seed`.** Se aparecer outro resultado, veja [Resultados do `db:testar`](#resultados-do-dbtestar) e [Erros comuns](#erros-comuns).

4. Suba o servidor:

   ```cmd
   npm run dev
   ```

5. Confira no navegador:
   - `http://localhost:3000/api/health` deve responder `{ "status": "ok" }`;
   - `http://localhost:3000/api/propriedades` exige login: no navegador, sem token, responde `{ "erro": "Não autenticado." }` (401). Isso é o esperado. Para ver a lista, faça login em `POST /api/auth/login` e envie o token no header `Authorization: Bearer <token>`. Com o admin do seed, a lista traz todas as propriedades ativas, cada uma com `totalLotes` e `totalSensores`.

### Opção 2: banco próprio e vazio

Use esta opção quando for mexer no `schema.prisma`. Avise o grupo antes (veja [Regras do banco](#regras-do-banco)).

1. Clone o repositório e instale as dependências (igual ao passo 1 da Opção 1).

2. Crie na raiz do projeto o seu `.env` a partir do modelo `.env.example` (no cmd: `copy .env.example .env`; as variáveis estão em [Variáveis de ambiente](#variáveis-de-ambiente)) e preencha:
   - `DATABASE_URL`: a URL do **seu** banco PostgreSQL, que precisa estar vazio (no Render, é a **External Database URL**);
   - `SEED_ADMIN_SENHA`: troque por uma senha sua;
   - `JWT_SECRET`: gere o seu com o comando indicado lá.

   O `.env` nunca vai para o Git.

3. Teste a conexão:

   ```cmd
   npm run db:testar
   ```

   O esperado é `P4001 ... empty`: conectou, e o banco está vazio. Se **aparecerem models**, o banco não está vazio: pare e não rode a migration.

4. Crie as tabelas:

   ```cmd
   npm run db:migrar
   ```

5. Popule o banco com o admin, as culturas e as fazendas de exemplo (pode rodar mais de uma vez sem duplicar):

   ```cmd
   npm run db:seed
   ```

6. Suba o servidor e confira como no passo 5 da Opção 1:

   ```cmd
   npm run dev
   ```

### Opção 3: ambiente de teste local

Use esta opção para testar migration, seed e endpoints num banco **local**, sem encostar no banco compartilhado. Você precisa de um PostgreSQL instalado na sua máquina.

1. Crie um banco vazio nele (por exemplo, `valesafra_teste`).

2. Crie na raiz do projeto o arquivo `.env.teste`: copie o modelo (`copy .env.example .env.teste`) e troque a `DATABASE_URL` pela URL do banco **local** (por exemplo, `postgresql://USUARIO:SENHA@localhost:5432/valesafra_teste`). As outras variáveis são as mesmas do `.env` (veja [Variáveis de ambiente](#variáveis-de-ambiente)); deixe `LEITURAS_AGENDADOR_ATIVO="false"`. O `.env.teste` está no `.gitignore` e nunca vai para o Git.

3. Use os scripts abaixo, que leem o `.env.teste` no lugar do `.env`:

   | Script | O que faz |
   |---|---|
   | `npm run db:teste:migrar` | Aplica as migrations (`prisma migrate deploy`) no banco do `.env.teste`. |
   | `npm run db:teste:seed` | Roda o seed no banco do `.env.teste`. |
   | `npm run dev:teste` | Sobe o servidor usando o `.env.teste`. |

O `npm run dev` continua usando o `.env`. Por isso, para testar no banco local, suba o servidor com `npm run dev:teste`. Se quiser rodar o `dev` e o `dev:teste` ao mesmo tempo, troque a `PORT` do `.env.teste` para `3001`, para os dois não disputarem a porta 3000. Migration e seed no banco compartilhado são evitados: lá, só `npx prisma migrate deploy`, depois de a mudança ser revisada e com o grupo avisado (veja [Regras do banco](#regras-do-banco)).

### Resultados do `db:testar`

O `npm run db:testar` só lê a estrutura do banco e não altera nada.

| Resultado | O que significa |
|---|---|
| `P4001 ... empty` | Conectou, e o banco está vazio. Esperado na Opção 2. |
| Aparecem models | Conectou, e o banco já tem tabelas. Esperado na Opção 1. Na Opção 2, pare: o banco não está vazio. |
| `P1001` | Não conseguiu chegar ao servidor do banco (endereço errado ou banco fora do ar). |
| `P1000` | Chegou ao servidor, mas o usuário ou a senha da URL estão errados. |

### Erros comuns

| Mensagem | Causa provável | Como resolver |
|---|---|---|
| `Environment variable not found: DATABASE_URL` | O `.env` não está na raiz do projeto, foi salvo com outro nome (ex.: `.env.txt`) ou a variável está com o nome errado. | Confira se o arquivo se chama exatamente `.env`, se está na mesma pasta do `package.json` e se tem a linha `DATABASE_URL=...`. |
| `Can't reach database server` (`P1001`) | O endereço da URL está errado, foi usada a URL interna em vez da External Database URL do Render, ou o banco está fora do ar. | Confira a URL (Opção 2) ou peça o `.env` atualizado ao Igor (Opção 1). |
| `Authentication failed` (`P1000`) | O usuário ou a senha dentro da `DATABASE_URL` estão errados, ou a senha do banco foi trocada. | Copie a URL de novo (Opção 2) ou peça o `.env` atualizado (Opção 1). |
| `A variável de ambiente JWT_SECRET não foi definida no .env` (ou `precisa ter pelo menos 32 caracteres`) | Falta o `JWT_SECRET` no `.env`, ou ele é curto demais. O servidor não sobe sem ele. | Gere um com o comando de [Variáveis de ambiente](#variáveis-de-ambiente) e acrescente a linha `JWT_SECRET="..."` no `.env`. |
| `@prisma/client did not initialize yet` (ou outro erro dizendo para rodar `prisma generate`) | O Prisma Client não foi gerado depois do `npm install` ou de uma mudança no `schema.prisma`. | Rode `npx prisma generate` e suba o servidor de novo. |

### Versão do Prisma

O Prisma está fixado na versão 6.19.3. Não rode `npx prisma init` nem crie `prisma.config.ts`: com esse arquivo, o `.env` deixa de ser carregado automaticamente. Nunca instale o Prisma sem versão (`npm install prisma`), porque isso pode trazer uma versão de teste.

### Endpoints prontos: Propriedades

Exigem token. Cada usuário vê só as próprias propriedades (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)).

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/health` | Confere se o servidor está no ar (público) | 200 |
| GET | `/api/propriedades` | Lista as propriedades ativas do usuário por nome, com `totalLotes` e `totalSensores` | 200 |
| GET | `/api/propriedades/:id` | Detalhe de uma propriedade ativa do usuário, com as contagens | 200 |
| POST | `/api/propriedades` | Cadastra uma propriedade; o dono é o usuário logado (ADMIN ou PRODUTOR) | 201 |
| PUT | `/api/propriedades/:id` | Edita os campos do cadastro (ADMIN ou PRODUTOR, só da própria) | 200 |
| DELETE | `/api/propriedades/:id` | Exclusão lógica (status passa a `INATIVO`) (ADMIN ou PRODUTOR, só da própria) | 204 |
| GET | `/api/propriedades/:id/clima` | Clima dos últimos 5 dias da NASA POWER (`T2M` e `PRECTOTCORR`) nas coordenadas da propriedade do usuário. Veja a nota abaixo | 200 |

Sobre `/api/propriedades/:id/clima`: quando a NASA não tem dado de um dia (ela marca com `-999`), o valor vem `null` no lugar, com as mesmas chaves e datas; os outros valores não mudam. Se a NASA falhar (rede, timeout, status de erro ou resposta fora do formato), a rota responde **502** com `"Não foi possível obter os dados meteorológicos da NASA no momento."`. Propriedade de outra pessoa dá 404 e sem token dá 401. Latitude ou longitude `0` são válidas.

Corpo do POST/PUT (todos obrigatórios; outros campos são ignorados):

```json
{
  "nome": "Fazenda São Jorge",
  "area": 120.5,
  "cidade": "Petrolina",
  "uf": "PE",
  "latitude": -9.3346,
  "longitude": -40.6072
}
```

Erros respondem em JSON no formato `{ "erro": "mensagem" }`. Validação inválida (400) inclui também `campos`, com uma mensagem por campo. Id não numérico: 400. Propriedade inexistente, inativa ou de outra pessoa: 404. Sem token: 401. `TECNICO` ao criar, editar ou apagar: 403.

### Endpoints prontos: Culturas

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/culturas` | Lista as culturas por nome | 200 |
| GET | `/api/culturas/:id` | Detalhe de uma cultura | 200 |
| GET | `/api/culturas/:id/detalhes?lat=&lon=&uf=` | Cultura com clima atual nas coordenadas, alertas de faixa, cotação de mercado da CONAB e estatísticas do IBGE. `lat` e `lon` são obrigatórios (400 se faltarem ou estiverem fora da faixa). `uf` é opcional (padrão `PE`; inválida: 400). Veja [Detalhes da cultura](#detalhes-da-cultura-get-apiculturasiddetalhes) | 200 |
| POST | `/api/culturas` | Cadastra uma cultura (só ADMIN) | 201 |
| PUT | `/api/culturas/:id` | Edita os campos do cadastro (só ADMIN) | 200 |
| DELETE | `/api/culturas/:id` | Apaga a cultura (só ADMIN). Se ela tem lotes, não apaga e responde 409 | 204 |

**Quem pode o quê em Culturas:** os `GET` (lista, por id e `/detalhes`) são **abertos, sem login**. `POST`, `PUT` e `DELETE` exigem login com perfil **ADMIN**: sem token, 401; com PRODUTOR ou TECNICO, 403. O login é conferido antes de qualquer validação, então uma requisição sem token recebe 401 mesmo com corpo ou id inválido. Motivo: a cultura é um catálogo compartilhado, e mudar as faixas de temperatura e umidade muda os alertas de todos os produtores.

Corpo do POST/PUT (`variedade` e `descricao` são opcionais; mínimo não pode ser maior que máximo; outros campos são ignorados):

```json
{
  "nome": "Manga",
  "variedade": "Tommy Atkins",
  "descricao": null,
  "temperaturaMin": 24,
  "temperaturaMax": 32,
  "umidadeMin": 40,
  "umidadeMax": 70
}
```

#### Detalhes da cultura (`GET /api/culturas/:id/detalhes`)

Rota pública, como o resto de Culturas. Parâmetros da query:

- `lat` e `lon` (obrigatórios): coordenadas do local, como números (`lat` de -90 a 90 e `lon` de -180 a 180). Ausentes ou inválidas: 400.
- `uf` (opcional): sigla do estado da cotação, sem diferença de maiúscula (`ba` vale). Sem ela, usa `PE`. Inválida, vazia ou repetida: 400.

A resposta traz `cultura`, `condicoesAtuais` (clima do Open-Meteo), `alertas` (`temperaturaForaDoRango` e `umidadeForaDoRango`), `cotacaoMercado` e `estatisticasAgricolas` (IBGE), e mais o `avisoMercado`, **só quando não há cotação**, e o `avisoClima`, **só quando falta o clima**. Exemplo com cotação (`...&uf=PE`):

```json
{
  "cultura": { "id": 2, "nome": "Manga", "variedade": "Tommy Atkins", "temperaturaMin": 24, "temperaturaMax": 32, "umidadeMin": 40, "umidadeMax": 70 },
  "condicoesAtuais": { "temperaturaAtual": 34, "umidadeAtual": 30, "velocidadeVento": 12.2 },
  "alertas": { "temperaturaForaDoRango": true, "umidadeForaDoRango": true },
  "cotacaoMercado": { "fonte": "CONAB/PROHORT", "precoAtual": { "...": "..." }, "historico": [ { "...": "..." } ] },
  "estatisticasAgricolas": { "indicador": "Área plantada no Brasil (Hectares)", "anoReferencia": "2025", "valor": "..." }
}
```

- **Cotação:** vem da mesma CONAB e do mesmo cache de [Preços de mercado](#endpoints-prontos-preços-de-mercado-conab), com os 5 registros mais recentes da `uf` e sem filtrar por CEASA. O `cotacaoMercado` tem o mesmo formato da resposta de `/api/precos` (inclusive `desatualizado: true` quando é o cache antigo). Nunca há preço inventado.
- **Que cultura tem cotação:** só a cultura cujo **nome** (sem acento e sem diferença de maiúscula) seja `UVA`, `MANGA`, `BANANA`, `GOIABA` ou `MELAO`. "Melão" vale; "Uva Itália" **não** (cadastre a cultura como "Uva" e ponha a variedade no campo `variedade`).
- **Sem cotação:** a rota continua respondendo 200 com o resto, `cotacaoMercado: null` e o `avisoMercado`: "Sem cotação da CONAB para esta cultura." (nome fora da lista, e a CONAB nem é consultada) ou "Cotação de mercado indisponível no momento." (a consulta à CONAB falhou).
- **Clima:** `condicoesAtuais` vem do bloco `current` do Open-Meteo (valores de agora; temperatura em °C e vento em km/h, como antes). Se o Open-Meteo falhar, demorar mais de 8 s ou responder fora do formato, a rota continua respondendo 200 com `condicoesAtuais: null`, `alertas: null` e o `avisoClima`: "Clima atual indisponível no momento." O resto (`cultura`, cotação e IBGE) segue normal.
- **IBGE:** se o IBGE não tiver dado para o período (ele manda `".."`, `"-"`, `"X"` etc.), `estatisticasAgricolas` traz `valor: null` e `aviso: "Dado do IBGE indisponível para este período."`, mantendo `indicador` e `anoReferencia`. Se a chamada falhar ou passar de 8 s, traz `{ "erro": "Falha ao obter estatísticas do IBGE." }`. Nos dois casos a rota responde 200.
- O primeiro pedido, com o cache da CONAB ainda frio, leva alguns segundos (a menos que `CONAB_AQUECER_AO_INICIAR=true`).

### Endpoints prontos: Preços de mercado (CONAB)

Não exige token (como Culturas, por enquanto). Traz os preços diários de atacado das CEASAs, lidos do arquivo ProHort da CONAB, só de UVA, MANGA, BANANA, GOIABA e MELAO.

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/precos?produto=&uf=&ceasa=&limite=` | Lista os preços do filtro, do mais novo para o mais antigo | 200 |

Filtros:

- `produto` (obrigatório): `UVA`, `MANGA`, `BANANA`, `GOIABA` ou `MELAO` (maiúscula e acento não importam: `Melão` vale). Qualquer outro produto dá **400**, e a mensagem lista os aceitos;
- `uf` (obrigatório): sigla do estado, como `PE`;
- `ceasa` (opcional): trecho do nome da CEASA, sem diferença de maiúscula ou acento (por exemplo, `recife`);
- `limite` (opcional): de 1 a 100, padrão 10.

Exemplo de resposta (`GET /api/precos?produto=UVA&uf=PE&limite=1`):

```json
{
  "fonte": "CONAB/PROHORT",
  "origem": "https://portaldeinformacoes.conab.gov.br/downloads/arquivos/ProhortDiario.txt",
  "consultadoEn": "2026-10-08T13:10:57.394Z",
  "filtros": { "produto": "UVA", "uf": "PE", "ceasa": null },
  "precoAtual": {
    "municipio": "RECIFE-PE",
    "uf": "PE",
    "ceasa": "CEASA/PE - RECIFE",
    "produto": "UVA",
    "variedade": "ITALIA",
    "unidade": "KG",
    "data": "2026-10-07",
    "preco": 5.56
  },
  "historico": [ { "...": "mesmo formato do precoAtual" } ]
}
```

Como ler a resposta:

- `data` vem em `AAAA-MM-DD`. `variedade` pode ser `null` (MANGA e GOIABA não têm variedade no arquivo).
- `precoAtual` é o primeiro item do `historico`: o registro **mais novo entre todas as variedades e CEASAs do filtro**. Como cada variedade e cada CEASA têm preço próprio, ele pode mudar de uma para outra de um dia para o outro. Para um preço estável, use `ceasa=`.
- Sem nenhum registro para o filtro: `historico` vem `[]` e `precoAtual` vem `null`. Nunca há preço inventado.
- `consultadoEn` é a hora em que o arquivo da CONAB foi baixado pela última vez, e não a hora do seu pedido.

Como funciona por dentro:

- O arquivo da CONAB tem mais de 170 MB. O backend baixa **uma vez**, em fluxo, guarda em memória só os 5 produtos dos últimos 12 meses e usa esse cache por **24 horas**. O primeiro pedido depois de subir o servidor leva alguns segundos, a menos que `CONAB_AQUECER_AO_INICIAR=true` esteja ligada (veja [Variáveis de ambiente](#variáveis-de-ambiente)); os seguintes saem do cache.
- Limites do download: 120 segundos e 400 MB. Se o cabeçalho do arquivo mudar, o backend recusa o arquivo em vez de ler colunas erradas.
- O backend faz **até 3 tentativas** no mesmo download, com pausa de 2 s e depois de 5 s, mas só em falha passageira (conexão cortada ou sem resposta, HTTP 429 ou 5xx). Erro que se repetiria igual (arquivo mudado, HTTP 4xx, estouro dos 120 s) não é repetido, e nenhuma tentativa nova começa depois de 90 s de download.
- Se a CONAB falhar nas 3 tentativas e **não** houver cache: **503** com `{ "erro": "Dados de mercado indisponíveis no momento. ..." }`. Se falhar, mas houver cache antigo: devolve o cache com `"desatualizado": true`. Depois dessa falha total de um pedido, o backend espera 5 minutos antes de tentar de novo (uma falha só do aquecimento ao ligar o servidor não ativa essa espera: o primeiro pedido tenta de novo).
- O `POST /api/precos` foi removido (responde 404).

### Endpoints prontos: Previsão de preço da goiaba

Exige token (qualquer usuário ativo). Devolve a previsão experimental do preço da goiaba para a semana seguinte, na referência AMA/BA (Juazeiro), e o comparativo dos algoritmos testados.

| Método | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/mercado/previsao-preco` | Métricas do modelo e previsão da semana seguinte | 200 |

- O modelo fica em `ml/preco/`. O script `treinar_modelo_1_goiaba.py` lê `goiaba_semanal_limpo.csv` (219 semanas úteis), compara Regressão Linear, Random Forest e LightGBM e grava as métricas e a previsão em `ml/preco/artefatos_ia/metricas_modelo_1_goiaba.json`. A API só lê esse JSON; não roda Python.
- Resultado atual: Regressão Linear, com MAE de R$ 0,30/kg, MAPE de 10,02% e R² de 0,51. Previsão de R$ 4,50 para R$ 4,06/kg (queda de 9,72%) na semana seguinte à cotação de 01/11/2026.
- Para atualizar a previsão: entre em `ml/preco/`, rode `python treinar_modelo_1_goiaba.py` (precisa de `pandas`, `scikit-learn`, `lightgbm` e `joblib`) e faça commit só do JSON gerado. O arquivo `.joblib` do modelo não vai para o Git, porque a API não o usa.
- Sem token: 401. Se o JSON faltar ou estiver com formato inválido: 503 com mensagem genérica, sem expor caminhos do servidor.
- A resposta traz `status: "EXPERIMENTAL"`: é uma estimativa para apoio, não garantia de preço.

### Endpoints prontos: Sensores

Exigem token. Cada usuário vê só os sensores das próprias propriedades (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)).

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/sensores` | Lista os sensores ativos do usuário por código, cada um com o lote (`id` e `identificacao`) | 200 |
| GET | `/api/sensores/:id` | Detalhe de um sensor ativo do usuário, com o lote | 200 |
| POST | `/api/sensores` | Cadastra um sensor (ADMIN ou PRODUTOR). Código repetido: 409 | 201 |
| PUT | `/api/sensores/:id` | Edita os campos do cadastro (ADMIN ou PRODUTOR, só dos próprios). Código repetido: 409 | 200 |
| DELETE | `/api/sensores/:id` | Exclusão lógica (status passa a `INATIVO`) (ADMIN ou PRODUTOR, só dos próprios) | 204 |

Corpo do POST/PUT (`localizacao` é opcional; `dataInstalacao` em `AAAA-MM-DD`, data real e não futura; `loteId` precisa ser número e de um lote ativo visível ao usuário; outros campos são ignorados):

```json
{
  "codigo": "SJ-L1-S1",
  "tipo": "TEMPERATURA_UMIDADE",
  "localizacao": "Lote 1, ponto 1",
  "dataInstalacao": "2021-03-15",
  "loteId": 1
}
```

Nas respostas, `dataInstalacao` também vem em `AAAA-MM-DD`.

Erros do cadastro e da edição: `loteId` inexistente, de outra pessoa ou de lote `INATIVO`: 404 "Lote não encontrado." (a mesma resposta nos três casos); lote ativo de propriedade excluída (`INATIVO`): 400. Sensor de outra pessoa: 404.

#### Configurar o canal do ThingSpeak (`POST /api/sensores/config`)

Liga um sensor ao canal do ThingSpeak de onde vêm as leituras dele. Antes de salvar, o backend lê 1 registro do canal com as credenciais enviadas: **só grava se o ThingSpeak responder 200**. Se o teste falhar, nada muda no sensor.

- **Perfis:** ADMIN (qualquer sensor) e TECNICO (só sensores das propriedades vinculadas a ele). PRODUTOR: 403.
- **Sensor:** precisa estar `ATIVO`, numa propriedade `ATIVA` e dentro do escopo do usuário. Fora disso, a resposta é 404, a mesma para sensor inexistente e para sensor de outra pessoa, para não revelar quais ids existem.
- **Limite:** 10 chamadas por usuário a cada 15 minutos (cada chamada consulta o ThingSpeak). Acima disso: 429.
- `channelId` e `readApiKey` só podem ser definidos por esta rota. O `POST` e o `PUT` comuns de sensor ignoram esses campos.

Corpo (os três campos são obrigatórios; outros campos são ignorados; nada é aparado, então espaço sobrando é erro):

```json
{
  "sensorId": 1,
  "channelId": "1234567",
  "readApiKey": "<chave de leitura do canal>"
}
```

- `sensorId`: número inteiro positivo (texto como `"1"` é recusado).
- `channelId`: **texto** só com dígitos, de 1 a 20.
- `readApiKey`: de 1 a 64 letras ou números.

Resposta de sucesso (200). **A chave nunca volta**, nem aqui nem em `GET /api/sensores`:

```json
{ "id": 1, "codigo": "ESP32-POC-01", "channelId": "1234567", "conectado": true }
```

| Código | Quando |
|---|---|
| 200 | O ThingSpeak aceitou as credenciais e o sensor foi atualizado |
| 400 | Corpo inválido (JSON quebrado, campo faltando ou fora do formato), com `campos` |
| 401 | Sem token, token inválido ou usuário inativo |
| 403 | Perfil sem permissão (PRODUTOR) |
| 404 | Sensor inexistente, `INATIVO`, de propriedade inativa ou fora do escopo do usuário |
| 422 | O ThingSpeak recusou o canal ou a chave (resposta 4xx, ou 200 sem os dados do canal). Nada foi salvo |
| 429 | Mais de 10 chamadas do mesmo usuário em 15 minutos |
| 502 | ThingSpeak fora do ar, com erro (5xx), limitando o uso (429 dele) ou falha de rede. Nada foi salvo |
| 504 | O ThingSpeak não respondeu em 5 segundos. Nada foi salvo |

O agendador de leituras não usa esta configuração: ele continua lendo o canal definido em `THINGSPEAK_CHANNEL_ID` e `THINGSPEAK_READ_KEY`.

### Endpoints prontos: Logística

> [!NOTE]
> **A migration `criar_rota_logistica` já foi aplicada no banco compartilhado em 08/10/2026** (com `migrate deploy`, status "up to date"). A tabela `RotaLogistica` existe lá, então `/api/logistica` funciona no ambiente que usa o banco compartilhado.

Exigem token. Cada usuário vê só as rotas logísticas das próprias propriedades (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)). Cada registro guarda origem, destino, modal, tempo, custo, transportadora e situação do transporte de uma propriedade.

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/logistica?propriedadeId=&modal=&situacao=&pagina=&limite=` | Lista os registros ativos visíveis ao usuário, com paginação. Todos os filtros são opcionais | 200 |
| GET | `/api/logistica/:id` | Detalhe de um registro ativo. Registro de outra pessoa, inativo ou de propriedade inativa: 404 | 200 |
| POST | `/api/logistica` | Cadastra um registro (ADMIN ou PRODUTOR). A propriedade precisa ser do usuário | 201 |
| PUT | `/api/logistica/:id` | Edita de forma **parcial**: o que for omitido mantém o valor salvo (ADMIN ou PRODUTOR, só dos próprios) | 200 |
| DELETE | `/api/logistica/:id` | Exclusão lógica: o registro vira `INATIVO` e a linha nunca é apagada (ADMIN ou PRODUTOR, só dos próprios) | 204 |

Corpo do POST (todos obrigatórios):

```json
{
  "propriedadeId": 1,
  "origem": "Fazenda São Jorge, Petrolina-PE",
  "destino": "CEASA Recife",
  "modal": "RODOVIARIO",
  "tempoEstimadoHoras": 12.5,
  "custo": 1850.75,
  "transportadora": "Transportes Exemplo",
  "situacao": "PLANEJADA"
}
```

Valores aceitos (em maiúsculas, exatamente assim; qualquer outro valor dá 400 e a resposta lista os aceitos):

| Campo | Valores |
|---|---|
| `modal` | `RODOVIARIO`, `FERROVIARIO`, `AEREO`, `MARITIMO` |
| `situacao` | `PLANEJADA`, `EM_TRANSITO`, `ENTREGUE`, `CANCELADA` |

Exemplo de registro na resposta (`tempoEstimadoHoras` e `custo` saem como número):

```json
{
  "id": 1,
  "propriedadeId": 1,
  "origem": "Fazenda São Jorge, Petrolina-PE",
  "destino": "CEASA Recife",
  "modal": "RODOVIARIO",
  "tempoEstimadoHoras": 12.5,
  "custo": 1850.75,
  "transportadora": "Transportes Exemplo",
  "situacao": "PLANEJADA",
  "status": "ATIVO",
  "criadoEm": "2026-10-08T15:00:00.000Z",
  "atualizadoEm": "2026-10-08T15:00:00.000Z"
}
```

**Regras de validação** (erro 400 com `campos`, uma mensagem por campo):

- `origem`, `destino` e `transportadora`: de 1 a 150 caracteres, sem espaços sobrando nas pontas.
- `tempoEstimadoHoras`: **número** (não texto) maior que 0, até 99999.9, com no máximo 1 casa decimal.
- `custo`: **número**, em reais, maior ou igual a 0, até 9999999999.99, com no máximo 2 casas decimais. `"10"` (texto) dá 400; `10` (número) vale.
- No cadastro, `propriedade` de outra pessoa ou inexistente: 404; propriedade `INATIVA`: 400.
- No PUT, mande só o que quer mudar. `id`, `status`, `usuarioId` e `propriedadeId` enviados no corpo são **ignorados**: o dono é sempre o da propriedade, e o registro novo nasce `ATIVO`.
- `TECNICO` não vê nem escreve nada (lista vazia, 404 por id, e 403 ao criar, editar ou apagar).

**Listagem:** os filtros `modal` e `situacao` seguem os valores aceitos acima, e `propriedadeId` precisa ser inteiro positivo (de outra pessoa, a lista vem vazia). `pagina` (padrão 1) e `limite` (padrão 20, máximo 100) seguem o formato de Leituras: a resposta é `{ "dados": [...], "paginacao": { "pagina", "limite", "total", "totalPaginas" } }`, ordenada por `id`. Filtro inválido dá 400.

Um registro `INATIVO`, ou de uma propriedade `INATIVA`, fica escondido de todos, **inclusive do ADMIN**: some da lista e responde 404 em `GET`, `PUT` e `DELETE`. Não existe rota para reativar.

### Endpoints prontos: Lotes

Exigem token. Cada usuário vê só os lotes das próprias propriedades (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)).

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/lotes?propriedadeId=` | Lista os lotes ativos visíveis ao usuário. O filtro `propriedadeId` é opcional e precisa ser um inteiro positivo (senão, 400 com `campos`). Com `propriedadeId` de outra pessoa, a lista vem vazia | 200 |
| GET | `/api/lotes/:id` | Detalhe de um lote ativo. Lote de outra pessoa, inativo ou de propriedade inativa: 404 | 200 |
| POST | `/api/lotes` | Cadastra um lote (ADMIN ou PRODUTOR). A propriedade precisa ser do usuário | 201 |
| PUT | `/api/lotes/:id` | Edita o lote de forma **parcial**: o que for omitido mantém o valor salvo (ADMIN ou PRODUTOR, só dos próprios). O `propriedadeId` nunca muda | 200 |
| DELETE | `/api/lotes/:id?confirmar=true` | Exclusão lógica: o lote vira `INATIVO` e a linha nunca é apagada. Com sensores ativos, pede confirmação (veja abaixo) | 204 |

Corpo do POST (`colheitaEstimada`, `latitude` e `longitude` são opcionais; os outros campos são obrigatórios):

```json
{
  "identificacao": "Lote 5",
  "area": 12.5,
  "dataPlantacao": "2026-01-10",
  "colheitaEstimada": "2026-12-20",
  "situacao": "EM_CRESCIMENTO",
  "propriedadeId": 1,
  "culturaId": 2,
  "latitude": -9.3346,
  "longitude": -40.6072
}
```

No PUT, mande só o que quer mudar. `"colheitaEstimada": null` limpa a data, e `"latitude": null` com `"longitude": null` (as duas juntas) limpam o ponto no mapa. Os campos `id`, `status` e, no PUT, `propriedadeId` enviados no corpo são **ignorados**: o lote novo nasce `ATIVO`.

Exemplo de lote na resposta:

```json
{
  "id": 1,
  "identificacao": "Lote 1",
  "area": 30,
  "dataPlantacao": "2021-03-15",
  "colheitaEstimada": "2026-11-20",
  "situacao": "EM_PRODUCAO",
  "status": "ATIVO",
  "latitude": null,
  "longitude": null,
  "propriedadeId": 1,
  "culturaId": 2,
  "cultura": { "id": 2, "nome": "Manga", "variedade": "Tommy Atkins" },
  "totalSensores": 2
}
```

`area` vem como número, as datas em `AAAA-MM-DD` (`colheitaEstimada` pode ser `null`), `latitude` e `longitude` como número ou `null`, e `totalSensores` conta só os sensores ativos.

**Regras de validação** (erro 400 com `campos`, uma mensagem por campo):

- `identificacao` de 1 a 100 caracteres e `situacao` de 1 a 30 (texto livre), sem espaços sobrando nas pontas.
- `area` é número maior que 0, com até 2 casas decimais.
- `dataPlantacao` e `colheitaEstimada` em `AAAA-MM-DD`, datas reais. A `colheitaEstimada` não pode ser **anterior** à `dataPlantacao` (datas iguais são aceitas). No PUT, a regra vale sobre o resultado final: o que veio combinado com o que já está salvo.
- **Coordenadas: as duas juntas ou nenhuma.** Mandar só uma dá 400. Números (não texto), `latitude` de -90 a 90, `longitude` de -180 a 180, até 8 casas decimais. São opcionais: os lotes que já existiam ficam com `latitude` e `longitude` nulas, sem valor inventado.
- No cadastro, `propriedadeId` inexistente ou de outra pessoa: 404; propriedade `INATIVA`: 400; `culturaId` inexistente: 404.
- `TECNICO` não vê nem escreve nada em lotes (lista vazia, e 403 ao criar, editar ou apagar).

**Exclusão (`DELETE`)**

| Situação | Resposta |
|---|---|
| Lote **sem** sensores ativos | 204. O lote vira `INATIVO` |
| Lote **com** sensores ativos, sem `confirmar` | **409** com `{ "erro": "...", "totalSensores": N }`. Nada é alterado |
| `?confirmar=true` | 204. Os sensores ativos do lote e o próprio lote viram `INATIVOS`, numa única transação (tudo ou nada) |
| `confirmar` com qualquer outro valor (`false`, `abc`, vazio) | 400 |

Um lote `INATIVO` fica escondido de todos, **inclusive do ADMIN**: some da lista e responde 404 em `GET`, `PUT` e `DELETE`. Não existe rota para reativar. O histórico é preservado: os sensores e as leituras de um lote inativo continuam consultáveis em `/api/sensores` e `/api/leituras`. Sensores inativos não recebem novas leituras, e cadastrar ou mover um sensor para um lote inativo dá 404.

### Endpoints prontos: Alertas

Exigem token. Mostram só o que pertence ao usuário logado (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)): ADMIN vê tudo, PRODUTOR só os sensores das próprias propriedades, e TECNICO só os das propriedades vinculadas a ele (sem vínculo, lista vazia).

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/alertas?propriedadeId=&loteId=&culturaId=` | Compara a **última leitura** de cada sensor com os limites de temperatura e umidade da cultura do lote | 200 |

O filtro `culturaId` é opcional. Uma cultura que não existe ou que só aparece em lotes de outra pessoa devolve lista vazia, sem erro.

Como funciona:

- O alerta é **calculado na hora**, a cada consulta. Nada é gravado: não há tabela de alertas.
- Só entram sensores `ATIVO`, de lotes `ATIVO` e de propriedades `ATIVA`. Sensor sem nenhuma leitura não gera alerta (e nenhum valor é inventado).
- **Valor igual ao limite é normal.** Só alerta se a leitura for estritamente menor que o mínimo ou maior que o máximo da cultura (`temperaturaMin`, `temperaturaMax`, `umidadeMin`, `umidadeMax`). Uma leitura pode gerar dois alertas (temperatura e umidade).
- Os filtros `propriedadeId`, `loteId` e `culturaId` são opcionais e precisam ser inteiros positivos (senão, 400 com `campos`). Um id de outra pessoa não dá erro: a lista vem vazia, como em `GET /api/lotes?propriedadeId=`.

Exemplo de resposta:

```json
{
  "total": 1,
  "alertas": [
    {
      "tipo": "TEMPERATURA_ALTA",
      "valor": 34.2,
      "limite": 32,
      "dataHoraLeitura": "2026-10-08T14:05:00.000Z",
      "leituraDesatualizada": false,
      "sensorId": 23,
      "sensorCodigo": "ESP32-EXEMPLO-01",
      "loteId": 1,
      "loteIdentificacao": "Lote 1",
      "propriedadeId": 1,
      "culturaNome": "Manga"
    }
  ]
}
```

| Campo | O que é |
|---|---|
| `tipo` | `TEMPERATURA_ALTA`, `TEMPERATURA_BAIXA`, `UMIDADE_ALTA` ou `UMIDADE_BAIXA` |
| `valor` e `limite` | O valor lido e o limite da cultura que foi ultrapassado (o máximo nos alertas "ALTA" e o mínimo nos "BAIXA") |
| `dataHoraLeitura` | Quando o sensor mediu, em ISO 8601 (UTC) |
| `leituraDesatualizada` | `true` quando a última leitura tem **mais de 60 minutos**. O alerta continua valendo, mas o dado pode estar velho. **Com o agendador de leituras desligado, todo alerta virá com `true`**, porque nenhuma leitura nova chega |
| `sensorId`, `sensorCodigo`, `loteId`, `loteIdentificacao`, `propriedadeId`, `culturaNome` | Identificam de onde veio o alerta |

Por dentro: a última leitura de cada sensor é buscada com **uma consulta por sensor** (`findFirst`, que vira `LIMIT 1` no SQL). Não se usa o `take: 1` aninhado dentro da consulta de sensores porque, nesta versão do Prisma (6.19.3), ele busca todas as leituras dos sensores e corta na memória.

### Endpoints prontos: Dashboard

Exigem token. Mostram só o que pertence ao usuário logado (veja [Quem vê o quê](#quem-vê-o-quê-propriedades-sensores-e-lotes)): ADMIN vê tudo, PRODUTOR só os sensores das próprias propriedades, e TECNICO só os das propriedades vinculadas a ele (sem vínculo, resposta vazia). O dono vem sempre do token, nunca da query.

| Verbo | Rota | O que faz | Sucesso |
|---|---|---|---|
| GET | `/api/dashboard/resumo?propriedadeId=&loteId=&culturaId=&sensorId=` | O "agora": a última leitura, o total de alertas, os sensores ativos, o total de leituras e as médias das últimas 24 h | 200 |
| GET | `/api/dashboard/medias?agrupar=&propriedadeId=&loteId=&culturaId=&sensorId=&de=&ate=` | Média de temperatura e de umidade por hora ou por dia | 200 |

Os filtros `propriedadeId`, `loteId`, `culturaId` e `sensorId` são opcionais e precisam ser inteiros positivos (senão, 400 com `campos`). Um `propriedadeId` ou `culturaId` de outra pessoa (ou que não existe) não dá erro: a resposta vem vazia. Já um `sensorId` ou `loteId` de outra pessoa e um que não existe dão o **mesmo 404** ("Sensor não encontrado." ou "Lote não encontrado.", o mesmo de `GET /api/leituras`). TECNICO, que não vê nada, também recebe 404 quando manda `sensorId` ou `loteId`. Qualquer parâmetro que a rota não conhece é ignorado.

**Atenção ao dia:** no dashboard, uma data sem hora (`de` e `ate` do `/medias`) vale o **dia em Recife**; em `GET /api/leituras`, vale o **dia em UTC**.

**`GET /api/dashboard/resumo`**

- Só vale o "agora": os parâmetros `de`, `ate` e `agrupar` são **ignorados** aqui.
- `ultimaLeitura` é a leitura mais recente, e só vem de sensor `ATIVO`, de lote `ATIVO` e de propriedade `ATIVA` (o mesmo conjunto dos alertas). Assim, o "agora" nunca vem de algo desativado. Sem nenhuma leitura, ou com um `sensorId` de sensor inativo, vem `null` (a resposta continua 200).
- `totalAlertas` é o mesmo número que `GET /api/alertas` devolve para o mesmo escopo e filtros (calculado a partir da última leitura de cada sensor, igual ao `/api/alertas`).
- `sensoresAtivos` é quantos sensores estão `ATIVO`, em lote `ATIVO` e propriedade `ATIVA` (o mesmo conjunto de `ultimaLeitura`), respeitando o escopo do dono e os filtros.
- `totalLeituras` é o total de leituras de **todo o histórico**, no mesmo conjunto de `GET /api/leituras` (inclui leituras de sensor e lote inativos; só propriedade inativa esconde). Com os mesmos filtros, é igual ao `paginacao.total` de `/api/leituras`.
- `temperaturaMedia` e `umidadeMedia` são as médias das **últimas 24 horas a partir de agora**, no mesmo conjunto "ativos" de `ultimaLeitura`, com 2 casas decimais. `janelaMediasHoras` vem sempre `24`, para o front escrever "últimas 24h". **Sem nenhuma leitura na janela, as duas médias vêm `null`** (nunca 0).
- **Por que os números podem não bater:** `totalLeituras` conta o histórico (inclui inativos), enquanto `sensoresAtivos`, as médias e `ultimaLeitura` só olham o "agora" (só ativos). Filtrando por um sensor ou lote inativo, a resposta é 200 com `ultimaLeitura: null`, `sensoresAtivos: 0` e médias `null`, mas `totalLeituras` maior que zero. As médias de 24 h do resumo também podem diferir das de `/medias`, que incluem inativos.

Exemplo de resposta:

```json
{
  "ultimaLeitura": {
    "sensorId": 23,
    "sensorCodigo": "ESP32-EXEMPLO-01",
    "temperatura": 35,
    "umidade": 50,
    "dataHoraLeitura": "2026-10-08T14:05:00.000Z"
  },
  "totalAlertas": 1,
  "sensoresAtivos": 4,
  "totalLeituras": 1520,
  "temperaturaMedia": 28.73,
  "umidadeMedia": 63.1,
  "janelaMediasHoras": 24
}
```

**`GET /api/dashboard/medias`**

- `agrupar`: `hora` (padrão) ou `dia`. Qualquer outro valor dá 400.
- O agrupamento usa o **fuso fixo de Recife** (`America/Recife`, UTC-3, sem horário de verão). Cada `periodo` vem como a hora de Recife, com o deslocamento `-03:00` (por exemplo `2026-10-01T11:00:00-03:00`), e o dia vai de 00:00 a 23:59 de Recife.
- **Atenção a `de` e `ate`:** sem hora (`AAAA-MM-DD`), valem como **dia em Recife**: `de=2026-10-01` começa em 01/10 às 00:00 de Recife (03:00Z) e `ate=2026-10-01` vai até 01/10 às 23:59:59.999 de Recife (02:59:59.999Z do dia 02). Isso é **diferente do `GET /api/leituras`**, onde uma data sem hora vale o dia em UTC. Com hora e `Z` (por exemplo `2026-10-01T12:00:00Z`), vale o instante exato em UTC, como no `/api/leituras`. Fuso com `+hh:mm` dá 400.
- **Janela padrão:** sem `de` e sem `ate`, vale `ate` = agora e `de` = 24 horas antes (`agrupar=hora`) ou 7 dias antes (`agrupar=dia`). Só `de`: `ate` = agora. Só `ate`: `de` = `ate` menos a janela padrão. A resposta mostra, em `de` e `ate`, a janela que de fato foi usada.
- **Limite de período** (para não pesar o banco): no máximo **7 dias** com `agrupar=hora` e **90 dias** com `agrupar=dia` (exatamente o máximo ainda vale). Acima disso, 400 com a mensagem do máximo. `de` maior que `ate` também dá 400.
- **Horas e dias sem leitura não aparecem** na lista (nunca se inventa zero nem valor); a lista vem em ordem crescente de `periodo`. As médias saem com 2 casas decimais.
- **Escopo do histórico:** diferente do `/resumo`, as médias **incluem** leituras de sensor `INATIVO` e de lote `INATIVO` (o histórico continua visível, como em `GET /api/leituras`). Só a propriedade `INATIVA` esconde as leituras.

Exemplo de resposta:

```json
{
  "agrupar": "hora",
  "fuso": "America/Recife",
  "de": "2026-10-07T21:00:00.000Z",
  "ate": "2026-10-08T21:00:00.000Z",
  "dados": [
    { "periodo": "2026-10-08T14:00:00-03:00", "temperaturaMedia": 28.4, "umidadeMedia": 61.2, "quantidade": 12 }
  ]
}
```

| Campo | O que é |
|---|---|
| `agrupar` | `hora` ou `dia` |
| `fuso` | Sempre `America/Recife` |
| `de` e `ate` | A janela usada, em ISO 8601 (UTC) |
| `periodo` | Início da hora ou do dia, em Recife, com `-03:00` |
| `temperaturaMedia` e `umidadeMedia` | Médias do período, com 2 casas decimais |
| `quantidade` | Quantas leituras entraram na média |

| Status | Quando |
|---|---|
| 400 | Filtro inválido (com `campos`), `agrupar` inválido, data inválida, `de` maior que `ate` ou período acima do máximo |
| 401 | Sem token, token inválido ou expirado |
| 404 | `sensorId` inexistente ou de outra pessoa (a mesma resposta nos dois casos) |

### Quem vê o quê (propriedades, sensores e lotes)

`/api/propriedades`, `/api/sensores` e `/api/lotes` exigem token (`Authorization: Bearer <token>`) e mostram só o que pertence ao usuário logado:

| Perfil | O que vê e o que pode fazer |
|---|---|
| `ADMIN` | Vê e mexe em tudo. |
| `PRODUTOR` | Vê e mexe só no que é dele: as propriedades em que ele é o dono, e os lotes e sensores dessas propriedades. Um PRODUTOR novo, sem propriedades, recebe lista vazia. |
| `TECNICO` | Só **lê**, e só as propriedades vinculadas a ele (veja [Endpoints prontos: Autenticação e usuários](#endpoints-prontos-autenticação-e-usuários)), mais os lotes, sensores, leituras, alertas, dashboard e logística dessas propriedades. Sem vínculo: lista vazia e 404 por id. Criar, editar e apagar: 403. |
| Outro perfil | Nega por padrão: não vê nada. |

Regras:

- O dono de uma propriedade nova é sempre o usuário logado (para ADMIN, ele mesmo). `usuarioId` nunca vem do corpo da requisição.
- Acesso a um recurso de outra pessoa responde **404**, e não 403, para não revelar que o id existe.
- Sem token: 401.
- A regra de visibilidade fica num lugar só: `src/services/escopoDono.js`.
- O perfil usado é o atual do banco. Se o técnico virar `PRODUTOR`, os vínculos são ignorados (ele passa a ver só as próprias propriedades); se voltar a `TECNICO`, valem de novo. Propriedade `INATIVO` continua escondida do técnico.
- As propriedades que já existiam no banco pertencem a usuários ADMIN. Um PRODUTOR novo não as vê até cadastrar as dele.

### Endpoints prontos: Autenticação e usuários

| Verbo | Rota | Acesso | O que faz | Sucesso |
|---|---|---|---|---|
| POST | `/api/auth/login` | público | Confere e-mail e senha e devolve o token e o usuário. Limite: 10 tentativas com falha a cada 15 minutos por IP (depois, 429) | 200 |
| GET | `/api/auth/me` | token | Devolve o usuário dono do token | 200 |
| POST | `/api/auth/logout` | token | Só responde 204: o servidor não guarda sessão. Quem "desloga" é o front, apagando o token, que expira sozinho (padrão: 2h) | 204 |
| GET | `/api/usuarios` | token de ADMIN | Lista os usuários, ativos e inativos, ordenados por `nome`, sem paginação | 200 |
| POST | `/api/usuarios` | token de ADMIN | Cria um usuário com perfil `PRODUTOR`, `TECNICO` ou `ADMIN` | 201 |
| PUT | `/api/usuarios/:id` | token de ADMIN | Edita `nome`, `email` e `perfil` de um usuário (parcial: mande só o que mudou) | 200 |
| DELETE | `/api/usuarios/:id` | token de ADMIN | Inativa o usuário (`status` vira `INATIVO`); a linha não é apagada | 204 |
| GET | `/api/usuarios/:id/propriedades` | token de ADMIN | Lista as propriedades ATIVAS vinculadas a um técnico | 200 |
| PUT | `/api/usuarios/:id/propriedades` | token de ADMIN | Substitui a lista de propriedades vinculadas a um técnico | 200 |

Não existe cadastro público: só um ADMIN logado cria usuários, **inclusive outros ADMIN**. O primeiro ADMIN é o do seed (`SEED_ADMIN_EMAIL`). **Não abra essa rota**: se o `POST /api/usuarios` ficar sem login, qualquer pessoa poderia criar uma conta ADMIN.

Corpo do login (o e-mail aceita maiúsculas e espaços nas pontas; a senha tem no máximo 72 bytes):

```json
{ "email": "admin@valesafra.local", "senha": "sua-senha" }
```

Resposta do login (a senha, nem em hash, nunca aparece em nenhuma resposta):

```json
{
  "token": "eyJ...",
  "usuario": { "id": 1, "nome": "Administrador", "email": "admin@valesafra.local", "perfil": "ADMIN", "status": "ATIVO" }
}
```

Nas rotas que exigem login, envie o token no header:

```text
Authorization: Bearer <token>
```

Corpo do `POST /api/usuarios` (todos obrigatórios; o usuário sempre nasce `ATIVO`, e `id`, `status` e outros campos são ignorados):

```json
{ "nome": "Maria Silva", "email": "maria@exemplo.com", "senha": "no-minimo-8-bytes", "perfil": "TECNICO" }
```

Cada item do `GET /api/usuarios` tem só `id`, `nome`, `email`, `perfil` e `status` (a senha nunca sai). O `DELETE /api/usuarios/:id` não tem corpo e responde 204 sem conteúdo; repetir em quem já está `INATIVO` também responde 204. O usuário inativado perde o acesso na hora (login e token). O ADMIN não pode inativar a própria conta (409), o que garante que sempre sobra pelo menos um ADMIN ativo. Reativar usuário ainda não existe.

Corpo do `PUT /api/usuarios/:id` (parcial: todos os campos são opcionais e o que não vier mantém o valor salvo; `{}` responde 200 sem alterar nada):

```json
{ "nome": "Maria Souza", "email": "maria.souza@exemplo.com", "perfil": "PRODUTOR" }
```

O `PUT` aceita só `nome`, `email` e `perfil`, com as mesmas regras do cadastro; `null` ou texto vazio em um campo enviado é erro 400. `id`, `status`, `senha` e outros campos enviados no corpo são **ignorados**: a senha não muda por aqui. A resposta é 200 com `id`, `nome`, `email`, `perfil` e `status` já atualizados, sem a senha. Mandar o e-mail que o próprio usuário já tem não dá 409. Usuário `INATIVO` pode ser editado e continua `INATIVO`. A troca de perfil vale na próxima requisição do usuário editado, mesmo com o token antigo, porque o perfil vem do banco. O ADMIN pode editar o próprio `nome` e `email`, mas não o próprio `perfil` (409; mandar o perfil que já tem passa), o que garante que sempre sobra pelo menos um ADMIN ativo.

Vínculo do técnico com propriedades (só o ADMIN faz): o `TECNICO` enxerga, **só para leitura**, as propriedades vinculadas a ele e o que vem delas (lotes, sensores, leituras, alertas, dashboard e logística). Sem vínculo, ele recebe listas vazias e 404 por id. Corpo do `PUT /api/usuarios/:id/propriedades`:

```json
{ "propriedadeIds": [1, 2] }
```

O `PUT` **substitui tudo**: a lista enviada vira o conjunto inteiro. Quem não está nela é desvinculado, inclusive propriedade que ficou `INATIVO`; lista vazia desvincula tudo. Ids repetidos valem como um, e o máximo é 100 ids distintos. `propriedadeIds` é obrigatório e deve ser uma lista de números inteiros positivos (texto como `"1"` é recusado). Só vale para usuário com perfil `TECNICO` (outro perfil: 400); usuário `INATIVO` pode ser vinculado. É tudo ou nada: se um id for inválido, nada muda. A resposta do `PUT` e a do `GET` são a mesma lista de `{ id, nome, cidade, uf, status }`, ordenada por `nome`, só com propriedades `ATIVO` (a senha e o `usuarioId` nunca aparecem). Como o `PUT` substitui tudo, o front deve mandar os ids que o `GET` devolveu mais os novos. A mudança vale na próxima requisição do técnico, mesmo com o token antigo. Os vínculos continuam guardados se o usuário virar `PRODUTOR` ou `ADMIN` ou ficar `INATIVO`; nesses casos são só ignorados, e voltam a valer se ele voltar a ser `TECNICO`. Desvincular apaga a linha do vínculo: a tabela `TecnicoPropriedade` é só de ligação e não tem `status`.

Regras: `nome` com 1 a 150 caracteres; `email` em formato válido, até 254 caracteres, gravado em minúsculas; `senha` de 8 a 72 bytes (o bcrypt ignora o que passa de 72); `perfil` `PRODUTOR`, `TECNICO` ou `ADMIN`.

| Status | Quando |
|---|---|
| 400 | Dados inválidos, com `campos` (uma mensagem por campo). No `PUT` e no `DELETE /api/usuarios/:id` (e nas rotas `/propriedades`), `:id` que não é um inteiro positivo. Nas rotas `/propriedades`, também `propriedadeIds` inválido (com `campos.propriedadeIds`), usuário que não é `TECNICO` e id de propriedade `INATIVO`. |
| 401 `"E-mail ou senha inválidos."` | Login com e-mail inexistente, senha errada ou usuário `INATIVO`: a mesma mensagem nos três casos, para não revelar quais e-mails existem. |
| 401 `"Não autenticado."` | Sem token, token inválido ou expirado, ou usuário do token inexistente ou `INATIVO`. Desativar um usuário corta o acesso na hora, mesmo com o token no prazo. |
| 403 `"Sem permissão para esta ação."` | Usuário logado sem o perfil exigido (ex.: `TECNICO` em `POST /api/usuarios`). |
| 404 `"Usuário não encontrado."` | `PUT` ou `DELETE /api/usuarios/:id`, e `GET` ou `PUT /api/usuarios/:id/propriedades`, com usuário que não existe. No `PUT /api/usuarios/:id/propriedades`, também id de propriedade que não existe (vence o 400 de propriedade `INATIVO`). |
| 409 `"E-mail já cadastrado."` | `POST /api/usuarios`, ou `PUT /api/usuarios/:id`, com e-mail que já é de outro usuário (sem diferenciar maiúsculas). |
| 409 `"Você não pode alterar o seu próprio perfil."` | `PUT /api/usuarios/:id` com o id do próprio ADMIN logado e um `perfil` diferente do atual. |
| 409 `"Você não pode inativar a sua própria conta."` | `DELETE /api/usuarios/:id` com o id do próprio ADMIN logado. |
| 429 | Muitas tentativas de login com falha. |

> **`/api/precos` e os `GET` de `/api/culturas` continuam abertos:** ainda não exigem login (a tela de Culturas do front lê sem token). A proteção de `/api/precos` entra numa próxima tarefa. `/api/auth/esqueci-senha` e `/api/auth/redefinir-senha` ainda não existem (respondem 404).

## Regras do banco

- Quem for mexer no `schema.prisma` usa um **banco próprio** (Opção 2) e **avisa o grupo antes**.
- Toda mudança de tabela vira uma **migration versionada** em `prisma/migrations/`, criada com `npm run db:migrar` no banco próprio e enviada no pull request.
- No banco compartilhado, a migration só é aplicada **depois de a mudança ser revisada**, e sempre com:

  ```cmd
  npx prisma migrate deploy
  ```

  O `migrate deploy` só aplica as migrations novas. Ele nunca propõe reset.
- Depois que um pull request com migration for mesclado, alguém precisa aplicá-la no banco compartilhado com o `migrate deploy` acima. Enquanto isso não acontece, o código novo pode falhar ao usar tabelas ou colunas que o banco ainda não tem.
- **Migrations já aplicadas no banco compartilhado:** `criar_rota_logistica` (cria a tabela `RotaLogistica`) foi aplicada em 08/10/2026, com o `migrate deploy` acima.
- **Migrations ainda NÃO aplicadas no banco compartilhado:** `criar_tecnico_propriedade` (cria a tabela `TecnicoPropriedade`, que liga técnico a propriedade). Foi aplicada só no banco de teste local. As rotas `GET` e `PUT /api/usuarios/:id/propriedades` e a leitura do perfil `TECNICO` dependem dessa tabela, então o código só deve ir para o ambiente do banco compartilhado depois que a migration for aplicada lá (depois da revisão, com o `migrate deploy` acima).
- **Nunca** rode `npx prisma migrate reset` no banco compartilhado: ele apaga todos os dados.

## Variáveis de ambiente

O `.env` fica na raiz do projeto e **nunca vai para o Git** (está no `.gitignore`). O repositório tem o modelo `.env.example`, só com nomes e exemplos falsos: copie e preencha (no cmd: `copy .env.example .env`). Nunca coloque valor real no `.env.example` nem em qualquer arquivo que vai para o Git: os exemplos abaixo são fictícios.

| Variável | Para que serve | Exemplo fictício |
|---|---|---|
| `DATABASE_URL` | **Obrigatória.** Endereço de conexão com o PostgreSQL, lido pelo Prisma (`schema.prisma`). | `postgresql://USUARIO:SENHA@HOST/NOME_DO_BANCO?sslmode=require` |
| `PORT` | Opcional. Porta em que o servidor sobe. Se faltar, usa 3000. | `3000` |
| `CORS_ORIGIN` | Opcional. Origens (endereços do frontend) que podem chamar a API pelo navegador; para mais de uma, separe por vírgula. Se faltar, nenhuma origem externa é liberada. | `http://localhost:5173` |
| `TRUST_PROXY_HOPS` | Opcional, mas necessária atrás de proxy: sem ela, o limite de tentativas de login trata todos os usuários como um único IP. Quantos proxies existem na frente da API (na AWS, o CloudFront: `1`; no Render, configurada com `3`). Se faltar, usa 0. | `1` |
| `JWT_SECRET` | **Obrigatória.** Chave que assina os tokens de login. Mínimo de 32 caracteres; sem ela, o servidor não sobe. | gerada pelo comando abaixo |
| `JWT_EXPIRES_IN` | Opcional. Validade do token, com unidade (`30m`, `2h`, `1d`). Se faltar, usa `2h`. | `2h` |
| `SEED_ADMIN_EMAIL` | Obrigatória só para rodar o seed. E-mail do usuário ADMIN criado pelo seed. Só o seed usa: a API não depende mais dele (o dono de uma propriedade é o usuário logado). | `admin@valesafra.local` |
| `SEED_ADMIN_SENHA` | Obrigatória só para rodar o seed. Senha do ADMIN criado pelo seed (salva no banco como hash bcrypt). | `troque-esta-senha` |
| `THINGSPEAK_CHANNEL_ID` | Obrigatória só se o agendador de leituras estiver ligado. Número do canal do ThingSpeak de onde vêm a temperatura e a umidade. | `1234567` |
| `THINGSPEAK_READ_KEY` | Obrigatória só se o agendador estiver ligado. Chave de leitura do canal. É segredo. | `troque-pela-chave-de-leitura` |
| `THINGSPEAK_SENSOR_CODIGO` | Obrigatória só se o agendador estiver ligado. Código do sensor, cadastrado e ativo no banco, que recebe as leituras. | `ESP32-EXEMPLO-01` |
| `LEITURAS_AGENDADOR_ATIVO` | Opcional. O agendador que busca as leituras no ThingSpeak vem **desligado** por padrão; só liga com exatamente `true`. | `false` |
| `LEITURAS_INTERVALO_MIN` | Opcional. De quanto em quanto tempo o agendador busca, em minutos (inteiro de 1 a 1440). Se faltar, usa 5. | `5` |
| `PYTHON_RECOMMENDATION_URL` | Endereço **completo** da rota do serviço Python de recomendações, com o caminho no final (o Node chama exatamente o valor configurado, sem acrescentar nada). Sem ela, a rota `POST /api/lotes/:id/previsao` responde 503; o resto da API funciona. Na AWS, o serviço roda na mesma EC2 e só aceita conexões de `127.0.0.1`. | `http://127.0.0.1:8000/v1/recommendations/harvest-export` |
| `PYTHON_RECOMMENDATION_TOKEN` | **Obrigatória para o serviço Python**: ele recusa subir com o token vazio. O Node envia o mesmo valor no header `Authorization: Bearer`. É segredo. | gerado como o `JWT_SECRET` |
| `CONAB_AQUECER_AO_INICIAR` | Opcional. Vem **desligada** por padrão; só liga com exatamente `true`. Ligada, o servidor baixa o arquivo da CONAB (cerca de 180 MB) ao subir, em segundo plano, e o primeiro pedido a `/api/precos` já sai rápido. Para a demonstração, ligue-a. | `false` |

Como gerar o seu `JWT_SECRET` (no cmd, na pasta do projeto):

```cmd
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copie o valor gerado para a linha `JWT_SECRET="..."` do seu `.env`.

> [!IMPORTANT]
> **Cada dev gera o próprio `JWT_SECRET`.** Nunca versione, nunca mande no grupo e nunca cole em chat de IA: quem tem o segredo consegue criar tokens válidos de qualquer usuário, inclusive ADMIN. Trocar o segredo invalida todos os tokens já emitidos (todos precisam entrar de novo).

> [!IMPORTANT]
> **A `THINGSPEAK_READ_KEY` nunca vai para o Git, para log ou para chat.** E, num banco compartilhado, só **uma** pessoa deve ligar o agendador (`LEITURAS_AGENDADOR_ATIVO="true"`): se várias ligarem, cada máquina busca e grava as mesmas leituras ao mesmo tempo.

## Testes

Há testes automatizados no Node (Jest) e no serviço Python (unittest). Eles usam um Prisma simulado: não tocam em nenhum banco.

```cmd
npm test
npm run test:unit
npm run test:api
```

- `npm test` roda todos os testes do Node; `test:unit` roda só as regras de cálculo e `test:api` só os endpoints.
- Python (na pasta do projeto): `python -m unittest discover -s python-service -v`.
- Verificações de segurança: `npm run security:audit` (dependências vulneráveis) e `npm run security:check` (procura segredos no código).

Um workflow do GitHub Actions (**ValeSafra - Testes e seguranca**) roda tudo isso a cada push e em pull requests para a `main`. Os endpoints novos continuam sendo conferidos manualmente assim que ficam prontos, incluindo os casos de erro (dados inválidos, id inexistente, JSON malformado).

## Deploy

### Ambiente principal (Vercel, Render e Neon)

```text
Vercel (frontend) → Render (API) → Neon (PostgreSQL)
```

| Item | Endereço |
|---|---|
| Aplicação | https://fruticultura-frontend-7er3.vercel.app/ |
| API | https://valesafra-backend.onrender.com/api |
| Documentação da API (Swagger) | https://valesafra-backend.onrender.com/api-docs |

- O Render publica a API a cada commit na branch `main` do GitHub (Auto-Deploy "On Commit"), **sem esperar os testes do CI**. Por isso, rode `npm test` antes de cada push.
- Variáveis de ambiente (incluindo `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` e `TRUST_PROXY_HOPS`) ficam no painel do Render, nunca no repositório.
- No plano gratuito, a API adormece sem uso: a primeira requisição depois disso pode levar cerca de 1 minuto.
- O serviço Python não está publicado neste ambiente; a rota `POST /api/lotes/:id/previsao` responde 503 aqui, e o resto da API funciona normalmente (as janelas de colheita e exportação usam `POST /api/lotes/:id/janelas`, calculadas no próprio Node).

### Ambiente AWS (disciplina de Cloud Computing)

Ambiente mantido ativo durante o período de avaliação e desligado depois, para não gerar custo.

```text
Vercel (frontend) → CloudFront → EC2 (API) → RDS (PostgreSQL)
```

URL pública da API: `https://d2nmqrbqvtvva2.cloudfront.net/api`. Região: `us-east-1`.

| Serviço | Papel |
|---|---|
| Amazon EC2 (`valesafra-backend`, Ubuntu 24.04, `t3.small`) | Roda a API Node.js e o serviço Python (FastAPI), ambos mantidos pelo pm2 (reiniciam se caírem). O Python só escuta em `127.0.0.1` e exige token. |
| Amazon RDS (`valesafra-db`, PostgreSQL, `db.t4g.micro`) | Banco de dados, sem acesso público: só a EC2 alcança, por regra de security group. Criptografado, com backup automático e proteção contra exclusão. |
| Amazon CloudFront (`valesafra-api`) | Entrega a API em HTTPS. O frontend na Vercel usa HTTPS e não pode chamar uma API em HTTP. |
| AWS Systems Manager (Session Manager) | Acesso administrativo à EC2 sem abrir a porta SSH. Também executa o comando de deploy. |
| AWS IAM | Role `github-actions-deploy-valesafra`: o GitHub Actions entra por OIDC, sem chave guardada, só neste repositório e na branch `main`, com permissão mínima para rodar o script de deploy nesta EC2. |
| Security groups | A porta 3000 da EC2 só aceita o CloudFront; o RDS só aceita a EC2. |

Os segredos (`DATABASE_URL`, `JWT_SECRET` e demais) ficam em um arquivo de variáveis **fora do repositório**, no servidor, carregado ao iniciar a API. Nunca vão para o Git, para este README ou para o chat.

### Atualizar a API na EC2

**Automático (padrão).** Quando o CI da `main` termina verde depois de um push, o workflow **ValeSafra - Deploy AWS** entra na AWS por OIDC (sem chave guardada) e manda a EC2 rodar o script de deploy, que atualiza o código e reinicia a API e o serviço Python. Também dá para rodar na mão: aba **Actions → ValeSafra - Deploy AWS → Run workflow**. Pull requests e forks nunca disparam o deploy.

**As migrations do banco não rodam sozinhas.** Se houver migration pendente, o script para antes de reiniciar a API e avisa no log. Aí, manualmente:

1. Conectar à EC2 pelo Session Manager (console da AWS).
2. Somente `npx prisma migrate deploy`, depois de revisar a migration. **Nunca** `migrate reset`, `migrate dev` nem `db push` no banco de produção.
3. Rodar o deploy de novo (Run workflow).

Para conferir depois do deploy: `pm2 status` na EC2 (os dois serviços `online`) e login pelo frontend.

Se o frontend estiver em um endereço novo, inclua esse endereço no `CORS_ORIGIN` do servidor e reinicie a API; sem isso o navegador bloqueia o login (erro de CORS).

### Limitações conhecidas

- O trecho CloudFront → EC2 usa HTTP (o tráfego do usuário até o CloudFront é HTTPS). Uma melhoria futura é colocar HTTPS também na EC2.
- Há uma única instância de API e um único banco, sem Multi-AZ; o backup automático guarda 1 dia.
- A EC2 não tem IP fixo: se for parada e iniciada, o endereço público muda e a origem do CloudFront precisa ser atualizada.
- O deploy da API é automático, mas as migrations do banco continuam manuais.

## Padrão de contribuição

1. Criar uma branch.
2. Implementar a tarefa.
3. Testar manualmente os endpoints afetados.
4. Fazer commits objetivos.
5. Abrir um pull request.
6. Solicitar revisão.
7. Integrar após aprovação.

Regras:

- Nada direto na `main`.
- Atualizar o README quando a mudança afetar como rodar o projeto (variáveis do `.env`, scripts, endpoints, migrations).
- Avisar no grupo antes de mexer no `schema.prisma`.

## Status

Versão da 2ª entrega do Projeto Integrador (dezembro de 2026), publicada no ambiente principal (Vercel, Render e Neon) e no ambiente AWS.

Testes: a integração contínua roda 192 testes do Node (19 suítes), os testes do serviço Python, a integração Node-Python, a auditoria de dependências e a busca por segredos a cada push na `main`.

Histórico da 1ª entrega (13/10/2026):

- Pronto: Propriedades, Culturas, Sensores, Lotes e Logística (APIs em `/api/propriedades`, `/api/culturas`, `/api/sensores`, `/api/lotes` e `/api/logistica`; a migration da Logística já foi aplicada no banco compartilhado), alertas de temperatura e umidade pelas leituras do sensor (`GET /api/alertas`), resumo e médias do dashboard (`GET /api/dashboard/resumo` e `GET /api/dashboard/medias`), login (`/api/auth/login`, `/api/auth/me`, `/api/auth/logout`), listagem, criação, edição e inativação de usuários por ADMIN (`GET /api/usuarios`, `POST /api/usuarios`, `PUT /api/usuarios/:id` e `DELETE /api/usuarios/:id`), vínculo de técnico com propriedades (`GET` e `PUT /api/usuarios/:id/propriedades`, com o técnico lendo só o que é vinculado a ele) e visibilidade por dono em propriedades, sensores e lotes.
- Próximas tarefas: exigir login em Culturas e Preços, aplicar a migration `criar_tecnico_propriedade` no banco compartilhado, colocar as Leituras para rodar no Render (a busca por agendamento no ThingSpeak e o `GET /api/leituras` já existem; falta criar o sensor e as variáveis no Render) e recuperação de senha.