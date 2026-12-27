# Third-party materials

pingo-ptbr's own acoustic weights are CC BY 4.0 (`LICENSE`) and its code is Apache-2.0. The following third-party materials are involved.

## FARGAN vocoder (Xiph/Opus) and PiVo

The vocoder in both `.bin` files is the FARGAN vocoder from Xiph/Opus at revision `bafd40dcbd506e12da257b8cb05c0afe1ed44719`
(BSD-3-Clause), as converted by PiVo-1.4M (Empero Research, Apache-2.0, https://huggingface.co/empero-ai/PiVo-1.4M). We did not retrain or adapt
it; we stored its weights at 5 to 8 bits per weight and rewrote its inference in MLX (`pingo/pingo_mlx.py`). Retain
`LICENSES/Opus-BSD-3-Clause.txt` and the upstream patent notices when redistributing it. Source:
<https://github.com/xiph/opus/tree/bafd40dcbd506e12da257b8cb05c0afe1ed44719/dnn/torch/fargan>. The PiVo license and notice are in
`LICENSES/PiVo-Apache-2.0.txt` and `LICENSES/PiVo-NOTICE.txt`.

The acoustic-model design follows PiVo's technical report; no PiVo acoustic weights are used. The feature extractor used to prepare the training
data is `fargan_demo` from the same Opus revision (not distributed here).

## Data and labeling tools (not distributed, not used at inference)

- Training speech: `semfence/ptbr-synthetic-speech`, generated with Chatterbox Multilingual pt-BR (Resemble AI, MIT), CC BY 4.0. Texts: `semfence/ptbr-sentences`
  (including sentences from Mozilla Common Voice, CC0).
- Phoneme durations: forced alignment with `facebook/wav2vec2-lv-60-espeak-cv-ft` and the front end and aligner of tiny-voca-ptbr. No weights of these enter the model.
- Phonemizer lexicon (dizione-ptbr): CC BY 4.0, derived from the Montreal Forced Aligner Brazilian Portuguese dictionary
  (Michael McAuliffe and Morgan Sonderegger), with changes.
- Evaluation: Qwen3-ASR and the open-tts-leaderboard normalizer (Apache-2.0).
