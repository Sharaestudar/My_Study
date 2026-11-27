// Encaminha erros de funções async (ou que lançam) para o tratador central de erros.
module.exports = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
