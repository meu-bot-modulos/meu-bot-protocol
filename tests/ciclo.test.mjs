// A prova do ciclo (ciclo.mjs) contra o exemplo e contra módulos estragados de propósito, e a tabela de frases
// (ERROS.md) contra o validador: frase nova sem linha na tabela, ou linha que cita frase que não existe mais, reprova.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ciclo } from "../ciclo.mjs";

const aqui = dirname(fileURLToPath(import.meta.url)), RAIZ = join(aqui, ".."), EXEMPLO = join(RAIZ, "exemplo");
const tmp = mkdtempSync(join(tmpdir(), "mbp-ciclo-teste-"));
test.after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
/** Uma cópia do exemplo com um script trocado. */
function repo(script, texto) { const p = join(tmp, `r${++n}`); cpSync(EXEMPLO, p, { recursive: true }); writeFileSync(join(p, "modulo", script), texto); return p; }
const falhas = (r) => r.modulos.flatMap((m) => m.passos).filter((p) => !p.ok).map((p) => `${p.nome}: ${p.frase}`);

test("o exemplo fecha o ciclo: instala duas vezes, testa, desliga duas vezes e liga de novo", () => {
  const r = ciclo(EXEMPLO);
  assert.equal(r.ok, true, falhas(r).join("\n"));
  assert.deepEqual(r.modulos[0].passos.map((p) => p.nome), ["instalar", "instalar de novo (rodar duas vezes dá no mesmo)", "testar", "desinstalar", "o desinstalar deixa as credenciais e as opções", "desinstalar de novo (funciona com o módulo já desligado)", "instalar depois de desinstalar (o módulo liga de novo)", "desinstalar no fim"]);
  assert.equal(r.modulos[0].passos[2].frase, "teste=ok");
});

test("o instalar que não aguenta rodar duas vezes é pego, com a última linha do script", () => {
  const r = ciclo(repo("instalar.sh", '#!/bin/bash\nset -e\nmkdir "$MODULO_DIR/uma-vez" || { echo "a pasta já existe" >&2; exit 1; }\necho ok\n'));
  assert.equal(r.ok, false);
  assert.deepEqual(falhas(r), ["instalar de novo (rodar duas vezes dá no mesmo): instalar.sh saiu com 1: a pasta já existe"]);
});

test("o desinstalar que apaga as credenciais ou as opções é pego", () => {
  const cred = ciclo(repo("desinstalar.sh", '#!/bin/bash\nrm -f "$MODULO_ENV" "$MODULO_DIR/instalado-em"\necho removido\n'));
  assert.match(falhas(cred)[0], /apagou as credenciais \(MODULO_ENV\): desligar não pode custar à pessoa o que ela preencheu/);
  const opc = ciclo(repo("desinstalar.sh", '#!/bin/bash\nrm -rf "$MODULO_DIR"\necho removido\n'));
  assert.match(falhas(opc)[0], /apagou as opções \(MODULO_OPCOES\)/);
});

test("o desinstalar que só funciona com o módulo ligado é pego na segunda vez", () => {
  const r = ciclo(repo("desinstalar.sh", '#!/bin/bash\nset -e\nrm "$MODULO_DIR/instalado-em"\necho removido\n'));
  assert.match(falhas(r)[0], /^desinstalar de novo \(funciona com o módulo já desligado\): desinstalar\.sh saiu com 1/);
});

test("o teste fora do formato, ou que sai com erro, é pego", () => {
  assert.match(falhas(ciclo(repo("testar.sh", "#!/bin/bash\necho tudo certo\n")))[0], /a última linha do testar\.sh tem de ser teste=ok ou teste=erro <motivo>; veio "tudo certo"/);
  assert.match(falhas(ciclo(repo("testar.sh", "#!/bin/bash\necho teste=ok\nexit 3\n")))[0], /testar\.sh saiu com 3: o teste diz o resultado na última linha e sai com 0/);
  // teste=erro com motivo é uma resposta válida do protocolo: o ciclo confere o formato, não o resultado.
  assert.equal(ciclo(repo("testar.sh", '#!/bin/bash\necho "teste=erro falta a chave"\n')).ok, true);
});

test("o script recebe o que o app dá: as variáveis, as opções com os padrões e nenhum teclado", () => {
  const p = repo("instalar.sh", '#!/bin/bash\nset -euo pipefail\n[ "$MODULO_ID" = exemplo ] && [ "$MODULO_PRODUTO" = meu-bot-exemplo ] && [ "$MODULO_VERSAO" = 0.1.0 ]\ngrep -q \'"saudacao":"olá"\' "$MODULO_OPCOES"\n[ -f "$MODULO_ENV" ]\n[ "$PWD" = "$(cd "$(dirname "$0")" && pwd)" ]\nif read -r -t 1 x; then echo "havia teclado"; exit 1; fi\ntouch "$MODULO_DIR/instalado-em"\necho "recebi tudo"\n');
  const r = ciclo(p);
  assert.equal(r.ok, true, falhas(r).join("\n"));
  assert.equal(r.modulos[0].passos[0].frase, "recebi tudo");
});

