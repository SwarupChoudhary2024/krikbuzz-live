import { useState } from "react";

// Flag images from flagcdn.com. The short name is shown if there is no flag or it fails to load.
export default function TeamFlag({ flag, code }) {
  const [failed, setFailed] = useState("");
  if (!flag || failed === flag) {
    return <div className="team-flag team-flag-text" aria-hidden="true">{code}</div>;
  }
  return <img className="team-flag" src={`https://flagcdn.com/w160/${flag}.png`} alt="" onError={() => setFailed(flag)} />;
}
