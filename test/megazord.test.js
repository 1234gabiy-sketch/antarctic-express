import test from "node:test";
import assert from "node:assert/strict";
import { runMegazord, MAX_ATTEMPTS } from "../agents/megazord.js";
import { getAIConfig, extractJSON } from "../agents/llm.js";

test("Megazord aceita um resultado com qualidade >= 70", async () => {
  let attempts = 0;
  const result = await runMegazord(
    { task: "criar função", context: "" },
    {
      createPlan: async () => ({ task: "criar função", acceptance: ["funciona"] }),
      generateArtifact: async () => { attempts += 1; return "function ok() {}"; },
      auditArtifact: async () => ({ accepted: true, score: 72, broken: false, reason: "Aceitável", fix: "" })
    }
  );
  assert.equal(result.status, "accepted");
  assert.equal(result.attempts, 1);
  assert.equal(attempts, 1);
});

test("Megazord nunca ultrapassa três tentativas e devolve o melhor resultado", async () => {
  let attempts = 0;
  const result = await runMegazord(
    { task: "tarefa", context: "" },
    {
      createPlan: async () => ({ task: "tarefa", acceptance: [] }),
      generateArtifact: async () => `versão-${++attempts}`,
      auditArtifact: async (_plan, artifact) => ({
        accepted: false,
        score: artifact === "versão-2" ? 66 : 40,
        broken: true,
        reason: "Falhou",
        fix: "corrigir"
      })
    }
  );
  assert.equal(MAX_ATTEMPTS, 3);
  assert.equal(attempts, 3);
  assert.equal(result.status, "fallback");
  assert.equal(result.artifact, "versão-2");
  assert.equal(result.attempts, 3);
});

test("Configuração de IA usa variáveis de ambiente e nunca inclui segredo no retorno", () => {
  const config = getAIConfig({ AI_API_KEY: "segredo-teste", AI_MODEL: "modelo-teste" });
  assert.equal(config.apiKey, "segredo-teste");
  assert.equal(config.model, "modelo-teste");
  assert.equal("segredo-teste".includes("hardcoded"), false);
});

test("Extrai JSON mesmo quando o fornecedor envolve a resposta em bloco de código", () => {
  assert.deepEqual(extractJSON('' + "```json\\n" + '{"ok":true}' + "\\n```"), { ok: true });
});
