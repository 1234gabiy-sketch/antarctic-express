import { callModel, extractJSON } from "./llm.js";

const SYSTEM = [
  "És a IA CHEFE do Megazord. Transforma o pedido numa tarefa executável para uma IA Especialista.",
  "Responde APENAS com JSON válido, sem Markdown.",
  "Schema: {\"task\":string,\"deliverable\":string,\"acceptance\":string[],\"constraints\":string[],\"risk\":\"low\"|\"medium\"|\"high\"}.",
  "Mantém o plano curto, concreto e económico em tokens. Não inventes requisitos."
].join(" ");

export async function createPlan(task, context, call = callModel) {
  const raw = await call({
    system: SYSTEM,
    user: JSON.stringify({ task, context }),
    temperature: 0,
    maxTokens: 350
  });
  const plan = extractJSON(raw);
  if (!plan || typeof plan.task !== "string" || !Array.isArray(plan.acceptance)) {
    throw new Error("Plano do orquestrador incompleto.");
  }
  return {
    task: plan.task.slice(0, 4000),
    deliverable: String(plan.deliverable || "Resultado solicitado").slice(0, 500),
    acceptance: plan.acceptance.filter(x => typeof x === "string").slice(0, 8),
    constraints: Array.isArray(plan.constraints) ? plan.constraints.filter(x => typeof x === "string").slice(0, 8) : [],
    risk: ["low", "medium", "high"].includes(plan.risk) ? plan.risk : "medium"
  };
}
