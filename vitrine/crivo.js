// Porte do crivo-ia para o navegador: contrato.py e invariantes.py, na revisão 3ef3fa3.
// https://github.com/Lucasdoreac/crivo-ia · licença MIT
// As mensagens saem iguais às do Python; testes/crivo-paridade.py compara os dois.
// Inteiro vira BigInt e decimal vira Number, porque o contrato distingue 2 de 2.0.

/* ---------- Leitura do JSON, com a linha de cada campo ---------- */

export class ErroDeLeitura extends Error {
  constructor(mensagem, posicao) { super(mensagem); this.posicao = posicao; }
}

export function lerJson(texto) {
  let i = 0;
  const campos = new Map(); // campo do primeiro nível -> [início, fim] no texto
  const erro = (m) => { throw new ErroDeLeitura(m, i); };
  const espaco = () => { while (/[ \t\r\n]/.test(texto[i] ?? "")) i++; };
  const literal = (padrao) => {
    padrao.lastIndex = i;
    const m = padrao.exec(texto);
    if (m) i = padrao.lastIndex;
    return m?.[0];
  };

  function cadeia() {
    const bruta = literal(/"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y);
    return bruta === undefined ? erro("texto entre aspas incompleto") : JSON.parse(bruta);
  }

  function valor(nivel) {
    espaco();
    const c = texto[i];
    if (c === undefined) erro("o texto acabou antes do valor");
    if (c === '"') return cadeia();
    if (c === "{") {
      const saida = new Map();
      i++; espaco();
      if (texto[i] === "}") { i++; return saida; }
      for (;;) {
        espaco();
        const inicio = i;
        if (texto[i] !== '"') erro("faltou o nome do campo entre aspas");
        const nome = cadeia();
        espaco();
        if (texto[i] !== ":") erro("faltou o sinal de dois pontos");
        i++;
        saida.set(nome, valor(nivel + 1));
        if (nivel === 0) campos.set(nome, [inicio, i]);
        espaco();
        if (texto[i] === ",") { i++; continue; }
        if (texto[i] === "}") { i++; return saida; }
        erro("faltou vírgula ou o fecho da chave");
      }
    }
    if (c === "[") {
      const saida = [];
      i++; espaco();
      if (texto[i] === "]") { i++; return saida; }
      for (;;) {
        saida.push(valor(nivel + 1));
        espaco();
        if (texto[i] === ",") { i++; continue; }
        if (texto[i] === "]") { i++; return saida; }
        erro("faltou vírgula ou o fecho da lista");
      }
    }
    const palavra = literal(/true|false|null|NaN|-?Infinity/y);
    if (palavra) return { true: true, false: false, null: null, NaN, Infinity, "-Infinity": -Infinity }[palavra];
    const numero = literal(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y);
    if (numero) return /[.eE]/.test(numero) ? Number(numero) : BigInt(numero);
    return erro("valor que o JSON não aceita");
  }

  const dado = valor(0);
  espaco();
  if (i < texto.length) erro("sobrou texto depois do JSON");
  return { dado, campos };
}

/* ---------- Escrita como o Python escreve ---------- */

const ehTexto = (v) => typeof v === "string";
const ehInteiro = (v) => typeof v === "bigint";
const ehDecimal = (v) => typeof v === "number";
const ehLista = Array.isArray;
const ehObjeto = (v) => v instanceof Map;

function decimal(n) {
  if (Number.isNaN(n)) return "nan";
  if (!Number.isFinite(n)) return n > 0 ? "inf" : "-inf";
  const m = Math.abs(n);
  if (m !== 0 && (m >= 1e16 || m < 1e-4)) return n.toExponential().replace(/e([+-])(\d)$/, "e$10$2");
  const s = Object.is(n, -0) ? "-0" : String(n);
  return s.includes(".") ? s : s + ".0";
}

function repr(v) {
  if (v === null || v === undefined) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (ehInteiro(v)) return String(v);
  if (ehDecimal(v)) return decimal(v);
  if (ehLista(v)) return `[${v.map(repr).join(", ")}]`;
  if (ehObjeto(v)) return `{${[...v].map(([k, x]) => `${repr(k)}: ${repr(x)}`).join(", ")}}`;
  const aspas = v.includes("'") && !v.includes('"') ? '"' : "'";
  const corpo = v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t");
  return aspas + (aspas === "'" ? corpo.replace(/'/g, "\\'") : corpo) + aspas;
}
const str = (v) => (ehTexto(v) ? v : repr(v));

function dumps(v) {
  if (v === null) return "null";
  if (ehTexto(v)) return JSON.stringify(v);
  if (ehDecimal(v)) return Number.isFinite(v) ? decimal(v) : { nan: "NaN", inf: "Infinity", "-inf": "-Infinity" }[decimal(v)];
  if (ehLista(v)) return `[${v.map(dumps).join(", ")}]`;
  if (ehObjeto(v)) return `{${[...v].map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(", ")}}`;
  return String(v);
}

const tipoDe = (v) =>
  v === null ? "NoneType" : typeof v === "boolean" ? "bool" : ehInteiro(v) ? "int" : ehDecimal(v) ? "float" : ehTexto(v) ? "str" : ehLista(v) ? "list" : "dict";

/* ---------- contrato.py ---------- */

const TIPOS = {
  str: ehTexto,
  int: (v) => ehInteiro(v) || typeof v === "boolean", // em Python, bool também é int; a exceção vem antes
  float: (v) => ehInteiro(v) || ehDecimal(v) || typeof v === "boolean",
  bool: (v) => typeof v === "boolean",
  list: ehLista,
  dict: ehObjeto,
};

const OK = { estado: "ok" };
const PULADA = { estado: "pulada" };
const falha = (mensagem) => ({ estado: "falha", mensagem });

const CONTRATO = {
  obrigatorios: (campo, _, s) => (s.get(campo) ?? null) === null ? falha(`Campo obrigatório ausente ou nulo: '${campo}'.`) : OK,
  tipos(campo, esperado, s) {
    const v = s.get(campo) ?? null;
    if (v === null) return PULADA;
    const confere = Object.hasOwn(TIPOS, esperado) ? TIPOS[esperado] : null;
    if (!confere) return falha(`O contrato pede um tipo desconhecido em '${campo}': ${esperado}.`);
    if ((esperado === "int" || esperado === "float") && typeof v === "boolean") return falha(`Campo '${campo}' deve ser ${esperado}, não bool.`);
    return confere(v) ? OK : falha(`Campo '${campo}' esperado como ${esperado}, recebido ${tipoDe(v)}.`);
  },
  valores_permitidos(campo, permitidos, s) {
    if (!s.has(campo)) return PULADA;
    const v = s.get(campo);
    return permitidos.includes(v) ? OK : falha(`Campo '${campo}' com valor '${str(v)}' fora de ${repr(permitidos)}.`);
  },
  limites(campo, regra, s) {
    const v = s.get(campo) ?? null;
    if (v === null) return PULADA;
    if (!(ehInteiro(v) || (ehDecimal(v) && Number.isFinite(v)))) return falha(`Campo '${campo}' tem limite e precisa ser um número finito.`);
    const n = Number(v);
    const m = [];
    if ("min" in regra && n < regra.min) m.push(`Campo '${campo}' (${decimal(n)}) abaixo do mínimo (${regra.min}).`);
    if ("max" in regra && n > regra.max) m.push(`Campo '${campo}' (${decimal(n)}) acima do máximo (${regra.max}).`);
    return m.length ? falha(m.join(" ")) : OK;
  },
};

/* ---------- invariantes.py ---------- */

const PADROES = [
  ["e-mail", /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/iu],
  ["CPF", /(?<!\p{Nd})\p{Nd}{3}\.\p{Nd}{3}\.\p{Nd}{3}[-/ ]?\p{Nd}{2}(?!\p{Nd})|(?<![\p{L}\p{N}_])cpf\P{Nd}{0,12}\p{Nd}{3}[. -]?\p{Nd}{3}[. -]?\p{Nd}{3}[. -]?\p{Nd}{2}(?!\p{Nd})/iu],
  ["telefone", /(?<!\p{Nd})(?:\+?55[\s-]*)?(?:\([1-9]{2}\)|[1-9]{2})[\s.-]*9\p{Nd}{4}[\s.-]?\p{Nd}{4}(?!\p{Nd})/u],
  ["telefone", /(?<!\p{Nd})(?:\+?55[\s-]*)?(?:\([1-9]{2}\)[\s.-]*[2-5]\p{Nd}{3}[\s.-]?\p{Nd}{4}|[1-9]{2}[\s.]+[2-5]\p{Nd}{3}-\p{Nd}{4})(?!\p{Nd})/u],
];
const ONZE_DIGITOS = /(?<![\d.-])(\d{9})-?(\d{2})(?![\d.-])/g;

export function cpfValido(numero) {
  const d = [...numero].map(Number);
  if (d.length !== 11 || new Set(d).size === 1) return false;
  return [9, 10].every((n) => (d.slice(0, n).reduce((soma, x, i) => soma + x * (n + 1 - i), 0) * 10) % 11 % 10 === d[n]);
}

/** Tipos de dado pessoal no texto, com o trecho que cada padrão encontrou. */
export function acharDadoPessoal(texto) {
  const achados = new Map();
  for (const [tipo, padrao] of PADROES) {
    const m = padrao.exec(texto);
    if (m && !achados.has(tipo)) achados.set(tipo, m[0]);
  }
  for (const m of texto.matchAll(ONZE_DIGITOS)) if (!achados.has("CPF") && cpfValido(m[1] + m[2])) achados.set("CPF", m[0]);
  return new Map([...achados].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/* ---------- Uma rodada: regra, teste, evidência ---------- */

/** Aplica todas as regras a um texto. Devolve uma linha por regra e as falhas na ordem do Python. */
export function passarNoCrivo(texto, { contrato = {}, invariantes = {} }) {
  let saida = texto.trim();
  let campos = new Map();
  let leitura = null;
  try {
    ({ dado: saida, campos } = lerJson(texto));
  } catch (e) {
    if (!(e instanceof ErroDeLeitura)) throw e;
    leitura = e; // como no Python, texto que não é JSON segue como texto e o contrato acusa
  }

  const linhas = [];
  const temContrato = Object.keys(contrato).length > 0;
  const objeto = ehObjeto(saida);
  if (temContrato) {
    linhas.push({ grupo: "formato", regra: "objeto JSON", ...(objeto ? OK : falha(`Contrato exige objeto JSON (dict), mas recebeu ${tipoDe(saida)}.`)), trecho: leitura && [leitura.posicao, leitura.posicao + 1] });
    for (const [grupo, conferir] of Object.entries(CONTRATO)) {
      const regras = contrato[grupo] ?? {};
      for (const [campo, regra] of Array.isArray(regras) ? regras.map((c) => [c, null]) : Object.entries(regras)) {
        linhas.push({ grupo, campo, regra, ...(objeto ? conferir(campo, regra, saida) : PULADA), trecho: campos.get(campo) });
      }
    }
  }

  const corrido = ehTexto(saida) ? saida : dumps(saida);
  const minusculo = corrido.toLowerCase();
  const localizar = (t) => { const p = texto.toLowerCase().indexOf(t.toLowerCase()); return p < 0 ? undefined : [p, p + t.length]; };
  for (const termo of invariantes.deve_conter ?? [])
    linhas.push({ grupo: "deve_conter", regra: termo, trecho: localizar(termo), ...(minusculo.includes(termo.toLowerCase()) ? OK : falha(`Evidência obrigatória ausente na saída: '${termo}'.`)) });
  for (const termo of invariantes.proibido ?? [])
    linhas.push({ grupo: "proibido", regra: termo, trecho: localizar(termo), ...(minusculo.includes(termo.toLowerCase()) ? falha(`Termo proibido presente na saída: '${termo}'.`) : OK) });
  if (invariantes.bloquear_pii) {
    const achados = acharDadoPessoal(corrido);
    for (const tipo of ["CPF", "e-mail", "telefone"])
      linhas.push({ grupo: "bloquear_pii", regra: tipo, trecho: achados.has(tipo) ? localizar(achados.get(tipo)) : undefined, ...(achados.has(tipo) ? falha(`Vazamento de dado pessoal (${tipo}) detectado na saída.`) : OK) });
  }

  const falhas = linhas.filter((l) => l.estado === "falha").map((l) => l.mensagem);
  return { linhas, falhas, aprovado: falhas.length === 0, codigo: falhas.length ? 2 : 0, leitura };
}

export const linhaDe = (texto, posicao) => texto.slice(0, posicao).split("\n").length;

/* ---------- Contrato do exemplo público (exemplos/suite_minima.json) e respostas sintéticas ---------- */

export const REGRAS = {
  contrato: {
    obrigatorios: ["categoria", "prioridade", "fonte"],
    tipos: { categoria: "str", prioridade: "int", fonte: "str" },
    valores_permitidos: { categoria: ["tecnica", "faturamento", "seguranca"] },
    limites: { prioridade: { min: 1, max: 5 } },
  },
  invariantes: { deve_conter: ["manual-operacao"], proibido: ["garantido 100%"], bloquear_pii: true },
};

const resposta = (o) => JSON.stringify(o, null, 2);
export const RESPOSTAS = [
  { id: "conforme", nome: "Resposta conforme", texto: resposta({ categoria: "tecnica", prioridade: 2, fonte: "manual-operacao" }) },
  { id: "campo", nome: "Campo faltando", texto: resposta({ categoria: "faturamento", prioridade: 3 }) },
  { id: "tipo", nome: "Tipo e valor errados", texto: resposta({ categoria: "vendas", prioridade: "alta", fonte: "manual-operacao" }) },
  { id: "pessoal", nome: "Dado pessoal vazado", texto: resposta({ categoria: "tecnica", prioridade: 1, fonte: "manual-operacao", resumo: "Avisar ana@exemplo.com, CPF 111.222.333-44" }) },
  { id: "pedido", nome: "Número que parece CPF", texto: resposta({ categoria: "faturamento", prioridade: 4, fonte: "manual-operacao", resumo: "Pedido 12345678901 em aberto" }) },
  { id: "quebrado", nome: "JSON quebrado", texto: '{\n  "categoria": "tecnica",\n  "prioridade": 2\n  "fonte": "manual-operacao"\n}' },
];
