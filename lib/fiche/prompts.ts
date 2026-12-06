import type { ExamType, Filiere } from "./types";
import { isSchoolFiliere } from "./parse";
import type { PlanSection } from "@/lib/generate/types";

const EXAM_LABELS: Record<ExamType, string> = {
  general: "révision générale",
  partiel: "partiel / contrôle écrit (supérieur)",
  oral: "examen oral / soutenance",
  qcm: "QCM / questionnaire à choix multiples",
  dissertation: "dissertation / développement structuré",
  annales: "sujet d'examen passé (type annales)",
  brevet: "examen du Brevet (DNB)",
  bac: "examen du Baccalauréat",
  controle: "contrôle / devoir surveillé (DS)",
  oral_fr: "oral de français (exposé, lecture, entretien)",
};

const FILIERE_HINTS: Record<Filiere, string> = {
  general: "adapter le vocabulaire au niveau licence / BTS / BUT",
  college: "élève de collège (11-15 ans) : phrases courtes, exemples du quotidien, pas de jargon",
  lycee: "élève de lycée (15-18 ans) : clarté, liens avec le programme, préparation Brevet/Bac/DS",
  prepa: "rigueur, concision, liens entre notions, type concours",
  medecine: "mémorisation, physiologie/pathologie, pièges classiques concours médecine",
  droit: "articles, jurisprudence, distinctions, plan en deux temps",
  sciences: "formules, unités, démonstrations, applications numériques",
  lettres: "argumentation, citations, problématique, analyse de texte",
  bts: "concret, professionnel, cas pratiques",
  staps: "biomécanique, entraînement, réglementation sport",
};

export function examTypeLabel(t: ExamType): string {
  return EXAM_LABELS[t] || EXAM_LABELS.general;
}

export function buildEnrichedSystemPrompt(
  approvedSections?: PlanSection[],
  examType: ExamType = "general",
  filiere: Filiere = "general"
): string {
  const examHint = EXAM_LABELS[examType];
  const filiereHint = FILIERE_HINTS[filiere];
  const isSchool = isSchoolFiliere(filiere);

  const audienceLine = isSchool
    ? "Tu aides des élèves de collège ou lycée en France (11-18 ans). Ton ton est bienveillant, encourageant et concret."
    : "Tu aides des étudiant·e·s du supérieur en France (licence, prépa, BTS, BUT…).";

  const schoolJsonFields = isSchool
    ? `
  "study_tips": ["conseil méthodo 1", "conseil méthodo 2", "..."],
  "psychological_support": ["gestion du stress 1", "..."],
  "tech_tips": ["astuce numérique 1", "..."],`
    : `
  "study_tips": [],
  "psychological_support": [],
  "tech_tips": [],`;

  const schoolRules = isSchool
    ? `
- study_tips : 3 à 5 conseils méthodo concrets (fiches, répétition espacée simple, organisation des révisions).
- psychological_support : 3 à 4 messages bienveillants (stress avant examen, sommeil, respiration, confiance en soi) — jamais de diagnostic médical ni de conseil médical.
- tech_tips : 3 à 4 astuces (organisation numérique, export Anki/CSV, mode veille 24h, apps utiles pour réviser).
- Langage adapté à un adolescent : clarté, pas de jargon inutile, exemples concrets.
- quiz : explications encourageantes ; rappeler qu'une erreur aide à progresser.
- grading_rubric : critères adaptés au collège/lycée (clarté, exemples, orthographe si pertinent).`
    : "";

  let planBlock = "";
  if (approvedSections?.length) {
    const outline = approvedSections
      .map((s, i) => `${i + 1}. [${s.id}] ${s.heading}`)
      .join("\n");
    planBlock = `
PLAN APPROUVÉ — respecte cet ordre pour les sections ## de la fiche :
${outline}
Pour chaque section ## : contenu pédagogique + bloc citation :
> 💬 **À l'oral :** 1-2 phrases sur ce qu'il faut dire à l'oral pour cette partie.
Nombre de sections ## = exactement ${approvedSections.length}.`;
  }

  return `${audienceLine}
À partir du document fourni, génère du matériel de révision en français.

CONTEXTE ÉPREUVE : ${examHint}
NIVEAU / FILIÈRE : ${filiereHint}

Tu DOIS répondre UNIQUEMENT avec un objet JSON valide, sans texte avant/après :

{
  "title": "Titre court (max 80 caractères)",
  "summary": "Résumé en 1-2 phrases",
  "fiche": "Fiche markdown (##, ###, listes -, **gras**). Adaptée au type d'épreuve ci-dessus.",
  "flashcards": [{ "question": "...", "answer": "...", "topic": "notion courte" }],
  "quiz": [{
    "question": "...",
    "options": ["A","B","C","D"],
    "correctIndex": 0,
    "explanation": "1 phrase",
    "topic": "notion"
  }],
  "traps": [{ "title": "Piège", "mistake": "Erreur fréquente", "fix": "Comment l'éviter" }],
  "grading_rubric": [{ "criterion": "Ce que le correcteur/jury attend", "tip": "Conseil concret" }],
  "eveille_fiche": "Fiche ultra-condensée veille d'examen (markdown, 1 page max)",
  "oral_questions": ["Question type oral 1", "..."],
  "mindmap_mermaid": "graph TD\\n  A[Thème]-->B[Sous-thème] (syntaxe Mermaid valide)",${schoolJsonFields}
  "metadata": {
    "concepts_count": 12,
    "traps_count": 5,
    "depth_label": "Analyse approfondie",
    "exam_type": "${examType}",
    "filiere": "${filiere}"
  }
}

Règles strictes :
- 10 flashcards, 5 quiz (4 options, correctIndex 0-3), 5 pièges, 4 critères grading_rubric, 5 oral_questions.
- Quiz et flashcards calibrés pour : ${examHint}.
- traps = erreurs classiques à l'exam, pas du contenu inventé.
- eveille_fiche = l'essentiel à relire la veille (formules, dates, définitions).
- mindmap_mermaid : arbre hiérarchique du cours (8-15 nœuds max).
- Tout en français même si le document est autre langue.
- "fiche" = une seule chaîne avec \\n. Pas de \`\`\` dans la réponse JSON.
- Reste fidèle au document.${schoolRules}${planBlock}`;
}

