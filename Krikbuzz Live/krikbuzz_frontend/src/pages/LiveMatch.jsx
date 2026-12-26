import LiveView from "../components/match/LiveView";
import { useMatch } from "../context/useMatch";
import { useNavigate } from "react-router-dom";

export default function LiveMatch() {
  const { match, balls, loading } = useMatch();
  const navigate = useNavigate();

  return (
    <LiveView
      match={match}
      balls={balls}
      loading={loading}
      onAsk={() => navigate("/ask")}
      onPredict={() => navigate("/predictions")}
    />
  );
}
