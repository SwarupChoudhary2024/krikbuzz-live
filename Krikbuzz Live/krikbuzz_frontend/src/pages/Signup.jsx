import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthScreen from "../components/auth/AuthScreen";

export default function Signup() {
  const { login } = useAuth();
  const navigate = useNavigate();

  return (
    <AuthScreen
      mode="signup"
      setMode={() => navigate("/login")}
      onSuccess={(data) => {
        login(data.token, data.user);
        navigate("/live", { replace: true });
      }}
    />
  );
}
