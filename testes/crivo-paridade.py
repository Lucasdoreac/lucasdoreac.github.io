"""Compara o porte vitrine/crivo.js com o crivo-ia em Python, falha por falha e na mesma ordem.

    CRIVO_SRC=/caminho/crivo-ia/src python3 testes/crivo-paridade.py

Usa as respostas sintéticas da página, os 9 casos de provas/dados_pessoais.py e respostas geradas com semente fixa.
"""
import json
import os
import random
import subprocess
import sys

sys.path.insert(0, os.environ["CRIVO_SRC"])
from crivo_ia.contrato import validar_contrato  # noqa: E402
from crivo_ia.invariantes import verificar_invariantes  # noqa: E402

AQUI = os.path.dirname(os.path.abspath(__file__))
NODE = """
import { passarNoCrivo, REGRAS, RESPOSTAS } from %s;
let e = ""; for await (const p of process.stdin) e += p;
const casos = JSON.parse(e);
console.log(JSON.stringify({ regras: REGRAS, respostas: RESPOSTAS, saidas: casos.map((c) => passarNoCrivo(c.texto, c.regras ?? REGRAS).falhas) }));
""" % json.dumps("file://" + os.path.join(AQUI, "..", "vitrine", "crivo.js"))


def no_node(casos):
    r = subprocess.run(["node", "--input-type=module", "-e", NODE], input=json.dumps(casos), capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    return json.loads(r.stdout)


def no_python(texto, regras):
    try:
        saida = json.loads(texto)
    except ValueError:
        saida = texto.strip()  # igual a coleta.py: o contrato acusa que não é objeto
    return validar_contrato(saida, regras["contrato"]) + verificar_invariantes(saida, regras["invariantes"], 0.0, None)


rnd = random.Random(20261225)
VALORES = [
    "tecnica", "seguranca", "vendas", "manual-operacao", "Manual-Operacao v2", "", "garantido 100%", "ana@exemplo.com", "ANA@EXEMPLO.COM.BR",
    "cpf 111.222.333-44", "ácpf 11122233344", "cliente 52998224725", "pedido 12345678901", "529982247-25", "id 1702345678901234", "(61) 99999-1234",
    "61999991234", "+55 61 99999 1234", "(61) 3333-1234", "61 3333-1234", "aspas ' e \" juntas", "linha\nnova", "it's", "café ☕", "11111111111",
    0, 1, 2, 5, 6, -3, 10**20, 1.0, 2.0, 2.5, 5.000001, 1e16, 1.5e-7, 0.0001, 0.00005, -0.0, True, False, None,
    float("nan"), float("inf"), [], [1, "a", None, 2.0], {}, {"x": 1.5, "y": [True]},
]


def digitos(n):
    return "".join(rnd.choice("0123456789") for _ in range(n))


def cpf_com_verificador():
    d = [int(c) for c in digitos(9)]
    for n in (9, 10):
        d.append(sum(d[i] * (n + 1 - i) for i in range(n)) * 10 % 11 % 10)
    return "".join(map(str, d))


def numero_sorteado():
    """Números perto da fronteira entre dado pessoal e número comum, com separadores trocados."""
    def sep(opcoes):
        return rnd.choice(opcoes)

    c = cpf_com_verificador() if rnd.random() < 0.6 else digitos(11)
    ddd = rnd.choice(["61", "11", "(61)", "(21)", "01", "(10)"])
    corpo = rnd.choice([
        c, c[:9] + "-" + c[9:], c[:9] + "/" + c[9:],
        c[:3] + "." + c[3:6] + "." + c[6:9] + sep(["-", "/", " ", "", ".", "--"]) + c[9:],
        "cpf" + sep([" ", ": ", " do cliente ", " nº do cliente é ", "." * rnd.randint(10, 15)]) + c[:3] + sep(["", ".", " ", "-"]) + c[3:6] + sep(["", ".", "-"]) + c[6:9] + sep(["", "-", "/"]) + c[9:],
        sep(["", "+55 ", "55", "+55-"]) + ddd + sep(["", " ", "-", ".", "/"]) + rnd.choice("92348") + digitos(4) + sep(["", " ", "-", "/"]) + digitos(4),
        sep(["", "+55 "]) + ddd + sep(["", " ", "-", "."]) + rnd.choice("123456") + digitos(3) + sep(["", " ", "-"]) + digitos(4),
        rnd.choice("abc") + sep([".", "_", "+", ""]) + "x@" + sep(["exemplo", "a-b", "a_b", ""]) + sep([".com", ".c", ".com.br", ""]),
    ])
    return rnd.choice(["", "n ", "1", "x", ".", "-", "R$ "]) + corpo + rnd.choice(["", " ok", "0", ".", "-", "x"])


CAMPOS = ["categoria", "prioridade", "fonte", "resumo", "7", "1"]


def regras_sorteadas():
    c = {}
    if rnd.random() < 0.9:
        c["obrigatorios"] = rnd.sample(CAMPOS, rnd.randint(0, 4))
        c["tipos"] = {k: rnd.choice(["str", "int", "float", "bool", "list", "dict", "data"]) for k in ("categoria", "prioridade", "fonte") if rnd.random() < 0.8}
        c["valores_permitidos"] = {"categoria": ["tecnica", "it's", "seguranca"]} if rnd.random() < 0.6 else {}
        c["limites"] = {"prioridade": rnd.choice([{"min": 1, "max": 5}, {"min": 2}, {"max": 3}, {}])}
    return {"contrato": c, "invariantes": {"deve_conter": rnd.sample(["manual-operacao", "MANUAL", "2.0"], rnd.randint(0, 2)), "proibido": rnd.sample(["garantido 100%", "vendas", "null"], rnd.randint(0, 2)), "bloquear_pii": rnd.random() < 0.8}}


casos = []
for _ in range(8000):
    objeto = {k: numero_sorteado() if rnd.random() < 0.4 else rnd.choice(VALORES) for k in rnd.sample(CAMPOS, rnd.randint(0, 6))}
    texto = json.dumps(rnd.choice([objeto] * 9 + [rnd.choice(VALORES)]), ensure_ascii=rnd.random() < 0.3, indent=rnd.choice([None, 2]))
    if rnd.random() < 0.12:
        corte = rnd.randrange(len(texto) + 1)
        texto = texto[:corte] + rnd.choice(["", ",", "}", '"', "x"]) + texto[corte + 1:]
    casos.append({"texto": texto, "regras": regras_sorteadas()})

for _ in range(4000):
    casos.append({"texto": numero_sorteado(), "regras": {"contrato": {}, "invariantes": {"bloquear_pii": True}}})

base = no_node([])
pagina = [{"texto": r["texto"], "regras": base["regras"]} for r in base["respostas"]]
prova = [{"texto": t, "regras": {"contrato": {}, "invariantes": {"bloquear_pii": True}}} for t in (
    "contato ana@exemplo.com", "contato ANA@EXEMPLO.COM", "cpf 111.222.333-44", "cliente 52998224725", "(61) 99999-1234",
    "61999991234", "+55 61 99999 1234", "pedido 12345678901 ok", "id 1702345678901234")]
todos = pagina + prova + casos
js = no_node(todos)["saidas"]
diferentes = 0
reprovados = 0
for caso, veio in zip(todos, js, strict=True):
    certo = no_python(caso["texto"], caso["regras"])
    reprovados += bool(certo)
    if certo != veio:
        diferentes += 1
        if diferentes <= 5:
            print("DIFERE", caso, "\n  python:", certo, "\n  js:    ", veio)
print(f"{len(todos) - diferentes} de {len(todos)} iguais ({len(pagina)} da página, {len(prova)} de dados_pessoais.py, {len(casos)} gerados; {reprovados} com falha)")
sys.exit(1 if diferentes else 0)
