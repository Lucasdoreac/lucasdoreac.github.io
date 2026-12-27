#!/bin/sh
# SHA-256 de cada arquivo que a voz experimental baixa (nada é salvo em disco).
set -e
J=https://cdn.jsdelivr.net/npm
for u in \
  $J/@diffusionstudio/vits-web@1.0.3/dist/vits-web.js \
  $J/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js \
  $J/@diffusionstudio/vits-web@1.0.3/+esm \
  $J/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm \
  $J/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data \
  $J/onnxruntime-web@1.18.0/+esm \
  https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort-wasm-simd.wasm \
  https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort-wasm-simd-threaded.wasm \
  https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx \
  https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx.json \
  https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/MODEL_CARD
do
  printf '%s  %s\n' "$(curl -sfL "$u" | sha256sum | cut -d' ' -f1)" "$u"
done
curl -sf https://huggingface.co/api/models/diffusionstudio/piper-voices | grep -o '"sha":"[0-9a-f]*"' | head -1
