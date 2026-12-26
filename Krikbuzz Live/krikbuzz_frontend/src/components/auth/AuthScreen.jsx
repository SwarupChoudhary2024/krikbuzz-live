import { useState } from "react";
import { Activity, ArrowUpRight, Eye, EyeOff, Radio, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { forgotPassword, login, resetPassword, signup } from "../../services/authService";

export default function AuthScreen({ mode, setMode, onSuccess, onClose }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(""); // "" | "email" | "code"
  const [code, setCode] = useState("");
  const [info, setInfo] = useState("");
  const go = next => { setStep(next); setError(""); setInfo(""); setPassword(""); setCode(""); };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (step === "email") { const r = await forgotPassword(email); go("code"); setInfo(r.message); return; }
      if (step === "code") { const r = await resetPassword({ email, code, password }); go(""); setInfo(r.message); return; }
      const data = mode === "login"
        ? await login({ email, password })
        : await signup({ name, email, password });
      onSuccess(data);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <div className="auth-page">
    <div className="auth-visual"><div className="auth-glow"/><div className="auth-brand"><span className="brand-mark large"><Activity/></span><span>KRIK<span className="brand-accent">BUZZ</span></span></div><div className="auth-copy"><span className="eyebrow"><span className="live-dot"/> THE GAME NEVER STOPS</span><h1>Every ball.<br/><em>Every moment.</em><br/>Every fan.</h1><p>Your cricket universe, live in one place.</p><div className="auth-feature-row"><span><Radio size={16}/> Live scores</span><span><Sparkles size={16}/> AI insights</span><span><Trophy size={16}/> Fan predictions</span></div></div><div className="auth-ball">🏏</div></div>
    <div className="auth-form-wrap"><form className="auth-card" onSubmit={submit}>
      <div className="auth-card-top"><span className="eyebrow">WELCOME TO KRIKBUZZ</span><h2>{step ? "Reset password" : mode === "login" ? "Welcome back" : "Create your account"}</h2><p>{mode === "login" ? "Sign in to catch every moment live." : "Join the crowd. The next ball is yours."}</p></div>
      {mode === "signup" && <label>Your name<input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" autoComplete="name" maxLength={80} required/></label>}
      <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" maxLength={190} required/></label>
      {step === "code" && <label>6-digit code<input value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" maxLength={6} required/></label>}
      {step !== "email" && <label>{step ? "New password" : "Password"}<span style={{ display: "block", position: "relative" }}>
        <input type={show ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} style={{ paddingRight: 44 }}
          autoComplete={mode === "login" && !step ? "current-password" : "new-password"} required
          {...(mode === "signup" || step ? { pattern: "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,72}", title: "8+ characters: capital, small, number, symbol", placeholder: "8+ chars: A, a, 1, @" } : { placeholder: "Enter your password" })}/>
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
          style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: 0, color: "#8ca2b7", display: "flex" }}>
          {show ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>}
      {mode === "login" && !step && <p className="switch-auth" style={{ textAlign: "right", margin: 0 }}><button type="button" onClick={() => go("email")}>Forgot password?</button></p>}
      {info && <p role="status" className="switch-auth">{info}</p>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="primary-button full-button" disabled={busy}>{busy ? "Please wait..." : step === "email" ? "Send code" : step ? "Change password" : mode === "login" ? "Sign in" : "Create account"} <ArrowUpRight size={17}/></button>
      {step ? <p className="switch-auth"><button type="button" onClick={() => go("")}>Back to sign in</button></p> :
      <p className="switch-auth">{mode === "login" ? "New to Krikbuzz?" : "Already have an account?"} <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>}
      <p className="secure-note"><ShieldCheck size={14}/> Secure sign-in powered by your Krikbuzz server</p>
    </form>{onClose && <button className="back-link" onClick={onClose}>Return to match centre</button>}</div>
  </div>;
}
