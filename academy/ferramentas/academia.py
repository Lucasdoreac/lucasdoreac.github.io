#!/usr/bin/env python3
"""Academia LUDOC: monta lições e edições diárias, confere as ligações e publica.

  academia.py contexto             o que quem escreve a edição precisa saber (lições, palavras, notícias anteriores)
  academia.py conferir AAAA-MM-DD  confere a edição e diz o motivo de cada recusa, sem mudar o arquivo
  academia.py montar               refaz as páginas a partir dos dados
  academia.py publicar AAAA-MM-DD  atualiza, confere, monta, grava e envia para a gh-pages

Dados: edicoes/dados/AAAA-MM-DD.json (edição) e trilhas/<trilha>/*.md (lições). Formato em ferramentas/EDICAO.md.
"""
import datetime as dt
import functools
import html
import json
import os
import re
import subprocess
import sys
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

AC = Path(__file__).resolve().parent.parent
RAIZ = AC.parent
ED = AC / "edicoes"
DADOS = ED / "dados"
SITE = "https://lucasdoreac.github.io/academy/"
COPIA = "academia-publica"
NOVA = "computacao-desde-o-bit"
TRILHAS = {NOVA: "Computação desde o bit", "agentes-e-verificacao": "Agentes e verificação"}
ASSUNTOS = {
    "agentes": "Agentes de IA",
    "modelos": "Modelos e aprendizado de máquina",
    "infraestrutura": "Infraestrutura e centros de dados",
    "operacoes": "Operação e confiabilidade",
    "energia": "Energia e refrigeração",
    "seguranca": "Segurança",
    "engenharia-software": "Engenharia de software",
}
VIESES = {"linguistico": "Linguístico", "politico": "Político ou ideológico", "cultural": "Cultural ou moral"}
SITUACAO = {"confirmado": "Confirmado em fonte independente", "registro-oficial": "Registro oficial de quem decidiu", "repetido": "Outra fonte repete, sem prova própria", "so-a-fonte": "Só a parte interessada afirma"}
MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
DIAS = "segunda-feira terça-feira quarta-feira quinta-feira sexta-feira sábado domingo".split()
e = lambda t: html.escape(str(t), quote=True)


def por_extenso(d):
    x = dt.date.fromisoformat(d)
    return f"{DIAS[x.weekday()]}, {x.day} de {MESES[x.month - 1]} de {x.year}"


def curta(d):
    return "/".join(reversed(d.split("-")))


def apelido(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:60].strip("-")


def gravar(p, t):
    p.parent.mkdir(parents=True, exist_ok=True)
    if not p.exists() or p.read_text(encoding="utf-8") != t:
        p.write_text(t, encoding="utf-8")


# ---------- leitura ----------
def licoes():
    """{'trilha/slug': {titulo, objetivo, ...}} na ordem da trilha."""
    saida = {}
    for tr in TRILHAS:
        lista = json.loads((AC / "trilhas" / tr / "licoes.json").read_text(encoding="utf-8"))
        for i, l in enumerate(lista["licoes"], 1):
            saida[f"{tr}/{l['slug']}"] = {**l, "trilha": tr, "numero": f"{i:02}", "total": len(lista["licoes"])}
    return saida


def paginas():
    pasta = AC / "conteudos"
    return {p.relative_to(pasta).as_posix()[:-5]: json.loads(p.read_text(encoding="utf-8"))
            for p in sorted(pasta.rglob("*.json"))}


def palavras():
    p = paginas()
    return {k.split("/", 1)[1]: v["t"] for k, v in p.items() if k.startswith("glossario/") and k != "glossario/index"}


def antiga(d):
    """Edição anterior à reorganização: HTML já publicado, com âncora em cada notícia."""
    h = (DADOS / f"{d}.html").read_text(encoding="utf-8")
    itens, usados = [], set()

    def marcar(m):
        texto = re.sub(r"<[^>]+>", "", m["t"]).strip()
        if re.match(r"o que (é|testar)|por que importa", texto, re.I):
            return f'<{m["g"]}>{m["t"]}</{m["g"]}>'
        limpo = html.unescape(re.sub(r"^\d+\.\s*(\d{4}-\d\d-\d\d\s*—\s*)?", "", texto)).rstrip(".")
        a = apelido(limpo) or "item"
        while a in usados:
            a += "-b"
        usados.add(a)
        itens.append({"id": a, "titulo": limpo})
        return f'<{m["g"]} id="{a}">{m["t"]}</{m["g"]}>'

    h = re.sub(r"<h1>.*?</h1>\s*", "", h, count=1, flags=re.S)
    h = re.sub(r"<h1>(.*?)</h1>", r"<p><strong>\1</strong></p>", h, flags=re.S)
    h = re.sub(r'href="#/', 'href="../#/', h)
    h = re.sub(r'(?P<ini>)<(?P<g>h2|h3)>(?P<t>\d+\..*?)</(?P=g)>', marcar, h, flags=re.S)
    if not itens:
        h = re.sub(r"(?<=<li>)(?P<p><p>)?<(?P<g>strong)>(?P<t>.*?)</strong>", lambda m: (m["p"] or "") + marcar(m), h, flags=re.S)
    return {"data": d, "html": h, "itens": itens}


