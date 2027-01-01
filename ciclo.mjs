#!/usr/bin/env node
// A prova do ciclo do MBP 1 (MBP.md, seção 3): roda os scripts de um módulo como o meu-bot roda, numa pasta pessoal
// de mentira, e confere o que o protocolo pede deles: instalar duas vezes dá no mesmo, o teste responde no formato,
// o desinstalar funciona (também duas vezes) e deixa as credenciais e as opções, e o módulo liga de novo depois.
// Uso: node ciclo.mjs [pasta] [--json]   (sai com 0 se o ciclo fechou, 1 se não)
// Roda os scripts do módulo de verdade: use no seu módulo e no CI dele, nunca num repositório que você não leu.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conferirModulos } from "./validar.mjs";

/** Quanto cada script pode levar aqui. No app não há esse teto; é para o CI não ficar preso num script que espera o teclado. */
export const TETO_MS = 120_000;
const ultima = (txt) => txt.trim().split("\n").filter((l) => l.trim() !== "").at(-1) ?? "";

/** Roda o ciclo de um módulo (a ficha como o validador a devolve). Devolve os passos, cada um com `ok` e a frase. */
export function cicloDoModulo(raiz, produto, m, cru) {
  const casa = mkdtempSync(join(tmpdir(), "mbp-ciclo-")), passos = [];
  const dir = join(casa, ".local", "share", "meu-bot", "modulos", m.id), envArq = join(casa, ".config", "meu-bot", "modulos", `${m.id}.env`);
  const opcoes = join(dir, "opcoes.json"), token = join(dir, "pagina.token");
  try {
    // O que o app deixa pronto antes de ligar: a pasta de estado, as opções com os padrões, as credenciais e o token da página.
    mkdirSync(dir, { recursive: true }); mkdirSync(join(casa, ".config", "meu-bot", "modulos"), { recursive: true });
    const padroes = Object.fromEntries((Array.isArray(cru.opcoes) ? cru.opcoes : []).filter((o) => o !== null && typeof o === "object" && typeof o.chave === "string").map((o) => [o.chave, o.padrao ?? (o.tipo === "booleano" ? false : o.tipo === "numero" ? 0 : "")]));
    writeFileSync(opcoes, JSON.stringify(padroes)); writeFileSync(envArq, ""); chmodSync(envArq, 0o600);
    if (m.pagina !== null) { writeFileSync(token, randomBytes(24).toString("hex")); chmodSync(token, 0o600); }
    const env = { ...process.env, HOME: casa, MODULO_ID: m.id, MODULO_PRODUTO: produto, MODULO_VERSAO: m.versao, MODULO_DIR: dir, MODULO_ENV: envArq, MODULO_OPCOES: opcoes, ...(m.pagina !== null ? { MODULO_PAGINA_TOKEN: token } : {}) };
    const rodar = (script) => { const r = spawnSync("bash", [`./${script}`], { cwd: join(raiz, m.pasta), env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: TETO_MS }); return { codigo: r.status, parou: r.error?.code === "ETIMEDOUT", saida: `${r.stdout ?? ""}${r.stderr ?? ""}` }; };
    const passo = (nome, ok, frase) => { passos.push({ nome, ok, frase }); return ok; };
    const script = (nome, arquivo) => { const r = rodar(arquivo); return passo(nome, r.codigo === 0, r.parou ? `${arquivo} não terminou em ${TETO_MS / 1000} s (o script não pode esperar o teclado)` : r.codigo === 0 ? ultima(r.saida) : `${arquivo} saiu com ${r.codigo}: ${ultima(r.saida) || "sem dizer o motivo na última linha"}`); };
    if (!script("instalar", m.instalar)) return passos;
    if (!script("instalar de novo (rodar duas vezes dá no mesmo)", m.instalar)) return passos;
    if (m.testar !== null) {
      const r = rodar(m.testar), fim = ultima(r.saida);
      passo("testar", r.codigo === 0 && /^teste=(ok|erro .+)$/.test(fim), r.codigo !== 0 ? `${m.testar} saiu com ${r.codigo}: o teste diz o resultado na última linha e sai com 0` : /^teste=(ok|erro .+)$/.test(fim) ? fim : `a última linha do ${m.testar} tem de ser teste=ok ou teste=erro <motivo>; veio ${JSON.stringify(fim.slice(0, 80))}`);
    }
    if (!script("desinstalar", m.desinstalar)) return passos;
    passo("o desinstalar deixa as credenciais e as opções", existsSync(envArq) && existsSync(opcoes), existsSync(envArq) && existsSync(opcoes) ? "MODULO_ENV e MODULO_OPCOES continuam na máquina" : `o ${m.desinstalar} apagou ${existsSync(envArq) ? "as opções (MODULO_OPCOES)" : "as credenciais (MODULO_ENV)"}: desligar não pode custar à pessoa o que ela preencheu`);
    if (!script("desinstalar de novo (funciona com o módulo já desligado)", m.desinstalar)) return passos;
    if (!script("instalar depois de desinstalar (o módulo liga de novo)", m.instalar)) return passos;
    script("desinstalar no fim", m.desinstalar);
    return passos;
  } finally { rmSync(casa, { recursive: true, force: true }); }
}

/** O ciclo de todos os módulos da pasta. Os que apontam para outro repositório (`repo`) são provados no repositório deles. */
export function ciclo(pasta) {
  const raiz = resolve(pasta);
  let json;
  try { json = JSON.parse(readFileSync(join(raiz, "modulos.json"), "utf8")); } catch (e) { return { ok: false, erro: `não li o modulos.json: ${e instanceof Error ? e.message : String(e)}`, modulos: [] }; }
  const lido = conferirModulos(json);
  if (lido.erro !== null) return { ok: false, erro: `${lido.erro} (rode o validar.mjs antes)`, modulos: [] };
  const modulos = lido.modulos.map((m) => ({ id: m.id, passos: cicloDoModulo(raiz, lido.produto, m, json.modulos.find((x) => x !== null && typeof x === "object" && x.id === m.id) ?? {}) }));
  return { ok: modulos.every((m) => m.passos.every((p) => p.ok)), erro: null, modulos };
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), r = ciclo(args.find((a) => !a.startsWith("--")) ?? ".");
  if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
  else {
    if (r.erro !== null) console.log(`✗ ${r.erro}`);
    for (const m of r.modulos) for (const p of m.passos) console.log(`${p.ok ? "✓" : "✗"} ${m.id}: ${p.nome}${p.frase ? ` · ${p.frase}` : ""}`);
    console.log(r.ok ? "✓ o ciclo do MBP fechou: instala, testa, desliga e liga de novo" : "✗ o ciclo do MBP não fechou");
  }
  process.exit(r.ok ? 0 : 1);
}
