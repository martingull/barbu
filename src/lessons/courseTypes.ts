import type { Seat, TableCard } from "../domain/types";
import type { DrillStep } from "./drillDecision";

export type CourseStage = "concept" | "example";

type CoursePanel = {
  heading: string;
  body: string;
};

type CoursePoint = {
  marker: string;
  text: string;
};

type CourseSequenceStep = {
  label: string;
  text: string;
};

export type CoursePracticeTarget =
  | { kind: "guided-lesson"; game: "barbu"; lessonId: string }
  | { kind: "practice"; game: "hearts"; action: string }
  | { kind: "practice"; game: "whist"; action: string }
  | { kind: "practice"; game: "spades"; action: string }
  | { kind: "practice"; game: "bridge"; action: string }
  | { kind: "practice"; game: "gin-rummy"; action: string }
  | { kind: "practice"; game: "canasta"; action: string }
  | { kind: "practice"; game: "euchre"; action: string }
  | { kind: "practice"; game: "cribbage"; action: string }
  | { kind: "practice"; game: "belote"; action: string }
  | { kind: "practice"; game: "tarot"; action: string };

export type CourseContent = {
  id: string;
  game: "barbu" | "hearts" | "whist" | "spades" | "bridge" | "gin-rummy" | "canasta" | "euchre" | "cribbage" | "belote" | "tarot";
  pathStepId: string;
  practiceTarget: CoursePracticeTarget;
  contract: string;
  title: string;
  concept: CoursePanel & { points: CoursePoint[] };
  example: CoursePanel & {
    sequence: CourseSequenceStep[];
    ariaLabel: string;
    tableCards: TableCard[];
    pendingBySeat: Partial<Record<Seat, string>>;
    interactiveSteps?: DrillStep[];
    customInteractive?: boolean;
  };
  review: CoursePanel & { points: CoursePoint[] };
};

export function courseHasInteractiveExample(course: CourseContent): boolean {
  return Boolean(course.example.interactiveSteps?.length || course.example.customInteractive);
}
