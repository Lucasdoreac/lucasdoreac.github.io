// Menu de todas as páginas: fecha ao seguir um link da própria página.
const painel = document.getElementById("menu-site");
painel?.addEventListener("click", (e) => {
  if (e.target.closest("a")) painel.hidePopover?.();
});

// Busca do site: o módulo e o índice só são baixados quando a pessoa usa a busca.
const aqui = document.currentScript.src;
let preparo;
const preparar = () => (preparo ??= Promise.all([
  import(new URL("busca.js", aqui)),
  fetch(new URL("dados/mapa-paginas.json", aqui)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
]).then(([modulo, dados]) => ({ indice: modulo.montarIndice(dados), procurar: modulo.procurar }))
  .catch((e) => { preparo = undefined; throw e; }));

// Barra do cabeçalho. Sem script, o formulário abre o /mapa/, que lista tudo.
const barra = document.querySelector(".busca-site");
if (barra) {
  const campo = barra.querySelector("input");
  const mapa = barra.action;
  const lista = document.createElement("div");
  lista.className = "busca-lista";
  lista.id = "busca-site-lista";
  lista.role = "listbox";
  lista.ariaLabel = "Páginas encontradas";
  lista.hidden = true;
  const aviso = document.createElement("p");
  aviso.className = "so-leitor";
  aviso.role = "status";
  barra.append(lista, aviso);
  for (const [nome, valor] of [["role", "combobox"], ["aria-expanded", "false"], ["aria-controls", lista.id], ["aria-autocomplete", "list"], ["aria-haspopup", "listbox"]]) campo.setAttribute(nome, valor);
  let ativa = -1;
  let pedido = 0;

  const opcoes = () => [...lista.children];
  function apontar(i) {
    const o = opcoes();
    ativa = o.length ? (i + o.length) % o.length : -1;
    o.forEach((a, k) => a.setAttribute("aria-selected", String(k === ativa)));
    if (ativa < 0) return campo.removeAttribute("aria-activedescendant");
    campo.setAttribute("aria-activedescendant", o[ativa].id);
    o[ativa].scrollIntoView({ block: "nearest" });
  }
  function fechar() {
    lista.hidden = true;
    campo.setAttribute("aria-expanded", "false");
    campo.removeAttribute("aria-activedescendant");
    ativa = -1;
  }
  function opcao(url, titulo, apoio, classe = "") {
    const a = document.createElement("a");
    a.role = "option";
    a.tabIndex = -1;
    a.id = `busca-site-${lista.children.length}`;
    a.href = url;
    a.className = classe;
    a.setAttribute("aria-selected", "false");
    const forte = document.createElement("strong");
    forte.textContent = titulo;
    a.append(forte);
    if (apoio) { const s = document.createElement("span"); s.textContent = apoio; a.append(" ", s); }
    lista.append(a);
  }
  async function buscar() {
    const texto = campo.value.trim();
    const meu = ++pedido;
    if (!texto) { aviso.textContent = ""; return fechar(); }
    const noMapa = `${mapa}?q=${encodeURIComponent(texto)}`;
    let achados = null;
    try {
      const { indice, procurar } = await preparar();
      achados = procurar(indice, texto);
    } catch { /* sem índice, sobra o caminho do mapa */ }
    if (meu !== pedido) return;
    lista.replaceChildren();
    for (const { item, parte } of (achados ?? []).slice(0, 7)) opcao((parte ?? item).url, (parte ?? { nome: item.titulo }).nome, parte ? item.titulo : item.grupo);
    if (!achados) opcao(noMapa, "Procurar no mapa do site");
    else if (!achados.length) opcao(mapa, `Nada com “${texto.length > 40 ? texto.slice(0, 40) + "…" : texto}”`, "Ver todas as páginas", "busca-fim");
    else if (achados.length > 7) opcao(noMapa, `Ver os ${achados.length} resultados`, "no mapa do site", "busca-fim");
    aviso.textContent = !achados ? "" : achados.length === 0 ? "Nenhuma página encontrada" : achados.length === 1 ? "1 página encontrada" : `${achados.length} páginas encontradas`;
    lista.hidden = false;
    campo.setAttribute("aria-expanded", "true");
    ativa = -1;
    campo.removeAttribute("aria-activedescendant");
  }

  campo.addEventListener("focus", () => { preparar().catch(() => {}); if (campo.value.trim() && lista.hidden) buscar(); });
  campo.addEventListener("input", buscar);
  campo.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (lista.hidden) return void buscar();
      e.preventDefault();
      const n = lista.children.length;
      apontar(e.key === "ArrowDown" ? ativa + 1 : ativa < 0 ? n - 1 : ativa - 1);
    } else if (e.key === "Escape" && !lista.hidden) {
      e.preventDefault();
      fechar();
    } else if (e.key === "Enter" && ativa >= 0 && !lista.hidden) {
      e.preventDefault();
      opcoes()[ativa].click();
    }
  });
  lista.addEventListener("mousedown", (e) => e.preventDefault());
  barra.addEventListener("focusout", (e) => { if (!barra.contains(e.relatedTarget)) fechar(); });
  barra.addEventListener("submit", (e) => { if (!campo.value.trim()) { e.preventDefault(); campo.focus(); } });
}

// Busca do /mapa/: esconde o que não combina, pela mesma regra da barra. Sem script, a lista inteira fica visível.
const busca = document.querySelector(".busca");
if (busca) {
  const campo = busca.querySelector("input");
  const aviso = busca.querySelector("output");
  const ramos = [...document.querySelectorAll(".ramo")];
  const filtrar = async () => {
    const texto = campo.value.trim();
    let achadas = null;
    if (texto) {
      const { indice, procurar } = await preparar();
      if (texto !== campo.value.trim()) return;
      achadas = new Set(procurar(indice, texto).map((r) => r.item.url));
    }
    for (const ramo of ramos) {
      let vistas = 0;
      for (const folha of ramo.querySelectorAll(".folha")) {
        const url = folha.querySelector("h3 a")?.href;
        folha.hidden = Boolean(achadas) && !achadas.has(url && url.replace(location.origin, "https://lucasdoreac.github.io"));
        if (!folha.hidden) vistas++;
      }
      ramo.hidden = vistas === 0;
    }
    const total = achadas?.size;
    aviso.textContent = !achadas ? "" : total === 0 ? "Nada com essas palavras. Tente uma só." : total === 1 ? "1 resultado" : total + " resultados";
  };
  busca.hidden = false;
  campo.value = new URLSearchParams(location.search).get("q") ?? "";
  campo.addEventListener("input", () => filtrar().catch(() => { aviso.textContent = "A busca não carregou. A lista inteira está abaixo."; }));
  busca.addEventListener("submit", (e) => e.preventDefault());
  if (campo.value) campo.dispatchEvent(new Event("input"));
}
