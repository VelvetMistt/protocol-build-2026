import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import {
  Activity,   AlertTriangle, BarChart3, Bell, Eye, EyeOff, LockKeyhole,
  LogOut, Mic, MicOff, Settings, Shield, ShieldCheck, Trash2,
  UserRound, Users, X
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";
import { api } from "./services/api";
import "./microphone.css";

type User = { id: number; name: string; email: string; phone?: string; protection_enabled: boolean };
type Analysis = {
  score: number; risk_level: string; patterns: string[]; matches: { phrase: string; category: string; explanation: string }[];
  reasons: string[]; summary: string; disclaimer: string;
};

const scenarios: Record<string, { label: string; text: string }> = {
  benign: {
    label: "Benign - Normal bank inquiry",
    text: "I called my bank to ask about the interest rate on my savings account. The representative verified my usual account details and told me to visit the official branch.",
  },
  suspicious: {
    label: "Suspicious - Authority threat",
    text: "This is the cyber crime department. There is a criminal case against your account. You are under investigation and must stay on the line.",
  },
  high: {
    label: "High risk - Full scam pattern",
    text: "I am calling from the CBI. You will be arrested because money laundering is linked to your account. Do not tell anyone. Act immediately. Pay a security deposit through UPI now.",
  },
};

function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("scamshield_user");
    const token = localStorage.getItem("scamshield_token");
    return saved && token ? JSON.parse(saved) : null;
  });
  const login = (nextUser: User, token: string) => {
    localStorage.setItem("scamshield_token", token);
    localStorage.setItem("scamshield_user", JSON.stringify(nextUser));
    setUser(nextUser);
  };
  const logout = () => {
    localStorage.removeItem("scamshield_token");
    localStorage.removeItem("scamshield_user");
    setUser(null);
  };
  return (
    <BrowserRouter>
      {user ? <Shell user={user} setUser={setUser} logout={logout} /> :
        <Routes>
          <Route path="/register" element={<AuthPage mode="register" login={login} />} />
          <Route path="*" element={<AuthPage mode="login" login={login} />} />
        </Routes>}
    </BrowserRouter>
  );
}

