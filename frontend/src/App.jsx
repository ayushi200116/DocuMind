import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRight,
  FileText,
  KeyRound,
  LoaderCircle,
  LogOut,
  Mail,
  ShieldCheck,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  clearAuthError,
  loadCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "./features/auth/authSlice.js";
import "./auth.css";

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(loadCurrentUser());
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<RequireSession />}>
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/" element={<Navigate to="/upload" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RequireSession() {
  const { status, user } = useSelector((state) => state.auth);
  if (status === "checking") return <SessionLoading />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function SessionLoading() {
  return (
    <main className="session-loading" aria-live="polite">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <LoaderCircle className="loading-spinner" size={19} />
      <span>Checking your session</span>
    </main>
  );
}

function Brand({ inverse = false }) {
  return (
    <Link className={`brand-link ${inverse ? "brand-link-inverse" : ""}`} to="/login" aria-label="DocuMind home">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span>documind<span className="brand-dot">.</span></span>
    </Link>
  );
}

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, status, error } = useSelector((state) => state.auth);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const isSubmitting = status === "submitting";

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch, mode]);

  useEffect(() => {
    if (user) navigate("/upload", { replace: true });
  }, [navigate, user]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    dispatch(clearAuthError());

    if (isRegister && password !== confirmPassword) {
      setFormError("Those passwords do not match.");
      return;
    }

    const action = isRegister
      ? registerUser({ full_name: fullName.trim(), email: email.trim(), password })
      : loginUser({ email: email.trim(), password });

    try {
      await dispatch(action).unwrap();
      navigate("/upload", { replace: true });
    } catch {
      // The form displays the API error from Redux.
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Brand inverse />
        <div className="auth-aside-copy">
          <span className="auth-eyebrow"><span /> PRIVATE KNOWLEDGE WORKSPACE</span>
          <h1>Keep the answer<br />close to its source.</h1>
          <p>Bring your documents together and make their context easier to find.</p>
        </div>
        <div className="auth-aside-foot"><ShieldCheck size={15} /> Your workspace is private to your account</div>
        <div className="auth-grid-mark" aria-hidden="true" />
      </aside>

      <section className="auth-main">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Brand /></div>
          <span className="auth-step">{isRegister ? "GET STARTED" : "WELCOME BACK"}</span>
          <h2>{isRegister ? "Create your account" : "Sign in to DocuMind"}</h2>
          <p className="auth-intro">
            {isRegister ? "Set up your private document workspace." : "Continue to your document workspace."}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="form-field">
                <span>Full name</span>
                <span className="input-wrap">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    autoComplete="name"
                    maxLength={100}
                    minLength={2}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Your name"
                    required
                    value={fullName}
                  />
                </span>
              </label>
            )}
            <label className="form-field">
              <span>Email address</span>
              <span className="input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  autoComplete="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </span>
            </label>
            <label className="form-field">
              <span>Password</span>
              <span className="input-wrap">
                <KeyRound size={17} aria-hidden="true" />
                <input
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                  required
                  type="password"
                  value={password}
                />
              </span>
            </label>
            {isRegister && (
              <label className="form-field">
                <span>Confirm password</span>
                <span className="input-wrap">
                  <KeyRound size={17} aria-hidden="true" />
                  <input
                    autoComplete="new-password"
                    minLength={8}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter it again"
                    required
                    type="password"
                    value={confirmPassword}
                  />
                </span>
              </label>
            )}

            {(formError || error) && <p className="form-error" role="alert">{formError || error}</p>}

            <button className="auth-submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? <LoaderCircle className="loading-spinner" size={17} /> : null}
              {isSubmitting ? "Please wait" : isRegister ? "Create account" : "Sign in"}
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? "Already have an account?" : "New to DocuMind?"}{" "}
            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <p className="auth-security">Passwords are stored as Argon2 hashes. Your password is never returned by the API.</p>
        </div>
      </section>
    </main>
  );
}

function UploadPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  function addFiles(fileList) {
    const supportedFiles = Array.from(fileList).filter((file) => /\.(pdf|txt)$/i.test(file.name));
    setFiles((current) => [...current, ...supportedFiles.filter((file) => !current.some((item) => item.name === file.name && item.size === file.size))]);
  }

  async function handleLogout() {
    await dispatch(logoutUser());
    navigate("/login", { replace: true });
  }

  function formatSize(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <main className="upload-page">
      <header className="upload-header">
        <Brand />
        <div className="account-menu">
          <span className="account-avatar">{user?.full_name?.slice(0, 1).toUpperCase() || "U"}</span>
          <span className="account-email">{user?.email}</span>
          <button className="logout-button" onClick={handleLogout} type="button" title="Sign out">
            <LogOut size={16} /><span>Sign out</span>
          </button>
        </div>
      </header>

      <section className="upload-content">
        <div className="upload-heading">
          <span className="auth-step">YOUR WORKSPACE</span>
          <h1>Add your first source</h1>
          <p>Choose a PDF or text file to prepare it for document-grounded answers.</p>
        </div>

        <div
          className={`drop-zone ${isDragging ? "drop-zone-active" : ""}`}
          onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
          onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); setIsDragging(false); addFiles(event.dataTransfer.files); }}
        >
          <input
            accept=".pdf,.txt,application/pdf,text/plain"
            className="file-input-hidden"
            multiple
            onChange={(event) => addFiles(event.target.files || [])}
            ref={inputRef}
            type="file"
          />
          <span className="drop-icon"><Upload size={20} /></span>
          <h2>Drop files here</h2>
          <p>or choose files from your device</p>
          <button className="browse-button" onClick={() => inputRef.current?.click()} type="button">
            Browse files
          </button>
          <span className="file-guidance">PDF or TXT · Up to 20 MB each</span>
        </div>

        {files.length > 0 && (
          <section className="selected-files" aria-label="Selected documents">
            <div className="selected-heading"><h2>Selected files</h2><span>{files.length}</span></div>
            {files.map((file, index) => (
              <div className="selected-file" key={`${file.name}-${file.size}`}>
                <span className="file-type-icon"><FileText size={17} /></span>
                <span className="selected-file-info"><strong>{file.name}</strong><small>{formatSize(file.size)}</small></span>
                <button
                  aria-label={`Remove ${file.name}`}
                  className="remove-file"
                  onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                  type="button"
                ><X size={16} /></button>
              </div>
            ))}
          </section>
        )}

        <div className="upload-next-step"><span className="next-step-mark">01</span><p><strong>Upload service is next.</strong> These files are selected in your browser only and have not been sent to the server.</p></div>
      </section>
    </main>
  );
}

export default App;