def edicoes():
    novas = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(DADOS.glob("????-??-??.json"))}
    velhas = {p.stem: antiga(p.stem) for p in sorted(DADOS.glob("????-??-??.html"))}
    return novas, velhas


def titulos(novas, velhas):
    """{(data, id): título} de toda notícia já publicada."""
    t = {(d, i["id"]): i["titulo"] for d, v in velhas.items() for i in v["itens"]}
    t.update({(d, n["id"]): n["titulo"] for d, v in novas.items() for n in v["noticias"]})
    return t


# ---------- conferência ----------
PRIVADO = re.compile(r"[\w.+-]+@[\w-]+\.\w+|/Users/|~/\.|\b(?:sk|ghp|gho|xox[bp])[-_]\w{12,}|\bAIza\w{20,}|\b(?:10|192\.168|127)\.\d+\.\d+")


def normal(t):
    t = unicodedata.normalize("NFKC", html.unescape(t)).lower()
    return re.sub(r"[^\w]+", " ", t).strip()


@functools.cache
def baixar(url):
    ped = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; leitor-de-fontes)", "Accept-Language": "en,pt;q=0.8"})
    try:
        with urllib.request.urlopen(ped, timeout=25) as r:
            t = r.read(4_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as x:
        return None, str(getattr(x, "code", "") or x)
    t = re.sub(r"<(script|style)\b.*?</\1>", " ", t, flags=re.S | re.I)
    return normal(re.sub(r"<[^>]+>", "", re.sub(r"</?(p|div|li|br|h\d|td|tr|section)\b[^>]*>", " ", t))), ""


def problema(n, dia, lic, pal, ant, urls_antigas, baixa=baixar):
    """Primeiro motivo para a notícia não ser publicada, ou None."""
    for campo in ("id", "titulo", "assunto", "data", "aconteceu", "importa", "fontes", "trecho", "fatos", "vieses"):
        if not n.get(campo):
            return f"falta o campo {campo}"
    n.setdefault("entender", [])
    if not n["entender"] and not n.get("falta_licao"):
        return "sem lição em entender e sem falta_licao dizendo qual aula seria necessária"
    if n["id"] != apelido(n["id"]):
        return "id fora do formato"
    if n["assunto"] not in ASSUNTOS:
        return f"assunto desconhecido: {n['assunto']}"
    if PRIVADO.search(json.dumps({k: v for k, v in n.items() if k != "fontes"}, ensure_ascii=False)):
        return "contém dado que parece privado"
    if re.search(r"<\w|\]\(", " ".join([n["titulo"], n["aconteceu"], n["importa"]])):
        return "contém marcação; o texto deve ser puro"
    fim = dt.date.fromisoformat(dia)
    try:
        quando = dt.date.fromisoformat(n["data"])
    except ValueError:
        return "data inválida"
    if not fim - dt.timedelta(days=7) <= quando <= fim:
        return f"data {n['data']} fora dos últimos 7 dias"
    for x in n["entender"]:
        if x.get("licao") not in lic or not x.get("porque"):
            return f"lição inexistente ou sem explicação: {x.get('licao')}"
    for x in n.get("palavras", []):
        if not x.get("termo") or not x.get("explica") or (x.get("glossario") and x["glossario"] not in pal):
            return f"palavra incompleta: {x.get('termo')}"
    for x in n.get("continua", []):
        if (x.get("edicao"), x.get("noticia")) not in ant or x["edicao"] >= dia or not x.get("como"):
            return f"ligação com notícia inexistente: {x.get('edicao')}#{x.get('noticia')}"
    for f in n["fontes"]:
        if not str(f.get("url", "")).startswith("https://") or not f.get("titulo") or not f.get("data"):
            return "fonte sem link https, título ou data"
        if f["url"].rstrip("/") in urls_antigas:
            return f"fonte já usada em outra edição: {f['url']}"
    for k in VIESES:
        if len(str(n.get("vieses", {}).get(k, "")).split()) < 6:
            return f"falta a análise de viés {k}"
    if not 1 <= len(n.get("fatos", [])) <= 4:
        return "são necessários de 1 a 4 fatos conferidos"
    sites = [f["url"].split("/")[2].removeprefix("www.") for f in n["fontes"]]
    for x in n["fatos"]:
        if not x.get("afirmacao") or x.get("situacao") not in SITUACAO or not str(x.get("url", "")).startswith("https://"):
            return f"fato incompleto: {x.get('afirmacao')}"
        if x["situacao"] in ("confirmado", "repetido") and x["url"].split("/")[2].removeprefix("www.") == sites[0]:
            return f"fato marcado como confirmado com a própria fonte principal: {x['afirmacao']}"
        t = normal(x.get("trecho", ""))
        if not 4 <= len(t.split()) <= 45:
            return f"o trecho do fato deve ter de 4 a 45 palavras: {x['afirmacao']}"
        pag, erro = baixa(x["url"])
        if pag is None or t not in pag:
            return f"trecho do fato não encontrado em {x['url']} ({erro or 'abriu, mas o trecho não está lá'}): {x['afirmacao']}"
    alvo = normal(n["trecho"])
    if not 4 <= len(alvo.split()) <= 45:
        return "o trecho deve ter de 4 a 45 palavras"
    erros = []
    for f in n["fontes"]:
        texto, erro = baixa(f["url"])
        if texto is None:
            erros.append(f"{f['url']} ({erro})")
        elif alvo in texto:
            return None
        else:
            erros.append(f"{f['url']} (abriu, mas o trecho não está lá)")
    return "trecho não encontrado na fonte: " + "; ".join(erros)


def conferir(dia, baixa=baixar, retirar=False):
    arq = DADOS / f"{dia}.json"
    ed = json.loads(arq.read_text(encoding="utf-8"))
    novas, velhas = edicoes()
    ant = titulos({d: v for d, v in novas.items() if d < dia}, velhas)
    urls = {f["url"].rstrip("/") for d, v in novas.items() if d < dia for n in v["noticias"] for f in n["fontes"]}
    lic, pal = licoes(), palavras()
    if ed.get("data") != dia or not ed.get("editorial", {}).get("titulo") or not ed["editorial"].get("texto"):
        raise SystemExit("RECUSADA: falta data ou editorial")
    if PRIVADO.search(json.dumps(ed["editorial"], ensure_ascii=False)):
        raise SystemExit("RECUSADA: o editorial contém dado que parece privado")
    boas, fora, ids = [], [], set()
    for n in ed["noticias"]:
        m = "id repetido" if n.get("id") in ids else problema(n, dia, lic, pal, ant, urls, baixa)
        ids.add(n.get("id"))
        (fora if m else boas).append((n, m))
    for n, m in fora:
        print(f"FORA  {n.get('id')}: {m}")
    for n, _ in boas:
        print(f"OK    {n['id']}")
    if len(boas) < 2:
        raise SystemExit("RECUSADA: menos de 2 notícias passaram na conferência; nada foi publicado")
    for nome, chave in (("assunto", lambda n: n["assunto"]), ("site", lambda n: n["fontes"][0]["url"].split("/")[2])):
        conta = {}
        for n, _ in boas:
            conta[chave(n)] = conta.get(chave(n), 0) + 1
        for k, q in conta.items():
            if q > 2:
                raise SystemExit(f"RECUSADA: {q} notícias do mesmo {nome} ({k}); o máximo é 2")
    citadas = set(ed["editorial"].get("cita", []))
    perdidas = citadas - {n["id"] for n, _ in boas}
    if perdidas:
        raise SystemExit(f"RECUSADA: o editorial fala de notícia que saiu: {', '.join(sorted(perdidas))}. Reescreva o editorial ou corrija a notícia.")
    if fora and retirar:
        ed["noticias"] = [n for n, _ in boas]
        arq.write_text(json.dumps(ed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return ed


# ---------- páginas ----------
def pagina(titulo, desc, caminho, corpo, raiz="../", nav=""):
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>{e(titulo)} | LUDOC Academy</title>
  <meta name="description" content="{e(desc)}">
  <link rel="canonical" href="{SITE}{caminho}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{e(titulo)}">
  <meta property="og:description" content="{e(desc)}">
  <link rel="icon" href="{raiz}favicon.svg" type="image/svg+xml">
  <link rel="alternate" type="application/atom+xml" title="Edições da LUDOC Academy" href="{SITE}edicoes/feed.xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Bricolage+Grotesque:wght@600;800&display=swap">
  <link rel="stylesheet" href="{raiz}academy.css">
  <link rel="stylesheet" href="{raiz}edicoes/edicoes.css">
</head>
<body>
  <a class="pular" href="#conteudo">Pular para o conteúdo</a>
  <header class="barra-academy">
    <a class="marca-academy" href="{raiz}">LUDOC Academy</a>
    <nav aria-label="Navegação principal da Academia">
      <a href="{raiz}edicoes/"{' aria-current="page"' if nav == 'edicoes' else ''}>Edições</a>
      <a href="{raiz}edicoes/assuntos.html"{' aria-current="page"' if nav == 'assuntos' else ''}>Assuntos</a>
      <a href="{raiz}trilhas/{NOVA}/"{' aria-current="page"' if nav == 'trilha' else ''}>Aulas</a>
      <a href="{raiz}../">Site</a>
    </nav>
  </header>
  <main id="conteudo">
{corpo}
  </main>
  <footer class="rodape-academy"><p>LUDOC Academy · <a href="{raiz}edicoes/">Edições</a> · <a href="{raiz}edicoes/assuntos.html">Assuntos</a> · <a href="{raiz}trilhas/{NOVA}/">Aulas</a></p></footer>
</body>
</html>
"""


def elo(d, i, raiz=""):
    return f"{raiz}{d}.html#{i}"


def lista_noticias(refs, tit, raiz):
    return "<ul class=\"elos\">" + "".join(
        f'<li><a href="{elo(d, i, raiz)}">{e(tit[(d, i)])}</a> <time datetime="{d}">{curta(d)}</time>{f"<span>{e(c)}</span>" if c else ""}</li>'
        for d, i, c in refs) + "</ul>"


def ligar(novas):
    """Ligações de volta: lição -> notícias e notícia -> notícias posteriores que a retomam."""
    na_licao, retomada = {}, {}
    for d in sorted(novas, reverse=True):
        for n in novas[d]["noticias"]:
            for x in n["entender"]:
                na_licao.setdefault(x["licao"], []).append((d, n["id"], x["porque"]))
            for x in n.get("continua", []):
                retomada.setdefault((x["edicao"], x["noticia"]), []).append((d, n["id"], x["como"]))
    return na_licao, retomada


def vizinhas(d, todas):
    i = todas.index(d)
    ant = f'<a rel="prev" href="{todas[i-1]}.html">← Edição de {curta(todas[i-1])}</a>' if i else "<span></span>"
    pro = f'<a rel="next" href="{todas[i+1]}.html">Edição de {curta(todas[i+1])} →</a>' if i + 1 < len(todas) else "<span></span>"
    return f'<nav class="vizinhas" aria-label="Outras edições">{ant}{pro}</nav>'


def noticia_html(d, n, num, lic, tit, retomada):
    ler = "".join(
        f'<li><a href="../trilhas/{x["licao"]}.html">{e(lic[x["licao"]]["titulo"])}</a><span>{e(x["porque"])}</span></li>' for x in n["entender"])
    pal = "".join(
        f'<div><dt>{e(x["termo"])}</dt><dd>{e(x["explica"])}' + (f' <a href="../#/glossario/{e(x["glossario"])}">Ver no glossário</a>' if x.get("glossario") else "") + "</dd></div>"
        for x in n.get("palavras", []))
    cont = [(x["edicao"], x["noticia"], x["como"]) for x in n.get("continua", [])]
    depois = retomada.get((d, n["id"]), [])
    lingua = n.get("trecho_lingua", "en")
    pt = f"<p>{e(n['trecho_pt'])}</p>" if n.get("trecho_pt") and lingua != "pt-BR" else ""
    fontes = "".join(f'<li><a href="{e(f["url"])}" rel="noopener">{e(f["titulo"])}</a>, {curta(f["data"])}</li>' for f in n["fontes"])
    fatos = "".join(f'<li data-situacao="{x["situacao"]}">{e(x["afirmacao"])} <a href="{e(x["url"])}" rel="noopener">{SITUACAO[x["situacao"]]}</a></li>' for x in n["fatos"])
    vies = "".join(f"<div><dt>{nome}</dt><dd>{e(n['vieses'][k])}</dd></div>" for k, nome in VIESES.items())
    return f"""      <article class="noticia" id="{n['id']}" aria-labelledby="t-{n['id']}">
        <div class="noticia-texto">
          <p class="noticia-assunto"><a href="assuntos.html#{n['assunto']}">{e(ASSUNTOS[n['assunto']])}</a> <time datetime="{n['data']}">{curta(n['data'])}</time></p>
          <h2 id="t-{n['id']}">{e(n['titulo'])}</h2>
          <p>{e(n['aconteceu'])}</p>
          <h3>Por que importa</h3>
          <p>{e(n['importa'])}</p>
          <figure class="trecho"><blockquote cite="{e(n['fontes'][0]['url'])}" lang="{e(lingua)}"><p>{e(n['trecho'])}</p></blockquote>{f'<figcaption>{pt}</figcaption>' if pt else ''}</figure>
          <h3>Fatos conferidos</h3>
          <ul class="fatos">{fatos}</ul>
          <h3>Vieses para notar</h3>
          <dl class="vieses">{vies}</dl>
          <h3>Fontes</h3>
          <ul class="fontes">{fontes}</ul>
        </div>
        <aside class="margem" aria-label="Para entender esta notícia">
          <h3>Para entender</h3>
          {f'<ol class="aulas">{ler}</ol>' if ler else f"<p>Ainda não há aula sobre isto. Falta: {e(n['falta_licao'])}</p>"}
          {f'<dl class="palavras">{pal}</dl>' if pal else ''}
          {f'<h3>Continua de</h3>{lista_noticias(cont, tit, "")}' if cont else ''}
          {f'<h3>Retomada depois em</h3>{lista_noticias(depois, tit, "")}' if depois else ''}
        </aside>
      </article>"""


def bloco_licao(refs, tit):
    if not refs:
        return ""
    return ('<section class="nas-noticias"><h2 id="nas-notícias">Nas notícias</h2><p>Estas notícias usam o que você aprendeu nesta lição.</p>'
            + lista_noticias(refs[:8], tit, "../../edicoes/") + "</section>")


def pandoc(md):
    return subprocess.run(["pandoc", "-f", "markdown-yaml_metadata_block-implicit_figures-smart", "-t", "html", "--wrap=none"], input=md, text=True, capture_output=True, check=True).stdout


def montar_licoes(lic, na_licao, tit):
    pasta = AC / "trilhas" / NOVA
    desta = [(k, l) for k, l in lic.items() if l["trilha"] == NOVA]
    for k, l in desta:
        md = (pasta / f"{l['slug']}.md").read_text(encoding="utf-8")
        corpo = pandoc(md)
        corpo = re.sub(r"<h1[^>]*>.*?</h1>\s*", "", corpo, count=1, flags=re.S)
        corpo = re.sub(r'<p><img src="(img/\d\d)\.webp" alt="([^"]*)" />(?:</p>)',
                       r'<img class="cena" src="\1.webp" srcset="\1-720.webp 720w, \1.webp 1440w" sizes="(max-width: 56rem) 92vw, 46rem" width="1440" height="960" alt="\2" fetchpriority="high">', corpo)
        corpo = re.sub(r"(<table.*?</table>)", r'<div class="tabela-deslizante">\1</div>', corpo, flags=re.S)
        i = int(l["numero"]) - 1
        bloco = bloco_licao(na_licao.get(k), tit)
        corpo = corpo.replace('<h2 id="fontes">', bloco + '<h2 id="fontes">', 1)
        indice = "".join(f'<li><a href="{x["slug"]}.html"{" aria-current=\"page\"" if x is l else ""}>{e(x["titulo"])}</a></li>' for _, x in desta)
        gravar(pasta / f"{l['slug']}.html", pagina(l["titulo"], l["objetivo"], f"trilhas/{NOVA}/{l['slug']}.html", f"""    <div class="licao-layout">
      <article class="licao-corpo aula">
        <p class="aula-lugar"><a href="./">Computação desde o bit</a>, lição {i + 1} de {l['total']}</p>
        <h1>{e(l['titulo'])}</h1>
        <p class="aula-objetivo">{e(l['objetivo'])}</p>
{corpo}
      </article>
      <aside class="licao-sidebar" aria-label="Lições da trilha"><details class="indice-aulas" open><summary>Lições da trilha</summary><ol>{indice}</ol></details></aside>
    </div>
    <script>if (matchMedia("(max-width: 56rem)").matches) document.querySelector(".indice-aulas").open = false;</script>""", "../../", "trilha"))
    # Trilha de agentes: páginas com demonstração feitas à mão. Só entra ou sai o bloco de notícias.
    for k, l in lic.items():
        if l["trilha"] == NOVA:
            continue
        p = AC / "trilhas" / f"{k}.html"
        h = re.sub(r"\n?<!-- noticias -->.*?<!-- /noticias -->", "", p.read_text(encoding="utf-8"), flags=re.S)
        if na_licao.get(k):
            h = h.replace("</article>", f"\n<!-- noticias -->{bloco_licao(na_licao[k], tit)}<!-- /noticias --></article>", 1)
        gravar(p, h)
    grupos = json.loads((pasta / "licoes.json").read_text(encoding="utf-8"))["partes"]
    blocos, ini = "", 0
    for g in grupos:
        itens = "".join(
            f'<li><a href="{l["slug"]}.html"><img src="img/{l["numero"]}-720.webp" width="720" height="480" alt="" loading="lazy"><span class="n">{int(l["numero"])}</span><strong>{e(l["titulo"])}</strong><span>{e(l["objetivo"])}</span></a></li>'
            for _, l in desta[ini:ini + g["quantas"]])
        ini += g["quantas"]
        blocos += f'<section class="parte"><div><h2>{e(g["titulo"])}</h2><p>{e(g["resumo"])}</p></div><ol class="cenas">{itens}</ol></section>\n'
    gravar(pasta / "index.html", pagina("Computação desde o bit", "Quinze lições curtas e ilustradas: do primeiro sinal 0 ou 1 até uma mensagem guardada em um arquivo.", f"trilhas/{NOVA}/", f"""    <header class="capa"><h1>Computação desde o bit</h1>
      <p>Quinze lições curtas, com uma ideia e uma ilustração em cada uma. Você não precisa saber programar.</p>
      <p>Cada lição mostra também em quais notícias aquela ideia apareceu. <a href="01-um-acordo.html">Começar pela primeira</a></p></header>
{blocos}""", "../../", "trilha"))


def montar():
    novas, velhas = edicoes()
    lic, tit = licoes(), titulos(novas, velhas)
    na_licao, retomada = ligar(novas)
    todas = sorted({*novas, *velhas})
    for d, v in velhas.items():
        voltas = [(i["titulo"], retomada[(d, i["id"])]) for i in v["itens"] if (d, i["id"]) in retomada]
        extra = "".join(f"<h3>{e(t)}</h3>{lista_noticias(r, tit, '')}" for t, r in voltas)
        gravar(ED / f"{d}.html", pagina(f"Edição de {curta(d)}", f"Pesquisa publicada em {por_extenso(d)}.", f"edicoes/{d}.html", f"""    <div class="edicao-antiga">
      <header class="capa"><p class="dia">{por_extenso(d)}</p><h1>Edição de {curta(d)}</h1><p>Pesquisa do primeiro formato da Academia, mantida como foi publicada.</p></header>
      {f'<section class="nas-noticias"><h2>Assuntos retomados depois</h2>{extra}</section>' if extra else ''}
      <div class="licao-corpo">{v['html']}</div>
    </div>
    {vizinhas(d, todas)}""", nav="edicoes"))
    for d, v in novas.items():
        ns = "\n".join(noticia_html(d, n, i, lic, tit, retomada) for i, n in enumerate(v["noticias"], 1))
        texto = "".join(f"<p>{e(p)}</p>" for p in v["editorial"]["texto"])
        sumario = "".join(f'<li><a href="#{n["id"]}">{e(n["titulo"])}</a></li>' for n in v["noticias"])
        faltam = "".join(f"<li><strong>{e(x['tema'])}</strong> {e(x['porque'])}</li>" for x in v.get("licoes_que_faltam", []))
        gravar(ED / f"{d}.html", pagina(v["editorial"]["titulo"], v["editorial"]["texto"][0][:180], f"edicoes/{d}.html", f"""    <header class="capa editorial">
      <div><p class="dia"><time datetime="{d}">{por_extenso(d)}</time></p><h1>{e(v['editorial']['titulo'])}</h1>{texto}
      <p class="assina">Editorial e notícias escritos por IA a partir das fontes citadas. Um programa conferiu se cada trecho citado está na página de origem. A análise de vieses é uma leitura, não uma medição: discorde quando tiver motivo.</p></div>
      <nav aria-label="Nesta edição"><h2>Nesta edição</h2><ol>{sumario}</ol></nav>
    </header>
{ns}
    {f'<section class="faltam"><h2>Aulas que ainda faltam</h2><ul>{faltam}</ul></section>' if faltam else ''}
    {vizinhas(d, todas)}""", nav="edicoes"))
    # índice das edições
    linhas = ""
    for d in reversed(todas):
        if d in novas:
            nt = "".join(f'<li><a href="{elo(d, n["id"])}">{e(n["titulo"])}</a></li>' for n in novas[d]["noticias"])
            nome = novas[d]["editorial"]["titulo"]
        else:
            nt = "".join(f'<li><a href="{elo(d, i["id"])}">{e(i["titulo"])}</a></li>' for i in velhas[d]["itens"][:5])
            nome = f"Edição de {curta(d)}"
        linhas += f'<li><time datetime="{d}">{curta(d)}</time><div><h2><a href="{d}.html">{e(nome)}</a></h2><ul>{nt}</ul></div></li>\n'
    gravar(ED / "index.html", pagina("Edições", "Notícias de tecnologia com as aulas que ajudam a entendê-las.", "edicoes/", f"""    <header class="capa"><h1>Edições</h1><p>Cada notícia vem com as aulas que ajudam a entendê-la, a ligação com o que já saiu aqui e as fontes. Também dá para <a href="assuntos.html">seguir um assunto</a> ou <a href="feed.xml">assinar em um leitor de notícias</a>.</p></header>
    <ol class="arquivo">{linhas}</ol>""", nav="edicoes"))
    # assuntos: a história de cada tema, da notícia mais nova à mais antiga, com as aulas que ele pede
    secs, menu = "", ""
    for a, nome in ASSUNTOS.items():
        refs = [(d, n) for d in sorted(novas, reverse=True) for n in novas[d]["noticias"] if n["assunto"] == a]
        if not refs:
            continue
        aulas = list(dict.fromkeys(x["licao"] for _, n in refs for x in n["entender"]))
        la = "".join(f'<li><a href="../trilhas/{k}.html">{e(lic[k]["titulo"])}</a><span>{e(lic[k]["objetivo"])}</span></li>' for k in sorted(aulas, key=list(lic).index))
        menu += f'<li><a href="#{a}">{e(nome)}</a> {len(refs)}</li>'
        secs += f'<section class="assunto" id="{a}"><h2>{e(nome)}</h2><div><h3>Comece por estas aulas</h3><ol class="aulas">{la}</ol></div><div><h3>O que aconteceu</h3>{lista_noticias([(d, n["id"], "") for d, n in refs], tit, "")}</div></section>\n'
    gravar(ED / "assuntos.html", pagina("Assuntos", "A história de cada assunto nas edições e as aulas para acompanhá-lo.", "edicoes/assuntos.html", f"""    <header class="capa"><h1>Assuntos</h1><p>Escolha um assunto. Comece pelas aulas e depois leia as notícias na ordem em que saíram.</p><ul class="menu-assuntos">{menu}</ul></header>
{secs}""", nav="assuntos"))
    montar_licoes(lic, na_licao, tit)
    # dados e assinatura
    gravar(ED / "ligacoes.json", json.dumps({
        "licoes": {k: [{"edicao": d, "noticia": i, "titulo": tit[(d, i)], "porque": c} for d, i, c in r] for k, r in sorted(na_licao.items())},
        "noticias": {f"{d}#{i}": [{"edicao": a, "noticia": b} for a, b, _ in r] for (d, i), r in sorted(retomada.items())},
        "faltam": [{"edicao": d, **x} for d in sorted(novas, reverse=True) for x in novas[d].get("licoes_que_faltam", [])],
    }, ensure_ascii=False, indent=1) + "\n")
    ent = "".join(f'<entry><title>{e(novas[d]["editorial"]["titulo"])}</title><id>{SITE}edicoes/{d}.html</id><link href="{SITE}edicoes/{d}.html"/><updated>{d}T12:00:00Z</updated><summary>{e(novas[d]["editorial"]["texto"][0])}</summary></entry>\n' for d in sorted(novas, reverse=True)[:30])
    ultima = todas[-1]
    gravar(ED / "feed.xml", f'<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><title>LUDOC Academy, edições</title><id>{SITE}edicoes/</id><link href="{SITE}edicoes/"/><link rel="self" href="{SITE}edicoes/feed.xml"/><author><name>LUDOC Academy</name></author><updated>{ultima}T12:00:00Z</updated>\n{ent}</feed>\n')
    nome = novas[ultima]["editorial"]["titulo"] if ultima in novas else f"Edição de {curta(ultima)}"
    gravar(AC / "ultima.json", json.dumps({"edicao": ultima, "data": curta(ultima), "titulo": nome, "url": f"edicoes/{ultima}.html"}, ensure_ascii=False) + "\n")
    inicio(novas, ultima, nome)
    mapa(todas, [l["slug"] for l in lic.values() if l["trilha"] == NOVA], lic)
    print(f"montadas: {len(todas)} edições, {len(lic)} lições, {sum(map(len, na_licao.values()))} ligações notícia-lição")


def inicio(novas, ultima, nome):
    p = paginas()
    itens = "".join(f'<li><a href="./edicoes/{elo(ultima, n["id"])}">{e(n["titulo"])}</a></li>' for n in novas.get(ultima, {}).get("noticias", []))
    hoje = f'<!-- hoje --><section class="trilhas-secao"><p><time datetime="{ultima}">{por_extenso(ultima)}</time></p><h2><a href="./edicoes/{ultima}.html">{e(nome)}</a></h2><ul>{itens}</ul><p><a href="./edicoes/">Todas as edições</a> · <a href="./edicoes/assuntos.html">Seguir um assunto</a></p></section><!-- /hoje -->'
    x = re.sub(r"<!-- hoje -->.*?<!-- /hoje -->", "", p["index"]["h"], flags=re.S)
    x = re.sub(r'<section class="trilhas-secao"><h2>Pesquisa editorial</h2>.*?</section>', "", x, flags=re.S)
    x = x.replace('<section class="trilhas-secao"><h2>Comece por aqui', hoje + '<section class="trilhas-secao"><h2>Comece por aqui', 1)
    p["index"]["h"] = x.replace('href="#/edicoes"', 'href="./edicoes/"')
    for k in ("index", "trilhas/index"):
        p[k]["h"] = re.sub(r'(>)seis lições(</span><h3 class="trilha-titulo"><a href="./trilhas/computacao-desde-o-bit/")', r"\1quinze lições\2", p[k]["h"])
    p["edicoes"]["h"] = '<h1>Edições</h1><p>As edições agora têm página própria. <a href="./edicoes/">Abrir as edições</a></p>'
    # Home legível antes do JavaScript. O pacote mantém todas as rotas disponíveis
    # para navegação sem rede depois de carregado.
    modelo = (AC / "ferramentas/shell.html.in").read_text(encoding="utf-8")
    gravar(AC / "index.html", modelo.replace("{{inicio}}", p["index"]["h"]))
    gravar(AC / "paginas.js", "const academyPaginas = " + json.dumps(p, ensure_ascii=False) + ";\n")


def mapa(todas, slugs, lic):
    """Atualiza dados/mapa-paginas.json; scripts/mapa.mjs refaz o mapa do site e o sitemap."""
    arq = RAIZ / "dados" / "mapa-paginas.json"
    bruto = arq.read_text(encoding="utf-8")
    d = json.loads(bruto)
    pag = next(p for p in d["paginas"] if p["url"] == SITE)
    b = f"{SITE}trilhas/{NOVA}/"
    resto = [s for s in pag["partes"] if not s["url"].startswith(b) and not s["url"].startswith(SITE + "edicoes/")]
    pag["partes"] = [{"nome": "Edições diárias", "url": SITE + "edicoes/"}, {"nome": "Assuntos das edições", "url": SITE + "edicoes/assuntos.html"},
                     {"nome": "Computação desde o bit", "url": b}] + [{"nome": lic[f"{NOVA}/{s}"]["titulo"], "url": f"{b}{s}.html"} for s in slugs] + resto
    gravar(arq, json.dumps(d, ensure_ascii=False, indent=1) + ("\n" if bruto.endswith("\n") else ""))
    subprocess.run(["node", "scripts/mapa.mjs"], cwd=RAIZ, check=True, stdout=subprocess.DEVNULL)


# ---------- comandos ----------
def contexto():
    novas, velhas = edicoes()
    print("# Assuntos\n" + "\n".join(f"- {k}: {v}" for k, v in ASSUNTOS.items()))
    print("\n# Lições (use a chave em entender[].licao)")
    for k, l in licoes().items():
        print(f"- {k}: {l['titulo']}. {l['objetivo']}")
    print("\n# Glossário (use a chave em palavras[].glossario)\n" + ", ".join(palavras()))
    print("\n# Notícias já publicadas (use edicao e noticia em continua[])")
    for (d, i), t in sorted(titulos(novas, velhas).items(), reverse=True)[:120]:
        print(f"- {d} {i}: {t}")
    print("\n# Fontes já usadas (não repita)")
    for d in sorted(novas, reverse=True)[:14]:
        for n in novas[d]["noticias"]:
            for f in n["fontes"]:
                print("- " + f["url"])


def git(*a):
    return subprocess.run(["git", *a], cwd=RAIZ, text=True, capture_output=True, check=True).stdout.strip()


def verificar_links():
    subprocess.run(["node", "scripts/links-quebrados.mjs"], cwd=RAIZ, check=True)


def publicar(dia):
    arq = DADOS / f"{dia}.json"
    if not arq.exists():
        raise SystemExit(f"RECUSADA: não existe {arq.relative_to(RAIZ)}")
    texto = arq.read_text(encoding="utf-8")
    if RAIZ.name != COPIA:
        raise SystemExit(f"RECUSADA: publique pela cópia {COPIA}, que é só da rotina; esta pasta pode ter trabalho em andamento")
    git("fetch", "-q", "origin", "gh-pages")
    if subprocess.run(["git", "cat-file", "-e", f"origin/gh-pages:academy/edicoes/{dia}.html"], cwd=RAIZ, capture_output=True).returncode == 0:
        print(f"a edição de {curta(dia)} já está publicada; nada a fazer")
        return
    if git("rev-list", "origin/gh-pages..HEAD"):
        raise SystemExit("RECUSADA: esta cópia tem gravações que não estão na gh-pages")
    # Só a edição do dia entra: qualquer outra mudança feita nesta cópia é descartada.
    git("checkout", "-q", "--force", "--detach", "origin/gh-pages")
    arq.write_text(texto, encoding="utf-8")
    conferir(dia, retirar=True)
    montar()
    verificar_links()
    git("add", "academy", "dados", "mapa", "sitemap.xml")
    git("-c", "user.name=lucasdoreac", "-c", "user.email=160977944+Lucasdoreac@users.noreply.github.com", "commit", "-q", "-m", f"Academia: edição de {curta(dia)}")
    git("push", "-q", "origin", "HEAD:refs/heads/gh-pages")
    print(f"publicada: {SITE}edicoes/{dia}.html")


if __name__ == "__main__":
    os.chdir(RAIZ)
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    hoje = dt.date.today().isoformat()
    if c == "contexto":
        contexto()
    elif c == "montar":
        montar()
        verificar_links()
    elif c in ("conferir", "publicar"):
        d = sys.argv[2] if len(sys.argv) > 2 else hoje
        dt.date.fromisoformat(d)
        (conferir if c == "conferir" else publicar)(d)
    else:
        raise SystemExit(__doc__)
