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

Use a Node.js release allowed by `package.json` `engines` (`^20.19.0 || ^22.13.0 || >=24`);
ESLint 10 supports these release lines. Install the committed dependency tree and run the same
checks used by the harness gate:

```sh
npm ci
npm audit --audit-level=low
python3 -m unittest discover -s tests -v
npm run lint
npm run build
```

`npm ci` requires a committed `package-lock.json` and does not rewrite either manifest. The lock
was initially generated with `npm install --package-lock-only` and updated with `npm install` for the
security remediation. Verified with npm 11.20.0 on 2026-12-06. Sources: [npm ci](https://docs.npmjs.com/cli/commands/npm-ci/) and
[npm install](https://docs.npmjs.com/cli/v11/commands/npm-install/) (official npm documentation).

The app imports `@heroicons/react` and `framer-motion`; their versions are locked in
`package-lock.json`. On 2026-12-06, the npm registry listed `@heroicons/react` 2.2.0 (React >=16)
and `framer-motion` 15.0.1 (React 18 or 19), compatible with this project's React 19 dependencies:
[Heroicons](https://www.npmjs.com/package/@heroicons/react),
[Framer Motion](https://www.npmjs.com/package/framer-motion). TypeScript remains pinned to 5.3.x;
`eslint-config-next` 16.5.0 accepts TypeScript >=4.8.4 and <6.1.0.

### Dependency security review — 2026-12-06

- Measured with npm 11.20.0 on the adopted lockfile (`next@14.1.0`, SHA-256
  `33290ef2e6d39ef538253d6cee1f8063a6b30ab3df2f24f09dabc34b349594f4`): 12 findings
  (4 moderate, 7 high, 1 critical). `npm audit fix --dry-run` changed zero packages.
- The official Next.js advisory GHSA-2464-fhr4-w9xw lists Next.js through 15.5.27 and 16.4.0
  as affected; patched releases are 15.5.28 and 16.4.1. The advisory describes RCE in the Image
  Optimization API when SVG is used on glibc Linux. A transient Next 15.5.29 trial lock still had 2
  findings; Next 16.5.0 plus ESLint 10.16.0, `eslint-config-next` 16.5.0 and PostCSS 8.5.34 reduced
  the current npm audit result to zero
  (final lock SHA-256 `22a4e5cee87e6153bdbf3cf5af97eaead5ecf566c35bf1693dcaa49c25d0ff87`).
- Source classification: npm audit output and registry package metadata are measured; the Next.js
  advisory is a maintainer-published external claim. `output: 'export'` and `images.unoptimized`
  indicate the published artifact does not need a Next server or Image Optimization API, but they
  do not prove that every build or development path is unexposed. Runtime exploitation on the
  actual deployed artifact was not measured in this review.
- Sources: [Next.js advisory GHSA-2464-fhr4-w9xw](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw),
  [Next 16.5.0 registry metadata](https://www.npmjs.com/package/next/v/16.5.0),
  [ESLint 10.16.0 registry metadata](https://www.npmjs.com/package/eslint/v/10.16.0),
  [PostCSS 8.5.34 registry metadata](https://www.npmjs.com/package/postcss/v/8.5.34),
  [Next.js 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16),
  [Next.js ESLint configuration](https://nextjs.org/docs/app/api-reference/config/eslint),
  [ESLint 10 release notes](https://eslint.org/blog/2026/02/eslint-v10.0.0-released/),
  [npm audit documentation](https://docs.npmjs.com/cli/commands/npm-audit/).
- `npm install` may report peer-range warnings from `eslint-plugin-import` and
  `eslint-plugin-react`; Next.js documents these plugins as not yet listing ESLint 10 even though
  `eslint-config-next` supports ESLint 10. The configured lint command and its regression guard pass.
