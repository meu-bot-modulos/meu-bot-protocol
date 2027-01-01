# meu-bot-protocol (MBP)

![MBP 1](https://img.shields.io/badge/MBP-1-2f6feb)

O **MBP** é o protocolo dos módulos do [meu-bot](https://github.com/diegofornalha/meu-bot): o que um repositório precisa ter para a pessoa instalar, ligar e desligar pelo app. É para os módulos o que o MCP é para as ferramentas: um contrato aberto, com um validador.

- **[MBP.md](MBP.md)**: a especificação, versão 1. Quem é quem, a ficha, o ciclo, a página, a segurança, os dados e a lista de publicação.
- **[GUIA.md](GUIA.md)**: seu primeiro módulo, do repositório vazio ao módulo ligado no app.
- **[exemplo/](exemplo)**: o menor módulo que segue o MBP, para copiar.
- **[validar.mjs](validar.mjs)**: confere um repositório e diz, em frases, o que falta. Sem dependências.
- **[ciclo.mjs](ciclo.mjs)**: roda os scripts do módulo como o app roda e prova que ele instala, testa, desliga e liga de novo.
- **[ERROS.md](ERROS.md)**: cada frase do validador, com a causa e o conserto.
- **[schema/](schema)**: o JSON Schema do `modulos.json` e do `recurso.json`, para o editor completar e avisar.

## Conferir um módulo

```bash
git clone https://github.com/meu-bot-modulos/meu-bot-protocol
node meu-bot-protocol/validar.mjs caminho/do/seu-modulo
```

```
! módulo exemplo: sem `testar`, a ficha não tem o botão "Testar conexão"
✓ MBP 1: repositório de um módulo (entra pelo link, em Módulos › Meus módulos), com 1 aviso(s)
```

`✗` é o que o app recusa; `!` é o que ele aceita mas joga fora. `--json` devolve o mesmo em JSON.

## No CI do seu módulo

Um arquivo, `.github/workflows/mbp.yml`:

```yaml
name: MBP
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  mbp:
    uses: meu-bot-modulos/meu-bot-protocol/.github/workflows/validar.yml@v1
```

Com `with: { ciclo: true }` o mesmo workflow roda também a prova do ciclo (`ciclo.mjs`): os scripts do módulo instalam, testam, desligam e ligam de novo numa pasta de mentira. Ligue quando o instalar não depende de um serviço de fora.

```yaml
jobs:
  mbp:
    uses: meu-bot-modulos/meu-bot-protocol/.github/workflows/validar.yml@v1
    with:
      ciclo: true
```

`@v1` acompanha as correções do validador do MBP 1. O módulo fora do protocolo fica vermelho no próprio repositório, com a frase do que falta.

## O selo

Módulo que passa no validador pode dizer isso no README:

```markdown
[![MBP 1](https://img.shields.io/badge/MBP-1-2f6feb)](https://github.com/meu-bot-modulos/meu-bot-protocol)
```

E no `modulos.json`, a versão do protocolo que ele segue (opcional; sem o campo vale 1):

```json
{ "mbp": 1, "produto": "meu-bot-exemplo", "modulos": [ … ] }
```

## As três regras que a pessoa vê

1. **O que liga também desliga.** Na página Módulos, "Ligado" tem Desligar e "Desligado" tem Ligar, em todo cartão.
2. **Desligar não apaga nada da pessoa.** Credenciais, opções e o que o módulo produziu continuam na máquina.
3. **Quem libera é a licença, nunca o módulo.** O código é aberto; o que é pago, o app confere.

## De onde vêm as regras

Do leitor do meu-bot (`parseManifesto`, em `src/main/modulos/modulos-core.ts`, e `parsePagina`): o validador recusa o que o app recusa, com a mesma frase, e avisa do que o app aceita mas joga fora.

## Licença

MIT. O protocolo e o validador são abertos. Quem tem cada recurso pago é a licença da conta, do lado do app: o módulo nunca decide isso.
