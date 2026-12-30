// Simulação cliente do contrato de fallback — sem fetch, sem XHR, sem WebSocket.
// Espelha academia_execucao/adaptadores.py e registro.py: mesma allowlist de
// códigos de erro, mesma regra de recusa de política encerrando o escopo, e a
// mesma distinção leve/pesada (ver ORDEM_FALLBACK_LEVE em adaptadores.py e o
// notebook piloto.ipynb desta mesma pasta, que roda os mesmos três casos).
// Todo o log fica em localStorage; "baixar log" só grava um arquivo local.

const ORDEM_FALLBACK = ["local_cpu", "navegador_wasm", "colab", "kaggle"];
const ORDEM_FALLBACK_LEVE = ["navegador_wasm", "local_cpu", "colab", "kaggle"];

function escolherOrdem(tarefa) {
  return tarefa.leve_estatica ? ORDEM_FALLBACK_LEVE : ORDEM_FALLBACK;
}

const MENSAGENS_ERRO = {
  sem_gpu: "GPU não disponível neste ambiente para esta tarefa",
  entrada_grande_demais: "entrada maior que o limite deste ambiente",
  sem_autenticacao_do_usuario: "ambiente exige autenticação própria do usuário",
  recusa_uso_como_backend_persistente:
    "Colab não pode ser usado como backend, remote worker nem bypass de interface " +
    "(FAQ do Colaboratory) — escopo encerrado, sem rotear para outro provedor",
};

function mensagemSanitizada(codigo) {
  if (codigo === null || codigo === undefined) return null;
  if (!(codigo in MENSAGENS_ERRO)) {
    throw new Error("código de erro fora da allowlist — registro recusado");
  }
  return MENSAGENS_ERRO[codigo];
}

async function hashEvidencia(texto) {
  const dados = new TextEncoder().encode(texto);
  const buffer = await crypto.subtle.digest("SHA-256", dados);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const DISPONIBILIDADE_SIMULADA = {
  local_cpu: { gpu: false },
  navegador_wasm: { gpu: false },
  colab: { gpu: false },
  kaggle: { gpu: true },
};

async function rodarSimulacao(tarefa) {
  const registros = [];
  const runId = crypto.randomUUID();
  const ordem = escolherOrdem(tarefa);
  const runtimeDeclarado = ordem[0];

  for (const runtime of ordem) {
    let codigoErro = null;
    let status = "falha";
    let runtimeReal = null;

    if (runtime === "colab" && tarefa.uso_como_backend) {
      codigoErro = "recusa_uso_como_backend_persistente";
      status = "recusado_fim_de_escopo";
      registros.push(
        await montarRegistro(runId, tarefa, runtimeDeclarado, runtime, runtimeReal, status, codigoErro)
      );
      return registros; // escopo encerrado: não tenta o próximo provedor
    }

    if (tarefa.exige_gpu && !DISPONIBILIDADE_SIMULADA[runtime].gpu) {
      codigoErro = "sem_gpu";
      registros.push(
        await montarRegistro(runId, tarefa, runtimeDeclarado, runtime, runtimeReal, status, codigoErro)
      );
      continue; // falha técnica legítima: segue para o próximo
    }

    status = "sucesso";
    runtimeReal = runtime;
    registros.push(
      await montarRegistro(runId, tarefa, runtimeDeclarado, runtime, runtimeReal, status, null)
    );
    return registros;
  }

  return registros;
}

async function montarRegistro(runId, tarefa, runtimeDeclarado, runtimeTentado, runtimeReal, status, codigoErro) {
  // Esta simulação não corresponde a um commit público: "sha" fica null
  // explicitamente, nunca um texto como "sha-navegador-demo" fingindo ser um.
  const evidencia = `${runtimeTentado}_simulado:${tarefa.projeto}:navegador`;
  return {
    run_id: runId,
    projeto: tarefa.projeto,
    sha: null,
    motivo_sha_null: "simulação local no navegador, sem commit público associado",
    runtime_declarado: runtimeDeclarado,
    runtime_tentado: runtimeTentado,
    runtime_real_simulado: runtimeReal,
    status,
    codigo_erro: codigoErro,
    erro: mensagemSanitizada(codigoErro),
    hash_evidencia: await hashEvidencia(evidencia),
    feito_em: new Date().toISOString(),
    origem: "simulacao_navegador_sem_rede",
  };
}

function lerLog() {
  return JSON.parse(localStorage.getItem("academia_execucao_log") || "[]");
}

function gravarLog(registros) {
  const atual = lerLog();
  localStorage.setItem("academia_execucao_log", JSON.stringify(atual.concat(registros)));
}

document.getElementById("botao-rodar").addEventListener("click", async () => {
  // Mesmo caso "leve_estatica" demonstrado na célula 3 do notebook desta pasta.
  const tarefa = { projeto: "academia-piloto-navegador", leve_estatica: true, exige_gpu: false };
  const registros = await rodarSimulacao(tarefa);
  gravarLog(registros);
  document.getElementById("saida-simulacao").textContent = registros
    .map((r) => JSON.stringify(r, null, 2))
    .join("\n");
});

document.getElementById("botao-baixar-log").addEventListener("click", () => {
  const linhas = lerLog()
    .map((r) => JSON.stringify(r))
    .join("\n");
  const blob = new Blob([linhas], { type: "application/jsonl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "academia-execucao-log-local.jsonl";
  a.click();
  URL.revokeObjectURL(url);
});
