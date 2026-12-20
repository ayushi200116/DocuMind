import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRight,
  Download,
  FileText,
  KeyRound,
  LoaderCircle,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  ThumbsDown,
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
import { apiRequest, fetchDocumentFile } from "./lib/api.js";
import "./auth.css";
import "./workspace.css";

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
  const uploadInFlightRef = useRef(false);
  const [documents, setDocuments] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const allDocuments = [...documents, ...pendingFiles];
  const selectedDocument = allDocuments.find((document) => (document.key || document.id) === selectedId);

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/api/v1/documents"), apiRequest("/api/v1/conversations")])
      .then(([loadedDocuments, loadedConversations]) => {
        if (!active) return;
        setDocuments(loadedDocuments);
        setConversations(loadedConversations);
        if (loadedDocuments.length) setSelectedId(String(loadedDocuments[0].id));
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setPreviewUrl("");
    setPreviewText("");
    setError("");
    if (!selectedDocument) return undefined;
    setPreviewLoading(true);

    const loadPreview = async () => {
      try {
        const blob = selectedDocument.file
          ? selectedDocument.file
          : await fetchDocumentFile(selectedDocument.id);
        if (selectedDocument.mime_type === "application/pdf" || selectedDocument.file_name?.toLowerCase().endsWith(".pdf") || selectedDocument.file?.name.toLowerCase().endsWith(".pdf")) {
          objectUrl = URL.createObjectURL(blob);
          if (active) setPreviewUrl(objectUrl);
        } else {
          const textContent = await blob.text();
          if (active) setPreviewText(textContent);
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setPreviewLoading(false);
      }
    };
    loadPreview();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedDocument]);

  async function refreshConversations() {
    const savedConversations = await apiRequest("/api/v1/conversations");
    setConversations(savedConversations);
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList);
    const accepted = [];
    const rejected = [];
    let slots = 10 - allDocuments.length;
    for (const file of incoming) {
      if (!/\.(pdf|txt)$/i.test(file.name)) rejected.push(`${file.name}: only PDF and TXT files are supported.`);
      else if (file.size > 20 * 1024 * 1024) rejected.push(`${file.name}: maximum file size is 20 MB.`);
      else if ([...allDocuments, ...accepted].some((document) => document.file_name === file.name && document.size === file.size)) continue;
      else if (slots <= 0) rejected.push("Your workspace can contain up to 10 documents.");
      else {
        accepted.push({ key: `pending-${Date.now()}-${accepted.length}`, file, file_name: file.name, size: file.size, mime_type: file.type });
        slots -= 1;
      }
    }
    if (accepted.length) {
      setPendingFiles((current) => [...current, ...accepted]);
      setSelectedId(accepted[0].key);
    }
    setError(rejected.join(" "));
  }

  async function handleLogout() {
    await dispatch(logoutUser());
    navigate("/login", { replace: true });
  }

  function formatSize(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function uploadSelectedFiles() {
    if (!pendingFiles.length || uploadInFlightRef.current) return;
    uploadInFlightRef.current = true;
    setIsUploading(true);
    setError("");
    try {
      const body = new FormData();
      pendingFiles.forEach(({ file }) => body.append("files", file));
      const uploaded = await apiRequest("/api/v1/documents/upload", { method: "POST", body });
      setDocuments((current) => [...uploaded, ...current]);
      setPendingFiles([]);
      setSelectedId(String(uploaded[0].id));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      uploadInFlightRef.current = false;
      setIsUploading(false);
    }
  }

  async function removeDocument(document) {
    if (document.key) {
      setPendingFiles((current) => current.filter((item) => item.key !== document.key));
    } else {
      try {
        await apiRequest(`/api/v1/documents/${document.id}`, { method: "DELETE" });
        setDocuments((current) => current.filter((item) => item.id !== document.id));
      } catch (requestError) {
        setError(requestError.message);
        return;
      }
    }
    if (selectedId === (document.key || document.id)) setSelectedId(null);
  }

  function startNewChat() {
    setConversationId(null);
    setMessages([]);
    setError("");
  }

  async function openConversation(id) {
    setError("");
    try {
      const result = await apiRequest(`/api/v1/conversations/${id}`);
      setConversationId(String(result.conversation.id));
      setMessages(result.messages.map((message) => ({ ...message, id: String(message.id), sources: message.sources || [] })));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function sendQuestion(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || isSending) return;
    setIsSending(true);
    setError("");
    try {
      const result = await apiRequest("/api/v1/chat", {
        method: "POST",
        body: { question: prompt, ...(conversationId ? { conversation_id: conversationId } : {}) },
      });
      setConversationId(result.conversation_id);
      setMessages((current) => [...current, result.user_message, result.assistant_message]);
      setQuestion("");
      await refreshConversations();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSending(false);
    }
  }

  async function dislikeAnswer(messageId) {
    try {
      await apiRequest(`/api/v1/messages/${messageId}/dislike`, { method: "POST" });
      setMessages((current) => current.map((message) => message.id === messageId ? { ...message, disliked: true } : message));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function downloadChat() {
    const lines = messages.map((message) => {
      const role = message.role === "assistant" ? "DocuMind" : "You";
      const citations = message.sources?.length ? `\n\nSources: ${message.sources.map((source) => `${source.file_name}, section ${source.chunk_index + 1}`).join("; ")}` : "";
      return `## ${role}\n\n${message.content}${citations}`;
    });
    const blob = new Blob([lines.join("\n\n---\n\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "documind-chat-history.md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const activeTitle = conversations.find((item) => String(item.id) === conversationId)?.title || "New conversation";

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

      <section className="workspace-shell">
        <div className="workspace-grid">
          <section className="source-panel" aria-label="Documents and previews">
            <div className="workspace-section-heading">
              <div><span className="auth-step">YOUR SOURCES</span><h1>Documents <span>{allDocuments.length}/10</span></h1></div>
              <button className="workspace-icon-button" onClick={() => inputRef.current?.click()} title="Add documents" type="button"><Plus size={17} /></button>
              <input accept=".pdf,.txt,application/pdf,text/plain" className="file-input-hidden" multiple onChange={(event) => { addFiles(event.target.files || []); event.target.value = ""; }} ref={inputRef} type="file" />
            </div>

            <div className="document-strip" onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }} onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); setIsDragging(false); addFiles(event.dataTransfer.files); }}>
              {allDocuments.map((document) => {
                const id = document.key || String(document.id);
                return <div className={`document-chip ${selectedId === id ? "is-selected" : ""}`} key={id}>
                  <button className="document-chip-select" onClick={() => setSelectedId(id)} type="button"><FileText size={15} /><span>{document.file_name}</span></button>
                  <button aria-label={`Remove ${document.file_name}`} className="document-chip-remove" onClick={() => removeDocument(document)} type="button"><X size={14} /></button>
                </div>;
              })}
              {!allDocuments.length && <button className={`empty-drop ${isDragging ? "drop-zone-active" : ""}`} onClick={() => inputRef.current?.click()} type="button"><Upload size={19} /><span>Drop PDFs or TXT files here, or browse</span><small>10 documents maximum · 20 MB each</small></button>}
            </div>

            {pendingFiles.length > 0 && <button className="upload-action" disabled={isUploading} onClick={uploadSelectedFiles} type="button"><Upload size={15} />{isUploading ? "Uploading documents..." : `Upload ${pendingFiles.length} ${pendingFiles.length === 1 ? "document" : "documents"}`}</button>}

            
                        <div className="preview-heading"><h2>Preview</h2>{selectedDocument && <span>{selectedDocument.size ? formatSize(selectedDocument.size) : selectedDocument.mime_type === "application/pdf" ? "PDF" : "TXT"}</span>}</div>
            <div className="document-preview">
              {!selectedDocument && <div className="preview-empty"><FileText size={25} /><p>Select a document to preview it here.</p></div>}
              {selectedDocument && previewLoading && <div className="preview-empty"><LoaderCircle className="loading-spinner" size={21} /><p>Loading preview</p></div>}
              {selectedDocument && !previewLoading && previewUrl && <iframe className="pdf-preview" src={previewUrl} title={`Preview of ${selectedDocument.file_name}`} />}
              {selectedDocument && !previewLoading && previewText && <pre className="text-preview">{previewText}</pre>}
              {selectedDocument && !previewLoading && error && <div className="preview-empty"><p>{error}</p></div>}
            </div>

            <div className="history-heading"><h2>All chat history</h2><span>{conversations.length}</span></div>
            <div className="history-list">
              {conversations.map((conversation) => <button className={`history-item ${String(conversation.id) === conversationId ? "is-active" : ""}`} key={conversation.id} onClick={() => openConversation(String(conversation.id))} type="button">
                <MessageSquare size={15} /><span><strong>{conversation.title}</strong><small>{conversation.message_count} messages</small></span>
              </button>)}
              {!conversations.length && <p className="history-empty">Your saved conversations will appear here.</p>}
            </div>
          </section>

          <section className="chat-panel" aria-label="Document chat">
            <div className="chat-header">
              <div><span className="auth-step">DOCUMENT ASSISTANT</span><h2>{activeTitle}</h2></div>
              <div className="chat-actions">
                <button className="chat-tool-button" onClick={downloadChat} disabled={!messages.length} title="Download chat history" type="button"><Download size={16} /></button>
                <button className="new-chat-button" onClick={startNewChat} type="button"><Plus size={15} /> New chat</button>
              </div>
            </div>

            <div className="message-list">
              {!messages.length && <div className="chat-welcome"><span className="assistant-mark"><MessageSquare size={19} /></span><h3>Ask your documents</h3><p>Answers are grounded in the uploaded files, with source references.</p>{!allDocuments.length && <small>Add a PDF or TXT file to get started.</small>}</div>}
              {messages.map((message) => <article className={`chat-message ${message.role === "user" ? "user-message" : "assistant-message"}`} key={message.id}>
                {message.role === "assistant" && <span className="message-avatar"><MessageSquare size={14} /></span>}
                <div className="message-body"><div className="message-content">{message.content}</div>
                  {message.sources?.length > 0 && <div className="message-sources"><span>Sources</span>{message.sources.map((source) => <button key={`${source.document_id}-${source.chunk_index}`} onClick={() => setSelectedId(String(source.document_id))} type="button">{source.file_name} · section {source.chunk_index + 1}</button>)}</div>}
                  {message.role === "assistant" && <button aria-label="Dislike this answer" className={`dislike-button ${message.disliked ? "is-disliked" : ""}`} disabled={message.disliked} onClick={() => dislikeAnswer(message.id)} title="Dislike answer" type="button"><ThumbsDown size={14} /><span>{message.disliked ? "Feedback sent" : ""}</span></button>}
                </div>
              </article>)}
              {isSending && <div className="answer-loading"><LoaderCircle className="loading-spinner" size={17} /> Reading your documents...</div>}
            </div>

            {error && <div className="workspace-error" role="alert"><span>{error}</span><button aria-label="Dismiss message" onClick={() => setError("")} type="button"><X size={14} /></button></div>}
            <form className="question-form" onSubmit={sendQuestion}>
              <textarea aria-label="Ask a question about your documents" disabled={!documents.length || isSending} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} placeholder={documents.length ? "Ask a question about your documents..." : "Upload a document to start asking questions"} rows={2} value={question} />
              <button aria-label="Send question" disabled={!question.trim() || !documents.length || isSending} title="Send question" type="submit"><Send size={17} /></button>
            </form>
            <p className="chat-footnote">AI responses can be inaccurate. Check the cited source sections.</p>
          </section>
        </div>
      </section>
    </main>
  );
}

export default App;
