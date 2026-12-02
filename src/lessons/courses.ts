import type { CourseContent } from "./courseTypes";
import { barbuCourses } from "./barbu/courses";
import { heartsCourses } from "./hearts/courses";
import { spadesCourses } from "./spades/courses";
import { whistCourses } from "./whist/courses";
import { bridgeCoursesFor } from "./bridge/courses";
import { newBridgeSystem } from "../domain/bridgeSystems";
import { ginCourses } from "./gin-rummy/courses";
import { canastaCourses } from "./canasta/courses";
import { euchreCourses } from "./euchre/courses";
import { cribbageCourses } from "./cribbage/courses";
import { beloteCourses } from "./belote/courses";

export const courseCatalog: CourseContent[] = [...barbuCourses, ...heartsCourses, ...spadesCourses, ...whistCourses, ...bridgeCoursesFor(newBridgeSystem), ...ginCourses, ...canastaCourses, ...euchreCourses, ...cribbageCourses, ...beloteCourses];

export function courseTargetsGuidedLesson(course: CourseContent, lessonId: string) {
  return course.practiceTarget.kind === "guided-lesson" && course.practiceTarget.lessonId === lessonId;
}
