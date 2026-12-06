export type OutlineSection = {
  id: string;
  heading: string;
  summary: string;
};

export type OutlineResponse = {
  title: string;
  sections: OutlineSection[];
};

export type PlanSection = {
  id: string;
  heading: string;
  summary?: string;
  enabled: boolean;
};
