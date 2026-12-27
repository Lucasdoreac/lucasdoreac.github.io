// Porta do protótipo: só aparece com ?agente na URL (ou se já foi aberto nesta aba). Visitante comum não vê nada.
const pedido = new URLSearchParams(location.search).has("agente");
const aberto = sessionStorage.getItem("cao-aberto") === "1";
if (pedido || aberto) {
  const abrir = () => import("./painel.js").then((m) => m.abrirPainel());
  if (aberto) abrir();
  else {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: "Falar com o CAO", id: "cao-chamar" });
    b.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:50;padding:14px 22px;font:inherit;background:#b3261e;color:#fff;border:0;cursor:pointer";
    b.onclick = () => { b.remove(); abrir(); };
    document.body.append(b);
  }
}
