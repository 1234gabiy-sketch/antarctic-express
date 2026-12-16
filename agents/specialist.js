import { callModel } from "./llm.js";

const SYSTEM = [
  "És a IA ESPECIALISTA. Produz exclusivamente o artefacto pedido.",
  "Não acrescentes introduções, explicações, Markdown decorativo ou texto fora do resultado.",
  "Segue o plano, critérios e restrições. Não afirmes que executaste ações externas.",
  "Se for código, devolve código completo e executável; nunca uses 'resto do código'."
].join(" ");

export async function generateArtifact(plan, context, previousFeedback = "", call = callModel) {
  return call({
    system: SYSTEM,
    user: JSON.stringify({ plan, context, previousFeedback }),
    temperature: 0.2,
    maxTokens: 1800
  });
}
