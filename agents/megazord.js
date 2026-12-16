import { createPlan } from "./orchestrator.js";
import { generateArtifact } from "./specialist.js";
import { auditArtifact } from "./auditor.js";

export const MAX_ATTEMPTS = 3;

export async function runMegazord({ task, context = "" }, deps = {}) {
  const plan = await (deps.createPlan || createPlan)(task, context);
  const specialist = deps.generateArtifact || generateArtifact;
  const auditor = deps.auditArtifact || auditArtifact;
  let best = null;
  let lastVerdict = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const artifact = await specialist(plan, context, lastVerdict?.fix || "");
    const verdict = await auditor(plan, artifact);
    const candidate = { artifact, verdict, attempt };

    if (!best || verdict.score > best.verdict.score) best = candidate;
    lastVerdict = verdict;

    if (verdict.accepted) {
      return {
        status: "accepted",
        plan,
        artifact,
        quality: verdict.score,
        attempts: attempt,
        audit: verdict
      };
    }
  }

  return {
    status: "fallback",
    plan,
    artifact: best?.artifact || "Fallback: não foi possível gerar um resultado.",
    quality: best?.verdict.score || 0,
    attempts: MAX_ATTEMPTS,
    audit: best?.verdict || lastVerdict,
    fallbackUsed: true
  };
}
