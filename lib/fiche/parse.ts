import type {
  ExamType,
  Filiere,
  GenerateResponse,
  GenerationMetadata,
  TrapItem,
  GradingCriterion,
  Flashcard,
  QuizQuestion,
  SchoolLevel,
} from "./types";

const VALID_EXAM: ExamType[] = [
  "general",
  "partiel",
  "oral",
  "qcm",
  "dissertation",
  "annales",
  "brevet",
  "bac",
  "controle",
  "oral_fr",
];
const VALID_FILIERE: Filiere[] = [
  "general",
  "college",
  "lycee",
  "prepa",
  "medecine",
  "droit",
  "sciences",
  "lettres",
  "bts",
  "staps",
];

const VALID_SCHOOL_LEVEL: SchoolLevel[] = [
  "6e",
  "5e",
  "4e",
  "3e",
  "2nde",
  "1ere",
  "terminale",
];

export function parseExamType(v: unknown): ExamType {
  return VALID_EXAM.includes(v as ExamType) ? (v as ExamType) : "general";
}

export function parseFiliere(v: unknown): Filiere {
  return VALID_FILIERE.includes(v as Filiere) ? (v as Filiere) : "general";
}

export function parseSchoolLevel(v: unknown): SchoolLevel | undefined {
  return VALID_SCHOOL_LEVEL.includes(v as SchoolLevel)
    ? (v as SchoolLevel)
    : undefined;
}

export function isSchoolFiliere(filiere: Filiere): boolean {
  return filiere === "college" || filiere === "lycee";
}

function parseStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x).trim()).filter(Boolean);
}

export function normalizeGeneratePayload(
  raw: Record<string, unknown>,
  examType: ExamType,
  filiere: Filiere
): GenerateResponse {
  const traps = Array.isArray(raw.traps)
    ? (raw.traps as TrapItem[]).filter((t) => t?.title && t?.mistake)
    : [];
  const grading_rubric = Array.isArray(raw.grading_rubric)
    ? (raw.grading_rubric as GradingCriterion[]).filter((g) => g?.criterion)
    : [];
  const oral_questions = Array.isArray(raw.oral_questions)
    ? (raw.oral_questions as string[]).filter(Boolean)
    : [];
  const flashcards = (Array.isArray(raw.flashcards) ? raw.flashcards : []) as Flashcard[];
  const quiz = (Array.isArray(raw.quiz) ? raw.quiz : []) as QuizQuestion[];

  const metaRaw = (raw.metadata || {}) as Partial<GenerationMetadata>;
  const metadata: GenerationMetadata = {
    concepts_count: Number(metaRaw.concepts_count) || flashcards.length,
    traps_count: Number(metaRaw.traps_count) || traps.length,
    depth_label: String(metaRaw.depth_label || "Analyse approfondie"),
    exam_type: parseExamType(metaRaw.exam_type) || examType,
    filiere: parseFiliere(metaRaw.filiere) || filiere,
  };

  return {
    title: String(raw.title || "Sans titre"),
    summary: String(raw.summary || ""),
    fiche: String(raw.fiche || ""),
    flashcards,
    quiz,
    traps,
    grading_rubric,
    eveille_fiche: String(raw.eveille_fiche || ""),
    oral_questions,
    mindmap_mermaid: String(raw.mindmap_mermaid || ""),
    study_tips: parseStringArray(raw.study_tips),
    psychological_support: parseStringArray(raw.psychological_support),
    tech_tips: parseStringArray(raw.tech_tips),
    metadata,
  };
}

export function toStoredContent(data: GenerateResponse) {
  return {
    summary: data.summary,
    fiche: data.fiche,
    flashcards: data.flashcards,
    quiz: data.quiz,
    traps: data.traps,
    grading_rubric: data.grading_rubric,
    eveille_fiche: data.eveille_fiche,
    oral_questions: data.oral_questions,
    mindmap_mermaid: data.mindmap_mermaid,
    study_tips: data.study_tips,
    psychological_support: data.psychological_support,
    tech_tips: data.tech_tips,
    metadata: data.metadata,
  };
}
