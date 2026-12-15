import React, { useEffect, useState } from "react";

export const protocols = {
  firstStep: [
    "First-step acceleration estimate",
    "m/s²",
    "From a stationary start, mark first movement and first foot contact. Measure horizontal hip travel between those frames.",
  ],
  vertical: [
    "Vertical jump",
    "in",
    "Mark last ground contact and first landing contact. Use similar leg positions at takeoff and landing.",
  ],
  broad: [
    "Broad jump",
    "in",
    "Measure from the takeoff line to the nearest heel at landing with a tape.",
  ],
  birdDog: [
    "Bird dog · trunk control",
    "s",
    "Start on hands and knees. Reach one arm and the opposite leg in line with your trunk. Breathe and keep your pelvis level. Time from a steady reach until the hips turn, the back arches, a limb touches down, or 10 seconds elapse. Rest and repeat on the other side. Stop for pain. Score the shorter clean hold.",
  ],
  hipVideo: [
    "Hip-thrust acceleration estimate",
    "m/s²",
    "Use a bodyweight rep from rest. Mark the start and midpoint of the ascent and measure vertical hip travel between them.",
  ],
};
export function score(test, cm, frames, fps) {
  const t = frames / fps;
  if (test === "broad") return cm / 2.54;
  if (test === "vertical") return (9.80665 * t * t) / 8 / 0.0254;

  return (2 * cm) / 100 / (t * t);
}
export function weekInfo(date) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const monday = d.toISOString().slice(0, 10);
  const index = Math.floor((+d - Date.UTC(1970, 0, 5)) / 604800000);
  return { monday, test: Object.keys(protocols)[index % 5] };
}
export function CameraEntry({ test, apply }) {
  const [file, setFile] = useState(null),
    [url, setUrl] = useState(""),
    [left, setLeft] = useState(""),
    [right, setRight] = useState(""),
    [cm, distance] = useState(""),
    [frames, count] = useState(""),
    [fps, rate] = useState(""),
    [age, group] = useState("");
  useEffect(() => {
    if (!file) return;
    const local = URL.createObjectURL(file);
    setUrl(local);
    return () => URL.revokeObjectURL(local);
  }, [file]);
  const hold = test === "birdDog";
  const result = hold
    ? Math.min(+left, +right)
    : score(test, Number(cm), Number(frames), Number(fps));
  const valid = hold
    ? result > 0 && +left <= 10 && +right <= 10
    : (test === "vertical" || +cm > 0) &&
      (test === "broad" ||
        (+frames > 0 && Number.isInteger(+frames) && +fps > 0)) &&
      Number.isFinite(result) &&
      result >= 0.001 &&
      result < 9999;
  return (
    <details>
      <summary>Calculate from iPhone measurements</summary>
      <p>{protocols[test][2]}</p>
      {hold ? (
        <p>
          Place the phone at hip height, diagonally behind the mat so both hips
          and the trunk stay visible. Review each hold at normal speed. If
          either side cannot hold the position, end the trial and practice the
          reach.
        </p>
      ) : (
        <p>
          Film side-on with a fixed camera and a tape in the plane of motion.
          Count original capture-frame intervals in your video editor.
          Slow-motion playback time can give a different result.
        </p>
      )}
      <label>
        Review a local video
        <input
          type="file"
          accept="video/*"
          onChange={(e) => setFile(e.target.files[0])}
        />
      </label>
      {file && url && (
        <video controls playsInline src={url} style={{ width: "100%" }} />
      )}
      {hold && (
        <div className="grid">
          {[
            ["Left leg", left, setLeft],
            ["Right leg", right, setRight],
          ].map(([label, value, setValue]) => (
            <label key={label}>
              {label} clean hold (s)
              <input
                type="number"
                min="0"
                max="10"
                step="0.001"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
          ))}
        </div>
      )}
      {!hold && test !== "vertical" && (
        <label>
          Measured distance (cm)
          <input
            type="number"
            step="any"
            value={cm}
            onChange={(e) => distance(e.target.value)}
          />
        </label>
      )}
      {!hold && test !== "broad" && (
        <>
          <label>
            Elapsed frame intervals
            <input
              type="number"
              value={frames}
              onChange={(e) => count(e.target.value)}
            />
          </label>
          <label>
            Original capture rate (fps)
            <input
              type="number"
              step="any"
              value={fps}
              onChange={(e) => rate(e.target.value)}
            />
          </label>
        </>
      )}
      <label>
        Age in years
        <input
          type="number"
          value={age}
          onChange={(e) => group(e.target.value)}
        />
      </label>
      <button
        type="button"
        disabled={!valid || !Number.isInteger(+age) || +age < 1 || +age > 100}
        onClick={() =>
          apply(
            result.toFixed(3),
            "Camera v1 · " + test + " · age " + Number(age),
          )
        }
      >
        Use calculated result
        {valid && " · " + result.toFixed(3) + " " + protocols[test][1]}
      </button>
    </details>
  );
}
