// Espelho facial: exclusivamente local, sem vídeo, áudio, identificação ou inferência de emoção enviados.
import { paraRig, suavizar, REPOUSO, criarEspelhoExpressao } from "./rosto.js";
const PACOTE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35";
const MODELO = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const SHA_MODELO = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff";
export function angulos(m) {
  if (!m || m.length < 16) return {};
  return { x: Math.atan2(m[6], m[10]), y: Math.asin(Math.max(-1, Math.min(1, -m[2]))), z: Math.atan2(m[1], m[0]) };
}
async function carregarDetector(signal) {
  const resposta = await fetch(MODELO, { signal, credentials: "omit", redirect: "error" });
  if (!resposta.ok) throw new Error("modelo indisponível");
  const bytes = new Uint8Array(await resposta.arrayBuffer());
  if (bytes.length !== 3758596) throw new Error("modelo incompleto");
  const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), x => x.toString(16).padStart(2, "0")).join("");
  if (sha !== SHA_MODELO) throw new Error("integridade do modelo");
  signal?.throwIfAborted();
  const { FaceLandmarker, FilesetResolver } = await import("./vendor-mediapipe/vision_bundle.js");
  signal?.throwIfAborted();
  const arquivos = await FilesetResolver.forVisionTasks(`${PACOTE}/wasm`);
  signal?.throwIfAborted();
  return FaceLandmarker.createFromOptions(arquivos, { baseOptions: { modelAssetBuffer: bytes }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
}
export async function ligarCamera({ enviar, aoMudar = () => {}, aoExpressao = () => {}, aoErro = () => {}, signal,
  midia = navigator.mediaDevices, detector = carregarDetector, video = document.createElement("video"),
  quadro = requestAnimationFrame, cancelarQuadro = cancelAnimationFrame }) {
  let fluxo, leitor, id, ligado = true;
  const desligar = () => {
    if (!ligado) return;
    ligado = false; signal?.removeEventListener("abort", desligar);
    if (id !== undefined) cancelarQuadro(id);
    fluxo?.getTracks().forEach(t => t.stop());
    leitor?.close(); video.pause?.(); video.srcObject = null;
  };
  signal?.throwIfAborted();
  signal?.addEventListener("abort", desligar, { once: true });
  try {
    const novo = await midia.getUserMedia({ video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
    if (!ligado) { novo.getTracks().forEach(t => t.stop()); throw signal.reason; }
    fluxo = novo;
    const achado = await detector(signal);
    if (!ligado) { achado.close(); throw signal.reason; }
    leitor = achado;
    video.muted = true; video.playsInline = true; video.srcObject = fluxo;
    await video.play(); signal?.throwIfAborted();
  } catch (e) { desligar(); throw e; }
  let atual = { ...REPOUSO }, antes = performance.now(), visto = -1;
  const espelharExpressao=criarEspelhoExpressao();
  const laco = () => {
    if (!ligado) return;
    try {
      const agora = performance.now();
      if (agora - antes >= 66 && video.readyState >= 2 && video.currentTime !== visto) {
        visto = video.currentTime;
        const r = leitor.detectForVideo(video, agora);
        const rosto = r.faceBlendshapes?.[0]?.categories;
        atual = suavizar(atual, paraRig(rosto, angulos(r.facialTransformationMatrixes?.[0]?.data)), (agora - antes) / 1000);
        antes = agora; enviar({ fonte: "webcam", ...atual }); aoMudar(Boolean(rosto)); aoExpressao(espelharExpressao(rosto,agora));
      }
      id = quadro(laco);
    } catch { desligar(); aoErro(); }
  };
  id = quadro(laco);
  return { desligar };
}