function AuthPage({ mode, login }: { mode: "login" | "register"; login: (u: User, t: string) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo("");
    if (mode === "register") {
      if (!name.trim()) return setError("Full name is required.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
      if (password.length < 8) return setError("Password must be at least 8 characters.");
      if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) return setError("Use one uppercase letter and one number.");
      if (password !== confirm) return setError("Passwords do not match.");
    }
    setLoading(true);
    try {
      const response = await api.post(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        email, password, ...(mode === "register" ? { name, phone } : {}),
      });
      if (!remember) localStorage.setItem("scamshield_session_only", "true");
      login(response.data.user, response.data.access_token);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to complete the request.");
    } finally { setLoading(false); }
  };

  const forgot = async () => {
    try {
      const res = await api.post("/api/auth/forgot-password", { email });
      setInfo(res.data.message);
    } catch { setInfo("No email service is configured. Use the demo account to sign in."); }
  };

  const tryDemo = () => {
    setEmail("demo@scamshield.local");
    setPassword("Demo@12345");
  };

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <div className="brand"><div className="brand-mark"><ShieldCheck /></div><span>ScamShield</span></div>
        <div className="visual-copy">
          <span className="eyebrow">REAL-TIME PROTECTION</span>
          <h1>Stay safe from digital arrest scams.</h1>
          <p>Listen, understand suspicious patterns, and get a clear warning before money is transferred.</p>
        </div>
        <div className="visual-status"><Activity /> AI-assisted scam detection is ready</div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <div className="auth-heading">
            <span className="mobile-brand"><ShieldCheck /> ScamShield</span>
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p>{mode === "login" ? "Sign in to monitor and protect your conversations." : "Set up your protection account."}</p>
          </div>
          {mode === "register" && <label>Full name<input value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" /></label>}
          <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></label>
          {mode === "register" && <label>Phone number <span className="optional">(optional)</span><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" /></label>}
          <label>Password
            <div className="password-wrap"><input type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {mode === "register" && <>
            <label>Confirm password
              <div className="password-wrap"><input type={showConfirm ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Re-enter password" />
                <button type="button" aria-label={showConfirm ? "Hide password" : "Show password"} onClick={() => setShowConfirm(!showConfirm)}>
                  {showConfirm ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {password && <PasswordStrength password={password} />}
          </>}
          {mode === "login" && <div className="auth-options"><label className="check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember me</label><button type="button" className="link-button" onClick={forgot}>Forgot password?</button></div>}
          {error && <div className="inline-error"><AlertTriangle /> {error}</div>}
          {info && <div className="inline-info">{info}</div>}
          <button className="primary full" type="submit" disabled={loading}>{loading ? "Please wait..." : mode === "login" ? "Sign in securely" : "Create account"}</button>
          {mode === "login" && <div className="demo-card">
            <div><span className="demo-label">DEMO ACCOUNT</span><strong>demo@scamshield.local</strong><small>Password: Demo@12345</small></div>
            <button type="button" onClick={tryDemo}>Try Demo Account</button>
          </div>}
          <p className="auth-switch">{mode === "login" ? "New to ScamShield?" : "Already have an account?"}
            <button type="button" onClick={() => navigate(mode === "login" ? "/register" : "/login")}>{mode === "login" ? "Create account" : "Sign in"}</button>
          </p>
        </form>
      </section>
    </main>
  );
}

function PasswordStrength({ password }: { password: string }) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const label = ["Too weak", "Weak", "Fair", "Good", "Strong"][score];
  return <div className="strength"><div className="strength-bars">{[1,2,3,4].map(i => <i key={i} className={i <= score ? "active" : ""} />)}</div><span>{label}</span></div>;
}

function Shell({ user, setUser, logout }: { user: User; setUser: (u: User) => void; logout: () => void }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand sidebar-brand"><div className="brand-mark"><ShieldCheck /></div><span>ScamShield</span></div>
        <nav>
          <NavLink to="/dashboard"><Shield /> <span>Dashboard</span></NavLink>
          <NavLink to="/monitor"><Mic /> <span>Live monitor</span></NavLink>
          <NavLink to="/analytics"><BarChart3 /> <span>Analytics</span></NavLink>
          <NavLink to="/contacts"><Users /> <span>Trusted contacts</span></NavLink>
          <NavLink to="/settings"><Settings /> <span>Settings</span></NavLink>
        </nav>
        <div className="profile-card"><div className="avatar">{user.name.slice(0,1).toUpperCase()}</div><div><strong>{user.name}</strong><span>{user.email}</span></div><button onClick={logout} aria-label="Logout"><LogOut /></button></div>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<Dashboard user={user} setUser={setUser} />} />
          <Route path="/monitor" element={<Monitor />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/settings" element={<SettingsPage user={user} setUser={setUser} logout={logout} />} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </main>
    </div>
  );
}

function Topbar({ title, subtitle }: { title: string; subtitle?: string }) {
  return <header className="topbar"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div><div className="topbar-actions"><span className="live-dot">Protection active</span><Bell /></div></header>;
}

function Dashboard({ user, setUser }: { user: User; setUser: (u: User) => void }) {
  const [data, setData] = useState<any>(null);
  const navigate = useNavigate();
  const load = async () => { const res = await api.get("/api/dashboard"); setData(res.data); };
  useEffect(() => { load().catch(() => {}); }, []);
  const toggle = async () => {
    const enabled = !user.protection_enabled;
    await api.post("/api/settings/protection", null, { params: { enabled } });
    setUser({...user, protection_enabled: enabled});
    load();
  };
  if (!data) return <><Topbar title="Security dashboard" /><div className="loading">Loading protection state...</div></>;
  return <>
    <Topbar title={`Good morning, ${data.name}`} subtitle="Here is your protection status today." />
    <div className="dashboard-grid">
      <section className="card protection-card"><div><span>Protection mode</span><strong>{data.protection_enabled ? "ON" : "OFF"}</strong></div><button className={`toggle ${data.protection_enabled ? "on" : ""}`} onClick={toggle} aria-label="Toggle protection"><i /></button></section>
      <section className="card metric-card"><div className="metric-icon"><Activity /></div><div><span>Current risk</span><strong>{data.risk_score}</strong><em className={`badge ${data.risk_level.toLowerCase()}`}>{data.risk_level}</em></div></section>
      <section className="card metric-card"><div className="metric-icon amber"><AlertTriangle /></div><div><span>Suspicious patterns</span><strong>{data.total_suspicious}</strong><small>Detection records</small></div></section>
      <section className="card monitor-card"><div><span>Conversation monitoring</span><strong>{data.monitoring ? "Active" : "Ready"}</strong></div><button className="primary" onClick={() => navigate("/monitor")}><Mic /> Start monitoring</button></section>
    </div>
    <div className="dashboard-columns">
      <section className="card wide-card"><div className="card-title"><div><h2>Recent activity</h2><p>Latest protection events</p></div></div>
        <div className="timeline">{data.activity.map((a:any, i:number) => <div className="timeline-row" key={i}><span className="timeline-dot" /><div><strong>{a.type}</strong><p>{a.summary}</p></div><time>{new Date(a.created_at).toLocaleDateString()}</time></div>)}</div>
      </section>
      <section className="card side-card"><div className="card-title"><div><h2>Trusted contact</h2><p>Emergency support</p></div><Users /></div><div className="contact-status"><ShieldCheck /><div><strong>{data.trusted_contact_status}</strong><span>Ready for simulated alerts</span></div></div><button className="secondary full" onClick={() => navigate("/contacts")}>Manage contacts</button></section>
    </div>
  </>;
}

function Monitor() {
  const [scenario, setScenario] = useState("benign");
  const [transcript, setTranscript] = useState(scenarios.benign.text);
  const [monitoring, setMonitoring] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [warning, setWarning] = useState(false);
  const [permission, setPermission] = useState("Not requested");
  const [micHelp, setMicHelp] = useState("");
  const recognitionRef = useRef<any>(null);

  const loadScenario = (key: string) => { setScenario(key); setTranscript(scenarios[key].text); setAnalysis(null); setWarning(false); };
  const startMic = async () => {
    setMicHelp("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermission("Microphone unavailable");
      setMicHelp("This browser does not support microphone access. You can still use the demo conversations or type a transcript.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setPermission("Microphone allowed; speech recognition unsupported");
        setMicHelp("This browser can access the microphone but does not support speech-to-text. Use a demo conversation or type the transcript.");
        return;
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = true; recognition.interimResults = true;
      recognition.lang = navigator.language || "en-US";
      setTranscript("");
      setAnalysis(null);
      setWarning(false);
      recognition.onresult = (event: any) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript + " ";
        setTranscript(text.trim());
      };
      recognition.onerror = (event: any) => {
        const messages: Record<string, string> = {
          "not-allowed": "Speech recognition permission was blocked. Allow microphone access for this site and try again.",
          "service-not-allowed": "This browser has blocked its speech recognition service. Use a demo conversation or type the transcript.",
          "audio-capture": "No usable microphone was found. Check that a microphone is connected and enabled in Windows sound settings.",
          "network": "The browser speech service could not connect. Check your internet connection, or use a demo conversation.",
          "no-speech": "No speech was heard. Check your microphone and try speaking again.",
        };
        const message = messages[event.error] || `Speech recognition stopped (${event.error || "unknown error"}).`;
        setPermission(event.error === "not-allowed" ? "Permission blocked" : "Recognition stopped");
        setMicHelp(message);
        setMonitoring(false);
      };
      recognition.onend = () => setMonitoring(false);
      recognition.start();
      recognitionRef.current = recognition;
      setPermission("Granted");
      setMonitoring(true);
    } catch (error) {
      const errorName = error instanceof DOMException ? error.name : "";
      if (errorName === "NotAllowedError" || errorName === "SecurityError") {
        setPermission("Permission blocked");
        setMicHelp("Microphone permission is blocked for this page. In VS Code's browser, open site permissions from the address bar and allow Microphone. Also check Windows Settings > Privacy & security > Microphone, then reload this page.");
      } else if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError") {
        setPermission("No microphone found");
        setMicHelp("Connect or enable a microphone in Windows sound settings, then try again.");
      } else if (errorName === "NotReadableError" || errorName === "TrackStartError") {
        setPermission("Microphone unavailable");
        setMicHelp("The microphone may be in use by another application or disabled by Windows. Close other apps using it and try again.");
      } else {
        setPermission("Microphone unavailable");
        setMicHelp(`Could not start microphone access${errorName ? ` (${errorName})` : ""}. Check browser and Windows microphone permissions.`);
      }
    }
  };
  const stopMic = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setMonitoring(false);
  };
  const analyze = async () => {
    if (!transcript.trim()) return;
    try {
      const res = await api.post("/api/analyze", { transcript });
      setAnalysis(res.data);
      if (["HIGH","CRITICAL"].includes(res.data.risk_level)) setWarning(true);
    } catch (err: any) { alert(err.response?.data?.detail || "Analysis unavailable"); }
  };

  useEffect(() => {
    if (!monitoring || !transcript.trim()) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.post("/api/analyze", { transcript, persist: false });
        if (active) {
          setAnalysis(res.data);
          if (["HIGH", "CRITICAL"].includes(res.data.risk_level)) setWarning(true);
        }
      } catch {
        if (active) setMicHelp("Live analysis could not reach the server. Check your connection; you can submit the transcript again after recording.");
      }
    }, 700);
    return () => { active = false; window.clearTimeout(timer); };
  }, [monitoring, transcript]);

  const highlighted = (text: string) => {
    if (!analysis?.matches.length) return text;
    let remaining = text;
    return analysis.matches.reduce((result, match) => result.replace(match.phrase, `<mark>${match.phrase}</mark>`), remaining);
  };

  return <>
    <Topbar title="Conversation monitor" subtitle="Analyze a call or use a synthetic demo conversation." />
    <div className="monitor-grid">
      <section className="card transcript-card">
        <div className="card-title"><div><h2>Live transcript</h2><p>Microphone: {permission}</p></div><span className={`status-badge ${monitoring ? "live" : ""}`}>{monitoring ? "Recording · auto-analyzing" : "Stopped"}</span></div>
        {micHelp && <div className="mic-help" role="status">{micHelp}</div>}
        <div className="mic-controls"><button className="primary" onClick={startMic} disabled={monitoring}><Mic /> Start microphone</button><button className="secondary" onClick={stopMic} disabled={!monitoring}><MicOff /> Stop</button></div>
        <p className="live-analysis-note">While recording, recognized speech is analyzed automatically. Stop and submit to save it to your history.</p>
        <label className="scenario-label">Demo conversation
          <select value={scenario} onChange={e => loadScenario(e.target.value)}>{Object.entries(scenarios).map(([key,v]) => <option value={key} key={key}>{v.label}</option>)}</select>
        </label>
        <textarea value={transcript} onChange={e => setTranscript(e.target.value)} rows={8} aria-label="Editable transcript" />
        <div className="transcript-actions"><button className="secondary" onClick={() => setTranscript("")}><Trash2 /> Clear</button><button className="primary" onClick={analyze}><ShieldCheck /> Submit for analysis</button></div>
      </section>
      <section className="card risk-card">
        <div className="card-title"><div><h2>Detection result</h2><p>Heuristic warning indicator</p></div></div>
        {analysis ? <>
          <div className="score-ring" style={{"--score": `${analysis.score * 3.6}deg`} as React.CSSProperties}><div><strong>{analysis.score}</strong><span>/100</span></div></div>
          <span className={`badge ${analysis.risk_level.toLowerCase()}`}>{analysis.risk_level} RISK</span>
          <p className="analysis-summary">{analysis.summary}</p>
          <div className="pattern-list">{analysis.patterns.length ? analysis.patterns.map(p => <span key={p}><AlertTriangle /> {p}</span>) : <span><ShieldCheck /> No suspicious stage detected</span>}</div>
          <small className="disclaimer">{analysis.disclaimer}</small>
        </> : <div className="empty-state"><Shield /><p>Select a scenario or edit the transcript, then submit it for analysis.</p></div>}
      </section>
    </div>
    {analysis && analysis.matches && analysis.matches.length > 0 && <section className="card matches-card"><div className="card-title"><div><h2>Suspicious statement highlights</h2><p>Exact wording matched by the detection engine</p></div></div><div className="highlight-box" dangerouslySetInnerHTML={{__html: highlighted(transcript)}} /><div className="detection-cards">{analysis.matches.map((m,i) => <div key={i}><strong>{m.category}</strong><p>“{m.phrase}”</p><small>{m.explanation}</small></div>)}</div></section>}
    {warning && analysis && <WarningModal analysis={analysis} onClose={() => setWarning(false)} />}
  </>;
}

