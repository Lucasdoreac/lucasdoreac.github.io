// Filtro do acervo por tema: um botão pressionado por vez, contagem anunciada a leitores de tela.
const botoes = [...document.querySelectorAll(".filtro[data-filtro]")];
const temas = [...document.querySelectorAll(".tema")];
const contagem = document.querySelector(".contagem");

function mostrar(alvo) {
  let visiveis = 0;
  for (const tema of temas) {
    const ver = alvo === "todos" || tema.dataset.tema === alvo;
    tema.hidden = !ver;
    if (ver) visiveis += tema.querySelectorAll(".item").length;
  }
  for (const b of botoes) b.setAttribute("aria-pressed", String(b.dataset.filtro === alvo));
  contagem.textContent = visiveis === 1 ? "1 projeto" : visiveis + " projetos";
}

for (const b of botoes) b.addEventListener("click", () => mostrar(b.dataset.filtro));
mostrar("todos");
