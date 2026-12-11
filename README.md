# Engineering Match — le Tinder des écoles d'ingénieurs

Application web pour **découvrir, filtrer, comparer et suivre ses candidatures** en école d'ingénieurs, personnalisée pour un profil **BUT Mesures Physiques (BUT3, IUT de Metz)** visant la recherche, le nucléaire, les plasmas, l'instrumentation et l'ingénierie physique. Objectif : la rentrée 2027.

> Le score de compatibilité mesure l'adéquation avec **votre profil**. Ce n'est **jamais** une probabilité d'admission.

---

## Démarrage rapide

```bash
npm install
npm run dev          # http://localhost:3000
# ou en production :
npm run build && npm start
```

### Version autonome (un seul fichier HTML)

`npm run build:standalone` produit `dist/engineering-match.html` : toute l'application dans un fichier, sans serveur. Les pages sont accessibles par ancre (`#explorer`, `#favoris`, `#ecole-<id>`, `#suivi-<id>`…). Les modules `next/link` et `next/navigation` sont remplacés au moment du build par `standalone/shims`. Ce fichier sert aussi à publier l'application comme page de test.

### Sur téléphone

**Même réseau Wi-Fi que l'ordinateur :**

1. Sur l'ordinateur : `npm run mobile` (version optimisée, accessible depuis le réseau local).
2. Trouver l'adresse IP locale de l'ordinateur : `ipconfig` sous Windows (ligne « Adresse IPv4 »), `ipconfig getifaddr en0` sous macOS, `hostname -I` sous Linux.
3. Sur le téléphone, connecté au même Wi-Fi : ouvrir `http://<IP>:3000`, par exemple `http://192.168.1.42:3000`.
4. Si la page ne charge pas, autoriser Node.js dans le pare-feu de l'ordinateur (réseau privé).

Pour développer avec rechargement à chaud, utiliser `npm run dev:mobile`.

