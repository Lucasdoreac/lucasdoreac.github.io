# Sistema visual · Bancada de Prova (2027)

## Brief
Portfólio de Lucas Dórea Cardoso (Hako) voltado a recrutadores técnicos e clientes em 2027 nas frentes de **Segurança digital, IA e Engenharia de Sistemas**. Refatora todo o site existente (`/` e todas as subpáginas) sob um único sistema visual, ligando os três novos repositórios públicos (`escudo-mcp`, `crivo-ia`, `trilha-controle`) ao currículo e aos estudos de caso de produção.

## Conceito · Bancada de Prova
- **Ideia:** o site opera como uma bancada de engenharia onde código e configurações passam por um crivo visível antes de chegar à produção.
- **Metáfora:** instrumento técnico de bancada (grade ortogonal fina, indicadores de estado aprovado/bloqueado, leitura direta de comandos e métricas medidas).
- **Momento marcante:** na abertura, um seletor interativo dos três pilares públicos (`escudo-mcp` · `crivo-ia` · `trilha-controle`) com varredura contínua de inspeção mostra ao vivo a saída medida de cada repositório; na rolagem, as provas entram em cadência limpa sem bloquear o primeiro quadro.
- **Verbo de movimento:** conferir e travar — entra firme, sem quique artificial; respeita integralmente `prefers-reduced-motion` mantendo tudo visível desde o início.

## Referências reais
- `../../direcao/nunops.jpg` — copiar: escala tipográfica ampla ocupando a largura sobre grade estrutural fina; não copiar: malha poligonal, marca nem texto.
- `../../direcao/robert-mayer.jpg` — copiar: bloco único de identidade e função separados por cor de destaque; não copiar: letras vazadas, arco nem paleta bege.

## Sistema visual
- **Paleta (claro / escuro):**
  - Chão: `#ECEFEA` / `#0C0F0E`
  - Cartão/superfície: `#E1E6DF` / `#141917`
  - Tinta principal: `#101412` / `#ECEFEA`
  - Tinta secundária: `#3D453F` / `#B4BEB7`
  - Linha: `rgba(16, 20, 18, 0.16)` / `rgba(236, 239, 234, 0.16)`
  - Acento (sinal de corte/alerta): `#B82018` / `#FF6358`
  - Aprovado (verificado): `#14633D` / `#55D492`
- **Tipografia local (`fonts/`):**
  - Display: `Big Shoulders Display` (`ombros-100_900-normal.woff2`)
  - Texto: `IBM Plex Sans` (`plex-sans-400-normal.woff2`)
  - Técnico/código: `IBM Plex Mono` (`plex-mono-400-normal.woff2`, `plex-mono-600-normal.woff2`)
- **Forma:** cantos retos e chanfros sutis (`2px` no máximo em botões e blocos técnicos), sem sombras difusas nem vidro fosco.
