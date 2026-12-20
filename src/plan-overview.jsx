import React, { useState } from "react";
import { Pamphlet } from "./pamphlet";
import { describePlan, overviewHTML, overviewText } from "./plan-overview";
import "./plan-overview.css";

export function PlanOverview({ plan, share = false }) {
  const [message, setMessage] = useState("");
  const [grid,setGrid]=useState("week"), [week,setWeek]=useState(1), [selected,setSelected]=useState(null);
  const overview = describePlan(plan);
  async function copy() {
    try {
      const text = overviewText(plan);
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(text);
      else {
        const field = document.createElement("textarea");
        field.value = text;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw Error("Copy unavailable");
      }
      setMessage("Formatted text copied.");
    } catch {
      setMessage("Copy unavailable. Select the overview text to copy it.");
    }
  }
  async function shareText() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: overview.name, text: overviewText(plan) });
      setMessage("");
    } catch (error) {
      if (error.name !== "AbortError")
        setMessage("Sharing unavailable. Use Copy Formatted Text.");
    }
  }
  async function download() {
    try {
      const response = await fetch(new URL("./grit.webp", document.baseURI));
      if (!response.ok) throw Error("Logo unavailable");
      const blob = await response.blob();
      const logo = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const url = URL.createObjectURL(
        new Blob([overviewHTML(plan, logo)], {
          type: "text/html;charset=utf-8",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${overview.name.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-|-$/g, "") || "grit-workout"}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setMessage("Workout file downloaded.");
    } catch {
      setMessage("Could not create the file. Please try again.");
    }
  }
  return (
    <section className="plan-overview" aria-label="Full Overview">
      <h2>Full Overview</h2>
      <h3>{overview.name}</h3>
      <p>
        <strong>Focus</strong> {overview.focus} · <strong>Sport</strong>{" "}
        {overview.sport} · <strong>Age division</strong> {overview.age}
      </p>
      {overview.weeks.length > 1 && (
        <div>
          <h3>Weekly progression</h3>
          <ul>
            {overview.weeks.map((week) => (
              <li key={week.week}>
                Week {week.week}
                {week.phase && ` · ${week.phase}`}
              </li>
            ))}
          </ul>
        </div>
      )}
      {share && (
        <div className="overview-actions">
          <button type="button" onClick={shareText}>
            Share via Text / Messenger
          </button>
          <button type="button" onClick={copy}>
            Copy Formatted Text
          </button>
          <button type="button" onClick={download}>
            Download / Share File
          </button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
      <section className="overview-calendar" aria-label="Training calendar"><div className="overview-actions"><button aria-pressed={grid==='week'} onClick={()=>setGrid('week')}>Week View</button><button aria-pressed={grid==='month'} onClick={()=>setGrid('month')}>Month Grid View</button>{grid==='week'&&overview.weeks.map(w=><button key={w.week} aria-pressed={week===w.week} onClick={()=>setWeek(w.week)}>Week {w.week}</button>)}</div><div className="overview-calendar-grid">{overview.sessions.map((session,index)=>(grid==='month'||session.week===week)&&<button key={index} onClick={()=>setSelected(index)}><small>WEEK {session.week}</small><strong>{session.label}</strong><span>{session.location} · {plan.minutes||plan.p?.minutes||'—'} min</span></button>)}</div></section>
      {selected!==null&&<Pamphlet title={overview.sessions[selected].label} items={(plan.sessions[selected].items||[]).map((item,i)=>({id:item.id,dose:overview.sessions[selected].items[i]?.prescription||''}))} preview onClose={()=>setSelected(null)}/>}
      <details><summary>Full exercise details</summary>
      {overview.sessions.map((session, index) => (
        <details key={index} open>
          <summary>
            {overview.weeks.length > 1 && `Week ${session.week} · `}
            {session.label}
          </summary>
          <p>
            {session.location} · <strong>Equipment</strong>{" "}
            {session.gear.join(", ") || "None listed"}
          </p>
          {session.blocks.length > 0 && (
            <ul>
              {session.blocks.slice(0, 1).map(([seconds, title, cue]) => (
                <li key={title}>
                  <strong>{title}</strong> · {Math.floor(seconds / 60)}:
                  {String(seconds % 60).padStart(2, "0")} · {cue}
                </li>
              ))}
            </ul>
          )}
          <ul>
            {session.items.map((item, i) => (
              <li key={i}>
                <strong>{item.name}</strong> · {item.prescription}
                {item.distance && ` · ${item.distance}`}
                {item.variation && <div>{item.variation}</div>}
                {item.details && <div>{item.details}</div>}
                {item.cues.length > 0 && (
                  <div>How to: {item.cues.join(" · ")}</div>
                )}
                {item.note && <div>{item.note}</div>}
              </li>
            ))}
          </ul>
          {session.blocks.length > 1 && (
            <ul>
              {session.blocks.slice(1).map(([seconds, title, cue]) => (
                <li key={title}>
                  <strong>{title}</strong> · {Math.floor(seconds / 60)}:
                  {String(seconds % 60).padStart(2, "0")} · {cue}
                </li>
              ))}
            </ul>
          )}
        </details>
      ))}
      </details>
    </section>
  );
}
