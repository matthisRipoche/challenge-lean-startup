import "server-only";

// Droits de la personne sur ses données (RGPD) : tout télécharger, tout supprimer.
// Chaque requête est bornée à l'id de la session : jamais les données d'un autre.
import { db } from "@/lib/db";
import { getPhotoKey } from "@/lib/photo-data";
import type { SessionUser } from "@/lib/session";
import { deleteFile } from "@/lib/storage";

const MATCH = { select: { type: true, date: true, opponent: true, place: true, team: { select: { name: true } } } } as const;

// Les équipes que ce coach est seul à encadrer : elles disparaissent avec son compte.
export async function getSoleCoachTeams(userId: string): Promise<{ id: string; name: string; players: number }[]> {
  const teams = await db.team.findMany({
    where: { members: { some: { userId, user: { role: "COACH" } } } },
    select: { id: true, name: true, members: { select: { userId: true, user: { select: { role: true } } } } },
  });
  return teams
    .filter((t) => !t.members.some((m) => m.userId !== userId && m.user.role === "COACH"))
    .map((t) => ({ id: t.id, name: t.name, players: t.members.filter((m) => m.user.role === "PLAYER").length }));
}

export async function exportAccount(user: SessionUser) {
  const userId = user.id;
  const consent = await db.mentalConsent.findUnique({ where: { userId } });
  const pseudonymId = consent?.pseudonymId;
  const isCoach = user.role === "COACH";
  const [account, parental, memberships, sharing, attendances, callups, actions, messages, feelings, settings, reviews, photo] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true, email: true, birthDate: true, role: true, createdAt: true, cguAcceptedAt: true, cguVersion: true },
    }),
    db.parentalConsent.findUnique({ where: { userId }, select: { parentEmail: true, grantedAt: true, textVersion: true } }),
    db.teamMember.findMany({ where: { userId }, select: { joinedAt: true, team: { select: { name: true, sport: true } } } }),
    db.sharingChoice.findMany({
      where: { userId },
      select: { globalMood: true, detail: true, comments: true, cycle: true, modifiedAt: true, team: { select: { name: true } } },
    }),
    db.attendance.findMany({ where: { playerId: userId }, select: { status: true, answeredAt: true, session: MATCH } }),
    db.callup.findMany({ where: { playerId: userId }, select: { selected: true, justification: true, session: MATCH } }),
    db.statAction.findMany({ where: { playerId: userId }, select: { result: true, createdAt: true, statType: { select: { name: true } }, session: MATCH } }),
    db.teamMessage.findMany({ where: { authorId: userId }, select: { body: true, createdAt: true, team: { select: { name: true } } } }),
    pseudonymId ? db.feeling.findMany({ where: { pseudonymId }, orderBy: { day: "asc" } }) : [],
    pseudonymId ? db.feelingSettings.findUnique({ where: { pseudonymId } }) : null,
    // Le ressenti d'après-match n'a pas d'auteur : c'est celui du coach des équipes qu'il encadre.
    isCoach
      ? db.coachMatchReview.findMany({ where: { session: { team: { members: { some: { userId } } } } }, select: { rating: true, comment: true, createdAt: true, session: MATCH } })
      : [],
    getPhotoKey(userId),
  ]);

  return {
    exporteLe: new Date().toISOString(),
    compte: account,
    accordParental: parental,
    consentementRessenti: consent && { donneLe: consent.grantedAt, retireLe: consent.withdrawnAt, version: consent.textVersion },
    photoDeProfil: photo ? `/photo/${userId}` : null,
    equipes: memberships,
    partageAvecLeCoach: sharing,
    presences: attendances,
    convocations: callups,
    stats: actions,
    messagesAuGroupe: messages,
    suiviDuCycle: settings?.cycleEnabled ?? false,
    // Ni pseudonyme ni clé de fichier : la note vocale s'écoute à son adresse, une fois connecté.
    ressentis: feelings.map((f) => ({
      jour: f.day,
      fatigue: f.fatigue,
      douleur: f.pain,
      stress: f.stress,
      motivation: f.motivation,
      sommeil: f.sleep,
      commentaire: f.comment,
      phaseDuCycle: f.cyclePhase,
      noteVocale: f.voiceKey ? `/ressenti/vocal/${f.id}` : null,
    })),
    avisApresMatch: reviews,
  };
}

// Suppression définitive. Le ressenti est dans un schéma séparé, sans cascade : il est effacé ici, par pseudonyme.
// Les fichiers sont effacés après la base, pour ne jamais garder des lignes qui pointent dans le vide.
export async function deleteAccount(user: SessionUser): Promise<void> {
  const userId = user.id;
  const consent = await db.mentalConsent.findUnique({ where: { userId }, select: { pseudonymId: true } });
  const pseudonymId = consent?.pseudonymId;
  const teamIds = user.role === "COACH" ? (await getSoleCoachTeams(userId)).map((t) => t.id) : [];

  const [photo, voices, systems, videos] = await Promise.all([
    getPhotoKey(userId),
    pseudonymId ? db.feeling.findMany({ where: { pseudonymId, voiceKey: { not: null } }, select: { voiceKey: true } }) : [],
    db.playSystem.findMany({ where: { teamId: { in: teamIds } }, select: { fileKey: true } }),
    db.video.findMany({ where: { session: { teamId: { in: teamIds } } }, select: { fileKey: true } }),
  ]);

  await db.$transaction([
    db.feeling.deleteMany({ where: { pseudonymId: pseudonymId ?? "" } }),
    db.feelingSettings.deleteMany({ where: { pseudonymId: pseudonymId ?? "" } }),
    // Les actions d'abord : le lien vers leur type de stat n'a pas de cascade et bloquerait la suppression de l'équipe.
    db.statAction.deleteMany({ where: { session: { teamId: { in: teamIds } } } }),
    db.team.deleteMany({ where: { id: { in: teamIds } } }),
    // Cascade : sessions, consentements, partage, présences, convocations, stats et messages.
    db.user.deleteMany({ where: { id: userId } }),
  ]);

  const keys = [photo, ...voices.map((v) => v.voiceKey), ...systems.map((s) => s.fileKey), ...videos.map((v) => v.fileKey)];
  // Un fichier qui résiste ne doit pas faire croire que le compte existe encore.
  await Promise.allSettled(keys.filter((key): key is string => !!key).map((key) => deleteFile(key)));
}
