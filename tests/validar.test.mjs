// O validador contra repositórios montados numa pasta temporária: o que o app recusa é erro, com a frase do app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MBP, PADROES, conferirModulos, conferirRecurso, validar } from "../validar.mjs";

const aqui = dirname(fileURLToPath(import.meta.url)), EXEMPLO = join(aqui, "..", "exemplo");
const raiz = mkdtempSync(join(tmpdir(), "mbp-"));
test.after(() => rmSync(raiz, { recursive: true, force: true }));
let n = 0;
/** Uma cópia do exemplo, com o modulos.json trocado por `mudar(json)` e o que mais `depois(pasta)` fizer. */
function repo(mudar = (j) => j, depois = () => {}) {
  const pasta = join(raiz, `r${++n}`);
  cpSync(EXEMPLO, pasta, { recursive: true });
  const base = { mbp: 1, produto: "meu-bot-exemplo", modulos: [{ id: "exemplo", rotulo: "Exemplo", descricao: "Um exemplo.", versao: "0.1.0", pasta: "modulo", testar: "testar.sh" }] };
  writeFileSync(join(pasta, "modulos.json"), JSON.stringify(mudar(base)));
  depois(pasta);
  return pasta;
}
const modulo = (patch) => (j) => ({ ...j, modulos: [{ ...j.modulos[0], ...patch }] });
const RECURSO = { id: "exemplo", api: 2, rotulo: "Exemplo", descricao: "Um recurso.", versao: "0.1.0" };
const ADICIONAL = { addon: "meu-bot-exemplo", icone: "blocks", area: "Conversa", genero: "o", falta: "Instale.", ligado: "Ligado.", desligado: "Ligue.", venda: "Muda tudo." };

test("o exemplo do repositório está no MBP, sem aviso nenhum", () => {
  assert.deepEqual(validar(EXEMPLO), { ok: true, mbp: MBP, tipo: "modulo", erros: [], avisos: [] });
});

test("cada recusa do app é um erro, com a frase do app", () => {
  const casos = [
    [(j) => ({ ...j, produto: "exemplo" }), /`produto` precisa ser meu-bot-<nome>/],
    [(j) => ({ ...j, modulos: [] }), /nenhum módulo/],
    [(j) => ({ ...j, mbp: 2 }), /`mbp` diz 2; este validador conhece o MBP 1/],
    [modulo({ id: "Exemplo" }), /id inválido/],
    [modulo({ id: "x" }), /id inválido/],
    [modulo({ versao: "1.0" }), /versao precisa ser x\.y\.z/],
    [modulo({ pasta: "../fora" }), /pasta inválida/],
    [modulo({ instalar: "instalar" }), /instalar\/desinstalar precisam ser <nome>\.sh/],
    [modulo({ testar: "a/b.sh" }), /testar precisa ser <nome>\.sh/],
    [modulo({ requer: ["exemplo"] }), /não pode requerer a si mesmo/],
    [modulo({ requer: "outro" }), /requer precisa ser uma lista/],
    [modulo({ pagina: { rotulo: "P", porta: 80 } }), /pagina\.porta precisa ser um inteiro entre 1024 e 65535/],
    [modulo({ pagina: { porta: 8080 } }), /pagina sem rotulo/],
    [modulo({ pagina: { rotulo: "P", porta: 8080, caminho: "/a/../b" } }), /pagina\.caminho/],
    [modulo({ repo: "https://github.com/x/y" }), /use pasta ou repo, não os dois/],
    [(j) => ({ ...j, modulos: [j.modulos[0], j.modulos[0]] }), /id repetido/],
  ];
  for (const [mudar, frase] of casos) {
    const r = validar(repo(mudar));
    assert.equal(r.ok, false, String(frase));
    assert.match(r.erros.join("\n"), frase);
  }
});

test("o que falta na pasta: o modulos.json, o JSON válido e cada script", () => {
  assert.match(validar(raiz).erros[0], /falta o modulos\.json na raiz/);
  assert.match(validar(repo(undefined, (p) => writeFileSync(join(p, "modulos.json"), "{"))).erros[0], /não é um JSON válido/);
  for (const script of ["instalar.sh", "desinstalar.sh", "testar.sh"]) {
    const r = validar(repo(undefined, (p) => rmSync(join(p, "modulo", script))));
    assert.deepEqual(r.erros, [`módulo exemplo: falta modulo/${script} (o script de ${script.replace(".sh", "")})`]);
  }
});

