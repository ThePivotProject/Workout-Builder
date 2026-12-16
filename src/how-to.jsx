import React from "react";
import { Photos } from "./photos";
import { media } from "./assets";
export function HowTo({ exercise }) {
  if (media(exercise.id).status === "approved")
    return <Photos key={exercise.id} exercise={exercise} />;
  return (
    <div className="gym-how">
      <p>
        <b>Setup · coach demo</b>
        {exercise.start}
      </p>
      <p>
        <b>Move</b>
        {exercise.action}
      </p>
      <p>
        <b>Finish</b>
        {exercise.finish}
      </p>
    </div>
  );
}
