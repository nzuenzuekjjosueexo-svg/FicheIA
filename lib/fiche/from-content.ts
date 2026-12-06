import type { GenerateResponse, GenerationContent } from "./types";
import { parseExamType, parseFiliere } from "./parse";

export function contentToGenerateResponse(
  title: string,
  content: Partial<GenerationContent> | null | undefined
): GenerateResponse | null {
  if (!content?.fiche) return null;
  return {
    title,
    summary: content.summary || "",
    fiche: content.fiche,
    flashcards: (content.flashcards || []) as GenerateResponse["flashcards"],
    quiz: (content.quiz || []) as GenerateResponse["quiz"],
    traps: content.traps || [],
    grading_rubric: content.grading_rubric || [],
    eveille_fiche: content.eveille_fiche || "",
    oral_questions: content.oral_questions || [],
    mindmap_mermaid: content.mindmap_mermaid || "",
    study_tips: content.study_tips || [],
    psychological_support: content.psychological_support || [],
    tech_tips: content.tech_tips || [],
    metadata: content.metadata || {
      concepts_count: content.flashcards?.length || 0,
      traps_count: content.traps?.length || 0,
      depth_label: "Révision",
      exam_type: parseExamType("general"),
      filiere: parseFiliere("general"),
    },
  };
}
