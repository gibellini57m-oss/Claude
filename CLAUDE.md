@AGENTS.md

## Économie de tokens
- Réponses courtes, en français.
- Avant de lire des fichiers, interroger le graphe : `graphify explain "Nom"` / `graphify path "A" "B"` (graphe dans `graphify-out/`).
- Si le graphe est absent ou périmé : `pip install -q graphifyy && graphify update src --no-cluster && mv src/graphify-out .` (sans LLM).
- Lire seulement les plages utiles ; peu de captures d'écran et de tests ; regrouper build, publication et commit.

## Artifact
- `npm run build:standalone` puis republier `dist/engineering-match.html` comme index.html (slug ae7f662b-e419-4b85-b150-f17208827fa2).
