// Ferramentas do agente CAO no site: allowlist fixa, argumentos validados e retorno observado.
// Quem decide qual ferramenta chamar (modelo ou voz) fica fora daqui e só entrega {nome, args}.
import { criarFerramentas as leitura } from "../webmcp.js";

export const ORIGEM = "https://lucasdoreac.github.io";
const CHAVE = "cao-agente";
const MAX = 100;

// Só páginas e partes do índice público, na mesma origem.
export function enderecos(dados) {
  const lista = dados.paginas.filter((p) => p.situacao === "viva").flatMap((p) => [p.url, ...(p.partes ?? []).map((s) => s.url)]);
  // O /mapa/ é gerado do índice e não se lista nele.
  return new Set([ORIGEM + "/mapa/", ...lista.filter((u) => new URL(u).origin === ORIGEM)]);
}

const texto = (v) => typeof v === "string" && v.trim().length > 0 && v.length <= MAX;
const limpo = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
const secoes = (documento) => [...documento.querySelectorAll("main h1, main h2, main h3")];

export function criarAgente({ dados, documento, navegar, sessao }) {
  const permitidos = enderecos(dados);
  const lembrar = () => sessao?.getItem(CHAVE) !== null && sessao?.getItem(CHAVE) !== undefined;
  const ferramentas = Object.fromEntries(leitura(dados).map((f) => [f.name, (args) => f.execute(args)]));

  ferramentas.list_sections = () => ({ sections: secoes(documento).slice(0, 30).map((h) => h.textContent.trim().slice(0, MAX)) });

  ferramentas.highlight_section = ({ section } = {}) => {
    if (!texto(section)) return { error: "Send the section title." };
    const alvo = secoes(documento).find((h) => limpo(h.textContent).includes(limpo(section)));
    if (!alvo) return { error: "Section not found on this page. Call list_sections." };
    documento.querySelectorAll("[data-cao-destaque]").forEach((n) => n.removeAttribute("data-cao-destaque"));
    alvo.setAttribute("data-cao-destaque", "");
    alvo.scrollIntoView({ block: "start" });
    return { highlighted: alvo.textContent.trim().slice(0, MAX) };
  };

  ferramentas.open_page = ({ url } = {}) => {
    if (typeof url !== "string" || !permitidos.has(url)) return { error: "This address is not in the public index of this site." };
    // A conversa só atravessa a navegação se a pessoa pediu para lembrar nesta aba.
    if (lembrar()) sessao.setItem(CHAVE, JSON.stringify({ ...JSON.parse(sessao.getItem(CHAVE)), pendente: url }));
    navegar(url);
    return { navigating: url, confirmed: false };
  };

  return {
    nomes: Object.keys(ferramentas),
    chamar(nome, args = {}) {
      if (!Object.hasOwn(ferramentas, nome)) return { error: "Unknown tool." };
      if (args === null || typeof args !== "object" || Array.isArray(args)) return { error: "Arguments must be an object." };
      return ferramentas[nome](args);
    },
    lembrarNestaAba(sim) {
      if (!sim) return sessao.removeItem(CHAVE);
      if (!lembrar()) sessao.setItem(CHAVE, JSON.stringify({ turnos: [] }));
    },
    anotar(turno) {
      if (!lembrar()) return;
      const estado = JSON.parse(sessao.getItem(CHAVE));
      sessao.setItem(CHAVE, JSON.stringify({ ...estado, turnos: [...estado.turnos, turno].slice(-6) }));
    },
    // Na página nova: o que de fato abriu, para o agente não afirmar o que não viu.
    retomar(endereco) {
      if (!lembrar()) return null;
      const { turnos, pendente } = JSON.parse(sessao.getItem(CHAVE));
      sessao.setItem(CHAVE, JSON.stringify({ turnos }));
      return { turnos, ...(pendente && { navegacao: { pedido: pendente, aberto: endereco, confirmed: endereco.split("#")[0] === pendente.split("#")[0] } }) };
    },
  };
}
