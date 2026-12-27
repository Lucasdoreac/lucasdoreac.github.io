---
title: pingo-ptbr
emoji: 🗣️
colorFrom: blue
colorTo: gray
sdk: static
pinned: false
license: cc-by-4.0
short_description: Voz em português do Brasil de 0,87 MB que roda no navegador
models:
  - semfence/pingo-ptbr
---

# pingo-ptbr (demo)

Texto para fala em **português do Brasil**, da **SemFence**, rodando inteiramente no seu navegador (onnxruntime-web, WASM).
Nada do que você digita sai do seu aparelho. Modelo de 1,09 milhão de parâmetros (pesos de 0,87 MB; ONNX de 1,3 MB), duas vozes sintéticas.

- Modelo, MLX, ONNX e avaliação: [semfence/pingo-ptbr](https://huggingface.co/semfence/pingo-ptbr)
- Fonemizador: `@semfence/dizione-ptbr` (TypeScript, com o léxico MFA sob CC BY 4.0)
- Receita original: [PiVo-1.4M](https://huggingface.co/empero-ai/PiVo-1.4M), de Leon Lehmann (Empero Research)

Código da página: Apache-2.0. Os modelos acústicos (`assets/encoder.onnx`, `assets/decoder.onnx`) são CC BY 4.0, com crédito obrigatório a
**SemFence (Gustavo Toledo)**; o vocoder (`assets/conditioning.onnx`, `assets/vocoder_step.onnx`) é o FARGAN do Xiph/Opus (BSD-3-Clause, avisos em `vocoder/`);
o léxico do fonemizador é CC BY 4.0 (dicionário MFA, com mudanças).
