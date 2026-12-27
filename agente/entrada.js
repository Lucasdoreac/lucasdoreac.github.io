// Entrada do guia 3D: um botão nas páginas que incluem este script. Nada é baixado nem ligado antes do clique.
// O chat de suporte da home continua existindo: abre de dentro do guia e volta a ter botão próprio se o guia falhar.
const aberto = sessionStorage.getItem("cao-aberto") === "1";
const estilo = document.createElement("style");
estilo.textContent = `html.com-guia #cao-suporte .cao-suporte-lancador { display: none; }
#cao-chamar { position: fixed; right: 16px; bottom: 16px; z-index: 50; min-height: 48px; padding: 12px 20px; font: inherit; font-weight: 600; background: #b3261e; color: #fff; border: 1px solid #f1ece4; cursor: pointer; }
#cao-chamar:focus-visible { outline: 3px solid #ffa51f; outline-offset: 2px; }`;
document.head.append(estilo);
document.documentElement.classList.add("com-guia");

const abrir = () => import("./painel.js").then((m) => m.abrirPainel()).catch(() => {
  // O guia não carregou: devolve o chat antigo e avisa, sem fingir que funcionou.
  document.documentElement.classList.remove("com-guia", "com-cao");
  sessionStorage.removeItem("cao-aberto");
  document.getElementById("cao-agente")?.remove();
  const aviso = Object.assign(document.createElement("p"), { id: "cao-chamar", textContent: "O guia 3D não abriu neste navegador." });
  aviso.setAttribute("role", "alert");
  aviso.style.cssText = "left:16px;right:auto;margin:0;cursor:default";
  document.body.append(aviso);
});

if (aberto) abrir();
else {
  const botao = Object.assign(document.createElement("button"), { type: "button", id: "cao-chamar", textContent: "Guia 3D do CAO" });
  botao.onclick = () => { botao.remove(); abrir(); };
  document.body.append(botao);
}