**Partout, sans ordinateur allumé :** déployer gratuitement sur [Vercel](https://vercel.com). Il suffit d'importer le dépôt GitHub : Next.js est détecté automatiquement et une adresse `https://…vercel.app` est fournie.

**Comme une application :** dans le navigateur du téléphone, menu Partager → « Sur l'écran d'accueil » (iPhone/Safari), ou menu ⋮ → « Installer l'application » (Android/Chrome).

> En mode local, chaque appareil a ses propres données (téléphone ≠ ordinateur). Pour les retrouver partout, configurer Supabase (voir plus bas) ou utiliser Profil → Sauvegarde JSON / Importer.

Sans configuration, l'application fonctionne en **mode local** : décisions, favoris, candidatures et paramètres sont enregistrés dans le navigateur (localStorage) et sont conservés après fermeture.

## Fonctionnalités

| Page | Ce qui fonctionne |
|---|---|
| **Découvrir** | Cartes façon Tinder : glisser à droite/gauche (souris ou doigt), boutons ✕ / ♥ / ⓘ, **annuler** la dernière décision, raccourcis clavier (← → ↑ Z). Les écoles déjà traitées ne réapparaissent pas. Tri par compatibilité. |
| **Explorer** | Catalogue, recherche (nom, ville, spécialité, domaine), filtres pays / région / ville / public-privé / frais / domaine / BUT2-BUT3 / apprentissage / recherche / international, option « inclure les infos à vérifier », tri pertinence / compatibilité / localisation / coût. |
| **Favoris** | Toutes les écoles aimées, 9 statuts (Favori → Admis / Refusé), changement de statut sans perte, historique, sélection pour le comparateur, export CSV. |
| **Fiche école** | Présentation, formations, admission par **année universitaire** et par **niveau (BUT2 ≠ BUT3)**, débouchés, infos pratiques, détail du score. Chaque donnée affiche son statut (Vérifié / À confirmer / Non renseigné / Fictif) et sa source. |
| **Candidatures** | Dates (ouverture, limite, envoi, entretien), résultat, documents, notes, **checklist** personnalisable, calendrier mensuel, liste des échéances et **alertes** (≤ 7 j, ≤ 30 j, dépassées). |
| **Comparateur** | 2 à 4 écoles côte à côte, lignes divergentes mises en évidence, données inconnues affichées « À vérifier ». |
| **Profil** | Profil étudiant, priorités par domaine (P1/P2), **pondérations du score**, thème clair/sombre, écoles démo visibles ou non, export CSV, sauvegarde/import JSON, réinitialisation du swipe (favoris conservés), connexion Supabase. |

Interface : sombre par défaut, thème clair disponible. Barre latérale sur ordinateur, barre inférieure et swipe tactile sur mobile.

## Fiabilité des données

Chaque donnée importante est un `Sourced<T>` (`src/lib/types.ts`) :

```ts
{ value, status: "verified" | "to_confirm" | "missing" | "demo", sourceUrl, checkedAt, academicYear, note }
```

- `verified()` exige une URL et une date de consultation. La base SQL l'impose aussi (contrainte `verified_needs_source`).
- Une valeur absente s'affiche **« À vérifier »**, jamais une valeur inventée.
- Les admissions sont stockées **par rentrée** (`admissions: AdmissionSession[]`) : une date de la session 2026-2027 n'est jamais affichée comme une date 2027-2028. Sans calendrier publié, la fiche affiche **« Calendrier 2027 non publié »**.
- L'éligibilité est portée par chaque voie d'admission (`fromLevel: "BUT2" | "BUT3"`, `butMPEligible`) et par chaque spécialité (`openToParallelAdmission`).

### État actuel du catalogue (11/12/2026)

- **4 écoles de démonstration**, fictives, marquées `[DÉMO]` (masquables dans Profil).
- **15 écoles françaises réelles** (Phelma, Ense3, ENSICAEN, ENSTA Paris, IOGS, ESPCI, Polytech Paris-Saclay, Télécom Physique Strasbourg, ENSEM, EEIGM, UTT, INSA Toulouse, ENSEIRB-MATMECA, ENSIL-ENSCI, SUPMICROTECH-ENSMM), pré-remplies **sans consultation des sites officiels** : l'environnement de développement n'y avait pas accès.
  - Identité, domaines et spécialités : **À confirmer**.
  - Admission après BUT2 / BUT3, dates, frais, débouchés : **Non renseigné**.
  - **Aucune** donnée n'est marquée « Vérifié ».

### Vérifier une fiche (procédure)

1. Ouvrir `src/data/schools-fr.ts`.
2. Pour chaque champ, lire la page officielle (site de l'école, page admissions, annuaire CTI, Onisep).
3. Remplacer `missing()` / `toConfirm()` par `verified(valeur, url, "AAAA-MM-JJ", "2027-2028")`.
4. Ajouter les voies d'admission dans `admissions[…].routes` avec `fromLevel` exact (BUT2 **ou** BUT3) et `published: true` quand le calendrier officiel est paru.
5. Mettre à jour `lastReviewed`.

Les écoles étrangères iront dans un fichier `src/data/schools-intl.ts`, branché dans `src/data/index.ts`.

## Supabase (compte et synchronisation)

1. Créer un projet sur [supabase.com](https://supabase.com) (offre gratuite suffisante).
2. **SQL Editor** → coller et exécuter `supabase/migrations/0001_initial_schema.sql`.
3. **Authentication → Providers** : activer *Email* (lien magique).
4. **Authentication → URL Configuration** : *Site URL* = `http://localhost:3000` (puis l'URL de production).
5. Copier `.env.example` en `.env.local` et renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
6. Redémarrer `npm run dev`, puis se connecter depuis **Profil**.

Une fois connecté, les données locales sont fusionnées avec le cloud : l'élément le plus récent est conservé et rien n'est supprimé. Ensuite, chaque modification est sauvegardée automatiquement (après 1,5 s). Les tables utilisateur sont protégées par RLS : chaque utilisateur ne voit que ses lignes. Les décisions et candidatures n'ont pas de clé étrangère vers le catalogue : une fiche retirée ou mise à jour n'efface jamais un like.

## Architecture

```
src/
  app/                    pages (App Router, Next.js 16)
    page.tsx              Découvrir (swipe)
    explorer/ favoris/ candidatures/ comparateur/ profil/
    ecole/[id]/           fiche détaillée (une page statique par école)
  components/             UI (style shadcn/ui : cva + tailwind-merge), swipe, tuiles, éditeur de candidature
  data/                   catalogue versionné : demo-schools.ts, schools-fr.ts, index.ts
  lib/
    types.ts              modèle de données + provenance
    scoring.ts            score de compatibilité (pondérations modifiables, raisons)
    store.ts              état utilisateur (Zustand + persistance localStorage)
    supabase.ts           client + mapping tables ⇄ store
    deadlines.ts csv.ts   échéances / export
supabase/migrations/      schéma SQL (catalogue + données utilisateur, RLS)
```

Stack : Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · composants maison au style shadcn/ui · Motion (gestes et animations) · Zustand · Supabase · lucide-react.

### Score de compatibilité

| Critère | Poids par défaut | Calcul |
|---|---|---|
| Objectifs scientifiques | 30 % | domaines P1 (×1) et P2 (×0,6) |
| Compatibilité BUT MP | 25 % | voie d'admission BUT MP vérifiée ou à confirmer ; **inconnue = score partiel + raison** |
| Recherche & doctorat | 20 % | orientation recherche, laboratoires |
| Spécialités | 15 % | spécialités liées à vos priorités ; malus si non ouvertes en admission parallèle |
| Pratique & financier | 10 % | public/privé, coût |

Chaque score affiche ses raisons (+ / − / ?) et un indice de fiabilité qui dépend du nombre de données inconnues.

## Feuille de route

- [x] **Phase 1 — MVP** : interface, swipe, catalogue, fiches, likes/dislikes persistants, favoris, recherche et filtres.
- [x] **Phase 2 — Candidatures** : statuts, checklist, calendrier, échéances et alertes, comparateur, export CSV.
- [x] **Phase 3 (base)** : score pondéré et explicable, paramètres, recommandations par tri.
- [ ] **Vérification des 15 fiches** sur les sources officielles (CTI, sites, Onisep), en priorité les conditions d'admission après BUT3 MP.
- [ ] Migration du catalogue dans Supabase (tables du bloc A) et interface d'administration pour mettre à jour les sessions annuelles.
- [ ] Extension du catalogue (France puis international).
- [ ] Notifications d'échéances (e-mail ou push).