test("na linha de comando: 0 quando fecha, 1 e a frase quando não, e o modulos.json inválido manda rodar o validador", () => {
  const rodar = (...a) => spawnSync(process.execPath, [join(RAIZ, "ciclo.mjs"), ...a], { encoding: "utf8" });
  const bom = rodar(EXEMPLO); assert.equal(bom.status, 0); assert.match(bom.stdout, /✓ o ciclo do MBP fechou/);
  const ruim = rodar(repo("instalar.sh", "#!/bin/bash\nexit 7\n")); assert.equal(ruim.status, 1); assert.match(ruim.stdout, /✗ exemplo: instalar · instalar\.sh saiu com 7: sem dizer o motivo na última linha/);
  const p = repo("instalar.sh", "#!/bin/bash\n"); writeFileSync(join(p, "modulos.json"), '{"produto":"x","modulos":[]}');
  assert.match(rodar(p).stdout, /`produto` precisa ser meu-bot-<nome>.*\(rode o validar\.mjs antes\)/);
});

/** Os trechos fixos da primeira coluna das tabelas do ERROS.md. */
function trechos() {
  const out = [];
  for (const linha of readFileSync(join(RAIZ, "ERROS.md"), "utf8").split("\n")) {
    if (!linha.startsWith("| `")) continue;
    const celula = linha.split(" | ")[0].slice(2);
    for (const m of celula.matchAll(/``\s(.+?)\s``|`([^`]+)`/g)) out.push((m[1] ?? m[2]).trim());
  }
  return out;
}
/** As frases que o validador e o ciclo escrevem: os literais de texto depois de fim(, erros.push(, avisos.push( e `erro:`. */
function frasesDoCodigo(arquivo, re) {
  const s = readFileSync(join(RAIZ, arquivo), "utf8");
  return [...s.matchAll(re)].map((m) => m[1].slice(1, -1).replace(/\\`/g, "`"));
}

test("ERROS.md: toda frase do validador e do ciclo tem linha na tabela, e toda linha cita uma frase que existe", () => {
  const t = trechos();
  assert.ok(t.length >= 60, `só ${t.length} trechos lidos do ERROS.md`);
  const LITERAL = "(`(?:[^`\\\\]|\\\\.)*`|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*')";
  const doValidador = frasesDoCodigo("validar.mjs", new RegExp(`(?:return fim\\(|erros\\.push\\(|avisos\\.push\\(|erro: )${LITERAL}`, "g"));
  assert.ok(doValidador.length >= 60, `só ${doValidador.length} frases lidas do validar.mjs`);
  const doCiclo = ["saiu com", "sem dizer o motivo na última linha", "não terminou em", "tem de ser teste=ok ou teste=erro <motivo>", "o teste diz o resultado na última linha e sai com 0", "desligar não pode custar à pessoa o que ela preencheu"];
  const ciclo = readFileSync(join(RAIZ, "ciclo.mjs"), "utf8");
  for (const f of doCiclo) assert.ok(ciclo.includes(f), `o ciclo.mjs não escreve mais "${f}": acerte o teste e o ERROS.md`);
  // O `falta "${campo}"` do adicional vira quatro frases; a tabela cita cada uma.
  const frases = [...doValidador.flatMap((f) => (f.includes('falta "${campo}"') ? ["falta", "ligado", "desligado", "venda"].map((c) => f.replace("${campo}", c)) : [f])), ...doCiclo];
  for (const f of frases) assert.ok(t.some((x) => f.includes(x)), `frase sem linha no ERROS.md: ${f}`);
  const tudo = [...frases, readFileSync(join(RAIZ, "validar.mjs"), "utf8")].join("\n");
  for (const x of t) assert.ok(tudo.includes(x), `o ERROS.md cita uma frase que o validador não escreve: ${x}`);
});

test("os documentos se citam sem link quebrado, e a especificação define os três níveis", () => {
  const mbp = readFileSync(join(RAIZ, "MBP.md"), "utf8");
  for (const nivel of ["| **tem de** |", "| **deveria** |", "| **pode** |"]) assert.ok(mbp.includes(nivel), `MBP.md sem a definição de ${nivel}`);
  for (const arq of ["MBP.md", "README.md", "GUIA.md", "ERROS.md", "exemplo/README.md"]) {
    const texto = readFileSync(join(RAIZ, arq), "utf8");
    for (const m of texto.matchAll(/\]\((?!https?:)([^)#]+)(#[^)]*)?\)/g)) assert.ok(existsSync(join(RAIZ, dirname(arq), m[1])), `${arq}: link para ${m[1]}, que não existe`);
  }
  // As seções numeradas que o texto cita existem.
  const secoes = new Set([...mbp.matchAll(/^## (\d+)\. /gm)].map((m) => m[1]));
  for (const arq of ["MBP.md", "GUIA.md", "ERROS.md"]) for (const m of readFileSync(join(RAIZ, arq), "utf8").matchAll(/seç(?:ão|ões) (\d+)(?: e (\d+))?/g)) for (const nsec of [m[1], m[2]].filter(Boolean)) assert.ok(secoes.has(nsec), `${arq} cita a seção ${nsec}, que o MBP.md não tem`);
  assert.ok(mbp.includes("## 11. Pronto para publicar"), "o GUIA.md aponta para #11-pronto-para-publicar");
});
