import AskMatchView from "../components/ai/AskMatchView";
import { useMatch } from "../context/useMatch";

export default function AskMatchPage() {
  const { question, setQuestion, answer, asking, askMatch } = useMatch();
  return (
    <AskMatchView
      question={question}
      setQuestion={setQuestion}
      answer={answer}
      asking={asking}
      onAsk={askMatch}
    />
  );
}
