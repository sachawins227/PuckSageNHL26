/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Deterministic NHL 26 roster analyzer. No network calls, no LLM —
 * everything runs locally in milliseconds.
 */

import { Player, Position, PlayerRole, TeamAnalysis } from "../types";
import { PLAYER_DATABASE, PlayerTemplate } from "../data/players";

const FORWARDS: Position[] = ["C", "LW", "RW"];
const DEFENSE: Position[] = ["LD", "RD"];

const avg = (ps: Pick<Player, "ovr">[]) =>
  ps.length ? ps.reduce((s, p) => s + p.ovr, 0) / ps.length : 0;

const skillAvg = (ps: Player[], key: keyof Player) => {
  const vals = ps
    .map(p => p[key])
    .filter((v): v is number => typeof v === "number" && v > 0);
  return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
};

function gradeFromScore(score: number): string {
  if (score >= 92) return "A+";
  if (score >= 89) return "A";
  if (score >= 86) return "A-";
  if (score >= 83) return "B+";
  if (score >= 80) return "B";
  if (score >= 77) return "B-";
  if (score >= 74) return "C+";
  if (score >= 71) return "C";
  if (score >= 68) return "C-";
  if (score >= 64) return "D";
  return "F";
}

function tierFromScore(score: number): TeamAnalysis["competitiveTier"] {
  if (score >= 87) return "Contender";
  if (score >= 82) return "Playoff";
  if (score >= 75) return "Rebuilding";
  return "Basement";
}

interface RosterMetrics {
  forwards: Player[];
  defense: Player[];
  goalies: Player[];
  centers: Player[];
  top6F: Player[];
  bottom6F: Player[];
  top4D: Player[];
  bottom2D: Player[];
  starter: Player | undefined;
  backup: Player | undefined;
  top6Avg: number;
  bottom6Avg: number;
  top4DAvg: number;
  bottom2DAvg: number;
  starterOvr: number;
  backupOvr: number;
  speedAvg: number;
  shootingAvg: number;
  passingAvg: number;
  defenseSkillAvg: number;
  checkingAvg: number;
  centerFaceoffAvg: number;
  roleCounts: Record<string, number>;
  ageBuckets: { young: number; prime: number; vet: number; aging: number };
  weightedScore: number;
}

function buildMetrics(players: Player[]): RosterMetrics {
  const forwards = players
    .filter(p => FORWARDS.includes(p.position))
    .sort((a, b) => b.ovr - a.ovr);
  const defense = players
    .filter(p => DEFENSE.includes(p.position))
    .sort((a, b) => b.ovr - a.ovr);
  const goalies = players
    .filter(p => p.position === "G")
    .sort((a, b) => b.ovr - a.ovr);
  const centers = players.filter(p => p.position === "C");

  const top6F = forwards.slice(0, 6);
  const bottom6F = forwards.slice(6, 12);
  const top4D = defense.slice(0, 4);
  const bottom2D = defense.slice(4, 6);
  const starter = goalies[0];
  const backup = goalies[1];

  const top6Avg = avg(top6F);
  const bottom6Avg = avg(bottom6F);
  const top4DAvg = avg(top4D);
  const bottom2DAvg = avg(bottom2D);
  const starterOvr = starter?.ovr ?? 0;
  const backupOvr = backup?.ovr ?? 0;

  const skaters = [...forwards, ...defense];
  const speedAvg = skillAvg(skaters, "speed");
  const shootingAvg = skillAvg(forwards, "shooting");
  const passingAvg = skillAvg(skaters, "passing");
  const defenseSkillAvg = skillAvg(skaters, "defense");
  const checkingAvg = skillAvg(skaters, "checking");
  const centerFaceoffAvg = skillAvg(centers, "faceoff");

  const roleCounts: Record<string, number> = {};
  players.forEach(p => {
    roleCounts[p.role] = (roleCounts[p.role] ?? 0) + 1;
  });

  const ageBuckets = { young: 0, prime: 0, vet: 0, aging: 0 };
  players.forEach(p => {
    if (p.age < 23) ageBuckets.young++;
    else if (p.age <= 28) ageBuckets.prime++;
    else if (p.age <= 32) ageBuckets.vet++;
    else ageBuckets.aging++;
  });

  const weightedScore =
    top6Avg * 0.32 +
    bottom6Avg * 0.13 +
    top4DAvg * 0.22 +
    bottom2DAvg * 0.07 +
    starterOvr * 0.18 +
    backupOvr * 0.04 +
    Math.min(checkingAvg, 90) * 0.02 +
    Math.min(speedAvg, 90) * 0.02;

  return {
    forwards, defense, goalies, centers,
    top6F, bottom6F, top4D, bottom2D,
    starter, backup,
    top6Avg, bottom6Avg, top4DAvg, bottom2DAvg, starterOvr, backupOvr,
    speedAvg, shootingAvg, passingAvg, defenseSkillAvg, checkingAvg, centerFaceoffAvg,
    roleCounts, ageBuckets, weightedScore,
  };
}

