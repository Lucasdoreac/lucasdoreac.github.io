// Visita guiada por ferramentas no site real, sem modelo: passos fixos, cada um com o retorno observado.
// O estado só atravessa páginas se a pessoa pediu para lembrar nesta aba.
const CHAVE = "cao-guia";

export function criarGuia({ agente, sessao }) {
  const rodar = (passos) => {
    const feitos = [];
    for (let i = 0; i < passos.length; i++) {
      const { nome, args } = passos[i];
      const resultado = agente.chamar(nome, args);
      feitos.push({ nome, resultado });
      if (resultado.error) return { feitos, parou: "erro" };
      if (nome === "open_page") {
        const resto = passos.slice(i + 1);
        sessao.setItem(CHAVE, JSON.stringify({ url: args.url, resto }));
        return { feitos, parou: "navegando", pendentes: resto.length };
      }
    }
    return { feitos, parou: "fim" };
  };
  return {
    iniciar(passos) {
      agente.lembrarNestaAba(true); // chamar só depois do consentimento da pessoa
      return rodar(passos);
    },
    // Na página nova: só continua se o endereço aberto for o pedido.
    retomar(endereco) {
      const salvo = sessao.getItem(CHAVE);
      if (!salvo) return null;
      sessao.removeItem(CHAVE);
      const { url, resto } = JSON.parse(salvo);
      if (!agente.retomar(endereco)?.navegacao?.confirmed) return { feitos: [], parou: "outra página", esperado: url };
      return rodar(resto);
    },
    parar() { sessao.removeItem(CHAVE); agente.lembrarNestaAba(false); },
  };
}
