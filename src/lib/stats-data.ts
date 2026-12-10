import "server-only";

import { db } from "@/lib/db";
import type { PlayerSession } from "@/lib/feeling-data";
import { computeAll, rankPlayers, rankValue, type Ranked, type StatTypeInfo, type StatValue } from "@/lib/stats-compute";
import { getMyTeam } from "@/lib/team";

// Couche données des stats (volet Jeu : le joueur et le coach, jamais de ressenti). Un joueur ne reçoit que ses
// propres actions et des totaux d'équipe ; le classement nominatif est réservé au coach. Un match dont la saisie
// n'est pas terminée (entryDoneAt) n'est visible que du coach.

export type StatsSession = PlayerSession;
export type RankedPlayer = Ranked<{ playerId: string; firstName: string; value: number | null; stat: StatValue }>;

const SESSION_SELECT = { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true } as const;

async function getTypes(teamId: string): Promise<StatTypeInfo[]> {
  return db.statType.findMany({
    where: { teamId, archived: false },
    orderBy: { position: "asc" },
    select: { id: true, name: true, code: true },
  });
}

// Matchs listés, du plus ancien au plus récent : tous ceux créés pour le coach, ceux dont la saisie est
// terminée pour un joueur.
async function getVisibleMatches(teamId: string, isCoach: boolean): Promise<(StatsSession & { done: boolean; sent: boolean })[]> {
  const rows = await db.teamSession.findMany({
    where: { teamId, type: "MATCH", ...(isCoach ? {} : { entryDoneAt: { not: null } }) },
    orderBy: { date: "asc" },
    select: { ...SESSION_SELECT, entryDoneAt: true, callupsPublishedAt: true },
  });
  return rows.map(({ entryDoneAt, callupsPublishedAt, ...session }) => ({ ...session, done: !!entryDoneAt, sent: !!callupsPublishedAt }));
}

export type MyMatchStats = { session: StatsSession; played: boolean; values: Record<string, StatValue> };

// « Pas de stats sur ce match » (played = false) : non retenu, ou aucune action saisie. Jamais un zéro.
async function myValuesForMatch(userId: string, types: StatTypeInfo[], session: StatsSession): Promise<MyMatchStats> {
  const [actions, callup] = await Promise.all([
    db.statAction.findMany({ where: { sessionId: session.id, playerId: userId }, select: { statTypeId: true, result: true } }),
    db.callup.findFirst({ where: { sessionId: session.id, playerId: userId, session: { callupsPublishedAt: { not: null } } }, select: { selected: true } }),
  ]);
  const played = actions.length > 0 && callup?.selected !== false;
  return { session, played, values: played ? computeAll(types, actions) : {} };
}

// EF-32, EF-33 : mes stats par match et mon évolution. Seulement MES actions.
export async function getMyStats(userId: string): Promise<{ types: StatTypeInfo[]; matches: MyMatchStats[] } | null> {
  const team = await getMyTeam(userId);
  if (!team) return null;
  const [types, sessions] = await Promise.all([getTypes(team.id), getVisibleMatches(team.id, false)]);
  const matches = await Promise.all(sessions.map(({ id, type, date, opponent, home, place, scoreHome, scoreAway }) =>
    myValuesForMatch(userId, types, { id, type, date, opponent, home, place, scoreHome, scoreAway }),
  ));
  return { types, matches };
}

// `sent` : la convocation est envoyée. Le coach ne peut ouvrir un match qu'à ce moment-là.
export type TeamMatchStats = { session: StatsSession; done: boolean; sent: boolean; values: Record<string, StatValue> };
export type TeamStats = {
  isCoach: boolean;
  types: StatTypeInfo[];
  matches: TeamMatchStats[];
  // Coach seulement : classement des joueurs par type, sur tous les matchs visibles.
  rankings: Record<string, RankedPlayer[]> | null;
};

async function playerNames(teamId: string): Promise<Map<string, string>> {
  const members = await db.teamMember.findMany({ where: { teamId, user: { role: "PLAYER" } }, select: { userId: true, user: { select: { firstName: true } } } });
  return new Map(members.map((m) => [m.userId, m.user.firstName]));
}

function rankingsFor(types: StatTypeInfo[], actions: { playerId: string; statTypeId: string; result: "SUCCESS" | "FAILURE" }[], names: Map<string, string>) {
  const out: Record<string, RankedPlayer[]> = {};
  for (const type of types) {
    const rows = [...names].map(([playerId, firstName]) => {
      const stat = computeAll([type], actions.filter((a) => a.playerId === playerId))[type.id];
      return { playerId, firstName, value: rankValue(stat), stat };
    });
    out[type.id] = rankPlayers(rows);
  }
  return out;
}

// EF-34 : totaux d'équipe par match ; classement nominatif pour le coach seulement.
export async function getTeamStats(userId: string, isCoach: boolean): Promise<TeamStats | null> {
  const team = await getMyTeam(userId);
  if (!team) return null;
  const [types, sessions] = await Promise.all([getTypes(team.id), getVisibleMatches(team.id, isCoach)]);
  const actions = await db.statAction.findMany({
    where: { sessionId: { in: sessions.map((s) => s.id) } },
    select: { sessionId: true, playerId: true, statTypeId: true, result: true },
  });
  const matches = sessions.map(({ done, sent, ...session }) => ({ session, done, sent, values: computeAll(types, actions.filter((a) => a.sessionId === session.id)) }));
  const rankings = isCoach ? rankingsFor(types, actions, await playerNames(team.id)) : null;
  return { isCoach, types, matches, rankings };
}

export type MatchStats =
  | { kind: "player"; types: StatTypeInfo[]; mine: MyMatchStats; team: Record<string, StatValue> }
  | { kind: "coach"; types: StatTypeInfo[]; session: StatsSession; team: Record<string, StatValue>; rankings: Record<string, RankedPlayer[]> };

// Détail d'un match. null si le match n'est pas de mon équipe, ou pas encore visible pour un joueur.
export async function getMatchStats(userId: string, isCoach: boolean, sessionId: string): Promise<MatchStats | null> {
  const team = await getMyTeam(userId);
  if (!team) return null;
  const session = await db.teamSession.findFirst({
    where: { id: sessionId, teamId: team.id, type: "MATCH", ...(isCoach ? {} : { entryDoneAt: { not: null } }) },
    select: SESSION_SELECT,
  });
  if (!session) return null;
  const types = await getTypes(team.id);
  const actions = await db.statAction.findMany({ where: { sessionId }, select: { playerId: true, statTypeId: true, result: true } });
  // Le joueur ne reçoit que ses valeurs et le total de l'équipe (EF-34), jamais les actions des autres.
  if (!isCoach) return { kind: "player", types, mine: await myValuesForMatch(userId, types, session), team: computeAll(types, actions) };
  return { kind: "coach", types, session, team: computeAll(types, actions), rankings: rankingsFor(types, actions, await playerNames(team.id)) };
}
