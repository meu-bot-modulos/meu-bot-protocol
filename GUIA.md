# Seu primeiro módulo

Do repositório vazio ao módulo ligado no meu-bot, em seis passos. No fim você tem um módulo que liga, desliga e se testa, com o validador verde. As regras completas estão no [MBP.md](MBP.md).

Você precisa de: git, Node 20 ou mais novo, e o meu-bot aberto.

## 1. Copie o exemplo

A pasta [exemplo/](exemplo) deste repositório é o menor módulo que segue o MBP.

```bash
git clone https://github.com/meu-bot-modulos/meu-bot-protocol
cp -R meu-bot-protocol/exemplo meu-bot-saudacao
cd meu-bot-saudacao && git init
```

```
modulos.json            a ficha
modulo/instalar.sh      liga
modulo/desinstalar.sh   desliga
modulo/testar.sh        o botão "Testar conexão"
README.md, LICENSE
```

O exemplo vem com a licença MIT: troque o nome no `LICENSE`, ou ponha a licença que você usa.

## 2. Escreva a ficha

No `modulos.json`, troque o que é do exemplo pelo que é seu:

```json
{
  "mbp": 1,
  "produto": "meu-bot-saudacao",
  "modulos": [
    {
      "id": "saudacao",
      "rotulo": "Saudação",
      "descricao": "Guarda a saudação que você escolher e mostra no teste.",
      "versao": "0.1.0",
      "pasta": "modulo",
      "testar": "testar.sh",
      "opcoes": [{ "chave": "saudacao", "rotulo": "Saudação", "tipo": "texto", "padrao": "olá", "ajuda": "O que o teste escreve." }]
    }
  ]
}
```

- `produto` é `meu-bot-<nome>`, e `id` é o nome curto do módulo, em minúsculas.
- `descricao` é a frase do cartão: diga o que a pessoa ganha.
- Precisa de uma chave de API? Peça em `credenciais`, nunca em `opcoes`: só assim ela fica guardada com segurança.

## 3. Escreva o instalar e o desinstalar

O app roda `bash ./instalar.sh` na máquina do agente, a partir da pasta do módulo, com estas variáveis: `MODULO_DIR` (a pasta do seu módulo na máquina), `MODULO_ENV` (as credenciais), `MODULO_OPCOES` (as opções, em JSON).

```bash
#!/bin/bash
# instalar.sh: rodar de novo dá no mesmo.
set -euo pipefail
: "${MODULO_DIR:?este script roda pelo meu-bot}"
mkdir -p "$MODULO_DIR"
date -u +%Y-%m-%dT%H:%M:%SZ > "$MODULO_DIR/instalado-em"
echo "saudação instalada"
```

```bash
#!/bin/bash
# desinstalar.sh: desfaz só o que o instalar fez, e funciona mesmo se ele parou no meio.
set -uo pipefail
rm -f "${MODULO_DIR:?}/instalado-em"
echo "saudação removida"
```

Quatro coisas para não esquecer:

1. **Rodar duas vezes dá no mesmo.** Use `mkdir -p`, `rm -f`, "cria se não existe".
2. **A última linha é o que a pessoa lê.** Quando falhar, diga o motivo nela: `echo "falta o Node 20" >&2; exit 1`.
3. **Sem perguntas.** Não há teclado: nada de `read`, nem de instalador que espera um "s".
4. **Desligar não apaga o que a pessoa preencheu.** Não mexa em `MODULO_ENV` nem em `MODULO_OPCOES`.

## 4. Escreva o teste

O `testar.sh` diz uma linha por ferramenta e termina com o resultado:

```bash
#!/bin/bash
[ -f "${MODULO_DIR:?}/instalado-em" ] || { echo "teste=erro o módulo não foi instalado"; exit 0; }
printf 'ferramenta\tsaudar\tEscreve a saudação das opções\n'
echo "teste=ok"
```

Com `teste=ok` o cartão passa a "Conectado"; com `teste=erro <motivo>`, a "Falhou no teste", e o motivo aparece.

## 5. Confira

```bash
node ../meu-bot-protocol/validar.mjs .
node ../meu-bot-protocol/ciclo.mjs .
```

```
✓ MBP 1: repositório de um módulo (entra pelo link, em Módulos › Meus módulos)
✓ saudacao: instalar · saudação instalada
✓ saudacao: instalar de novo (rodar duas vezes dá no mesmo) · saudação instalada
✓ saudacao: testar · teste=ok
✓ saudacao: desinstalar · saudação removida
…
✓ o ciclo do MBP fechou: instala, testa, desliga e liga de novo
```

Apareceu um `✗`? A frase está no [ERROS.md](ERROS.md), com a causa e o conserto.

## 6. Importe no meu-bot

Faça o primeiro commit (`git add . && git commit -m "Saudação: o primeiro módulo"`). No app:

1. Abra **Módulos › Meus módulos**.
2. Cole o caminho da pasta (`~/meu-bot-saudacao`) ou, depois de publicar, o link do repositório.
3. **Importar pelo link** mostra a prévia: nome, versão, commit, arquivos e "Protocolo · MBP 1".
4. **Instalar** leva o módulo à máquina e o liga.

O item aparece em Meus módulos com **Desligar**, Atualizar e Remover. Desligue, ligue de novo, clique em "Testar conexão". Mudou o código? Faça um commit, suba a `versao` e use **Atualizar**.

## Depois

- **Publicar.** Suba o repositório para o GitHub, ponha o selo e o workflow do MBP ([README](README.md)) e passe a lista "Pronto para publicar" do [MBP.md](MBP.md#11-pronto-para-publicar).
- **Uma página própria.** O instalar sobe um serviço em `127.0.0.1:<porta>` e a ficha ganha `pagina`. Leia antes as seções 5 e 8 do MBP.md.
- **Passos de começo.** Com `passos`, a ficha mostra uma lista "Primeiros passos" que se marca sozinha (`conclui`).
- **Depender de outro módulo.** `requer: ["<id>"]` faz o app ligar o outro antes.
