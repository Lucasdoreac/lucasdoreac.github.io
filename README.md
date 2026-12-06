# Lucas Dórea Cardoso - Portfólio

Meu portfólio pessoal mostrando minhas habilidades, projetos e informações de contato.

## 🛠️ Tecnologias Usadas

- HTML5
- Tailwind CSS
- Font Awesome
- GitHub Stats API

## 📂 Estrutura

- `index.html`: Página principal do portfólio
- `README.md`: Documentação do projeto

## 🚀 Deploy

O site está disponível em [lucasdoreac.github.io](https://lucasdoreac.github.io)

## Development and validation

Install the committed dependency tree and run the same checks used by the harness gate:

```sh
npm ci
python3 -m unittest discover -s tests -v
npm run lint
npm run build
```

`npm ci` requires a committed `package-lock.json` and does not rewrite either manifest; `npm install
--package-lock-only` created this lock without installing packages. Verified with npm 11.20.0 on
2026-12-06. Sources: [npm ci](https://docs.npmjs.com/cli/commands/npm-ci/) and
[npm install](https://docs.npmjs.com/cli/v11/commands/npm-install/) (official npm documentation).

The app imports `@heroicons/react` and `framer-motion`; their versions are locked in
`package-lock.json`. On 2026-12-06, the npm registry listed `@heroicons/react` 2.2.0 (React >=16)
and `framer-motion` 15.0.1 (React 18 or 19), matching this project's React 18 dependencies:
[Heroicons](https://www.npmjs.com/package/@heroicons/react),
[Framer Motion](https://www.npmjs.com/package/framer-motion). TypeScript is constrained to 5.3.x
because the installed Next ESLint parser reported support below 5.4 during the first lint run.