test("o que o app aceita e joga fora vira aviso, e o repositório continua no MBP", () => {
  const r = validar(repo(modulo({ credenciais: [{ chave: "minúscula" }], opcoes: [{ chave: "1x" }], gateways: ["zap"], passos: [{ id: "a", conclui: "opcao:nao-existe" }], guia: { completo: "http://exemplo.com" }, testar: undefined, descricao: "" })));
  assert.equal(r.ok, true, r.erros.join("\n"));
  for (const frase of [/credencial ignorada/, /opção ignorada/, /gateway ignorado/, /passo ignorado/, /guia\.completo ignorado/, /sem `testar`/, /sem descricao/]) assert.match(r.avisos.join("\n"), frase);
  assert.match(validar(repo((j) => ({ produto: j.produto, modulos: j.modulos }))).avisos.join("\n"), /sem o campo "mbp": 1/);
});

test("avisos: opcional; fora do formato, ou sem página, o app ignora e o validador diz", () => {
  const PAGINA = { rotulo: "Exemplo", porta: 8890 }, avisa = (patch) => { const r = validar(repo(modulo(patch))); return [r.erros.length, r.avisos.filter((x) => x.includes("avisos ignorado pelo app")).length]; };
  assert.deepEqual(avisa({ avisos: true, pagina: PAGINA }), [0, 0]);
  assert.deepEqual(avisa({ avisos: false, pagina: null }), [0, 0]);
  assert.deepEqual(avisa({ avisos: "sim", pagina: PAGINA }), [0, 1]);
  assert.deepEqual(avisa({ avisos: true, pagina: null }), [0, 1]);
});

test("um módulo só entra pelo link; vários, ou o que aponta para outros repositórios, é produto", () => {
  const dois = (j) => ({ ...j, modulos: [j.modulos[0], { ...j.modulos[0], id: "outro" }] });
  assert.equal(validar(repo(dois)).tipo, "produto");
  const agregador = validar(repo((j) => ({ ...j, modulos: [{ repo: "https://github.com/meu-bot-modulos/meu-bot-fila", commit: "a".repeat(40) }] })));
  assert.deepEqual([agregador.ok, agregador.tipo], [true, "produto"]);
  assert.match(validar(repo((j) => ({ ...j, modulos: [{ repo: "file:///tmp/x" }] }))).erros[0], /repo precisa ser a URL de um repositório git/);
  assert.match(validar(repo((j) => ({ ...j, modulos: [{ repo: "https://github.com/a/b", commit: "abc" }] }))).erros[0], /commit precisa ser o hash inteiro/);
});

test("atalhos: o de dentro passa; o absoluto, o que sai e o quebrado são recusados", () => {
  assert.equal(validar(repo(undefined, (p) => symlinkSync("instalar.sh", join(p, "modulo", "atalho.sh")))).ok, true);
  assert.match(validar(repo(undefined, (p) => symlinkSync("/etc/hosts", join(p, "modulo", "hosts")))).erros[0], /atalho absoluto/);
  assert.match(validar(repo(undefined, (p) => symlinkSync("../../fora", join(p, "modulo", "fora")))).erros[0], /sai do repositório/);
  assert.match(validar(repo(undefined, (p) => symlinkSync("nao-existe", join(p, "modulo", "x")))).erros[0], /atalho quebrado/);
});

