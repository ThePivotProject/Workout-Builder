import React, { useEffect, useRef, useState } from "react";
import { assessmentVideo } from "./assessment-video-data";
export function AssessmentVideo({ clip, onClip, onRecording = () => {} }) {
  const [recording, setRecording] = useState(false),
    [url, setUrl] = useState(""),
    [error, setError] = useState("");
  const stream = useRef(null),
    recorder = useRef(null),
    parts = useRef([]),
    live = useRef(null),
    limit = useRef(null);
  useEffect(() => {
    if (!clip) {
      setUrl("");
      return;
    }
    const url = URL.createObjectURL(clip);
    setUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [clip]);
  useEffect(
    () => () => {
      clearTimeout(limit.current);
      if (recorder.current?.state === "recording") {
        recorder.current.ondataavailable = null;
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function start() {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error("Live recording is unavailable in this browser.");
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      if (live.current) {
        live.current.srcObject = stream.current;
        await live.current.play();
      }
      parts.current = [];
      const r = new MediaRecorder(stream.current, {
        videoBitsPerSecond: 1000000,
      });
      recorder.current = r;
      r.ondataavailable = (e) => {
        if (e.data.size) parts.current.push(e.data);
      };
      r.onstop = () => {
        clearTimeout(limit.current);
        stream.current?.getTracks().forEach((t) => t.stop());
        stream.current = null;
        const blob = new Blob(parts.current, {
          type: (r.mimeType || "video/webm").split(";")[0],
        });
        if (blob.size > 10 * 1024 * 1024)
          setError("Video exceeds 10 MiB. Please record a shorter clip.");
        else onClip(blob);
        setRecording(false);
        onRecording(false);
      };
      r.start();
      setRecording(true);
      onRecording(true);
      limit.current = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch (e) {
      stream.current?.getTracks().forEach((t) => t.stop());
      setError(e.message || "Camera unavailable. Check camera permission.");
    }
  }
  return (
    <div className="ah-video">
      <h3>Video (optional)</h3>
      <p>
        Only record with permission. Clips are saved privately with this
        assessment when you tap Complete & Save. Limit: 30 seconds and 10 MiB
        per test.
      </p>
      <video ref={live} muted playsInline hidden={!recording} />
      {url && !recording && <video src={url} controls playsInline />}
      <button
        type="button"
        onClick={() => (recording ? recorder.current?.stop() : start())}
      >
        {recording ? "Stop recording" : "🎥 Record live video"}
      </button>
      {clip && !recording && (
        <button type="button" onClick={() => onClip(null)}>
          Remove clip
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function SavedAssessmentVideos({ assessment, target, tests }) {
  const [list, setList] = useState([]),
    [view, setView] = useState(null),
    [error, setError] = useState("");
  async function refresh() {
    try {
      setList(await assessmentVideo("list", target, assessment));
    } catch (e) {
      setError(`Video list unavailable: ${e.message}`);
    }
  }
  useEffect(() => {
    refresh();
  }, [assessment, target]);
  useEffect(
    () => () => {
      if (view?.url) URL.revokeObjectURL(view.url);
    },
    [view],
  );
  async function open(index) {
    try {
      const blob = await assessmentVideo("load", target, assessment, index);
      setView({ index, url: URL.createObjectURL(blob) });
    } catch (e) {
      setError(e.message);
    }
  }
  async function remove(index) {
    try {
      await assessmentVideo("delete", target, assessment, index);
      if (view?.index === index) setView(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  }
  if (!list.length && !error) return null;
  return (
    <div>
      <h4>Saved videos</h4>
      {list.map((v) => (
        <div key={v.index}>
          <span>
            Test {v.index + 1} · {tests[v.index]?.name}
          </span>
          <button type="button" onClick={() => open(v.index)}>
            View
          </button>
          <button type="button" onClick={() => remove(v.index)}>
            Delete video
          </button>
        </div>
      ))}
      {view && (
        <video
          controls
          playsInline
          src={view.url}
          style={{ width: "100%", maxWidth: 420 }}
        />
      )}
      {error && <p role="status">{error}</p>}
    </div>
  );
}
