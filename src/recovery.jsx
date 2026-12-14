import React from "react";

// Keep a usable recovery path if a screen fails during rendering.
export class Recovery extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const alternate =
      (location.pathname.endsWith("/grit.html")
        ? "./index.html"
        : "./grit.html") +
      location.search +
      location.hash;
    return (
      <main className="recovery-screen" role="alert">
        <h1>We couldn’t open this screen</h1>
        <p>
          Try opening The GRIT again. You may need to sign in again. Changes
          that weren’t saved may be lost.
        </p>
        <button className="hot" onClick={() => location.reload()}>
          Try again
        </button>
        <p>
          <a href={alternate}>Open the backup version</a>
        </p>
      </main>
    );
  }
}
