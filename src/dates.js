import { weekDays } from "./program.js";
export function today(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function sessionDate(plan, s) {
  if (s.date) return s.date;
  if (!plan.startDate) return "";
  const d = new Date(plan.startDate + "T12:00:00");
  if (plan.program) {
    const first = weekDays.indexOf(plan.sessions[0].day);
    const offset = (first + 1 - d.getDay() + 7) % 7;
    d.setDate(
      d.getDate() + offset + 7 * s.week + weekDays.indexOf(s.day) - first,
    );
  }
  return today(d);
}
