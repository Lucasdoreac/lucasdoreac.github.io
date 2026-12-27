"""Transcreve os WAVs sintéticos com Whisper na própria máquina e compara com o texto pedido."""
import json, re, sys, unicodedata
from pathlib import Path
from faster_whisper import WhisperModel

def palavras(t):
    t = unicodedata.normalize("NFD", t.lower())
    return re.findall(r"[a-z0-9]+", "".join(c for c in t if not unicodedata.combining(c)))

def distancia(a, b):
    linha = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        antes, linha[0] = linha[0], i
        for j, y in enumerate(b, 1):
            antes, linha[j] = linha[j], min(linha[j] + 1, linha[j - 1] + 1, antes + (x != y))
    return linha[-1]

pasta = Path(sys.argv[1])
medidas = json.loads((pasta / "medidas.json").read_text())
modelo = WhisperModel("small", device="cpu", compute_type="int8")
saida, erros, total = [], 0, 0
for voz, v in medidas.items():
    for i, fala in enumerate(v["falas"], 1):
        trechos, _ = modelo.transcribe(str(pasta / f"{voz}-{i}.wav"), language="pt")
        ouvido = " ".join(t.text.strip() for t in trechos)
        a, b = palavras(fala["texto"]), palavras(ouvido)
        d = distancia(a, b)
        erros, total = erros + d, total + len(a)
        saida.append({"voz": voz, "pedido": fala["texto"], "ouvido": ouvido, "wer": round(d / len(a), 3)})
resumo = {"modelo": "faster-whisper small int8", "wer_total": round(erros / total, 3), "falas": saida}
(pasta / "transcricao.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1))
print("TRANSCRICAO", json.dumps(resumo, ensure_ascii=False))
sys.exit(0 if resumo["wer_total"] <= 0.35 else 1)
