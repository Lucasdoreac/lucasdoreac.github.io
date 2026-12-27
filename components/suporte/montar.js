import { montarSuporte } from './suporte.js';
const raiz = document.querySelector('#cao-suporte');
if (raiz) montarSuporte(raiz,{endpoint:raiz.dataset.endpoint||''});
