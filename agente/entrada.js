// Entrada do guia: o busto do CAO como botão nas páginas que incluem este script. Antes do clique só a arte do
// busto é baixada; painel, voz e IA ficam para depois.
// O chat de suporte da home continua existindo: abre de dentro do guia e volta a ter botão próprio se o guia falhar.
const aberto = sessionStorage.getItem("cao-aberto") === "1";
const estilo = document.createElement("style");
estilo.textContent = `html.com-guia #cao-suporte .cao-suporte-lancador { display: none; }
#cao-chamar { position: fixed; right: 12px; bottom: 12px; z-index: 60; margin: 0; }
button#cao-chamar { position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: max(12px, env(safe-area-inset-bottom)); z-index: 60; width: clamp(120px, 18vw, 196px); height: auto; aspect-ratio: 512 / 432; margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; overflow: visible; cursor: pointer; }
button#cao-chamar canvas { width: 100%; height: 100%; display: block; object-fit: contain; filter: drop-shadow(0 4px 10px rgb(0 0 0 / 0.55)); transform-origin: 50% 80%; transition: transform 240ms ease-out; pointer-events: none; }
button#cao-chamar:focus-visible { outline: 3px solid #ffa51f; outline-offset: 2px; }
p#cao-chamar { padding: 12px 20px; font-weight: 600; background: #b3261e; color: #fff; border: 1px solid #f1ece4; }
@media (max-width: 600px) { button#cao-chamar { width: clamp(108px, 28vw, 148px); } }
@media (prefers-reduced-motion: no-preference) { button#cao-chamar canvas { animation: cao-respira 4.8s ease-in-out infinite; } }
@media (prefers-reduced-motion: reduce) { button#cao-chamar canvas { transition: none; } }
@keyframes cao-respira { 50% { translate: 0 -2px; } }`;
document.head.append(estilo);
document.documentElement.classList.add("com-guia");

const abrir = () => import("./painel.js").then((m) => m.abrirPainel()).catch(() => {
  // O guia não carregou: devolve o chat antigo e avisa, sem fingir que funcionou.
  document.documentElement.classList.remove("com-guia", "com-cao");
  sessionStorage.removeItem("cao-aberto");
  document.getElementById("cao-agente")?.remove();
  const aviso = Object.assign(document.createElement("p"), { id: "cao-chamar", textContent: "O guia do CAO não abriu neste navegador." });
  aviso.setAttribute("role", "alert");
  aviso.style.cssText = "left:16px;right:auto;margin:0;cursor:default";
  document.body.append(aviso);
});

if (aberto) abrir();
else {
  // O lançador é só o busto. O botão existe de imediato (teclado e leitor de tela); a arte chega no tempo ocioso.
  const botao = Object.assign(document.createElement("button"), { type: "button", id: "cao-chamar", title: "Abrir o guia do CAO" });
  botao.setAttribute("aria-label", "Abrir o guia do CAO");
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  botao.append(canvas);
  let busto = null, donoFarol = null, farolToken = 0;
  botao.onclick = () => { farolToken++; donoFarol?.desmontar(); donoFarol = null; busto?.descartar(); botao.remove(); abrir(); };
  document.body.append(botao);
  const mostrar = () => botao.isConnected && import("./busto/busto.js").then(async (m) => {
    busto = m.criarBusto(canvas);
    await busto.pronto;
    if (!botao.isConnected || window.location.pathname !== "/") return;
    const token = farolToken;
    try {
      const farol = await import("./farol-decorativo.js");
      if (token !== farolToken || !botao.isConnected || window.location.pathname !== "/") return;
      const dono = farol.criarLifecycleFarolLancador();
      donoFarol = dono;
      const montado = await dono.montarDepoisDe({ pronto: Promise.resolve(), canvas, raiz: botao });
      if (!montado || token !== farolToken || !botao.isConnected) { dono.desmontar(); if (donoFarol === dono) donoFarol = null; }
    } catch {
      try { donoFarol?.desmontar(); } catch {}
      donoFarol = null;
    }
  })
    // Sem a arte, o botão precisa continuar visível.
    .catch(() => { if (botao.isConnected) { botao.textContent = "CAO"; botao.style.cssText = "background:#b3261e;color:#fff;font-weight:600"; } });
  (window.requestIdleCallback ?? ((f) => setTimeout(f, 200)))(mostrar, { timeout: 2500 });
}
