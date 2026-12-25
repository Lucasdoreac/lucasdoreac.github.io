// Linhas da tabela regra → teste → evidência. Só monta texto, para servir à página e a scripts/vitrine.mjs.
import { linhaDe } from "./crivo.js";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const codigo = (t) => `<code>${esc(t)}</code>`;

const REGRA = {
  formato: () => "é um objeto JSON",
  obrigatorios: (l) => `${codigo(l.campo)} é obrigatório`,
  tipos: (l) => `${codigo(l.campo)} é do tipo ${codigo(l.regra)}`,
  valores_permitidos: (l) => `${codigo(l.campo)} é ${l.regra.map(codigo).join(" ou ")}`,
  limites: (l) => `${codigo(l.campo)} fica entre ${codigo(l.regra.min)} e ${codigo(l.regra.max)}`,
  deve_conter: (l) => `cita ${codigo(l.regra)}`,
  proibido: (l) => `não promete ${codigo(l.regra)}`,
  bloquear_pii: (l) => `não expõe ${esc(l.regra)}`,
};
const TESTE = { ok: "Passou", falha: "Barrou", pulada: "Não se aplica" };

function evidencia(linha, texto, vivo) {
  const mensagem = linha.mensagem ? `<span>${esc(linha.mensagem)}</span>` : "";
  if (!linha.trecho) {
    if (mensagem) return mensagem;
    if (linha.estado === "pulada") return "<span>sem valor para testar</span>";
    return linha.grupo === "formato" ? "<span>leitura completa</span>" : "<span>nada encontrado</span>";
  }
  const [inicio, fim] = linha.trecho;
  const trecho = texto.slice(inicio, fim).replace(/\s+/g, " ");
  const curto = trecho.length > 44 ? trecho.slice(0, 43) + "…" : trecho;
  const [abre, fecha] = vivo ? [`button type="button" data-inicio="${inicio}"`, "button"] : ["span", "span"];
  return `${mensagem}<${abre} class="crivo-linha"><b>linha ${linhaDe(texto, inicio)}</b> ${codigo(curto || "fim do texto")}</${fecha}>`;
}

// vivo: na página com JavaScript, a linha citada é um botão que marca o trecho no texto.
export function linhasHtml({ linhas }, texto, vivo = false) {
  return linhas.map((l) => `<tr data-estado="${l.estado}"><th scope="row">${REGRA[l.grupo](l)}</th><td class="teste">${TESTE[l.estado]}</td><td>${evidencia(l, texto, vivo)}</td></tr>`).join("\n");
}

export function resumo({ linhas, falhas, aprovado }) {
  const testadas = linhas.filter((l) => l.estado !== "pulada").length;
  const barraram = linhas.filter((l) => l.estado === "falha").length;
  return aprovado ? `${testadas} de ${testadas} regras passaram.` : `${barraram} de ${testadas} regras testadas ${barraram === 1 ? "barrou" : "barraram"} a resposta.`;
}
