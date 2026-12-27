# Voz experimental: origem, licenças e o que falta

**Estado: desligada por padrão.** A opção só aparece com `?voz-experimental`. Não ligar antes de resolver o item do fonemizador.

| Peça | Versão | Licença declarada | Fonte | Situação |
|---|---|---|---|---|
| `@diffusionstudio/vits-web` | 1.0.3 | MIT | npm / github.com/diffusionstudio/vits-web | ok |
| `onnxruntime-web` | 1.18.0 | MIT | npm, wasm no cdnjs | ok |
| `@diffusionstudio/piper-wasm` (`piper_phonemize.wasm` e `.data`) | 1.0.0, gitHead `69522c832bd52d7c16389e9a8aee568065027689` | npm diz MIT; contém `espeak-ng` (**GPL-3.0-or-later**) | github.com/diffusionstudio/piper-wasm | **bloqueia** |
| Voz `pt_BR-faber-medium` | `diffusionstudio/piper-voices` @ `840e38a7e26d813bd6221b78cfbaefa3585b3f71`, exportação Piper 1.0.0 | dataset CC0 (cartão) | huggingface.co/diffusionstudio/piper-voices | ok |

O cartão atual em `rhasspy/piper-voices` (Piper 1.5) descreve outro arquivo, que **não** é o carregado.

## Por que o fonemizador bloqueia
- O README do `piper-wasm` compila com `git clone --depth 1` de `rhasspy/espeak-ng` e `wide-video/piper-phonemize`, **sem commit**, em `debian:11.3` com emsdk 3.1.47. O código-fonte correspondente ao binário publicado não é identificável (o repositório não tem LICENSE).
- O worker isola a execução, mas isso não resolve a licença; a compatibilidade não está comprovada. A licença deste repositório não foi alterada.

## Defeito conhecido da biblioteca, contornado
`vits-web` 1.0.3 grava no OPFS sem conferir a resposta nem o tamanho: desistir no meio do download deixava um arquivo vazio e a voz nunca mais carregava. O worker apaga arquivos vazios antes da carga e o modelo quando a primeira carga falha.

## Saídas possíveis
1. Compilar o `espeak-ng` + `piper-phonemize` em CI a partir de commits fixos e hospedar como componente GPL separado, com fonte e avisos. Precisa de revisão de licença antes.
2. Supertonic 2/3 (modelo OpenRAIL-M, exemplos MIT, sem `espeak`, lista `pt` sem dizer a variante): 267 a 401 MB, pesado para um site; qualidade em PT-BR não medida.
3. Frases pré-renderizadas só como reforço; não atendem a conversa.

`vits-web` e o `+esm` do jsDelivr não são conferidos por hash no navegador; os hashes abaixo são o que foi baixado na CI em 27/12/2026.

## SHA-256
```
da2851c370ad6606f627c26db26490ebb0a455612866cd3b9a707778f65273cb  https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/vits-web.js
e2701cb8c73580ab395a67ad036ea1a4a9e50500c33c8b8499d159c3638451f3  https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js
1b3855fd323ad4868f059220f69eda1ddca716eeae5e529471e53b727a0180e8  https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/+esm
b777cd107a91d2bcc6a1ea46f2c26a662a7407394fe84589198aeaa83dd7a9d6  https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm
29f1025eb23a5b5c192cd14a6efbce4509402ff265405072ee6f7d1a09b78f8c  https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data
cf54f07ce251d35e6f31798fb48ffab1cee254f947a1dc1d38adf43ec0b7c2ab  https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/+esm
f533b5f21790563d7556c611c3835ac65848ee326da2689aac54ed7d9cc8c6a4  https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort-wasm-simd.wasm
86e907409c5a79b7475b6ca690e404fa5c5f5714054a3926f3b0bf40559d7d2e  https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort-wasm-simd-threaded.wasm
858555e3a064209c57088fe6bd70c4c3dc54d03eaa00c45d5ecaf43a33f95aa7  https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx
7e694de195ae3fc36dd732c445eb04fb49b649854893cb5506b978f0d50a1d6f  https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx.json
624fc8c611d29643ba30c0c1a1a0167d8dc1341cd2514ae0a0085bfed2b4741d  https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/MODEL_CARD
"sha":"840e38a7e26d813bd6221b78cfbaefa3585b3f71"
```