function WarningModal({ analysis, onClose }: { analysis: Analysis; onClose: () => void }) {
  const navigate = useNavigate();
  return <div className="modal-backdrop"><section className="warning-modal" role="dialog" aria-modal="true"><button className="modal-close" onClick={onClose}><X /></button><div className="warning-icon"><AlertTriangle /></div><span className="warning-kicker">DIGITAL ARREST SCAM WARNING</span><h2>Do not transfer any money.</h2><p>The conversation may be trying to create fear and pressure. Verify the caller using an official phone number independently.</p><div className="warning-stages">{analysis.patterns.map(p => <span key={p}>{p}</span>)}</div><div className="modal-actions"><button className="secondary" onClick={() => navigate("/dashboard")}>Return to dashboard</button><button className="danger" onClick={onClose}>View detection details</button></div></section></div>;
}

function Analytics() {
  const [records, setRecords] = useState<any[]>([]);
  useEffect(() => { api.get("/api/history").then(res => setRecords(res.data)).catch(() => {}); }, []);
  const chartData = [...records].reverse().map((r,i) => ({name:`${i+1}`, score:r.score}));
  const categories = ["Authority impersonation","Threats and accusations","Isolation","Urgency","Payment demands"].map(name => ({
    name: name.split(" ")[0], count: records.filter(r => r.patterns.includes(name)).length
  }));
  const distribution = ["LOW","MODERATE","HIGH","CRITICAL"].map(level => ({name:level, count:records.filter(r=>r.risk_level===level).length}));
  return <>
    <Topbar title="Analytics" subtitle="Your real detection history and risk patterns." />
    <div className="analytics-grid">
      <section className="card chart-card"><div className="card-title"><div><h2>Risk progression</h2><p>Most recent detections</p></div></div><div className="chart"><ResponsiveContainer><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Area type="monotone" dataKey="score" stroke="#18b879" fill="#18b87933" /></AreaChart></ResponsiveContainer></div></section>
      <section className="card chart-card"><div className="card-title"><div><h2>Detected categories</h2><p>Pattern frequency</p></div></div><div className="chart"><ResponsiveContainer><BarChart data={categories}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#18b879" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div></section>
    </div>
    <section className="card table-card"><div className="card-title"><div><h2>Detection history</h2><p>Demo and user-generated records</p></div></div><div className="table-wrap"><table><thead><tr><th>Date and time</th><th>Risk score</th><th>Category</th><th>Conversation summary</th><th>Alert</th></tr></thead><tbody>{records.map(r => <tr key={r.id}><td>{new Date(r.created_at).toLocaleString()}</td><td><strong>{r.score}</strong></td><td><span className={`badge ${r.risk_level.toLowerCase()}`}>{r.risk_level}</span></td><td>{r.summary}</td><td>{r.alert_status}</td></tr>)}</tbody></table></div></section>
    <section className="card chart-card distribution"><div className="card-title"><div><h2>Risk distribution</h2><p>Records by category</p></div></div><div className="chart"><ResponsiveContainer><BarChart data={distribution}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#2dd4bf" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div></section>
  </>;
}

