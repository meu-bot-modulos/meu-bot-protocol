# MBP 1: meu-bot-protocol

O MBP é o contrato entre o [meu-bot](https://github.com/diegofornalha/meu-bot) e um **módulo**: um repositório git que a pessoa instala, liga e desliga na página Módulos do app. Quem segue o MBP entra pelo link, sem passar por ninguém.

Este documento é a versão **1**. O que o app recusa está escrito como **tem de**; o resto é recomendação.

## 1. O repositório

```
modulos.json            a ficha (obrigatório, na raiz)
<pasta>/instalar.sh     liga o que o módulo faz na máquina (obrigatório)
<pasta>/desinstalar.sh  desfaz o que o instalar fez (obrigatório)
<pasta>/testar.sh       o botão "Testar conexão" (opcional)
recurso.json, codigo/   código da janela do app (opcional; seção 7)
README.md, LICENSE      para quem chega pelo link
```

- O **repositório de um módulo** traz um módulo só. É o que entra pelo link ou pela pasta, em Módulos › Meus módulos.
- O **produto de módulos** traz vários, ou aponta para outros repositórios (`repo`). Entra pelo add-on de mesmo nome na licença, não pelo link.
- Limites do importar: até 20000 arquivos e 500 MB, sem contar a `.git`.
- Atalhos (symlinks) só relativos e para dentro do repositório. Absoluto, quebrado, em círculo ou que sai da raiz é recusado.

## 2. O `modulos.json`

```json
{
  "mbp": 1,
  "produto": "meu-bot-exemplo",
  "modulos": [
    { "id": "exemplo", "rotulo": "Exemplo", "descricao": "O que ele faz, em uma frase.", "versao": "0.1.0", "pasta": "modulo" }
  ]
}
```

| campo | regra |
|---|---|
| `mbp` | a versão do protocolo que o módulo segue. Opcional: sem ele vale 1 |
| `produto` | **tem de** ser `meu-bot-<nome>` (minúsculas, números e hífen, até 30 depois do prefixo). É o nome do add-on na licença |
| `modulos` | **tem de** ter ao menos um |

Cada módulo:

| campo | regra |
|---|---|
| `id` | **tem de** começar por letra minúscula e ter de 2 a 41 caracteres entre minúsculas, números e hífen; não se repete |
| `versao` | **tem de** ser `x.y.z`. Subir a versão faz o app reinstalar onde o módulo está ligado |
| `rotulo`, `descricao`, `categoria` | o nome (até 80), a frase do cartão (até 600) e a categoria (até 40). O que passa é cortado |
| `pasta` | onde ficam os scripts; padrão: o `id` |
| `instalar`, `desinstalar`, `testar` | nomes de script `<nome>.sh` dentro da pasta; padrão `instalar.sh` e `desinstalar.sh`. Os dois primeiros **têm de** existir |
| `credenciais` | `{chave, rotulo, ajuda}`; a chave em `MAIÚSCULAS_E_SUBLINHADO`. A pessoa cola no app; fica na máquina, em arquivo 0600, e nunca volta ao app |
| `opcoes` | `{chave, rotulo, tipo, padrao, ajuda}`, com `tipo` em `texto`, `numero` ou `booleano`. Salvar com o módulo ligado roda o instalador de novo |
| `requer` | até 10 ids de módulos que este usa. O app liga cada um antes; o módulo não requer a si mesmo |
| `gateways` | `openclaw` e/ou `hermes`: só liga nas máquinas com esse motor de WhatsApp |
| `requisitos`, `exemplos` | avisos do que a máquina precisa, e até 6 pedidos de "O que dá para pedir" |
| `guia` | `{paraQue, cuidados, texto, completo}`; `completo` só vale com link https |
| `passos` | até 10 primeiros passos: `{id, titulo, texto, conclui, botao, pergunta}`, com `conclui` em `credenciais`, `ligado`, `testado`, `manual` ou `opcao:<chave>` |
| `pagina` | `{rotulo, porta, caminho}`: a página própria (seção 5). `porta` **tem de** ser um inteiro de 1024 a 65535 |
| `repo`, `commit` | só no produto de módulos, no lugar de `pasta`: a URL git do repositório de um módulo e, se quiser fixar, o commit de 40 caracteres |

Tudo o que é texto da ficha é tratado como texto puro: o repositório é de fora, e o app nunca o mostra como HTML.

## 3. O ciclo

| ação na página | o que o app faz na máquina |
|---|---|
| **Instalar** (importar) | baixa o repositório, mostra a prévia (nome, versão, porta, arquivos e commit), grava a origem e liga |
| **Ligar** | grava as opções, cria o token da página (se houver), roda `bash ./<instalar>`, grava a versão e a marca `ligado` |
| **Desligar** | roda `bash ./<desinstalar>` e tira a marca `ligado`. Credenciais, opções e dados ficam |
| **Testar conexão** | roda `bash ./<testar>`, só com o módulo ligado |
| **Atualizar** | baixa de novo, mostra o commit novo e roda o instalador |
| **Remover** | desliga, apaga a origem e a cópia. Credenciais, opções e dados do produto ficam |

Regras que o script **tem de** respeitar:

1. **Rodar duas vezes dá no mesmo.** O app roda o instalador de novo ao atualizar, ao salvar opções e para religar um serviço que parou (a máquina reiniciou).
2. **O desinstalar desfaz só o que o instalar fez**, e funciona mesmo se o instalar falhou no meio.
3. **Sair com 0 é sucesso.** Qualquer outro código é falha, e a tela mostra a última linha que o script escreveu: diga o motivo nela (`echo "falta o Node 20" >&2; exit 1`).
4. **Nada de pergunta.** Não há terminal: o script não lê do teclado.
5. Os scripts rodam com `bash`, a partir da pasta do módulo. Numa máquina por SSH, a pasta é uma cópia temporária, refeita a cada ação: o que tem de durar vai para `MODULO_DIR`.
6. Uma ação por vez: o app não roda duas ações do mesmo módulo ao mesmo tempo na mesma máquina.

## 4. O que o script recebe

| variável | valor |
|---|---|
| `MODULO_ID`, `MODULO_PRODUTO`, `MODULO_VERSAO` | os do `modulos.json` |
| `MODULO_DIR` | `~/.local/share/meu-bot/modulos/<id>`: a pasta de estado do módulo na máquina |
| `MODULO_ENV` | `~/.config/meu-bot/modulos/<id>.env`: as credenciais (0600) |
| `MODULO_OPCOES` | `$MODULO_DIR/opcoes.json`: as opções, já com os padrões |
| `MODULO_PAGINA_TOKEN` | o caminho do arquivo com o token da página, só para quem tem `pagina` |

O `testar.sh` escreve uma linha por ferramenta, `ferramenta<TAB>nome<TAB>descrição`, e termina com `teste=ok` ou `teste=erro <motivo>`.

## 5. A página própria

Com `pagina`, o instalador sobe um serviço web **só em `127.0.0.1:<porta>`**. O app abre um túnel até ele e mostra `<caminho>?token=<token>` numa área isolada.

- O serviço **tem de** recusar pedido sem o token (pode guardá-lo num cookie `HttpOnly` depois do primeiro).
- A página segue o tema do app por `prefers-color-scheme`: claro como padrão, escuro em `@media (prefers-color-scheme: dark)`.
- A página não fala com o app, exceto por `window.open("/__meu-bot/acao?acao=…")` na própria origem. As ações são uma lista fechada: `chat` (preenche a caixa; quem envia é a pessoa), `planilha`, `pasta`, `audio` e `aba`.
- Duas páginas na mesma máquina não usam a mesma porta: o importar recusa a segunda.

## 6. Quem libera

Importar, ligar e abrir a página é livre. O que o módulo não decide:

- **O que chega ao agente.** O que o módulo põe no turno (`turno.json`: MCP, regras, ferramentas bloqueadas; `provedores.json`: um motor de IA) só entra quando a licença da máquina libera o `produto` dele.
- **O adicional.** Um recurso vendido à parte vale pela licença da conta. O módulo ligado diz **em que máquina** ele vale, nunca **se** a pessoa o tem: sem o adicional na conta, o módulo liga e nada aparece.

O código é aberto; a licença fica do lado do app.

## 7. O recurso: código na janela do app (opcional)

Um módulo roda na máquina do agente e não alcança a janela do app. Quando o que se instala precisa mexer na janela, o mesmo repositório leva um **recurso**:

```
recurso.json        id, api, rotulo, descricao, versao e, no adicional, o campo `adicional`
codigo/main.ts      processo principal: exporta `ativar(api)`
codigo/pagina.ts    janela: exporta `montar(api)`
contrato/           as cópias do contrato, comparadas com as do meu-bot no CI
```

- `api` é a versão do contrato do recurso; quais existem é o meu-bot que diz.
- O recurso entra no app no empacotamento, por um commit aprovado no meu-bot. Não há plugin solto.
- Com `adicional` (`addon`, `icone`, `area`, `genero`, `falta`, `ligado`, `desligado`, `venda`), o repositório **tem de** trazer um módulo só, com `produto` igual ao `addon`. O cartão dele, em Módulos › Adicionais, tem sempre os mesmos estados: oferta, **Instalar**, **Ligado** com Desligar e **Desligado** com Ligar.

## 8. Conferir

```bash
node validar.mjs <pasta do repositório>
```

Sai com 0 quando o repositório está no MBP 1. Os erros são o que o app recusa; os avisos, o que ele aceita mas joga fora. Use no CI do módulo (README deste repositório).

## 9. Versões

O MBP só ganha número novo quando um módulo válido deixa de valer. Campo novo e opcional não muda o número.

| versão | data | o que é |
|---|---|---|
| 1 | 31 dez 2026 | o contrato que o meu-bot já lia, escrito e com nome |
