#!/usr/bin/env python3
"""Checagem pré-publicação em uma cópia local de repositório.

Roda os quatro itens do CHECKLIST-PUBLICAR.md:
  1. dado pessoal de terceiros (e-mails pessoais, CPF, RGM, telefone)
  2. contato de exemplo esquecido (endereços e números fictícios)
  3. peso da página (HTML acima de 100 KB, base64 embutido)
  4. chave exposada (tokens, chaves de API, senhas no código)

A saída mostra arquivo, linha e tipo de achado — nunca o valor de e-mail,
telefone ou chave. Uso:

    python3 checar_antes_publicar.py CAMINHO_DO_REPO
"""
import os
import re
import sys

EXTENSOES = {".html", ".htm", ".js", ".jsx", ".ts", ".tsx", ".css",
             ".md", ".json", ".yml", ".yaml", ".txt", ".svg"}
IGNORAR = re.compile(r"(node_modules|\.git/|package-lock|yarn\.lock|\.min\.|"
                     r"/vendor/|\.png$|\.jpe?g$|\.gif$|\.pdf$|\.woff2?$|"
                     r"\.ico$|\.dll$|\.so$|\.wasm$|\.zip$)")
LIMITE_HTML = 100 * 1024  # 100 KB

PADROES = [
    # (tipo, regex, mascarar valor?)
    ("email_pessoal", re.compile(rb"(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@(?:gmail|hotmail|outlook|yahoo|proton|icloud)\.[a-z.]+", re.I), True),
    ("cpf", re.compile(rb"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b"), True),
    ("rgm", re.compile(rb"\bRGM\D{0,5}\d{7,9}\b", re.I), True),
    ("telefone_br", re.compile(rb"\(?\b[1-9]{2}\)?\s?9\d{4}[-\s]\d{4}\b"), True),
    # contatos de exemplo
    ("exemplo_email", re.compile(rb"seu@" + rb"email\.com|(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@(?:exemplo|example)\.com\b|(?<![A-Za-z0-9._%+-])(?:exemplo|teste|foo)@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", re.I), True),
    ("exemplo_whatsapp", re.compile(rb"wa\.me/(?:55)?(?:11|21|31|41|51|61|71|81|85|91)?9?9999 ?9{4,}|" + rb"5561" + rb"999999999", re.I), False),
    ("exemplo_perfil", re.compile(rb"instagram\.com/seuperfil|github\.com/seu-repo|55" + rb"DDDNUMERO|seu-?perfil", re.I), False),
    # chaves e senhas
    ("chave_api", re.compile(rb"(AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[0-9A-Za-z-]{10,})"), True),
    ("senha_no_codigo", re.compile(rb"(password|passwd|senha|secret|token|api[_-]?key)\s*[:=]\s*['\"][^'\"]{6,}['\"]", re.I), True),
]


def mascarar(valor: bytes) -> str:
    v = valor.decode("utf-8", "replace")
    if len(v) <= 6:
        return "*" * len(v)
    return v[:3] + "*" * (len(v) - 6) + v[-3:]


def varrer(pasta: str):
    achados = []
    for raiz, dirs, arquivos in os.walk(pasta):
        dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "vendor")]
        for nome in arquivos:
            caminho = os.path.join(raiz, nome)
            rel = os.path.relpath(caminho, pasta)
            if IGNORAR.search(rel.replace(os.sep, "/")):
                continue
            ext = os.path.splitext(nome)[1].lower()
            try:
                with open(caminho, "rb") as f:
                    dados = f.read()
            except OSError:
                continue
            if b"\0" in dados[:4000]:
                continue  # binário
            # item 3: peso de HTML e base64 embutido
            if ext in (".html", ".htm") and len(dados) > LIMITE_HTML:
                achados.append((rel, 0, f"peso_html_{len(dados)//1024}KB"))
            for m in re.finditer(rb"data:[^;]+;base64,", dados):
                linha = dados[:m.start()].count(b"\n") + 1
                achados.append((rel, linha, "base64_embutido"))
            if ext not in EXTENSOES:
                continue
            for tipo, padrao, mascarar_valor in PADROES:
                for m in re.finditer(padrao, dados):
                    linha = dados[:m.start()].count(b"\n") + 1
                    valor = mascarar(m.group(0)) if mascarar_valor else m.group(0).decode("utf-8", "replace")[:60]
                    achados.append((rel, linha, f"{tipo}:{valor}"))
    return achados


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    pasta = sys.argv[1]
    if not os.path.isdir(pasta):
        print("Diretório não encontrado:", pasta)
        sys.exit(1)
    achados = varrer(pasta)
    if not achados:
        print("Nenhum padrão conhecido encontrado. Faça também a revisão manual do checklist.")
        return
    for rel, linha, tipo in sorted(achados):
        print(f"{rel}:{linha or '-'}: {tipo}")
    print(f"\nTotal: {len(achados)} achado(s) em {pasta}")


if __name__ == "__main__":
    main()