function Contacts() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [selected, setSelected] = useState<number | "">("");
  const [alertConsent, setAlertConsent] = useState(false);
  const [message, setMessage] = useState("");
  const load = async () => {
    const [c,a] = await Promise.all([api.get("/api/contacts"), api.get("/api/alerts")]);
    setContacts(c.data); setAlerts(a.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);
  const add = async (e: React.FormEvent) => { e.preventDefault(); await api.post("/api/contacts",{name,phone,consent}); setName(""); setPhone(""); setConsent(false); load(); };
  const send = async () => {
    if (!selected || !alertConsent) return setMessage("Select a contact and give explicit consent.");
    try {
      const res = await api.post("/api/alerts/simulate",{contact_id:selected,consent:true,risk_level:"CRITICAL",patterns:["Authority impersonation","Threats and accusations","Payment demands"],reason:"Demo high-risk digital arrest scam alert"});
      setMessage(res.data.message); load();
    } catch (err:any) { setMessage(err.response?.data?.detail || "Unable to create alert."); }
  };
  return <>
    <Topbar title="Trusted contacts" subtitle="Create and manage simulated safety alerts." />
    <div className="contacts-grid">
      <section className="card"><div className="card-title"><div><h2>Add trusted contact</h2><p>Use only synthetic demo details</p></div><UserRound /></div><form className="contact-form" onSubmit={add}><label>Contact name<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Demo family member" /></label><label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="+91 91234 56780" /></label><label className="check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} /> I consent to this demo contact</label><button className="primary" type="submit">Add contact</button></form></section>
      <section className="card"><div className="card-title"><div><h2>Send simulated alert</h2><p>No real SMS or WhatsApp is sent</p></div><Bell /></div><label>Trusted contact<select value={selected} onChange={e=>setSelected(Number(e.target.value))}><option value="">Select a contact</option>{contacts.map(c=><option value={c.id} key={c.id}>{c.name} - {c.phone}</option>)}</select></label><div className="alert-preview"><span>ALERT PREVIEW</span><strong>High-risk digital arrest scam detected</strong><p>Demo Senior · CRITICAL risk · Authority, threats and payment demands · {new Date().toLocaleString()}</p></div><label className="check"><input type="checkbox" checked={alertConsent} onChange={e=>setAlertConsent(e.target.checked)} /> I explicitly consent to create this demo notification</label><button className="danger full" onClick={send}>Send simulated alert</button>{message && <div className="inline-info">{message}</div>}</section>
    </div>
    <section className="card table-card"><div className="card-title"><div><h2>Alert history</h2><p>Clearly labeled simulation records</p></div></div><div className="table-wrap"><table><thead><tr><th>Time</th><th>Contact</th><th>Risk</th><th>Patterns</th><th>Status</th></tr></thead><tbody>{alerts.map(a=><tr key={a.id}><td>{new Date(a.created_at).toLocaleString()}</td><td>{a.contact_name}</td><td><span className={`badge ${a.risk_level.toLowerCase()}`}>{a.risk_level}</span></td><td>{a.patterns}</td><td>{a.status}</td></tr>)}</tbody></table></div></section>
  </>;
}

