(function () {

      var main = document.getElementById("conteudo");
      function rota() {
        var k = location.hash.replace(new RegExp("^#/?"), "").replace(new RegExp("/$"), "");
        return k === "" ? "index" : k;
      }
      function mostrar() {
        var k = rota();
        var p = (Object.hasOwn(academyPaginas, k) && academyPaginas[k]) || {t: "Página não encontrada", h: '<p>Esta página não existe. <a href="#/">Voltar ao início</a></p>'};
        main.innerHTML = p.h;
        document.title = k === "index" ? "LUDOC Academy" : p.t + " · LUDOC Academy";
        document.querySelectorAll("nav a[data-rota]").forEach(function (a) {
          a.classList.toggle("ativo", k === a.dataset.rota || k.indexOf(a.dataset.rota + "/") === 0);
        });
        window.scrollTo(0, 0);
      }
      window.addEventListener("hashchange", mostrar);
      mostrar();
    })();