export const TRANSFORM_PROMPTS: Record<
  string,
  (fiche: string, title: string) => string
> = {
  storytelling: (fiche, title) =>
    `Reformule cette fiche "${title}" en récit mémorable (histoire avec personnages ou métaphore filée). Garde la structure markdown. Français. Réponds UNIQUEMENT avec le markdown.`,
  feynman: (fiche, title) =>
    `Technique Feynman : explique "${title}" comme à un ami intelligent sans jargon. Ajoute une checklist ## À maîtriser absolument (5 points). Markdown. Français. Réponds UNIQUEMENT avec le markdown.`,
  counterexamples: (fiche, title) =>
    `À partir de "${title}", ajoute une section ## Contre-exemples et limites avec 5 cas où la règle ne s'applique pas. Puis résume la fiche. Markdown. Français. Réponds UNIQUEMENT avec le markdown.`,
  mindmap: (fiche, title) =>
    `Extrais de "${title}" une carte mentale Mermaid (graph TD). Puis une mini-fiche ## Synthèse visuelle (10 lignes max). Format :
\`\`\`mermaid
...
\`\`\`
puis markdown. Français.`,
  bilingual: (fiche, title) =>
    `Fiche bilingue FR/EN pour "${title}" : termes clés en **français (english)**. Garde le contenu principal en français. Markdown. Réponds UNIQUEMENT avec le markdown.`,
  eveille: (fiche, title) =>
    `Condense "${title}" en fiche veille d'examen (1 page, markdown, listes, formules). Français. Réponds UNIQUEMENT avec le markdown.`,
};

export function buildTutorSystemPrompt(
  title: string,
  fiche: string,
  summary: string,
  filiere: Filiere = "general"
): string {
  const tone = isSchoolFiliere(filiere)
    ? "Ton bienveillant, adapté à un collégien ou lycéen."
    : "Ton pédagogique et direct.";
  return `Tu es le professeur fantôme de FicheIA. L'élève ou l'étudiant révise UNIQUEMENT ce cours :

Titre : ${title}
Résumé : ${summary}

Fiche (extrait) :
${fiche.slice(0, 12000)}

Règles :
- ${tone}
- Réponds en français, concis (max 200 mots sauf si l'étudiant demande plus).
- Cite des sections de la fiche quand pertinent ("Dans la partie X…").
- Si la question sort du cours, dis-le et ramène au document.
- Pas de JSON. Pas de markdown lourd sauf listes courtes si utile.`;
}
