// Ícones utilitários, desenho próprio em traço; rótulo acessível é obrigatório.
const caminhos={
  mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  voz:'<path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
  camera:'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-4v12l-6-4"/>',
  fechar:'<path d="m6 6 12 12M18 6 6 18"/>',
  parar:'<rect x="6" y="6" width="12" height="12" rx="1"/>',
  enviar:'<path d="m3 11 18-8-8 18-2-8zM11 13l10-10"/>',
  pecas:'<path d="M4 4h7v7H4zM13 13h7v7h-7zM15 4h5v5M9 20H4v-5"/>',
  chat:'<path d="M20 11a8 8 0 0 1-8 8H4l2-5a8 8 0 1 1 14-3Z"/>',
};
export function rotular(botao,rotulo,icone){
  botao.setAttribute("aria-label",rotulo);botao.title=rotulo;
  if(icone){botao.classList.add("cao-icone");botao.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+caminhos[icone]+'</svg>';}
}
