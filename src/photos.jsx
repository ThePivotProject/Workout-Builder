import React, { useState } from "react";
import { CameraOff } from "lucide-react";
import { media } from "./assets";
export function Photos({ exercise }) {
  const [failed, set] = useState(false),
    record = media(exercise.id);
  if (record.status !== "approved" || failed)
    return (
      <p className="exercise-photo-placeholder">
        <CameraOff size={22} /> Coach demonstration required ·{" "}
        {failed
          ? "photos unavailable"
          : record.status === "pending"
            ? "photos pending review"
            : "photos not yet available"}
      </p>
    );
  return (
    <div className="grid">
      {["start", "finish"].map((key) => (
        <img
          key={key}
          width="100%"
          loading="lazy"
          src={"./" + record[key]}
          alt={exercise.name + " " + key}
          onError={() => set(true)}
        />
      ))}
    </div>
  );
}
