<script lang="ts">
  import MatchProgressionResult from "../../components/MatchProgressionResult.svelte";
  import { barbuContractPerformance, barbuMatchPerformance } from "../../domain/barbuAchievements";
  import type { BarbuSession, BarbuHandResult } from "../../domain/barbuSession";
  import type { MatchMilestone } from "../../domain/matchRecords";
  import { barbuContractAchievements, barbuMatchAchievements, barbuMilestonePresentation } from "./barbuProgression";
  import { opponentMatchReaction } from "../../presentation/opponentReactions";
  let { session, result, milestone, completedChallenges = [] }: {
    session: BarbuSession; result?: BarbuHandResult; milestone?: MatchMilestone; completedChallenges?: string[];
  } = $props();
  let match = $derived(barbuMatchPerformance(session));
  let contract = $derived(result ? barbuContractPerformance(result) : undefined);
</script>

<MatchProgressionResult profile={session.opponentProfile}
  celebration={match && milestone ? barbuMilestonePresentation(milestone, session.opponentProfile) : undefined}
  completedChallenges={match ? completedChallenges : []}
  reaction={match ? opponentMatchReaction(session.opponentProfile, match.sharedFirst ? "tie" : match.won ? "win" : "loss")
    : contract?.strong ? "A strong result for this contract." : contract?.good ? "Well played. Make the next contract count." : "Keep the objective in mind for the next deal."}
  achievement={match ? barbuMatchAchievements(match) : contract ? barbuContractAchievements(contract) : undefined} />
