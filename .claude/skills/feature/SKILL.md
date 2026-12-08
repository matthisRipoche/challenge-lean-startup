---
name: feature
description: Développe une fonctionnalité ou un correctif avec les sous-agents planner, dev et testeur, du plan jusqu'au commit. À utiliser quand l'utilisateur tape /feature suivi d'une EF-xx, d'une issue ou d'une description.
argument-hint: <EF-xx, n° d'issue ou description>
disable-model-invocation: true
---

# Workflow planner → dev → testeur

Demande : $ARGUMENTS

Tu orchestres. Les sous-agents ne se parlent pas entre eux : c'est toi qui leur transmets le plan, le diff et les rapports. Ne fais pas leur travail à leur place.

## 1. Branche

Suis les règles git d'`AGENTS.md` : branche `type/nom-en-kebab-case` depuis `main` à jour. Si le répertoire de travail n'est pas propre ou si une autre session travaille dessus, crée un worktree (`git worktree add ../<dossier> -b <branche> origin/main`) et travailles-y.

## 2. Plan

Lance le sous-agent **planner** avec la demande. Montre à l'utilisateur le chemin du plan, ses tâches et les questions à valider.

**Attends la validation de l'utilisateur** avant de continuer. S'il demande des changements, relance le planner avec ses remarques.

## 3. Développement

Lance le sous-agent **dev** avec le chemin du plan validé.

## 4. Tests

Lance le sous-agent **testeur** avec le chemin du plan et le résumé du dev.

## 5. Boucle de correction

Si le verdict est `KO` : relance le **dev** avec les bugs du rapport, puis le **testeur** pour revérifier. Au bout de 3 allers-retours encore `KO`, arrête-toi et présente la situation à l'utilisateur.

Ne crois pas un rapport sur parole : vérifie le diff (`git diff --stat`) et relance toi-même `npm test` avant d'annoncer que c'est fini.

## 6. Fin

Résume pour l'utilisateur : ce qui est fait, les tests ajoutés, les résultats des vérifications, les écarts avec le plan. Propose le message de commit (`type : description (EF-xx)`) et **attends son accord** avant de commiter, puis de rebaser et merger selon `AGENTS.md`.
