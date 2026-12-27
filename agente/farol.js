// Estados observáveis do aplicativo, não inferência sobre emoção ou identidade.
export function estadoDoFarol({contexto="conversa",voz="repouso",mic="repouso"}={}){
  if(mic==="gravando"||voz==="falando")return "audio";
  if(mic==="transcrevendo"||mic==="convertendo"||voz==="sintetizando")return "pensando";
  if(voz==="baixando-modelo")return "lendo";
  return ["conversa","pensando","audio","certo","erro","lendo"].includes(contexto)?contexto:"conversa";
}
