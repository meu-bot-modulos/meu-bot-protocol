# MBP 1: meu-bot-protocol

O MBP é o contrato entre o [meu-bot](https://github.com/diegofornalha/meu-bot) e um **módulo**: um repositório git que a pessoa instala, liga e desliga na página Módulos do app. Quem segue o MBP entra pelo link, sem passar por ninguém.

Este documento é a versão **1**.

## Como ler

Três palavras têm peso fixo, sempre em negrito:

| palavra | o que quer dizer |
|---|---|
| **tem de** | obrigação. Sem isso o app recusa o módulo, ou ele quebra na mão da pessoa. O validador acusa o que consegue ver |
| **deveria** | recomendação forte. O módulo entra sem isso, mas há um motivo escrito ao lado, e quem foge dele sabe por quê |
| **pode** | opcional. Está no protocolo para você saber que existe e que o app entende |

Para começar do zero, leia o [GUIA.md](GUIA.md) (do repositório vazio ao módulo ligado). Para entender uma frase do validador, o [ERROS.md](ERROS.md).

## Quem é quem

```
   pessoa
     │ clica em Instalar, Ligar, Desligar, Testar, Atualizar, Remover
     ▼
 ┌────────┐  baixa o repositório, lê o modulos.json   ┌───────────────────┐
 │  app   │ ─────────────────────────────────────────▶│ repositório (git) │
 │meu-bot │                                            └───────────────────┘
 └────────┘
     │ roda os scripts (local ou por SSH), com as variáveis MODULO_*
     ▼
 ┌──────────────────────────── máquina do agente ────────────────────────────┐
 │ instalar.sh · desinstalar.sh · testar.sh                                   │
 │   ├─ estado, opções e credenciais do módulo (MODULO_DIR, MODULO_ENV)       │
 │   ├─ serviço da página, só em 127.0.0.1:<porta>   ◀── túnel ── app (aba)   │
 │   └─ turno.json / provedores.json  ── se a licença libera ──▶ agente de IA │
 └────────────────────────────────────────────────────────────────────────────┘
```

| papel | o que é | o que faz no protocolo |
|---|---|---|
| **App** | o meu-bot, na janela da pessoa | lê a ficha, mostra a prévia, roda os scripts, abre a página, confere a licença. É o único que decide o que entra |
| **Máquina** | onde o agente roda: este computador ou outro, por SSH | é onde os scripts rodam e onde o módulo guarda o que é dele |
| **Módulo** | um repositório git com o `modulos.json` e os scripts | diz o que é (a ficha) e sabe se ligar, se desligar e se testar |
| **Página** | um serviço web do módulo, opcional | a tela própria do módulo, dentro de uma aba do app (seção 5) |
| **Agente** | a IA que conversa com a pessoa | recebe o que o módulo põe no turno, quando a licença libera (seção 6) |
| **Recurso** | código do módulo que roda na janela do app, opcional | entra no app no empacotamento, por um commit aprovado (seção 7) |

O módulo nunca fala com o app por conta própria. O app chama os scripts, e a página pede ações por uma lista fechada (seção 5). O que vem do repositório é tratado como dado de fora, do começo ao fim.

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
| `avisos` | `true` = o módulo pode avisar com a página fechada (seção 5, "Avisos"). Só vale com `pagina`; qualquer outro valor é o mesmo que não ter o campo |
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

**Todo módulo que liga também desliga.** É a regra que a pessoa vê: na página Módulos, o que está "Ligado" tem o botão Desligar, o que está "Desligado" tem Ligar, e os dois funcionam quantas vezes ela quiser. O protocolo cobra isso dos scripts, e o [ciclo.mjs](ciclo.mjs) prova: ele roda o instalar duas vezes, o teste, o desinstalar duas vezes e o instalar de novo, como o app faria.

```bash
node ciclo.mjs <pasta do repositório>
```

O CI do módulo **deveria** rodar essa prova (README, "No CI do seu módulo"). Ela roda os scripts de verdade, numa pasta pessoal de mentira: módulo que precisa de um serviço de fora para instalar fica só com o validador.

Regras que o script **tem de** respeitar:

1. **Rodar duas vezes dá no mesmo.** O app roda o instalador de novo ao atualizar, ao salvar opções e para religar um serviço que parou (a máquina reiniciou).
2. **O desinstalar desfaz só o que o instalar fez**, e funciona mesmo se o instalar falhou no meio.
3. **Sair com 0 é sucesso.** Qualquer outro código é falha, e a tela mostra a última linha que o script escreveu: diga o motivo nela (`echo "falta o Node 20" >&2; exit 1`).
4. **Nada de pergunta.** Não há terminal: o script não lê do teclado.
5. Os scripts rodam com `bash`, a partir da pasta do módulo. Numa máquina por SSH, a pasta é uma cópia temporária, refeita a cada ação: o que tem de durar vai para `MODULO_DIR`.
6. Uma ação por vez: o app não roda duas ações do mesmo módulo ao mesmo tempo na mesma máquina.
7. **Desligar não custa à pessoa o que ela preencheu.** O desinstalar não apaga as credenciais (`MODULO_ENV`) nem as opções (`MODULO_OPCOES`): quem desliga hoje e liga amanhã não digita nada de novo.

E o que ele **deveria** fazer:

- Dizer na última linha o que fez ("serviço no ar na porta 8890"), também quando dá certo: é a frase que a pessoa lê.
- Conferir o que precisa antes de mexer (o Node, o ffmpeg) e falhar cedo, com o nome do que falta.
- Não usar `sudo` nem escrever fora da pasta pessoal: o app roda os scripts com as permissões da pessoa, sem senha.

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

### Avisos (opcional)

Com `"avisos": true`, o módulo **pode** avisar a pessoa com a página fechada. O serviço da página responde `GET /__meu-bot/avisos`, que chega com `Authorization: Bearer <token da página>`:

```json
{ "avisos": [{ "id": "prazo-2027-01-09", "texto": "Uma tarefa vence amanhã" }] }
```

- A lista é **o que está valendo agora**, o mais importante primeiro. Sem nada a avisar, `{ "avisos": [] }`.
- O `id` **tem de** começar por letra ou número e ter até 80 caracteres entre letras, números e `. _ : -`. Ele **tem de** ser o mesmo enquanto o aviso for o mesmo: é por ele que o app não repete.
- O `texto` é texto puro, de até 120 caracteres; o que passa é cortado. O app olha só os três primeiros avisos.
- O serviço **tem de** recusar o pedido sem o token, e responder em até 10 s, com até 16 KB e sem redirecionar.
- O `texto` **não deveria** levar dado pessoal: a notificação aparece também com a tela bloqueada.

Quem decide é a pessoa: a prévia diz que o módulo pode avisar, e nada acontece até ela marcar "Avisar neste computador" na ficha. Aí o app pergunta de tempos em tempos (hoje, a cada 15 minutos, com a janela da máquina aberta) e mostra um ponto na linha do módulo e uma notificação sem som, uma vez por aviso. O app não religa um serviço parado para perguntar. App que não conhece o campo o ignora.

As regras de segurança da página estão na seção 8.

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

## 8. Segurança

Um módulo é código de fora rodando na máquina da pessoa, com as permissões dela. O app avisa isso antes de instalar ("Ninguém revisou este repositório") e fecha o que pode do lado dele. O resto é do módulo.

**O que o app garante**

- O texto da ficha nunca é mostrado como HTML, e é cortado nos limites.
- A página abre numa área isolada: sem acesso ao app, ao disco nem às outras abas, e só na origem do túnel.
- O token da página é criado pelo app, uma vez, num arquivo 0600, e só o caminho dele chega ao script.
- As credenciais que a pessoa cola ficam na máquina, em arquivo 0600, e nunca voltam ao app.
- O que o módulo põe no turno do agente só entra com a licença (seção 6).
- O importar recusa atalho que sai do repositório, e o repositório acima dos limites.

**Os scripts**

- O script **tem de** guardar segredo fora da saída: nada de `echo` de credencial, de token ou de `set -x` com eles. A última linha vai para a tela, e o resto para o log.
- O script **deveria** baixar o que precisa de endereço fixo e versão fixa, e conferir o hash do que baixou. `curl … | bash` de um endereço que muda é instalar o que ninguém viu.
- O script **deveria** gravar só em `MODULO_DIR` e no que o README do módulo diz. O que ele cria fora dali, o desinstalar **tem de** saber tirar.
- O módulo **deveria** dizer no README tudo o que sai da máquina: para qual serviço, e o quê.

**A página**

- O serviço **tem de** escutar só em `127.0.0.1` e recusar pedido sem o token (seção 5).
- Depois da primeira visita, o serviço **deveria** trocar o token da URL por um cookie `HttpOnly` e redirecionar para o endereço sem ele: URL fica em histórico e em log.
- O cookie **deveria** ter um nome só do módulo (`mbp_<id>`). Cookie de `127.0.0.1` vale para todas as portas: com um nome comum, a página de outro módulo o leria ou o apagaria.
- Todo pedido que muda alguma coisa (`POST`, `PUT`, `DELETE`) **deveria** conferir o cabeçalho `Origin`: ele tem de ser a própria origem da página. É o que impede outra página aberta na máquina de dar ordens ao seu serviço.
- O que vem de fora (nome de arquivo, resposta de API, texto da pessoa) **deveria** entrar na página como texto (`textContent`), nunca como HTML, e a página **deveria** mandar uma `Content-Security-Policy` sem script de fora.
- O serviço **tem de** manter o segredo fora das respostas: nem o token, nem as credenciais do `MODULO_ENV`, nem em mensagem de erro.

## 9. Dados e privacidade

| o quê | onde fica | Desligar | Remover |
|---|---|---|---|
| a cópia do repositório | neste computador, numa pasta do app | fica | é apagada |
| de onde o módulo veio (link e commit) | na máquina | fica | é apagado |
| as credenciais | `MODULO_ENV`, na máquina, 0600 | ficam | ficam |
| as opções | `MODULO_OPCOES`, na máquina | ficam | ficam |
| o que o módulo guarda (`MODULO_DIR`) | na máquina | fica | fica |
| o que o instalar pôs para funcionar (serviço, atalho, entrada no turno) | na máquina | o desinstalar tira | o desinstalar tira |

- Desligar e Remover nunca apagam o trabalho da pessoa. O que o módulo produziu (vídeos, planilhas, histórico) é dela: para apagar, o módulo **pode** oferecer isso na própria página, com confirmação.
- O módulo **deveria** dizer no README o que guarda, onde, e o que manda para fora.
- Credencial **tem de** ser pedida pela ficha (`credenciais`), nunca por opção, por arquivo no repositório ou pela página: só assim ela fica no arquivo 0600 e fora do app.
- O módulo **deveria** pedir o mínimo: a chave de um serviço, não a senha da conta; a pasta que usa, não a pasta pessoal inteira.

## 10. Conferir

```bash
node validar.mjs <pasta do repositório>     # a ficha e os arquivos
node ciclo.mjs <pasta do repositório>       # os scripts: instala, testa, desliga e liga de novo
```

O `validar.mjs` sai com 0 quando o repositório está no MBP 1. Os erros são o que o app recusa; os avisos, o que ele aceita mas joga fora. Cada frase está no [ERROS.md](ERROS.md), com a causa e o conserto. Use os dois no CI do módulo (README deste repositório).

## 11. Pronto para publicar

- [ ] `node validar.mjs .` termina em "✓ MBP 1", e você leu cada aviso.
- [ ] `node ciclo.mjs .` fecha: instala duas vezes, testa, desliga duas vezes e liga de novo.
- [ ] O `modulos.json` diz `"mbp": 1`, e a `versao` subiu desde a última publicação.
- [ ] A ficha diz o que o módulo faz em uma frase (`descricao`), o que a máquina precisa (`requisitos`) e o que pedir (`exemplos`).
- [ ] Se há `testar`, ele termina em `teste=ok` numa máquina de verdade.
- [ ] Nenhum segredo no repositório, na saída dos scripts nem nas respostas da página.
- [ ] O README diz o que o módulo guarda, o que manda para fora e como tirar tudo. Há um arquivo de licença.
- [ ] Com página: só em `127.0.0.1`, recusa sem o token, confere o `Origin`, claro e escuro.
- [ ] Você importou pelo link, em Módulos › Meus módulos, numa máquina limpa: instalou, ligou, testou, desligou e ligou de novo.
- [ ] O selo e o workflow do MBP estão no repositório (README deste repositório).

## 12. Versões

O MBP só ganha número novo quando um módulo válido deixa de valer. Campo novo e opcional não muda o número.

| versão | data | o que é |
|---|---|---|
| 1 | 31 dez 2026 | o contrato que o meu-bot já lia, escrito e com nome |

A versão 1 ganhou, em 1 jan 2027, os níveis de obrigação, as seções de segurança e de dados, a prova do ciclo e a lista de publicação. Nenhum módulo válido deixou de valer: o número não mudou.
