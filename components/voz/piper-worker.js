const BIBLIOTECA = "https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/+esm";
let tts;

// A biblioteca devolve WAV PCM de 16 bits, mono, com cabeçalho de 44 bytes.
function lerWav(dados) {
  const sampling_rate = new DataView(dados).getUint32(24, true);
  const pcm = new Int16Array(dados, 44);
  const audio = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) audio[i] = pcm[i] / 32768;
  return { audio, sampling_rate };
}

onmessage = async ({ data: { id, texto, voz } }) => {
  try {
    tts ||= await import(BIBLIOTECA);
    // predict() espera a gravação no OPFS; download() da 1.0.3 não espera, por isso não é usado.
    const wav = await tts.predict({ text: texto, voiceId: voz }, (progresso) => postMessage({ progresso }));
    const { audio, sampling_rate } = lerWav(await wav.arrayBuffer());
    postMessage({ id, audio, sampling_rate }, [audio.buffer]);
  } catch (e) {
    postMessage({ id, erro: String(e?.message ?? e).slice(0, 200) });
  }
};
