import { byId } from "./library.js";
export function intervals(items, repWindow = 40) {
  const result = [];
  let end = 0;
  function append(step, duration) {
    end += duration;
    result.push({ ...step, duration, end });
  }
  items.forEach((item, i) => {
    if (!byId[item.id])
      throw Error("This session contains an unavailable exercise.");
    for (let set = 1; set <= item.sets; set++) {
      const step = { item, set, index: i, phase: "Work" };
      append(
        step,
        Number(
          item.reps
            ? item.work_seconds || repWindow
            : item.seconds || repWindow,
        ),
      );
      if (item.rest > 0 && (set < item.sets || i < items.length - 1))
        append({ ...step, phase: "Rest" }, Number(item.rest));
    }
  });
  return result;
}
