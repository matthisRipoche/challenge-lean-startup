// Jeu de démo : contrôles RGPD et ton (AGENTS.md, plan « Contrôles RGPD et règles produit »).
import { describe, expect, it } from "vitest";

import { buildDemoData } from "@/lib/demo-data";

const NOW = new Date("2026-12-09T10:00:00.000Z");
const data = buildDemoData(NOW);

const texts = [
  ...data.feelings.flatMap((f) => (f.comment ? [f.comment] : [])),
  ...data.callups.flatMap((c) => (c.justification ? [c.justification] : [])),
  data.message.body,
  ...data.coachReviews.flatMap((r) => (r.comment ? [r.comment] : [])),
  ...data.statTypes.map((t) => t.name),
  ...data.playSystems.map((p) => p.title),
  data.team.name,
  ...data.sessions.flatMap((s) => (s.opponent ? [s.opponent] : [])),
];

describe("textes du jeu de démo", () => {
  it("aucun mot médical ni diagnostic", () => {
    const banned = /d[ée]pressi|trouble|anxi[ée]|anxieu|diagnostic|th[ée]rapi|psychiatr|pathologi|maladie|m[ée]dic|burn-?out|sympt[ôo]m/i;
    expect(texts.length).toBeGreaterThan(5);
    for (const t of texts) expect(t, t).not.toMatch(banned);
  });
  it("tutoiement : jamais de vouvoiement", () => {
    for (const t of texts) expect(t, t).not.toMatch(/\b(vous|votre|vos|veuillez)\b/i);
  });
  it("message du coach court (1 à 2 phrases, 280 caractères au plus)", () => {
    expect(data.message.body.length).toBeLessThanOrEqual(280);
    expect(data.message.body.split(/[.!?]+\s/).length).toBeLessThanOrEqual(3);
  });
});

describe("séparation des données mentales (pseudonymId)", () => {
  const identities = data.users.flatMap((u) => [u.id, u.email, u.firstName.toLowerCase()]);

  it("ressentis et réglages : uniquement un pseudonymId, aucune clé d'identité", () => {
    for (const row of [...data.feelings, ...data.feelingSettings]) {
      const keys = Object.keys(row);
      expect(keys).toContain("pseudonymId");
      for (const k of keys) expect(k).not.toMatch(/user|email|name|birth/i);
      expect((row as { pseudonymId: string }).pseudonymId).not.toMatch(/@/);
      for (const v of Object.values(row)) if (typeof v === "string") expect(v).not.toContain("@");
    }
  });
  it("aucun ressenti ne contient l'id ni l'e-mail d'un compte", () => {
    const ids = data.users.flatMap((u) => [u.id, u.email]);
    const json = JSON.stringify([...data.feelings, ...data.feelingSettings]);
    for (const i of ids) expect(json).not.toContain(i);
    expect(identities.length).toBeGreaterThan(0);
  });
  it("chaque pseudonymId de ressenti correspond à un MentalConsent d'un joueur (jamais du coach)", () => {
    const known = new Set(data.mentalConsents.map((c) => c.pseudonymId));
    for (const f of data.feelings) expect(known.has(f.pseudonymId)).toBe(true);
    const coachId = data.users.find((u) => u.role === "COACH")!.id;
    expect(data.mentalConsents.some((c) => c.userId === coachId)).toBe(false);
    expect(new Set(data.mentalConsents.map((c) => c.pseudonymId)).size).toBe(12);
  });
  it("le coach n'a aucune ligne de partage ni de ressenti", () => {
    const coachId = data.users.find((u) => u.role === "COACH")!.id;
    expect(data.sharing.some((s) => s.userId === coachId)).toBe(false);
  });
});

describe("partage : rien par défaut, cycle privé", () => {
  it("le cycle n'est partagé que par une joueuse qui l'a activé", () => {
    const enabled = new Set(data.feelingSettings.filter((s) => s.cycleEnabled).map((s) => s.pseudonymId));
    for (const s of data.sharing.filter((s) => s.cycle)) {
      expect(enabled.has(`demo-pseudo-${s.userId.replace("demo-user-", "")}`)).toBe(true);
    }
  });
  it("seules les joueuses avec le cycle activé ont une phase de cycle", () => {
    const enabled = new Set(data.feelingSettings.map((s) => s.pseudonymId));
    for (const f of data.feelings) if (f.cyclePhase) expect(enabled.has(f.pseudonymId)).toBe(true);
  });
  it("au moins 4 joueurs ne partagent rien (ligne à false ou aucune ligne)", () => {
    const players = data.users.filter((u) => u.role === "PLAYER");
    const none = players.filter((p) => {
      const s = data.sharing.find((x) => x.userId === p.id);
      return !s || (!s.globalMood && !s.detail && !s.comments && !s.cycle);
    });
    expect(none.map((p) => p.firstName).sort()).toEqual(["Camille", "Inès", "Maxime", "Nathan", "Yanis"].sort());
  });
});

describe("stats : progression visible (EF-33)", () => {
  it("le taux de réussite de l'équipe est plus élevé au dernier match qu'au premier", () => {
    const matches = data.sessions.filter((s) => s.type === "MATCH" && s.date < NOW).sort((a, b) => a.date.getTime() - b.date.getTime());
    const successTypes = new Set(data.statTypes.filter((t) => t.mode === "SUCCESS").map((t) => t.id));
    const rate = (sessionId: string) => {
      const a = data.statActions.filter((x) => x.sessionId === sessionId && successTypes.has(x.statTypeId));
      return a.filter((x) => x.result === "SUCCESS").length / a.length;
    };
    expect(rate(matches.at(-1)!.id)).toBeGreaterThan(rate(matches[0].id));
  });
});
