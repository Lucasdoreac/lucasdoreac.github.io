/* Camada progressiva de interação e movimento (Bancada de Prova).
   Sem JS ou com movimento reduzido, todo o conteúdo permanece visível. */
(function () {
  "use strict";

  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- O crivo da abertura: cada projeto atravessa três conferências e recebe um selo ---
  const projetos = {
    cyber: {
      portoes: [["Segredos no código", "0 achados"], ["Manifestos MCP", "0 achados"], ["Links privados", "0 achados"]],
      selo: "Aprovado", tipo: "ok", estudo: "trabalho/escudo-mcp/",
      nota: "O auditor examina o próprio código antes de examinar o dos outros."
    },
    ai: {
      portoes: [["Contrato da resposta", "Conforme"], ["Dados pessoais", "Nenhum vazou"], ["Casos de exemplo", "2 de 2"]],
      selo: "Aprovado", tipo: "ok", estudo: "trabalho/crivo-ia/",
      nota: "A resposta da IA só segue quando cumpre o contrato e não expõe ninguém."
    },
    tech: {
      portoes: [["Coletar diagnóstico", "Simulada"], ["Validar política", "Simulada"], ["Publicar alteração", "Sem volta"]],
      selo: "Barrado", tipo: "nao", estudo: "trabalho/trilha-controle/",
      nota: "A ação sem volta para aqui e espera uma pessoa aprovar."
    }
  };
  const chaves = Object.keys(projetos);
  const abas = [...document.querySelectorAll(".pilar-aba")];
  const portoes = [...document.querySelectorAll(".crivo-portoes li")];
  const selo = document.querySelector(".crivo-selo");
  const nota = document.getElementById("crivo-nota");
  const estudo = document.getElementById("bancada-estudo");
  const btnPausa = document.getElementById("pausa-bancada");
  let atual = 0;
  let pausado = reduzido;
  let timer = null;

  function passar(chave, animar) {
    const p = projetos[chave];
    portoes.forEach((li, i) => {
      li.children[0].textContent = p.portoes[i][0];
      li.children[1].textContent = p.portoes[i][1];
      li.dataset.barra = String(p.tipo === "nao" && i === portoes.length - 1);
    });
    selo.textContent = p.selo;
    selo.dataset.selo = p.tipo;
    nota.textContent = p.nota;
    estudo.href = p.estudo;
    abas.forEach((a) => a.setAttribute("aria-pressed", String(a.dataset.pilar === chave)));
    if (!animar || reduzido) return;
    portoes.forEach((li, i) => li.animate(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
      { duration: 320, delay: i * 260, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
    selo.animate(
      [{ opacity: 0, transform: "rotate(-9deg) scale(1.7)" }, { opacity: 1, transform: "rotate(-4deg) scale(1)" }],
      { duration: 240, delay: 860, easing: "cubic-bezier(.3,0,.2,1)", fill: "backwards" });
  }

  function agendar() {
    window.clearInterval(timer);
    if (pausado) return;
    timer = window.setInterval(() => {
      atual = (atual + 1) % chaves.length;
      passar(chaves[atual], true);
    }, 5500);
  }

  function pausar(valor) {
    pausado = valor;
    btnPausa.textContent = pausado ? "Retomar" : "Pausar";
    agendar();
  }

  if (selo && abas.length) {
    abas.forEach((a) => a.addEventListener("click", () => {
      atual = chaves.indexOf(a.dataset.pilar);
      passar(a.dataset.pilar, true);
      pausar(true);
    }));
    btnPausa.addEventListener("click", () => pausar(!pausado));
    passar(chaves[0], true);
    pausar(reduzido);
  }

  // --- Rolagem suave e marcação de entrada discreta (sem deixar nada invisível) ---
  if (!reduzido && window.gsap) {
    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.utils.toArray(".cartao, .metrica").forEach((el) => {
        window.gsap.from(el, {
          y: 10,
          duration: 0.4,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 92%", once: true }
        });
      });
    }
    if (window.Lenis) {
      const lenis = new window.Lenis({ duration: 0.9, smoothWheel: true });
      if (window.ScrollTrigger) {
        lenis.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
        window.gsap.ticker.lagSmoothing(0);
      }
    }
  }
})();
