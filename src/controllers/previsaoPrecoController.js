const previsaoPrecoService = require("../services/previsaoPrecoService");

function consultar(req, res) {
  const previsao = previsaoPrecoService.obterPrevisao();

  res.status(200).json({
    ...previsao,
    unidade: "R$/kg",
    aviso:
      "Estimativa experimental do preço semanal da goiaba (AMA/BA - Juazeiro). Não é garantia de preço de venda.",
  });
}

module.exports = {
  consultar,
};
