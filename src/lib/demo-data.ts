// Données fictives du prototype (RG-20) : une équipe de volley, 1 coach, 12 joueurs.
// Fonction pure et déterministe : pas de Math.random ni de new Date() ici, l'heure vient de `now`.
// Importé par prisma/seed.ts (imports relatifs : le seed tourne hors de Next.js).

import { CGU_VERSION } from "./legal";
import { getSportTemplate } from "./stat-templates";

export const DEMO_EMAIL_DOMAIN = "demo.lucidd.test";

export function isDemoEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`);
}

type Role = "PLAYER" | "COACH";
type Value = 1 | 2 | 3 | 4 | 5;

export type DemoUser = {
  id: string;
  firstName: string;
  email: string;
  birthDate: Date;
  role: Role;
  cguAcceptedAt: Date;
  cguVersion: string;
  emailVerified: boolean;
};
export type DemoTeam = { id: string; name: string; sport: string; invitationCode: string };
export type DemoMember = { id: string; teamId: string; userId: string; joinedAt: Date };
export type DemoStatType = {
  id: string;
  teamId: string;
  name: string;
  code: string;
  mode: "COUNTER" | "SUCCESS";
  position: number;
  archived: boolean;
};
export type DemoSession = {
  id: string;
  teamId: string;
  type: "MATCH" | "TRAINING";
  date: Date;
  opponent: string | null;
  home: boolean | null;
  entryDoneAt: Date | null;
  callupsPublishedAt: Date | null;
};
export type DemoAttendance = { id: string; sessionId: string; playerId: string; status: "PRESENT" | "ABSENT"; answeredAt: Date };
export type DemoCallup = { id: string; sessionId: string; playerId: string; selected: boolean; justification: string | null };
export type DemoFeeling = {
  id: string;
  pseudonymId: string;
  sessionId: string;
  moment: "BEFORE" | "AFTER";
  fatigue: Value;
  pain: Value;
  stress: Value;
  motivation: Value;
  sleep: Value;
  comment: string | null;
  voiceKey: string | null;
  voiceSeconds: number | null;
  cyclePhase: "MENSTRUATION" | "AFTER_MENSTRUATION" | "OVULATION" | "BEFORE_MENSTRUATION" | null;
  createdAt: Date;
};
export type DemoSharing = {
  id: string;
  userId: string;
  teamId: string;
  globalMood: boolean;
  detail: boolean;
  comments: boolean;
  cycle: boolean;
  modifiedAt: Date;
};
export type DemoFeelingSettings = { pseudonymId: string; cycleEnabled: boolean };
export type DemoMentalConsent = { id: string; userId: string; pseudonymId: string; grantedAt: Date; textVersion: string };
export type DemoStatAction = {
  id: string;
  sessionId: string;
  playerId: string;
  statTypeId: string;
  result: "SUCCESS" | "FAILURE" | null;
  videoTime: null;
  createdAt: Date;
};
export type DemoMessage = { id: string; teamId: string; authorId: string; body: string; createdAt: Date };
export type DemoPlaySystem = { id: string; teamId: string; sessionId: string; title: string; fileKey: string; contentType: string; createdAt: Date };
export type DemoCoachReview = { id: string; sessionId: string; rating: number; comment: string | null; createdAt: Date };

export type DemoData = {
  users: DemoUser[];
  team: DemoTeam;
  members: DemoMember[];
  statTypes: DemoStatType[];
  sessions: DemoSession[];
  attendances: DemoAttendance[];
  callups: DemoCallup[];
  feelings: DemoFeeling[];
  sharing: DemoSharing[];
  feelingSettings: DemoFeelingSettings[];
  mentalConsents: DemoMentalConsent[];
  statActions: DemoStatAction[];
  message: DemoMessage;
  playSystems: DemoPlaySystem[];
  videos: { id: string; sessionId: string; fileKey: string; imageRightConfirmedAt: Date; importedAt: Date }[];
  coachReviews: DemoCoachReview[];
};

export const DEMO_TEAM_ID = "demo-team";
export const DEMO_COACH_ID = "demo-user-marc";
export const DEMO_TEAM_NAME = "Volley Club Démo";

const COACH_NAME = "Marc";
// 6 joueuses puis 6 joueurs : l'ordre est celui du sélecteur de profil.
const PLAYER_NAMES = ["Emma", "Léa", "Camille", "Inès", "Sarah", "Chloé", "Lucas", "Hugo", "Nathan", "Théo", "Maxime", "Yanis"];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function slug(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
const userId = (name: string) => `demo-user-${slug(name)}`;
const pseudonymId = (name: string) => `demo-pseudo-${slug(name)}`;

// PRNG à graine fixe (mulberry32).
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PARIS_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Paris",
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
});

function parisParts(date: Date) {
  const parts = Object.fromEntries(PARIS_PARTS.formatToParts(date).map((p) => [p.type, Number(p.value)]));
  return { year: parts.year, month: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute };
}

// Instant UTC d'une heure locale de Paris (gère l'heure d'été).
function parisToUtc(year: number, month: number, day: number, hour: number): Date {
  const guess = Date.UTC(year, month - 1, day, hour);
  const p = parisParts(new Date(guess));
  const asLocal = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return new Date(guess - (asLocal - guess));
}

const OPPONENTS = ["AS Villeneuve", "Volley Montreuil", "US Créteil Volley", "Stade Bagnolet", "VBC Pantin"];

// Non retenus par match passé (du plus ancien au plus récent) et justification.
const NOT_SELECTED: [string, string][][] = [
  [["Maxime", "On fait tourner l'effectif ce week-end."], ["Camille", "Adversaire grand : on a besoin de plus de bloc."]],
  [["Chloé", "Choix du coach pour ce match."], ["Hugo", "Pas assez d'entraînements cette semaine."]],
  [["Sarah", "On fait tourner l'effectif ce week-end."], ["Nathan", "Choix du coach pour ce match."]],
  [["Léa", "Adversaire grand : on a besoin de plus de bloc."], ["Yanis", "On fait tourner l'effectif ce week-end."]],
];

const COMMENTS_BEFORE = [
  "Bien dormi, prêt pour ce soir.",
  "Grosse journée au boulot.",
  "Hâte de jouer.",
  "Un peu stressé par le match.",
  "Je viens de finir les cours.",
];
const COMMENTS_AFTER = [
  "Content de ma réception.",
  "J'ai manqué de service.",
  "Bonne ambiance dans l'équipe.",
  "Je me suis senti lent.",
  "On a bien communiqué.",
];

const CYCLE_PLAYERS = ["Emma", "Camille", "Sarah"];
const CYCLE_PHASES = ["MENSTRUATION", "AFTER_MENSTRUATION", "OVULATION", "BEFORE_MENSTRUATION"] as const;

// Ressentis bas : 5 critères (fatigue, douleur, stress, motivation, sommeil), moyenne arrondie 2.
const LOW_VECTORS: Value[][] = [
  [2, 3, 2, 2, 2],
  [2, 2, 2, 3, 2],
  [3, 2, 2, 2, 2],
  [2, 2, 3, 2, 2],
];
// Lucas : sommeil 1 et stress 1, moyenne arrondie 2.
const LUCAS_LOW: Value[] = [3, 3, 1, 3, 1];

const clamp = (n: number): Value => Math.min(5, Math.max(2, Math.round(n))) as Value;

export function buildDemoData(now: Date): DemoData {
  const rand = mulberry32(20261209);
  const pick = <T>(list: T[]): T => list[Math.floor(rand() * list.length)];
  // Mélange déterministe (Fisher-Yates).
  const shuffle = <T>(list: T[]): T[] => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const baseDate = new Date("2026-12-01T09:00:00.000Z");

  // ---------- Comptes ----------
  const makeUser = (firstName: string, role: Role, birthYear: number): DemoUser => ({
    id: userId(firstName),
    firstName,
    email: `${slug(firstName)}@${DEMO_EMAIL_DOMAIN}`,
    birthDate: new Date(Date.UTC(birthYear, 2 + (birthYear % 9), 5 + (birthYear % 20))),
    role,
    cguAcceptedAt: baseDate,
    cguVersion: CGU_VERSION,
    emailVerified: true,
  });
  const users = [makeUser(COACH_NAME, "COACH", 1985), ...PLAYER_NAMES.map((name, i) => makeUser(name, "PLAYER", 1996 + i))];

  // ---------- Équipe et types de stats ----------
  const team: DemoTeam = { id: DEMO_TEAM_ID, name: DEMO_TEAM_NAME, sport: "volley", invitationCode: "DEMO00" };
  const members: DemoMember[] = users.map((user, i) => ({
    id: `demo-member-${slug(user.firstName)}`,
    teamId: team.id,
    userId: user.id,
    joinedAt: new Date(baseDate.getTime() + i * 60_000),
  }));
  const template = getSportTemplate("volley");
  if (!template) throw new Error("modele-volley-introuvable");
  const statTypes: DemoStatType[] = template.types.map((type, position) => ({
    id: `demo-stattype-${type.code.toLowerCase()}`,
    teamId: team.id,
    name: type.name,
    code: type.code,
    mode: type.mode,
    position,
    archived: false,
  }));

  // ---------- Séances ----------
  // Fenêtres de 7 jours : 4 passées (jusqu'à la veille) et la semaine à venir (à partir de demain).
  // Mardi et jeudi 19 h : entraînement. Samedi 15 h : match (heure de Paris).
  const today = parisParts(now);
  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const sessions: DemoSession[] = [];
  let matchCount = 0;
  const windows = [-4, -3, -2, -1, 1];
  for (const w of windows) {
    const label = w < 0 ? `p${-w}` : `f${w}`;
    const startOffset = w < 0 ? 7 * w : 1;
    let trainingIndex = 0;
    for (let d = 0; d < 7; d++) {
      const day = new Date(todayUtc + (startOffset + d) * DAY);
      const weekday = day.getUTCDay();
      if (weekday !== 2 && weekday !== 4 && weekday !== 6) continue;
      const isMatch = weekday === 6;
      const date = parisToUtc(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), isMatch ? 15 : 19);
      const past = w < 0;
      sessions.push({
        id: `demo-session-${label}-${isMatch ? "match" : `t${++trainingIndex}`}`,
        teamId: team.id,
        type: isMatch ? "MATCH" : "TRAINING",
        date,
        opponent: isMatch ? OPPONENTS[matchCount % OPPONENTS.length] : null,
        home: isMatch ? matchCount % 2 === 0 : null,
        entryDoneAt: isMatch && past ? new Date(date.getTime() + 2 * HOUR) : null,
        callupsPublishedAt: isMatch && past ? new Date(date.getTime() - 2 * DAY) : null,
      });
      if (isMatch) matchCount++;
    }
  }
  const pastSessions = sessions.filter((s) => s.date < now);
  const lastPast = pastSessions[pastSessions.length - 1];
  const pastMatches = pastSessions.filter((s) => s.type === "MATCH");
  const lastMatch = pastMatches[pastMatches.length - 1];

  // ---------- Convocations (matchs passés publiés, match à venir non publié) ----------
  const callups: DemoCallup[] = [];
  const notSelectedByMatch = new Map<string, Map<string, string>>();
  pastMatches.forEach((match, i) => {
    const out = new Map(NOT_SELECTED[i % NOT_SELECTED.length]);
    notSelectedByMatch.set(match.id, out);
    for (const name of PLAYER_NAMES) {
      const justification = out.get(name) ?? null;
      callups.push({
        id: `demo-callup-${match.id.replace("demo-session-", "")}-${slug(name)}`,
        sessionId: match.id,
        playerId: userId(name),
        selected: justification === null,
        justification,
      });
    }
  });

  // ---------- Présences ----------
  const attendances: DemoAttendance[] = [];
  const absent = new Set<string>(); // `${sessionId}|${playerId}`
  for (const session of sessions) {
    const isFuture = session.date >= now;
    const order = shuffle(PLAYER_NAMES);
    const absentCount = isFuture ? 2 : 1 + Math.floor(rand() * 2);
    const noAnswerCount = isFuture ? 3 : 1 + Math.floor(rand() * 2);
    // Lucas et Léa sont présents à la dernière séance passée (parcours « après » du ressenti).
    // Théo et Inès aussi (ressentis bas scénarisés), Inès également la séance d'avant.
    const protectedNames =
      session === lastPast ? ["Lucas", "Léa", "Théo", "Inès"] : session === pastSessions[pastSessions.length - 2] ? ["Inès"] : [];
    const candidates = order.filter((n) => !protectedNames.includes(n));
    const absentNames = candidates.slice(0, absentCount);
    const noAnswerNames = candidates.slice(absentCount, absentCount + noAnswerCount);
    for (const name of PLAYER_NAMES) {
      if (noAnswerNames.includes(name)) continue; // pas de ligne = pas de réponse
      const status = absentNames.includes(name) ? "ABSENT" : "PRESENT";
      if (status === "ABSENT") absent.add(`${session.id}|${userId(name)}`);
      const hoursBefore = 4 + Math.floor(rand() * 40);
      const answeredAt = isFuture
        ? new Date(now.getTime() - (1 + Math.floor(rand() * 30)) * HOUR)
        : new Date(session.date.getTime() - hoursBefore * HOUR);
      attendances.push({
        id: `demo-attendance-${session.id.replace("demo-session-", "")}-${slug(name)}`,
        sessionId: session.id,
        playerId: userId(name),
        status,
        answeredAt,
      });
    }
  }

  // ---------- Stats (matchs passés, joueurs retenus) ----------
  const statActions: DemoStatAction[] = [];
  const skill = new Map(PLAYER_NAMES.map((name) => [name, 0.5 + rand() * 0.15]));
  pastMatches.forEach((match, weekIndex) => {
    const out = notSelectedByMatch.get(match.id)!;
    for (const name of PLAYER_NAMES) {
      if (out.has(name)) continue;
      // Le taux de réussite progresse un peu d'un match à l'autre (EF-33).
      const p = Math.min(0.92, (skill.get(name) ?? 0.5) + weekIndex * 0.05);
      for (const type of statTypes) {
        const count = type.mode === "SUCCESS" ? 6 + Math.floor(rand() * 7) : Math.floor(rand() * (type.code === "FAU" ? 3 : 4));
        for (let i = 0; i < count; i++) {
          const result = type.mode === "SUCCESS" ? (rand() < p ? "SUCCESS" : "FAILURE") : null;
          statActions.push({
            id: `demo-action-${statActions.length + 1}`,
            sessionId: match.id,
            playerId: userId(name),
            statTypeId: type.id,
            result,
            videoTime: null,
            createdAt: new Date(match.date.getTime() + 2_000 * statActions.length),
          });
        }
      }
    }
  });

  // ---------- Ressentis ----------
  const feelings: DemoFeeling[] = [];
  const mood = new Map(PLAYER_NAMES.map((name) => [name, 3.4 + rand() * 0.7]));
  const lastTwo = pastSessions.slice(-2);
  const addFeeling = (name: string, session: DemoSession, moment: "BEFORE" | "AFTER", values: Value[] | null) => {
    const base = mood.get(name) ?? 3.6;
    const v = values ?? [0, 1, 2, 3, 4].map(() => clamp(base + (rand() * 2.4 - 1.4)));
    const offset = moment === "BEFORE" ? -(30 + Math.floor(rand() * 150)) * 60_000 : (60 + Math.floor(rand() * 120)) * 60_000;
    const withComment = rand() < 0.2;
    const comment = withComment ? pick(moment === "BEFORE" ? COMMENTS_BEFORE : COMMENTS_AFTER) : null;
    const cycleIndex = feelings.length % 4;
    feelings.push({
      id: `demo-feeling-${feelings.length + 1}`,
      pseudonymId: pseudonymId(name),
      sessionId: session.id,
      moment,
      fatigue: v[0] as Value,
      pain: v[1] as Value,
      stress: v[2] as Value,
      motivation: v[3] as Value,
      sleep: v[4] as Value,
      comment,
      voiceKey: null,
      voiceSeconds: null,
      cyclePhase: CYCLE_PLAYERS.includes(name) ? CYCLE_PHASES[cycleIndex] : null,
      createdAt: new Date(session.date.getTime() + offset),
    });
  };
  for (const session of pastSessions) {
    const isLast = session === lastPast;
    for (const name of PLAYER_NAMES) {
      if (absent.has(`${session.id}|${userId(name)}`)) continue;
      const inLastTwo = lastTwo.includes(session);
      let before: Value[] | null = null;
      let after: Value[] | null = null;
      let hasBefore = rand() < 0.88;
      let hasAfter = rand() < 0.82;
      if (name === "Inès" && inLastTwo) {
        // Trois derniers ressentis bas ou plus : filet de sécurité de son côté (non partagé).
        before = LOW_VECTORS[(isLast ? 0 : 1) % LOW_VECTORS.length];
        after = LOW_VECTORS[(isLast ? 2 : 3) % LOW_VECTORS.length];
        hasBefore = true;
        hasAfter = true;
      }
      if (name === "Théo" && isLast) {
        before = [3, 3, 3, 3, 3];
        after = LOW_VECTORS[1];
        hasBefore = true;
        hasAfter = true;
      }
      if (name === "Lucas" && isLast) {
        before = LUCAS_LOW;
        hasBefore = true;
        hasAfter = false; // pas de « après » : parcours à tester
      }
      if (name === "Léa" && isLast) {
        hasBefore = true;
        hasAfter = false;
      }
      if (hasBefore) addFeeling(name, session, "BEFORE", before);
      if (hasAfter) addFeeling(name, session, "AFTER", after);
    }
  }
  // EF-53 : deux notes vocales de démo, sur des joueurs qui partagent leurs commentaires.
  for (const [name, file] of [["Lucas", "demo/voix-1.mp3"], ["Emma", "demo/voix-2.mp3"]]) {
    const latest = feelings.findLast((f) => f.pseudonymId === pseudonymId(name));
    if (latest) Object.assign(latest, { voiceKey: file, voiceSeconds: 4 });
  }

  // ---------- Partage (rien par défaut : Inès n'a pas de ligne) ----------
  const share = (name: string, globalMood: boolean, detail: boolean, comments: boolean, cycle: boolean): DemoSharing => ({
    id: `demo-sharing-${slug(name)}`,
    userId: userId(name),
    teamId: team.id,
    globalMood,
    detail,
    comments,
    cycle,
    modifiedAt: now,
  });
  const sharing: DemoSharing[] = [
    share("Emma", true, true, true, true),
    share("Lucas", true, true, true, false),
    share("Hugo", false, true, false, false),
    share("Léa", true, false, false, false),
    share("Théo", true, false, false, false),
    share("Chloé", true, false, false, false),
    share("Sarah", false, false, true, false),
    share("Camille", false, false, false, false),
    share("Nathan", false, false, false, false),
    share("Maxime", false, false, false, false),
    share("Yanis", false, false, false, false),
  ];
  const feelingSettings: DemoFeelingSettings[] = CYCLE_PLAYERS.map((name) => ({ pseudonymId: pseudonymId(name), cycleEnabled: true }));
  const mentalConsents: DemoMentalConsent[] = PLAYER_NAMES.map((name) => ({
    id: `demo-consent-${slug(name)}`,
    userId: userId(name),
    pseudonymId: pseudonymId(name),
    grantedAt: now,
    textVersion: "prototype",
  }));

  // ---------- Message du coach et avis du coach ----------
  const message: DemoMessage = {
    id: "demo-message-1",
    teamId: team.id,
    authorId: DEMO_COACH_ID,
    body: "Beau travail ce week-end ! On garde la même énergie. Pense à répondre présent ou absent avant la séance.",
    createdAt: new Date(now.getTime() - DAY),
  };
  const matches = sessions.filter((s) => s.type === "MATCH");
  // Systèmes de jeu, un par match (les deux derniers et le prochain) : schémas fictifs dans public/demo/ (clés demo/, jamais envoyées au stockage).
  const playSystems: DemoPlaySystem[] = [
    { id: "demo-system-1", title: "Réception à 5", fileKey: "demo/systeme-1.png", contentType: "image/png", weeks: 1 },
    { id: "demo-system-2", title: "Rotation à 6", fileKey: "demo/systeme-2.png", contentType: "image/png", weeks: 2 },
    { id: "demo-system-3", title: "Placement sur le service adverse", fileKey: "demo/systeme-3.pdf", contentType: "application/pdf", weeks: 3 },
  ].map(({ weeks, ...system }, i) => ({ ...system, teamId: team.id, sessionId: matches[matches.length - 1 - i].id, createdAt: new Date(now.getTime() - weeks * 7 * DAY) }));
  const coachReviews: DemoCoachReview[] = [
    {
      id: "demo-coachreview-1",
      sessionId: lastMatch.id,
      rating: 4,
      comment: "Belle réception, on peut encore progresser au service.",
      createdAt: new Date(lastMatch.date.getTime() + 3 * HOUR),
    },
  ];

  // EF-42 : un clip fictif joint au dernier match joué (public/demo/, jamais envoyé au stockage).
  const videos = [
    {
      id: "demo-video-1",
      sessionId: lastMatch.id,
      fileKey: "demo/match-demo.mp4",
      imageRightConfirmedAt: new Date(lastMatch.date.getTime() + 4 * HOUR),
      importedAt: new Date(lastMatch.date.getTime() + 4 * HOUR),
    },
  ];

  return {
    videos,
    users,
    team,
    members,
    statTypes,
    sessions,
    attendances,
    callups,
    feelings,
    sharing,
    feelingSettings,
    mentalConsents,
    statActions,
    message,
    playSystems,
    coachReviews,
  };
}
