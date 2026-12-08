const { Router } = require("express");
const controller = require("../controllers/previsaoPrecoController");
const { autenticar } = require("../middlewares/autenticar");

const router = Router();

// Consulta autenticada da previsão experimental de preço da goiaba,
// lida das métricas geradas por ml/preco/treinar_modelo_1_goiaba.py.
// Mesma regra de acesso de /produtividade/previsoes: qualquer usuário ativo.
router.get("/", autenticar, controller.consultar);

module.exports = router;