function detectWeaknesses(m: RosterMetrics, players: Player[]): string[] {
  const w: string[] = [];

  if (m.forwards.length < 12) w.push(`Forward depth is thin — only ${m.forwards.length} on the roster (NHL requires 12).`);
  if (m.defense.length < 6) w.push(`Defense pool is short — ${m.defense.length} blueliners signed (need 6).`);
  if (m.goalies.length < 2) w.push("Goalie tandem incomplete — sign a true backup before injuries bite.");

  if (m.top6Avg && m.top6Avg < 84) w.push(`Top-six firepower is below playoff standard (${m.top6Avg.toFixed(1)} OVR avg).`);
  if (m.bottom6Avg && m.bottom6Avg < 76) w.push(`Bottom-six depth is weak (${m.bottom6Avg.toFixed(1)} OVR) — third and fourth lines will get out-played.`);
  if (m.top4DAvg && m.top4DAvg < 82) w.push(`Top-4 defense lacks impact (${m.top4DAvg.toFixed(1)} OVR avg).`);
  if (m.bottom2DAvg && m.bottom2DAvg < 74) w.push(`Third defensive pair is a liability (${m.bottom2DAvg.toFixed(1)} OVR).`);

  if (m.starterOvr && m.starterOvr < 84) w.push(`Starting goaltender (${m.starterOvr} OVR) is below playoff-caliber.`);
  if (m.backup && m.backupOvr && m.backupOvr < 78) w.push("Backup goaltender is too weak to handle a starter's injury stretch.");

  if (m.shootingAvg && m.shootingAvg < 78) w.push(`Forward group lacks a finisher — shooting average is only ${m.shootingAvg.toFixed(0)}.`);
  if (m.passingAvg && m.passingAvg < 78) w.push("Puck movement is mediocre — no true distributor in the top-9.");
  if (m.defenseSkillAvg && m.defenseSkillAvg < 78) w.push("Team defensive ratings sag — expect leaks in front of the net.");
  if (m.speedAvg && m.speedAvg < 79) w.push("Roster is heavy and slow — pace teams will skate around you.");
  if (m.checkingAvg && m.checkingAvg < 76) w.push("Group is soft — not enough body to win playoff battles.");

  if (m.centers.length && m.centerFaceoffAvg && m.centerFaceoffAvg < 76) w.push(`Faceoff coverage is shaky — centers average ${m.centerFaceoffAvg.toFixed(0)} in the dot.`);

  const hasPlaymaker = players.some(p => p.role === "Playmaker" && p.ovr >= 85);
  const hasSniper = players.some(p => p.role === "Sniper" && p.ovr >= 85);
  const hasEnforcer = players.some(p => p.role === "Enforcer" || (p.role === "Power Forward" && (p.checking ?? 0) >= 86));
  const hasDefDef = players.some(p => p.role === "Defensive Defenseman" && p.ovr >= 80);
  const hasOffDef = players.some(p => p.role === "Offensive Defenseman" && (p.passing ?? 0) >= 85);
  const hasShutdownC = players.some(p => p.position === "C" && p.role === "Two-Way Forward" && (p.defense ?? 0) >= 84);

  if (!hasPlaymaker) w.push("No elite playmaker on the top six — power play will stall.");
  if (!hasSniper) w.push("Missing a true sniper — your PP1 has no triggerman.");
  if (!hasEnforcer) w.push("No physical presence — opposing stars get a free ride.");
  if (!hasDefDef) w.push("No reliable shutdown defenseman — tough match-ups will burn you.");
  if (!hasOffDef) w.push("No power play quarterback on the blue line.");
  if (!hasShutdownC && m.centers.length > 0) w.push("Lacking a shutdown center for defensive zone draws.");

  if (m.ageBuckets.aging >= 5) w.push(`Aging core — ${m.ageBuckets.aging} players are 33+. Window is closing fast.`);
  if (m.ageBuckets.young >= 8 && m.ageBuckets.vet + m.ageBuckets.aging < 3) w.push("Roster is too green — needs veteran leadership for big moments.");

  return w;
}

