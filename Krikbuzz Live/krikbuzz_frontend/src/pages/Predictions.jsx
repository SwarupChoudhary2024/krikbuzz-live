import PredictionsView from "../components/prediction/PredictionsView";
import { useMatch } from "../context/useMatch";

export default function PredictionsPage() {
  const { match, prediction, setPrediction, submitPrediction } = useMatch();
  return (
    <PredictionsView
      match={match}
      prediction={prediction}
      setPrediction={setPrediction}
      onSubmit={submitPrediction}
    />
  );
}