function SettingsPage({ user, setUser, logout }: { user: User; setUser:(u:User)=>void; logout:()=>void }) {
  const [message,setMessage]=useState("");
  const toggle = async () => { const enabled=!user.protection_enabled; await api.post("/api/settings/protection",null,{params:{enabled}}); setUser({...user,protection_enabled:enabled}); };
  const clear = async () => { const res=await api.delete("/api/history"); setMessage(res.data.message); };
  return <>
    <Topbar title="Settings" subtitle="Account, privacy and protection preferences." />
    <div className="settings-grid">
      <section className="card"><div className="card-title"><div><h2>Account information</h2><p>Signed-in profile</p></div><UserRound /></div><dl><dt>Full name</dt><dd>{user.name}</dd><dt>Email address</dt><dd>{user.email}</dd><dt>Phone</dt><dd>{user.phone || "Not provided"}</dd></dl></section>
      <section className="card"><div className="card-title"><div><h2>Protection preferences</h2><p>Application behavior</p></div><Shield /></div><div className="setting-row"><div><strong>Protection mode</strong><span>Enable scam detection warnings</span></div><button className={`toggle ${user.protection_enabled?"on":""}`} onClick={toggle}><i /></button></div><div className="setting-row"><div><strong>Microphone access</strong><span>Requested only when monitoring starts</span></div><LockKeyhole /></div></section>
      <section className="card privacy-card"><div className="card-title"><div><h2>Privacy and data</h2><p>Keep sensitive information limited</p></div><LockKeyhole /></div><p>ScamShield stores account details and detection summaries. Microphone audio is processed by the browser and is not uploaded as raw audio.</p><button className="secondary" onClick={clear}><Trash2 /> Clear conversation data</button>{message && <div className="inline-info">{message}</div>}</section>
      <section className="card logout-card"><div><h2>Session</h2><p>Sign out from this device.</p></div><button className="danger" onClick={logout}><LogOut /> Logout</button></section>
    </div>
  </>;
}

export default App;