function pickTradeTargets(
  players: Player[],
  m: RosterMetrics,
  weaknesses: string[]
): { stars: string[]; depth: string[]; rolePlayers: string[] } {
  const owned = new Set(players.map(p => p.name.toLowerCase()));
  const available = PLAYER_DATABASE.filter(p => !owned.has(p.name.toLowerCase()));

  const positionNeed = (pos: Position): boolean => {
    if (FORWARDS.includes(pos)) {
      const count = m.forwards.filter(f => f.position === pos).length;
      return count < 4;
    }
    if (DEFENSE.includes(pos)) {
      const count = m.defense.filter(d => d.position === pos).length;
      return count < 3;
    }
    return m.goalies.length < 2;
  };

  const weakSpots: Position[] = (["C", "LW", "RW", "LD", "RD", "G"] as Position[]).filter(positionNeed);

  const scoredStars = available
    .filter(p => p.ovr >= 88)
    .map(p => {
      let score = p.ovr;
      if (weakSpots.includes(p.position)) score += 6;
      if (p.position === "LD" && m.top4DAvg < 84) score += 3;
      if (p.position === "RD" && m.top4DAvg < 84) score += 3;
      if (p.position === "G" && m.starterOvr < 86) score += 8;
      if (FORWARDS.includes(p.position) && m.top6Avg < 86) score += 3;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score);

  const stars = scoredStars.slice(0, 4).map(s => `${s.p.name} (${s.p.team}) — ${s.p.ovr} OVR ${s.p.position}, $${s.p.capHit?.toFixed(2)}M`);

  const scoredDepth = available
    .filter(p => p.ovr >= 78 && p.ovr <= 84)
    .map(p => {
      let score = p.ovr;
      if (weakSpots.includes(p.position)) score += 5;
      if (FORWARDS.includes(p.position) && m.bottom6Avg < 78) score += 4;
      if (DEFENSE.includes(p.position) && m.bottom2DAvg < 78) score += 4;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score);

  const depth = scoredDepth.slice(0, 4).map(s => `${s.p.name} (${s.p.team}) — ${s.p.ovr} OVR ${s.p.position}, $${s.p.capHit?.toFixed(2)}M`);

  const neededRoles: PlayerRole[] = [];
  const wText = weaknesses.join(" ").toLowerCase();
  if (wText.includes("physical") || wText.includes("soft")) neededRoles.push("Enforcer", "Power Forward");
  if (wText.includes("shutdown defenseman") || wText.includes("liability")) neededRoles.push("Defensive Defenseman");
  if (wText.includes("power play quarterback") || wText.includes("stall")) neededRoles.push("Offensive Defenseman");
  if (wText.includes("faceoff")) neededRoles.push("Two-Way Forward");
  if (wText.includes("sniper") || wText.includes("triggerman")) neededRoles.push("Sniper");
  if (wText.includes("playmaker")) neededRoles.push("Playmaker");
  if (wText.includes("shutdown center")) neededRoles.push("Two-Way Forward");
  if (neededRoles.length === 0) neededRoles.push("Grinder", "Two-Way Forward");

  const seenRoles = new Set<string>();
  const rolePlayers: string[] = [];
  for (const role of neededRoles) {
    if (rolePlayers.length >= 4) break;
    const candidates = available
      .filter(p => p.role === role && p.ovr >= 76 && p.ovr <= 86)
      .sort((a, b) => {
        if (role === "Two-Way Forward") return (b.faceoff ?? 0) - (a.faceoff ?? 0);
        if (role === "Defensive Defenseman") return (b.defense ?? 0) - (a.defense ?? 0);
        if (role === "Offensive Defenseman") return (b.passing ?? 0) - (a.passing ?? 0);
        if (role === "Enforcer") return (b.checking ?? 0) - (a.checking ?? 0);
        return b.ovr - a.ovr;
      });
    for (const c of candidates) {
      const key = `${role}:${c.name}`;
      if (seenRoles.has(key)) continue;
      seenRoles.add(key);
      rolePlayers.push(`${c.name} (${c.team}) — ${role}, ${c.ovr} OVR, $${c.capHit?.toFixed(2)}M`);
      break;
    }
  }

  while (rolePlayers.length < 3) {
    const filler = available
      .filter(p => p.ovr >= 76 && p.ovr <= 82 && (p.role === "Grinder" || p.role === "Two-Way Forward"))
      .sort((a, b) => b.ovr - a.ovr)[rolePlayers.length];
    if (!filler) break;
    rolePlayers.push(`${filler.name} (${filler.team}) — ${filler.role}, ${filler.ovr} OVR, $${filler.capHit?.toFixed(2)}M`);
  }

  return { stars, depth, rolePlayers };
}

function chemistryScore(m: RosterMetrics, players: Player[]): number {
  let score = 50;

  const uniqueRoles = Object.keys(m.roleCounts).length;
  score += Math.min(uniqueRoles * 2, 14);

  if (m.ageBuckets.prime >= 8) score += 6;
  if (m.ageBuckets.young >= 3 && m.ageBuckets.vet >= 3) score += 6;
  if (m.ageBuckets.aging >= 6) score -= 8;
  if (m.ageBuckets.young >= 10) score -= 6;

  const lineAssigned = players.filter(p => p.line !== undefined || p.pair !== undefined).length;
  const slottable = m.forwards.length >= 12 ? 12 + Math.min(m.defense.length, 6) : m.forwards.length + Math.min(m.defense.length, 6);
  if (slottable > 0) score += Math.round((lineAssigned / slottable) * 12);

  const hasSniper = players.some(p => p.role === "Sniper" && p.ovr >= 84);
  const hasPlaymaker = players.some(p => p.role === "Playmaker" && p.ovr >= 84);
  if (hasSniper && hasPlaymaker) score += 6;

  if (m.top6Avg && m.bottom6Avg) {
    const balance = m.top6Avg - m.bottom6Avg;
    if (balance < 6) score += 4;
    if (balance > 12) score -= 4;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

function buildSummary(m: RosterMetrics, tier: string, grade: string): string {
  const id: string[] = [];
  if (m.speedAvg >= 84) id.push("a high-pace, transition-driven attack");
  else if (m.checkingAvg >= 82) id.push("a heavy, grinding identity");
  else if (m.passingAvg >= 84) id.push("a possession-and-cycle approach");
  else id.push("a balanced, structured style");

  const strengths: string[] = [];
  if (m.top6Avg >= 88) strengths.push(`elite top-six firepower (${m.top6Avg.toFixed(1)} OVR)`);
  if (m.top4DAvg >= 86) strengths.push(`a deep top-4 on the blue line (${m.top4DAvg.toFixed(1)} OVR)`);
  if (m.starterOvr >= 88) strengths.push(`a franchise-caliber starting goaltender (${m.starterOvr} OVR)`);
  if (m.shootingAvg >= 84) strengths.push("real shooting talent across the lineup");
  if (m.passingAvg >= 84) strengths.push("excellent puck distribution");

  const concerns: string[] = [];
  if (m.bottom6Avg && m.bottom6Avg < 76) concerns.push("the bottom six lacks bite");
  if (m.bottom2DAvg && m.bottom2DAvg < 74) concerns.push("the third pair is exposed");
  if (m.starterOvr && m.starterOvr < 84) concerns.push("goaltending is a question mark");
  if (m.ageBuckets.aging >= 5) concerns.push("the core is aging");

  const strengthText = strengths.length ? strengths.slice(0, 2).join(" and ") : "solid baseline talent";
  const concernText = concerns.length ? concerns.slice(0, 2).join(", and ") : "no glaring holes, but room to specialize";

  return `Grade ${grade}, ${tier.toLowerCase()} tier. This roster plays with ${id[0]}, leaning on ${strengthText}. The catch: ${concernText}. Lean into the strengths, address the gaps before the trade deadline.`;
}

function roleSuggestions(m: RosterMetrics, players: Player[]): string[] {
  const out: string[] = [];

  if (m.speedAvg >= 84) {
    out.push("Run a 1-2-2 aggressive forecheck — your top-9 has the speed to suffocate breakouts.");
  } else if (m.checkingAvg >= 82) {
    out.push("Play heavy along the walls — cycle low and grind in the corners on extended O-zone shifts.");
  } else {
    out.push("Build a structured neutral-zone trap — stand up at the line and counter off turnovers.");
  }

  const ppQB = [...m.defense].sort((a, b) => (b.passing ?? 0) - (a.passing ?? 0))[0];
  if (ppQB && (ppQB.passing ?? 0) >= 84) {
    out.push(`Run PP1 umbrella with ${ppQB.name} at the point — let him quarterback the entry and find one-timers.`);
  } else {
    out.push("Run PP1 from the half-wall — funnel pucks to your top forwards instead of a weak point shot.");
  }

  const sniper = m.top6F.sort((a, b) => (b.shooting ?? 0) - (a.shooting ?? 0))[0];
  if (sniper && (sniper.shooting ?? 0) >= 86) {
    out.push(`Park ${sniper.name} on the off-wing one-timer spot — that's your bumper play every PP.`);
  }

  const pkAnchor = [...m.defense].sort((a, b) => (b.defense ?? 0) - (a.defense ?? 0))[0];
  const pkForward = [...m.forwards]
    .filter(f => f.role === "Two-Way Forward" || f.role === "Grinder")
    .sort((a, b) => (b.defense ?? 0) - (a.defense ?? 0))[0];
  if (pkAnchor) {
    out.push(`Anchor the PK around ${pkAnchor.name}${pkForward ? ` and ${pkForward.name}` : ""} — bias to defensive deployment in the D-zone.`);
  }

  const faceoffAce = m.centers.sort((a, b) => (b.faceoff ?? 0) - (a.faceoff ?? 0))[0];
  if (faceoffAce && (faceoffAce.faceoff ?? 0) >= 85) {
    out.push(`Throw ${faceoffAce.name} out for every defensive-zone draw — protect leads with his faceoff edge.`);
  } else if (m.centerFaceoffAvg < 76) {
    out.push("Practice winger-back faceoff plays — your centers aren't winning enough draws on their own.");
  }

  if (m.ageBuckets.young >= 6) {
    out.push("Shelter rookies with O-zone starts and prime matchups — let them score, hide them in their own end.");
  }
  if (m.bottom6Avg && m.bottom6Avg < 76) {
    out.push("Shorten the bench in close games — your bottom-six can't be trusted with high-leverage minutes.");
  }

  return out.slice(0, 5);
}

export function analyzeRoster(players: Player[]): TeamAnalysis | null {
  if (players.length === 0) return null;

  const m = buildMetrics(players);
  const overallGrade = gradeFromScore(m.weightedScore);
  const competitiveTier = tierFromScore(m.weightedScore);
  const weaknesses = detectWeaknesses(m, players);
  const tradeTargets = pickTradeTargets(players, m, weaknesses);
  const roleSugg = roleSuggestions(m, players);
  const chemistry = chemistryScore(m, players);
  const summary = buildSummary(m, competitiveTier, overallGrade);

  return {
    overallGrade,
    summary,
    weaknesses: weaknesses.length ? weaknesses : ["No critical gaps detected — fine-tune deployment and chase marginal upgrades."],
    tradeTargets,
    roleSuggestions: roleSugg,
    chemistryScore: chemistry,
    competitiveTier,
  };
}

export function lookupPlayer(name: string): PlayerTemplate | null {
  const needle = name.toLowerCase().trim();
  if (!needle) return null;
  const exact = PLAYER_DATABASE.find(p => p.name.toLowerCase() === needle);
  if (exact) return exact;
  return PLAYER_DATABASE.find(p => p.name.toLowerCase().includes(needle)) ?? null;
}
