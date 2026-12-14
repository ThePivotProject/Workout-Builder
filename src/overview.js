import { sessionDate, today } from "./dates.js";
export function schedule(data) {
  return data.assignments.flatMap((a) => {
    const reports = data.reports.filter((r) => r.assignment === a.id);
    const hold = reports.some((r) => r.body.ready === "Pain or injury");
    return a.body.sessions.map((s, index) => {
      const rows = reports.filter((r) => r.body.index === index);
      const latest = rows[0]?.body;
      const complete = rows.some(
        ({ body: r }) =>
          r.ready === "Ready" &&
          !r.short &&
          s.items.length &&
          s.items.every((_, i) => r.done?.[i] === "Completed"),
      );
      const changes = Object.entries(latest?.done || {}).filter(
        ([, v]) => v === "Declined" || v === "Request modification",
      );
      const review =
        hold || (!!latest && (latest.ready !== "Ready" || changes.length > 0));
      return {
        id: a.id + ":" + index,
        assignment: a.id,
        athlete: a.athlete,
        date: sessionDate(a.body, s),
        title: a.body.name + " · " + s.goal,
        ready: latest?.ready,
        changes,
        feedback: latest?.feedback,
        status: hold
          ? "Paused for pain review"
          : review
            ? "Review"
            : complete
              ? "Complete"
              : latest
                ? "Partial"
                : "Assigned",
        review,
        reported: !!latest,
      };
    });
  });
}
export function weeks(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!row.coach || !row.athlete) continue;
    const d = new Date(row.created);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const key = today(d);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.keys()]
    .sort()
    .reverse()
    .map((start) => {
      const group = groups.get(start);
      const average = (side) =>
        Math.round(
          group.reduce(
            (sum, row) => sum + row[side].reduce((a, v) => a + v * 5, 0),
            0,
          ) / group.length,
        );
      return {
        start,
        count: group.length,
        coach: average("coach"),
        athlete: average("athlete"),
      };
    });
}
