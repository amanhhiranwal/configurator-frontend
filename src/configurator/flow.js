// The wizard's screens, grouped the way the sidebar shows them:
//  01 Customer Details · 02 Students · 03 Modules (A Module, B Ratio, C Labs) · 04 Faculty
//  05 Lab Configuration (one sub-step per lab config master, skippable) · 06 Review · 07 Pricing

import { studentsForGrade, totalStudents } from '../lib/calc.js';

export function buildFlow(data, state) {
  const infraIncluded = state.infrastructure.include !== false; // null (not asked yet) still shows the group

  const groups = [
    { id: 'customer', label: 'Customer Details', screens: [{ id: 'customer' }] },
    { id: 'students', label: 'Students', screens: [{ id: 'students' }] },
    {
      id: 'modules',
      label: 'Modules',
      screens: [
        { id: 'modules', label: 'Module' },
        { id: 'ratio', label: 'Ratio' },
        { id: 'labs', label: 'Labs' },
      ],
    },
    { id: 'faculty', label: 'Faculty', screens: [{ id: 'faculty' }] },
    {
      id: 'infra',
      label: 'Lab Configuration',
      skipped: !infraIncluded,
      screens: data.labItems.map((it) => ({ id: `infra-${it.code}`, label: it.name, item: it })),
    },
    { id: 'review', label: 'Review', screens: [{ id: 'review' }] },
    { id: 'pricing', label: 'Pricing', screens: [{ id: 'pricing' }] },
  ].filter((g) => g.screens.length);

  const visible = groups.filter((g) => !g.skipped);
  const screens = visible.flatMap((g) => g.screens.map((s) => ({ ...s, group: g.id })));
  return { groups, visible, screens };
}

// Returns an error message (string) when the screen can't be left yet, otherwise null.
export function validate(screenId, state, data) {
  const c = state.customer;
  switch (screenId) {
    case 'customer': {
      const errors = {};
      if (!c.first_name.trim()) errors.first_name = 'Required';
      if (!/^\S+@\S+\.\S+$/.test(c.email)) errors.email = 'Enter a valid email address';
      if (!c.institution.trim()) errors.institution = 'Required';
      return Object.keys(errors).length
        ? { message: 'Please fill the highlighted fields.', fields: errors }
        : null;
    }
    case 'students':
      return totalStudents(state.grades) > 0
        ? null
        : { message: 'Add at least one grade with students.' };
    case 'modules':
      return state.modules.length ? null : { message: 'Select at least one module.' };
    case 'ratio': {
      const noStudents = state.modules.filter((m) =>
        m.grade_ids.every(
          (gid) => !studentsForGrade(state.grades.find((g) => g.grade_id === gid) || {}),
        ),
      );
      return noStudents.length
        ? {
            message: `No students entered for the grades selected in: ${noStudents.map((m) => data.modules.find((x) => x.id === m.module_id).name).join(', ')}.`,
          }
        : null;
    }
    case 'labs': {
      const unassigned = state.modules.filter(
        (m) => !state.labs.assignments.some((ids) => ids.includes(m.module_id)),
      );
      if (unassigned.length)
        return {
          message: `Assign every module to a room (missing: ${unassigned.map((m) => data.modules.find((x) => x.id === m.module_id).name).join(', ')}).`,
        };
      return null;
    }
    case 'faculty':
      if (state.faculty.include && !state.faculty.on_site && !state.faculty.off_site)
        return { message: 'Pick a training mode or untick faculty training.' };
      if (state.faculty.include && state.faculty.off_site && !(Number(state.faculty.teachers) > 0))
        return { message: 'Enter the number of teachers for off-site training.' };
      return null;
    default:
      return null;
  }
}