test("recurso: o manifesto, a pasta do código e o adicional, que pede um módulo só do mesmo add-on", () => {
  const com = (recurso, mudar) => repo(mudar, (p) => { writeFileSync(join(p, "recurso.json"), JSON.stringify(recurso)); mkdirSync(join(p, "codigo")); });
  assert.equal(validar(com(RECURSO)).ok, true);
  assert.equal(validar(com({ ...RECURSO, api: 3, adicional: ADICIONAL })).ok, true, "a versão do contrato sobe com o app");
  assert.match(validar(repo(undefined, (p) => writeFileSync(join(p, "recurso.json"), JSON.stringify(RECURSO)))).erros[0], /sem a pasta codigo/);
  assert.match(validar(com({ ...RECURSO, adicional: { ...ADICIONAL, addon: "meu-bot-outro" } })).erros[0], /"produto" do modulos\.json tem de ser o add-on do adicional, meu-bot-outro/);
  assert.match(validar(com({ ...RECURSO, adicional: ADICIONAL }, (j) => ({ ...j, modulos: [j.modulos[0], { ...j.modulos[0], id: "outro" }] }))).erros[0], /leva um módulo só/);
  for (const [patch, frase] of [[{ id: "X" }, /"id" em minúsculas/], [{ api: "2" }, /"api" é a versão do contrato/], [{ rotulo: "" }, /falta "rotulo"/], [{ api: 1, adicional: ADICIONAL }, /"adicional" pede "api": 2/], [{ adicional: { ...ADICIONAL, genero: "x" } }, /"genero" é "o" ou "a"/], [{ adicional: { ...ADICIONAL, venda: "" } }, /falta "venda"/]])
    assert.match(conferirRecurso({ ...RECURSO, ...patch }).erro, frase);
});

test("conferirModulos devolve o que o app enxerga: a pasta e os scripts com os padrões", () => {
  const r = conferirModulos({ produto: "meu-bot-x", modulos: [{ id: "ab", versao: "1.2.3" }] });
  assert.deepEqual([r.erro, r.modulos], [null, [{ id: "ab", versao: "1.2.3", pasta: "ab", instalar: "instalar.sh", desinstalar: "desinstalar.sh", testar: null, pagina: null }]]);
  assert.equal(conferirModulos(null).erro, "modulos.json: não é um objeto");
});

test("na linha de comando: 0 e a frase quando está no MBP, 1 e os erros quando não, e --json", () => {
  const rodar = (...a) => spawnSync(process.execPath, [join(aqui, "..", "validar.mjs"), ...a], { encoding: "utf8" });
  const bom = rodar(EXEMPLO);
  assert.deepEqual([bom.status, bom.stdout.trim()], [0, "✓ MBP 1: repositório de um módulo (entra pelo link, em Módulos › Meus módulos)"]);
  const ruim = rodar(repo(modulo({ versao: "1" })));
  assert.equal(ruim.status, 1);
  assert.match(ruim.stdout, /^✗ modulos\.json: módulo 1 \(exemplo\): versao precisa ser x\.y\.z\n✗ fora do MBP 1: 1 erro\(s\)$/m);
  assert.equal(JSON.parse(rodar(EXEMPLO, "--json").stdout).ok, true);
});

test("os scripts do exemplo fazem o que o MBP pede: instalar duas vezes, testar e desinstalar", () => {
  const dir = join(raiz, "estado"), rodar = (s) => spawnSync("bash", [`./${s}`], { cwd: join(EXEMPLO, "modulo"), env: { ...process.env, MODULO_DIR: dir }, encoding: "utf8" });
  assert.equal(rodar("testar.sh").stdout.trim(), "teste=erro o módulo não foi instalado");
  assert.deepEqual([rodar("instalar.sh").status, rodar("instalar.sh").status], [0, 0]);
  assert.match(rodar("testar.sh").stdout.trim(), /^ferramenta\tsaudar\t.*\nteste=ok$/);
  assert.deepEqual([rodar("desinstalar.sh").status, rodar("desinstalar.sh").status], [0, 0], "desinstalar de novo não falha");
});

test("os esquemas usam as mesmas expressões do validador", () => {
  const igual = (t) => t.replaceAll("\\/", "/"), doValidador = new Set(Object.values(PADROES).map((r) => igual(r.source)));
  const padroes = (v, out = []) => { if (v !== null && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (k === "pattern" && typeof x === "string") out.push(x); else padroes(x, out); } return out; };
  for (const nome of ["modulos", "recurso"]) {
    const esquema = JSON.parse(readFileSync(new URL(`../schema/${nome}.schema.json`, import.meta.url), "utf8"));
    const lista = padroes(esquema).filter((p) => p !== "^https://");
    assert.ok(lista.length >= 3, `${nome}: o esquema perdeu os padrões`);
    for (const p of lista) assert.ok(doValidador.has(igual(p)), `${nome}.schema.json: o padrão ${p} não é o do validar.mjs`);
  }
});
