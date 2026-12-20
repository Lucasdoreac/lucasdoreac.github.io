(() => {
  document.querySelectorAll('.tabela-deslizante').forEach((quadro) => {
    quadro.addEventListener('keydown', (evento) => {
      const passo = Math.max(80, Math.round(quadro.clientWidth * 0.8));
      if (evento.key === 'ArrowRight') {
        evento.preventDefault();
        quadro.scrollLeft += passo;
      } else if (evento.key === 'ArrowLeft') {
        evento.preventDefault();
        quadro.scrollLeft -= passo;
      } else if (evento.key === 'Home') {
        evento.preventDefault();
        quadro.scrollLeft = 0;
      } else if (evento.key === 'End') {
        evento.preventDefault();
        quadro.scrollLeft = quadro.scrollWidth;
      }
    });
  });
})();
