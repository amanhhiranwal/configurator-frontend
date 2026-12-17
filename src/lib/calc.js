// Small helpers shared by the wizard screens (the server remains the source of truth for prices).

export const studentsForGrade = (g) =>
  Array.isArray(g.sections) && g.sections.length
    ? g.sections.reduce((s, x) => s + Math.max(0, Math.floor(Number(x.students) || 0)), 0)
    : Math.max(0, Math.floor(Number(g.students) || 0));

export const totalStudents = (grades) => grades.reduce((s, g) => s + studentsForGrade(g), 0);

// Spread modules over rooms in order: 3 modules / 2 rooms -> [[m1, m2], [m3]]
export function suggestLayout(moduleIds, rooms) {
  const layout = Array.from({ length: rooms }, () => []);
  const n = moduleIds.length;
  moduleIds.forEach((id, k) => layout[Math.min(rooms - 1, Math.floor((k * rooms) / n))].push(id));
  return layout;
}

export const defaultKits = (students, perKit) =>
  Math.ceil((students || 0) / Math.max(1, perKit || 1));
