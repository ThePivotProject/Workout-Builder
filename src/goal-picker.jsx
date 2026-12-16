import React from "react";
import { goalCards } from "./focus-goals";
export function GoalPicker({ value, onChange, disabled }) {
  return (
    <fieldset className="focus-goals" disabled={disabled}>
      <legend>What's your focus today? Choose your goal:</legend>
      {Object.entries(goalCards).map(([goal, [title, description]]) => (
        <button
          type="button"
          key={goal}
          aria-pressed={goal === value}
          onClick={() => onChange(goal)}
        >
          <strong>{title}</strong>
          <span>{description}</span>
        </button>
      ))}
    </fieldset>
  );
}
