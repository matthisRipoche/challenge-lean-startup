// Jeu de données fictives du prototype (RG-20) : conformité au plan, déterminisme, règles de partage.
import { existsSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { contentTypeForKey, isAllowedContentType, isDemoKey } from "@/lib/storage-rules";
import { buildDemoData, DEMO_EMAIL_DOMAIN, isDemoEmail } from "@/lib/demo-data";

const NOW = new Date("2026-12-09T10:00:00.000Z"); // mercredi
const data = buildDemoData(NOW);
const id = (name: string) => `demo-user-${name}`;
const pseudo = (name: string) => `demo-pseudo-${name}`;
const mood = (f: { fatigue: number; pain: number; stress: number; motivation: number; sleep: number }) =>
  Math.round((f.fatigue + f.pain + f.stress + f.motivation + f.sleep) / 5);
const latest = (name: string) =>
  data.feelings.filter((f) => f.pseudonymId === pseudo(name)).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

describe("buildDemoData : structure", () => {
  it("1 coach, 12 joueurs, 1 équipe volley avec les 5 types du modèle", () => {
    expect(data.users.filter((u) => u.role === "COACH")).toHaveLength(1);
    expect(data.users.filter((u) => u.role === "PLAYER")).toHaveLength(12);
    expect(data.team.sport).toBe("volley");
    expect(data.statTypes.map((t) => t.code)).toEqual(["ATT", "REC", "SRV", "BLO", "FAU"]);
  });

  it("12 séances passées et 3 à venir, chaque semaine passée = 2 entraînements + 1 match", () => {
    const past = data.sessions.filter((s) => s.date < NOW);
    const future = data.sessions.filter((s) => s.date >= NOW);
    expect(past).toHaveLength(12);
    expect(future).toHaveLength(3);
    for (const week of ["p1", "p2", "p3", "p4"]) {
      const sessions = past.filter((s) => s.id.startsWith(`demo-session-${week}-`));
      expect(sessions.filter((s) => s.type === "TRAINING")).toHaveLength(2);
      expect(sessions.filter((s) => s.type === "MATCH")).toHaveLength(1);
    }
    expect(future.filter((s) => s.type === "MATCH")).toHaveLength(1);
    expect(future.filter((s) => s.type === "TRAINING")).toHaveLength(2);
  });

  it("les matchs ont adversaire et domicile ou extérieur, les passés ont la saisie terminée", () => {
    for (const s of data.sessions.filter((s) => s.type === "MATCH")) {
      expect(s.opponent).toBeTruthy();
      expect(typeof s.home).toBe("boolean");
      expect(s.entryDoneAt !== null).toBe(s.date < NOW);
    }
  });

  it("la structure tient pour d'autres jours de la semaine", () => {
    for (const day of ["2026-12-12T21:30:00Z", "2026-12-13T08:00:00Z", "2027-03-28T01:30:00Z"]) {
      const d = buildDemoData(new Date(day));
      expect(d.sessions.filter((s) => s.date < new Date(day))).toHaveLength(12);
      expect(d.sessions.filter((s) => s.date >= new Date(day))).toHaveLength(3);
    }
  });

  it("aucun Account, tous majeurs, CGU renseignées", () => {
    expect(data).not.toHaveProperty("accounts");
    for (const u of data.users) {
      expect(u.birthDate.getTime()).toBeLessThan(Date.UTC(2008, 0, 1));
      expect(u.cguVersion).toBeTruthy();
      expect(u.cguAcceptedAt).toBeInstanceOf(Date);
    }
  });
});

describe("buildDemoData : déterminisme", () => {
  it("même now, même résultat", () => {
    expect(buildDemoData(NOW)).toEqual(buildDemoData(NOW));
  });
});

describe("buildDemoData : stats, présences, convocations", () => {
  const callupOf = (sessionId: string, playerId: string) => data.callups.find((c) => c.sessionId === sessionId && c.playerId === playerId);

  it("aucune action sur un joueur non retenu ni sur un entraînement", () => {
    const sessionsById = new Map(data.sessions.map((s) => [s.id, s]));
    for (const action of data.statActions) {
      expect(sessionsById.get(action.sessionId)?.type).toBe("MATCH");
      expect(callupOf(action.sessionId, action.playerId)?.selected).toBe(true);
    }
    expect(data.statActions.length).toBeGreaterThan(0);
  });

  it("actions COUNTER sans résultat, SUCCESS avec résultat, sans temps de vidéo", () => {
    const modes = new Map(data.statTypes.map((t) => [t.id, t.mode]));
    for (const a of data.statActions) {
      expect(a.videoTime).toBeNull();
      expect(a.result === null).toBe(modes.get(a.statTypeId) === "COUNTER");
    }
  });

  it("4 matchs passés publiés : 10 retenus, 2 non retenus avec justification (RG-22) ; match à venir non publié", () => {
    const pastMatches = data.sessions.filter((s) => s.type === "MATCH" && s.date < NOW);
    expect(pastMatches).toHaveLength(4);
    for (const match of pastMatches) {
      expect(match.callupsPublishedAt).not.toBeNull();
      const rows = data.callups.filter((c) => c.sessionId === match.id);
      expect(rows.filter((c) => c.selected)).toHaveLength(10);
      expect(rows.filter((c) => !c.selected)).toHaveLength(2);
    }
    for (const c of data.callups.filter((c) => !c.selected)) expect(c.justification?.trim()).toBeTruthy();
    const next = data.sessions.find((s) => s.type === "MATCH" && s.date >= NOW)!;
    expect(next.callupsPublishedAt).toBeNull();
    expect(data.callups.some((c) => c.sessionId === next.id)).toBe(false);
  });

  it("semaine à venir : 7 présents, 2 absents, 3 sans réponse par séance", () => {
    for (const s of data.sessions.filter((s) => s.date >= NOW)) {
      const rows = data.attendances.filter((a) => a.sessionId === s.id);
      expect(rows.filter((a) => a.status === "PRESENT")).toHaveLength(7);
      expect(rows.filter((a) => a.status === "ABSENT")).toHaveLength(2);
      expect(12 - rows.length).toBe(3);
    }
  });
});

describe("buildDemoData : ressentis et partage", () => {
  const sharingOf = (name: string) => data.sharing.find((s) => s.userId === id(name));

  it("partage exactement comme prévu", () => {
    expect(sharingOf("emma")).toMatchObject({ globalMood: true, detail: true, comments: true, cycle: true });
    expect(sharingOf("lucas")).toMatchObject({ globalMood: true, detail: true, comments: true, cycle: false });
    expect(sharingOf("hugo")).toMatchObject({ globalMood: false, detail: true, comments: false, cycle: false });
    for (const n of ["lea", "theo", "chloe"]) expect(sharingOf(n)).toMatchObject({ globalMood: true, detail: false, comments: false, cycle: false });
    expect(sharingOf("sarah")).toMatchObject({ globalMood: false, detail: false, comments: true, cycle: false });
  });

  it("4 joueurs ne partagent rien (ligne à false) et Inès n'a pas de ligne", () => {
    for (const n of ["camille", "nathan", "maxime", "yanis"]) {
      expect(sharingOf(n)).toMatchObject({ globalMood: false, detail: false, comments: false, cycle: false });
    }
    expect(sharingOf("ines")).toBeUndefined();
  });

  it("Théo et Lucas : dernier ressenti bas et partagé ; Lucas sommeil 1 et stress 1", () => {
    const theo = latest("theo")[0];
    const lucas = latest("lucas")[0];
    expect(mood(theo)).toBeLessThanOrEqual(2);
    expect(mood(lucas)).toBeLessThanOrEqual(2);
    expect(lucas).toMatchObject({ sleep: 1, stress: 1 });
    expect(sharingOf("theo")?.globalMood).toBe(true);
    expect(sharingOf("lucas")?.detail).toBe(true);
  });

  it("Inès : 3 derniers ressentis bas, non partagés", () => {
    const last3 = latest("ines").slice(0, 3);
    expect(last3).toHaveLength(3);
    for (const f of last3) expect(mood(f)).toBeLessThanOrEqual(2);
    expect(sharingOf("ines")).toBeUndefined();
  });

  it("personne d'autre n'a un dernier ressenti bas", () => {
    for (const u of data.users.filter((u) => u.role === "PLAYER")) {
      const name = u.id.replace("demo-user-", "");
      if (["theo", "lucas", "ines"].includes(name)) continue;
      const last = latest(name)[0];
      if (last) expect(mood(last), name).toBeGreaterThan(2);
    }
  });

  it("au moins 5 joueurs avec un ressenti sur les 7 derniers jours", () => {
    const limit = NOW.getTime() - 7 * 24 * 3600_000;
    const players = new Set(data.feelings.filter((f) => f.createdAt.getTime() >= limit && f.createdAt <= NOW).map((f) => f.pseudonymId));
    expect(players.size).toBeGreaterThanOrEqual(5);
  });

  it("valeurs de 1 à 5, aucun ressenti pour une séance à venir, jamais dans le futur", () => {
    const future = new Set(data.sessions.filter((s) => s.date >= NOW).map((s) => s.id));
    for (const f of data.feelings) {
      for (const v of [f.fatigue, f.pain, f.stress, f.motivation, f.sleep]) {
        expect(Number.isInteger(v) && v >= 1 && v <= 5).toBe(true);
      }
      expect(future.has(f.sessionId)).toBe(false);
      expect(f.createdAt.getTime()).toBeLessThanOrEqual(NOW.getTime());
      if (f.comment) expect(f.comment.length).toBeLessThanOrEqual(280);
    }
  });

  it("Lucas et Léa n'ont pas de « après » pour la dernière séance passée, mais un « avant »", () => {
    const last = data.sessions.filter((s) => s.date < NOW).at(-1)!;
    for (const n of ["lucas", "lea"]) {
      const rows = data.feelings.filter((f) => f.pseudonymId === pseudo(n) && f.sessionId === last.id);
      expect(rows.map((f) => f.moment)).toEqual(["BEFORE"]);
    }
  });

  it("cycle : activé pour Emma, Camille et Sarah, partagé par Emma seule", () => {
    expect(data.feelingSettings.map((s) => s.pseudonymId).sort()).toEqual(["camille", "emma", "sarah"].map(pseudo));
    expect(data.sharing.filter((s) => s.cycle).map((s) => s.userId)).toEqual([id("emma")]);
    for (const n of ["emma", "camille", "sarah"]) {
      expect(data.feelings.filter((f) => f.pseudonymId === pseudo(n)).every((f) => f.cyclePhase !== null)).toBe(true);
    }
  });

  it("un MentalConsent par joueur, un message de la veille, un avis du coach sur le dernier match", () => {
    expect(data.mentalConsents).toHaveLength(12);
    expect(data.mentalConsents.every((c) => c.textVersion === "prototype")).toBe(true);
    expect(data.message.createdAt.getTime()).toBe(NOW.getTime() - 24 * 3600_000);
    const lastMatch = data.sessions.filter((s) => s.type === "MATCH" && s.date < NOW).at(-1)!;
    expect(data.coachReviews).toHaveLength(1);
    expect(data.coachReviews[0].sessionId).toBe(lastMatch.id);
  });
});

describe("buildDemoData : e-mails et types de stats", () => {
  it("tous les e-mails passent isDemoEmail", () => {
    for (const u of data.users) expect(isDemoEmail(u.email)).toBe(true);
  });

  it("aucun type de stat ne décrit un état mental (RG-03)", () => {
    const banned = /stress|confiance|humeur|blessure|douleur/i;
    for (const t of data.statTypes) {
      expect(t.name).not.toMatch(banned);
      expect(t.code).not.toMatch(banned);
    }
  });
});

describe("isDemoEmail", () => {
  it("accepte le domaine de démo, refuse les autres", () => {
    expect(isDemoEmail("emma@demo.lucidd.test")).toBe(true);
    expect(isDemoEmail(`x@${DEMO_EMAIL_DOMAIN}`)).toBe(true);
    expect(isDemoEmail("x@gmail.com")).toBe(false);
    expect(isDemoEmail("demo.lucidd.test@gmail.com")).toBe(false);
  });
});

describe("systèmes de jeu de démo (EF-64)", () => {
  it("3 entrées sur l'équipe de démo, ids uniques, titres de 1 à 80 caractères", () => {
    expect(data.playSystems).toHaveLength(3);
    expect(new Set(data.playSystems.map((p) => p.id)).size).toBe(3);
    for (const p of data.playSystems) {
      expect(p.teamId).toBe(data.team.id);
      expect(data.sessions.find((s) => s.id === p.sessionId)?.type).toBe("MATCH");
      expect(p.title.length).toBeGreaterThanOrEqual(1);
      expect(p.title.length).toBeLessThanOrEqual(80);
    }
  });
  it("clés de démo, type cohérent avec la clé et autorisé", () => {
    for (const p of data.playSystems) {
      expect(isDemoKey(p.fileKey)).toBe(true);
      expect(p.contentType).toBe(contentTypeForKey(p.fileKey));
      expect(isAllowedContentType("systeme", p.contentType)).toBe(true);
    }
  });
  it("les fichiers existent dans public/demo/ et pèsent 200 Ko au plus", () => {
    for (const p of data.playSystems) {
      const file = path.join(process.cwd(), "public", p.fileKey);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeLessThanOrEqual(200 * 1024);
    }
  });
});
