// Menu de todas as páginas: fecha ao seguir um link da própria página.
const painel = document.getElementById("menu-site");
painel?.addEventListener("click", (e) => {
  if (e.target.closest("a")) painel.hidePopover?.();
});

// Busca do /mapa/: esconde as linhas que não têm todas as palavras digitadas. Sem script, a lista inteira fica visível.
const busca = document.querySelector(".busca");
if (busca) {
  const limpo = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const campo = busca.querySelector("input");
  const aviso = busca.querySelector("output");
  const ramos = [...document.querySelectorAll(".ramo")].map((ramo) => ({
    ramo,
    folhas: [...ramo.querySelectorAll(".folha")].map((folha) => ({
      folha,
      texto: limpo(ramo.querySelector("h2").textContent + " " + folha.textContent),
    })),
  }));
  const filtrar = () => {
    const palavras = limpo(campo.value).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const { ramo, folhas } of ramos) {
      let vistas = 0;
      for (const { folha, texto } of folhas) {
        folha.hidden = !palavras.every((p) => texto.includes(p));
        if (!folha.hidden) vistas++;
      }
      ramo.hidden = vistas === 0;
      total += vistas;
    }
    aviso.textContent = !palavras.length ? "" : total === 0 ? "Nada com essas palavras. Tente uma só." : total === 1 ? "1 resultado" : total + " resultados";
  };
  busca.hidden = false;
  campo.addEventListener("input", filtrar);
  busca.addEventListener("submit", (e) => e.preventDefault());
}
