import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { MatchProvider } from "./context/MatchContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicRoute from "./components/auth/PublicRoute";
import AppLayout from "./components/layout/AppLayout";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import LiveMatch from "./pages/LiveMatch";
import Predictions from "./pages/Predictions";
import Leaderboard from "./pages/Leaderboard";
import FanChat from "./pages/FanChat";
import AskMatch from "./pages/AskMatch";
import Admin from "./pages/Admin";
import InningsSummary from "./components/match/InningsSummary";

function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route
          element={
            <MatchProvider>
              <AppLayout />
            </MatchProvider>
          }
        >
          <Route path="/live" element={<><LiveMatch /><InningsSummary /></>} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/chat" element={<FanChat />} />
          <Route path="/ask" element={<AskMatch />} />
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/live" replace />} />
      <Route path="*" element={<Navigate to="/live" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
