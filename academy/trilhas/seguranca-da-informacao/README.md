# Trilha: Segurança da Informação

**Estado:** ementa — backlog, lições não iniciadas.

## Objetivo

Como proteger sistemas e dados partindo dos fundamentos — ameaças reais, não paranoia abstrata — e como pensar em segurança como um atributo de engenharia, não uma camada adicionada depois.

## Lições previstas

1. **Superfície de ataque** — o que você expõe e por que reduzir a superfície é o primeiro passo.
2. **Autenticação real** — senhas, hashing com sal, TOTP, chaves assimétricas: o que cada um protege e contra o quê.
3. **Segredos fora do código** — `.env`, Keychain, cofre: onde guardar credenciais e por que espalhá-las é o problema real.
4. **Ataques de cadeia de suprimentos** — como tokens roubados em pacotes npm se propagam; SBOM e SLSA.
5. **Sandboxing e menor privilégio** — por que o processo não deve ter mais permissão do que precisa.
6. **Guarda textual vs. guarda real** — procurar uma palavra no comando não impede o efeito; fechar o caminho (permissão, credencial escopada) é a guarda real.
7. **Logs e auditoria** — o que registrar, o que não registrar (segredos, dados pessoais) e como os logs viram prova.
