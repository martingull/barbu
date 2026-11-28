import { needsLearningReview, type LearningEvidence } from "./learningEvidence";

export type ReviewSkill = { id: string; title: string; action: string; positions: number };
export type ReviewDecision = { skillId: string; title: string; action: string; position: number; lessonAttempt: number; reviewAttempt: number };
export type ReviewResult = ReviewDecision & { clean: boolean };

export function planLearningReview(skills: readonly ReviewSkill[], evidence: LearningEvidence, completed: Record<string, boolean>): ReviewDecision[] {
  const seen = new Set<string>();
  const candidates = skills.filter(skill => {
    if (seen.has(skill.id) || !completed[skill.id] || !needsLearningReview(evidence[skill.id]) ||
      !Number.isSafeInteger(skill.positions) || skill.positions < 1) return false;
    seen.add(skill.id);
    return true;
  }).sort((a, b) => {
    const first = evidence[a.id].review ?? evidence[a.id], second = evidence[b.id].review ?? evidence[b.id];
    return first.correct / first.total - second.correct / second.total;
  });
  const plan: ReviewDecision[] = [];
  // Round-robin gives other weak skills a turn before repeating one topic.
  for (let round = 0; plan.length < 5 && round < 5; round++) {
    for (const skill of candidates) {
      if (round >= skill.positions || plan.length === 5) continue;
      const previous = evidence[skill.id];
      plan.push({ skillId: skill.id, title: skill.title, action: skill.action,
        position: ((previous.review?.nextPosition ?? 0) + round) % skill.positions, lessonAttempt: previous.attempts, reviewAttempt: previous.review?.attempts ?? 0 });
    }
  }
  return plan.length >= 3 ? plan : [];
}

export function recordLearningReview(evidence: LearningEvidence, decisions: readonly ReviewResult[]): LearningEvidence {
  if (decisions.length < 3 || decisions.length > 5) return evidence;
  const next = { ...evidence };
  for (const id of new Set(decisions.map(decision => decision.skillId))) {
    if (["__proto__", "constructor", "prototype"].includes(id)) continue;
    const skill = evidence[id], results = decisions.filter(decision => decision.skillId === id);
    // A reset or another lesson attempt invalidates a review already in flight.
    if (!skill || results.some(result => result.lessonAttempt !== skill.attempts || result.reviewAttempt !== (skill.review?.attempts ?? 0))) continue;
    next[id] = { ...skill, review: { attempts: (skill.review?.attempts ?? 0) + 1,
      correct: results.filter(result => result.clean).length, total: results.length,
      nextPosition: (skill.review?.nextPosition ?? 0) + results.length } };
  }
  return next;
}
