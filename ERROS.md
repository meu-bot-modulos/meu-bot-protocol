# As frases do validador

Cada frase que o `validar.mjs` escreve, com a causa e o conserto. `✗` é erro: o app recusa o repositório. `!` é aviso: o app aceita, mas joga fora o que está errado. A coluna da esquerda traz o trecho fixo da frase.

## Erros do `modulos.json`

| a frase | por quê | como consertar |
|---|---|---|
| `falta o modulos.json na raiz do repositório` | o app procura a ficha na raiz, com esse nome | crie o `modulos.json` na raiz (MBP.md, seção 2) |
| `modulos.json não é um JSON válido` | vírgula sobrando, aspas faltando, comentário | abra num editor que aponta o erro de JSON; a frase diz a posição |
| `modulos.json: não é um objeto` | o arquivo é uma lista ou um texto | o arquivo começa com `{ "produto": …, "modulos": [ … ] }` |
| `` `produto` precisa ser meu-bot-<nome> `` | falta o prefixo, ou há maiúscula, espaço ou acento | `"produto": "meu-bot-saudacao"`: minúsculas, números e hífen, até 30 depois do prefixo |
| `` `mbp` diz `` | o campo `mbp` traz uma versão que este validador não conhece | `"mbp": 1`, como número. Versão mais nova: atualize o validador |
| `nenhum módulo` | a lista `modulos` está vazia ou não existe | ponha ao menos um módulo na lista |
| `id inválido (letras minúsculas, números e hífen)` | o `id` tem maiúscula, acento, espaço, ou menos de 2 caracteres | `"id": "saudacao"`: começa por letra minúscula, de 2 a 41 caracteres |
| `id repetido` | dois módulos do repositório com o mesmo `id` | cada módulo tem o seu `id` |
| `versao precisa ser x.y.z` | falta a `versao`, ou ela é `1.0`, `v1.0.0`, `1.0.0-beta` | três números com ponto: `"versao": "0.1.0"` |
| `pasta inválida` | a `pasta` tem `/`, `..`, espaço ou maiúscula | o nome de uma pasta da raiz: `"pasta": "modulo"` |
| `instalar/desinstalar precisam ser <nome>.sh dentro da pasta` | o script não termina em `.sh`, ou aponta para uma subpasta | `"instalar": "instalar.sh"`, direto na pasta do módulo |
| `testar precisa ser <nome>.sh dentro da pasta` | o mesmo, no `testar` | `"testar": "testar.sh"` |
| `pagina precisa ser {rotulo, porta, caminho}` | `pagina` é um texto ou uma lista | `"pagina": { "rotulo": "Painel", "porta": 8890, "caminho": "/" }` |
| `pagina sem rotulo` | falta o nome da aba | ponha o `rotulo` (até 30 caracteres) |
| `pagina.porta precisa ser um inteiro entre 1024 e 65535` | a porta é um texto (`"8890"`), é baixa (80) ou não existe | um número, sem aspas, de 1024 a 65535 |
| `pagina.caminho precisa começar com /` | o caminho tem `..`, `//`, `?` ou não começa com `/` | `"/"`, ou `"/painel"`: só letras, números e `. _ ~ / -` |
| `avisos ignorado pelo app` | `avisos` não é `true`/`false`, ou o módulo não tem `pagina` | `"avisos": true`, num módulo com `pagina` cujo serviço responde `GET /__meu-bot/avisos` |
| `requer precisa ser uma lista de até 10 ids de módulo` | `requer` é um texto, ou tem mais de 10 | `"requer": ["outro-modulo"]` |
| `requer tem um id inválido` | um item de `requer` não é um `id` de módulo | use o `id` do outro módulo, como está na ficha dele |
| `o módulo não pode requerer a si mesmo` | o `id` do próprio módulo está em `requer` | tire-o da lista |
| `dois módulos do mesmo repositório usam a mesma porta de página` | duas páginas na mesma porta | dê uma porta a cada uma |

## Erros do produto de módulos (entradas com `repo`)

| a frase | por quê | como consertar |
|---|---|---|
| `use pasta ou repo, não os dois` | a entrada aponta para outro repositório e também diz uma pasta | com `repo`, o módulo mora no repositório dele: tire a `pasta` |
| `repo precisa ser a URL de um repositório git` | o `repo` é `dono/nome`, um caminho de pasta ou `file://` | a URL inteira: `https://github.com/dono/nome` |
| `commit precisa ser o hash inteiro (40 caracteres)` | o `commit` é o hash curto, uma marca ou um ramo | `git rev-parse HEAD` no repositório do módulo |
| `repo repetido` | a mesma URL duas vezes | uma entrada por repositório |

## Erros da pasta

| a frase | por quê | como consertar |
|---|---|---|
| `(o script de` | a ficha cita um script que não está na pasta do módulo | crie o arquivo, ou acerte `pasta`, `instalar`, `desinstalar` ou `testar` |
| `o repositório tem mais de` | mais de 20000 arquivos, sem contar a `.git` | tire do git o que é gerado (`node_modules`, saídas); o instalar baixa ou cria na máquina |
| `o limite de um módulo é` | mais de 500 MB | mídia e modelos grandes o instalar baixa na máquina, para `MODULO_DIR` |
| `atalho absoluto` | um symlink com caminho que começa em `/` | troque por um atalho relativo, para dentro do repositório, ou por uma cópia |
| `atalho que sai do repositório` | um symlink com `..` até fora da raiz | o mesmo |
| `atalho quebrado` | o symlink aponta para o que não existe | apague-o ou acerte o alvo |

