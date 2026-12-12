import { courses } from "./content.js";
import { levels, unique } from "./model.js";
import { packs } from "./packs.js";

// Topic preferences for the original lessons. Every lesson remains available under 不限年龄.
const groups = {
  a2: [0, 1],
  a4: [0, 1],
  a5: [0, 1],
  a6: [0, 1, 3],
  b1: [0, 1],
  b3: [1, 2, 3],
  b4: [1, 2, 3],
  b5: [1, 2, 3],
  c1: [1, 2, 3],
  c2: [1, 2, 3],
  c4: [1, 2, 3],
  d1: [2],
  d2: [1, 2, 3],
  d3: [2],
  d5: [1, 2, 3],
  e1: [1, 2, 3],
  e2: [1, 2, 3],
  e3: [1, 2, 3],
  e5: [1, 2, 3],
};
export function fits(item, age, level) {
  return (
    (level < 0 || item.level === level) &&
    (age < 0 ||
      item.age === age ||
      (item.age === -1 && (!groups[item.id] || groups[item.id].includes(age))))
  );
}
export function coursesFor(age, level) {
  const list = courses.filter((c) => fits(c, age, level));
  return age < 0
    ? list
    : [
        ...list.filter((c) => c.age === age),
        ...list.filter((c) => c.age === -1),
      ];
}

export function coursePlan(age, level) {
  return levels.flatMap((_, i) => coursesFor(age, (i + level) % levels.length));
}
export function recommend(plan, p) {
  return (
    plan.find((c) => c.id === p.current) ||
    plan.find((c) => c.level === p.level && p.steps[c.id] > 0) ||
    plan.find((c) => !p.completed.includes(c.id)) ||
    plan[0]
  );
}
export function afterLesson(plan, lesson, completed) {
  const split = plan.indexOf(lesson) + 1;
  const rest = [...plan.slice(split), ...plan.slice(0, split - 1)];
  return rest.find((c) => !completed.includes(c.id)) || rest[0] || lesson;
}

// Filter before de-duplicating so a shared word always keeps the example from the chosen topic.
export const topics = [...courses, ...packs];
export function vocabulary(age = -1, level = -1, topicId = "") {
  return unique(
    topics
      .filter((t) => fits(t, age, level) && (!topicId || t.id === topicId))
      .flatMap((t) =>
        t.words.map((w) => ({
          ...w,
          source: t.title,
          level: t.level,
          age: t.age,
          topicId: t.id,
        })),
      ),
  );
}
