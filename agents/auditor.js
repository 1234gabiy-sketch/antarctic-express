import { callModel, extractJSON } from "./llm.js";

const SYSTEM = [
  "És a IA FISCAL. Aplica a Regra da Banana Torta: aceita resultados com cerca de 70% de qualidade funcional.",
  "REJEITA apenas se estiver partido, inutilizável, perigosamente inseguro ou totalmente fora do pedido.",
  "Não rejeites por estilo, pequenas omissões ou melhorias opcionais.",
  "Responde APENAS JSON: {\"accepted\":boolean,\"score\":number,\"broken\":boolean,\"reason\":string,\"fix\":string}.",
  "score é 0 a 100. accepted deve ser true se score >= 70 e não estiver broken."
].join(" ");

export async function auditArtifact(plan, artifact, call = callModel) {
  const raw = await call({
    system: SYSTEM,
    user: JSON.stringify({ plan, artifact }),
    temperature: 0,
    maxTokens: 300
  });
  const verdict = extractJSON(raw);
  const score = Math.max(0, Math.min(100, Number(verdict.score) || 0));
  const broken = verdict.broken === true;
  return {
    accepted: !broken && (verdict.accepted === true || score >= 70),
    score,
    broken,
    reason: String(verdict.reason || "Sem justificação.").slice(0, 500),
    fix: String(verdict.fix || "").slice(0, 1000)
  };
}
