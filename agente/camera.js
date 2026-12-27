// Espelho facial opcional. Só liga depois de um clique; o vídeo fica no navegador e nada é enviado nem guardado.
// Biblioteca e modelo são baixados de jsdelivr e storage.googleapis.com na primeira ativação.
import { paraRig, suavizar, REPOUSO } from "./rosto.js";

const PACOTE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0";
const MODELO = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// Ângulos da cabeça a partir da matriz 4x4 (ordem por coluna) do FaceLandmarker.
export function angulos(m) {
  if (!m || m.length < 16) return {};
  return { x: Math.atan2(m[6], m[10]), y: Math.asin(Math.max(-1, Math.min(1, -m[2]))), z: Math.atan2(m[1], m[0]) };
}

async function carregarDetector() {
  const { FaceLandmarker, FilesetResolver } = await import(`${PACOTE}/vision_bundle.mjs`);
  const arquivos = await FilesetResolver.forVisionTasks(`${PACOTE}/wasm`);
  return FaceLandmarker.createFromOptions(arquivos, { baseOptions: { modelAssetPath: MODELO }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
}

export async function ligarCamera({ enviar, aoMudar = () => {}, midia = navigator.mediaDevices, detector = carregarDetector, video = document.createElement("video"), quadro = requestAnimationFrame }) {
  const fluxo = await midia.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
  let ligado = true, leitor;
  const desligar = () => {
    if (!ligado) return;
    ligado = false;
    fluxo.getTracks().forEach((t) => t.stop());
    leitor?.close(); // libera GPU e memória do detector
    video.pause?.();
    video.srcObject = null;
  };
  try {
    leitor = await detector();
    video.muted = true; video.playsInline = true; video.srcObject = fluxo;
    await video.play();
  } catch (e) { desligar(); throw e; }
  let atual = { ...REPOUSO }, antes = performance.now(), visto = -1;
  const laco = () => {
    if (!ligado) return;
    const agora = performance.now();
    if (video.currentTime !== visto) {
      visto = video.currentTime;
      const r = leitor.detectForVideo(video, agora);
      const rosto = r.faceBlendshapes?.[0]?.categories;
      atual = suavizar(atual, paraRig(rosto, angulos(r.facialTransformationMatrixes?.[0]?.data)), (agora - antes) / 1000);
      antes = agora;
      enviar({ fonte: "webcam", ...atual });
      aoMudar(Boolean(rosto));
    }
    quadro(laco);
  };
  quadro(laco);
  return { desligar };
}
