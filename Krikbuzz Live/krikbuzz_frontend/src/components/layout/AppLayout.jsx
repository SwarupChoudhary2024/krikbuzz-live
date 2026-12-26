import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import MatchHeading from "./MatchHeading";
import FeedbackMessage from "../common/FeedbackMessage";
import { useMatch } from "../../context/useMatch";

export default function AppLayout() {
  const { error, notice, clearFeedback } = useMatch();

  return (
    <div className="app-shell">
      <Header />
      <main className="main-content">
        <MatchHeading />
        <FeedbackMessage error={error} notice={notice} onDismiss={clearFeedback} />
        <Outlet />
        <Footer />
      </main>
    </div>
  );
}