## Erros do recurso (`recurso.json`)

| a frase | por quê | como consertar |
|---|---|---|
| `recurso.json não é um JSON válido` | erro de JSON | como no `modulos.json` |
| `recurso.json tem de ser um objeto` | o arquivo é uma lista ou um texto | `{ "id": …, "api": …, "rotulo": …, "descricao": …, "versao": … }` |
| `"id" em minúsculas, dígitos e hífen` | o `id` do recurso tem maiúscula ou acento | de 2 a 31 caracteres, começando por letra |
| `"api" é a versão do contrato do recurso` | falta a `api`, ou ela é um texto | um inteiro: a versão do contrato que o código usa |
| `falta "rotulo"`, `falta "descricao"`, `falta "versao"` | o campo não existe, está vazio ou passa do tamanho | preencha (rótulo até 60, descrição até 300) |
| `"adicional" pede "api": 2` | um adicional com o contrato 1 | `"api": 2` ou mais nova |
| `tem de ser um objeto com addon, icone, area, genero, falta, ligado, desligado e venda` | `adicional` é um texto ou uma lista | um objeto com os oito campos (MBP.md, seção 7) |
| `"addon" é o add-on do adicional` | o `addon` não é `meu-bot-<nome>` | o nome do add-on, igual ao `produto` do `modulos.json` |
| `"icone" é o nome de um ícone do app` | maiúscula, espaço ou acento no nome | um nome da lista do app, como `paperclip` |
| `falta "area"` | falta onde o adicional age | até 40 caracteres, como `"Conversa"` |
| `"genero" é "o" ou "a"` | outro valor | `"o"` (o Tema, "Incluído") ou `"a"` (a Fila, "Incluída") |
| `falta "falta"`, `falta "ligado"`, `falta "desligado"`, `falta "venda"` | falta uma das frases do cartão | escreva as quatro (até 200 cada; a venda, até 300) |
| `recurso.json sem a pasta codigo/` | há o manifesto, mas não o código da janela | crie `codigo/main.ts` e `codigo/pagina.ts` |
| `o repositório de um adicional leva um módulo só` | o `modulos.json` tem vários módulos, ou aponta para outros repositórios | um módulo, com a pasta dele |
| `"produto" do modulos.json tem de ser o add-on do adicional` | o `produto` e o `addon` são nomes diferentes | use o mesmo nome nos dois |

## Avisos

| a frase | por quê | o que fazer |
|---|---|---|
| `sem o campo "mbp"` | o repositório não diz que versão do protocolo segue | `"mbp": 1` no começo do `modulos.json` |
| `` sem `testar` `` | a ficha não tem o botão "Testar conexão" | escreva um `testar.sh`, se o módulo tem o que testar |
| `credencial ignorada pelo app` | a `chave` não é `MAIÚSCULAS_E_SUBLINHADO` | `"chave": "MINHA_CHAVE_API"` |
| `opção ignorada pelo app` | a `chave` começa por número ou tem hífen | letras, números e `_`, começando por letra |
| `gateway ignorado pelo app` | um nome que não é `openclaw` nem `hermes` | use um dos dois, ou tire `gateways` |
| `passo ignorado pelo app` | o `id` do passo se repete, ou o `conclui` não é um dos cinco | `credenciais`, `ligado`, `testado`, `manual` ou `opcao:<chave que existe>` |
| `o app mostra só os 10 primeiros passos` | mais de 10 passos | junte passos |
| `guia.completo ignorado pelo app` | o link não é `https`, ou tem usuário e senha | um link `https://` limpo |
| `sem rotulo, a ficha mostra o id` | falta o nome do módulo | ponha o `rotulo` |
| `sem descricao, o cartão fica sem texto` | falta a frase do cartão | ponha a `descricao` |
| `caracteres e é cortado` | `rotulo`, `descricao` ou `categoria` passam do tamanho | encurte (80, 600 e 40) |
| `tem fim de linha do Windows (CRLF)` | o script foi gravado no Windows | grave com LF (`git config core.autocrlf input`) |
| `sem README.md` | quem chega pelo link não sabe o que o módulo faz | escreva um |
| `sem arquivo de licença (LICENSE)` | ninguém sabe se pode usar | ponha a licença |

## O ciclo (`ciclo.mjs`)

| a frase | por quê | como consertar |
|---|---|---|
| `saiu com` | o script terminou com código diferente de 0 | leia a frase depois dos dois pontos: é a última linha que o script escreveu |
| `sem dizer o motivo na última linha` | o script falhou calado | `echo "o motivo" >&2; exit 1` |
| `não terminou em` | o script espera o teclado, ou um serviço que não responde | nada de `read`; ponha tempo limite no que espera a rede |
| `tem de ser teste=ok ou teste=erro <motivo>` | o teste não termina com o resultado | a última linha é `teste=ok` ou `teste=erro <motivo>` |
| `o teste diz o resultado na última linha e sai com 0` | o teste saiu com erro | falhou? escreva `teste=erro <motivo>` e saia com 0 |
| `desligar não pode custar à pessoa o que ela preencheu` | o desinstalar apagou `MODULO_ENV` ou `MODULO_OPCOES` | apague só o que o instalar criou |
