/** Types partagés — génération enrichie, dossiers UE, quiz, partage. */

export type ExamType =
  | "general"
  | "partiel"
  | "oral"
  | "qcm"
  | "dissertation"
  | "annales"
  | "brevet"
  | "bac"
  | "controle"
  | "oral_fr";

export type Filiere =
  | "general"
  | "college"
  | "lycee"
  | "prepa"
  | "medecine"
  | "droit"
  | "sciences"
  | "lettres"
  | "bts"
  | "staps";

export type SchoolLevel =
  | "6e"
  | "5e"
  | "4e"
  | "3e"
  | "2nde"
  | "1ere"
  | "terminale";

export type PedagogyMode =
  | "storytelling"
  | "feynman"
  | "counterexamples"
  | "mindmap"
  | "bilingual"
  | "eveille";

export type TrapItem = {
  title: string;
  mistake: string;
  fix: string;
};

export type GradingCriterion = {
  criterion: string;
  tip: string;
};

export type GenerationMetadata = {
  concepts_count: number;
  traps_count: number;
  depth_label: string;
  exam_type: ExamType;
  filiere: Filiere;
};

export type Flashcard = { question: string; answer: string };

export type QuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic?: string;
};

export type GenerationContent = {
  summary: string;
  fiche: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  traps?: TrapItem[];
  grading_rubric?: GradingCriterion[];
  eveille_fiche?: string;
  oral_questions?: string[];
  mindmap_mermaid?: string;
  study_tips?: string[];
  psychological_support?: string[];
  tech_tips?: string[];
  metadata?: GenerationMetadata;
  variants?: Partial<Record<PedagogyMode, string>>;
  weak_topics?: Record<string, number>;
};

export type GenerateResponse = {
  title: string;
  summary: string;
  fiche: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  traps: TrapItem[];
  grading_rubric: GradingCriterion[];
  eveille_fiche: string;
  oral_questions: string[];
  mindmap_mermaid: string;
  study_tips: string[];
  psychological_support: string[];
  tech_tips: string[];
  metadata: GenerationMetadata;
  model_used?: string;
  model_label?: string;
  generation_id?: string;
};

export type StudyPrefs = {
  filiere: Filiere;
  school_level?: SchoolLevel;
  exam_dates: { subject: string; date: string; coeff: number }[];
};

export type StudyFolder = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
};

export type ShareLink = {
  token: string;
  generation_id: string;
  expires_at: string;
};
