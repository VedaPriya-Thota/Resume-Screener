import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import ScreenForm from "./components/ScreenForm";
import ResultCard from "./components/ResultCard";
import HistoryList from "./components/HistoryList";
import AuthScreen from "./components/AuthScreen";
import { submitScreening, fetchScreenings, fetchScreening, fetchMe, getToken, setToken, clearToken } from "./api/client";

const VIEW_META = {
  dashboard: { title: "Dashboard", subtitle: "Overview of your screening activity" },
  screen: { title: "New Screening", subtitle: "Upload a resume and a job description" },
  history: { title: "History", subtitle: "All past screenings" },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const [view, setView] = useState("dashboard");

  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const [screenings, setScreenings] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  // On first load, if a token is already stored, verify it's still valid
  // rather than trusting it blindly — an expired/invalid token should drop
  // back to the login screen, not a broken authenticated-looking UI.
  useEffect(() => {
    async function checkSession() {
      if (!getToken()) {
        setIsCheckingSession(false);
        return;
      }
      try {
        const me = await fetchMe();
        setUser(me);
      } catch {
        clearToken();
      } finally {
        setIsCheckingSession(false);
      }
    }
    checkSession();
  }, []);

  function handleAuthenticated(data) {
    setToken(data.access_token);
    setUser(data.user);
  }

  function handleLogout() {
    clearToken();
    setUser(null);
    setResult(null);
    setScreenings([]);
    setView("dashboard");
  }

  async function loadHistory() {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const data = await fetchScreenings();
      setScreenings(data);
    } catch (err) {
      if (err.status === 401) return handleLogout();
      setHistoryError(err.message);
    } finally {
      setIsLoadingHistory(false);
    }
  }

  useEffect(() => {
    if (user && (view === "history" || view === "dashboard")) loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, user]);

  async function handleSubmit(payload) {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const data = await submitScreening(payload);
      setResult(data);
    } catch (err) {
      if (err.status === 401) return handleLogout();
      setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSelectHistoryItem(id) {
    try {
      const data = await fetchScreening(id);
      setResult(data);
      setView("screen");
    } catch (err) {
      if (err.status === 401) return handleLogout();
      setHistoryError(err.message);
    }
  }

  if (isCheckingSession) {
    return <div className="flex h-screen items-center justify-center bg-paper" />;
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const meta = VIEW_META[view];

  return (
    <div className="flex h-screen bg-paper font-body text-ink">
      <Sidebar view={view} onNavigate={setView} user={user} onLogout={handleLogout} />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-8 py-8">
          <div className="mb-8">
            <h1 className="font-display text-2xl font-semibold">{meta.title}</h1>
            <p className="mt-1 text-sm text-ink/50">{meta.subtitle}</p>
          </div>

          {view === "dashboard" && (
            <Dashboard
              screenings={screenings}
              isLoading={isLoadingHistory}
              onNewScreening={() => setView("screen")}
              onSelect={handleSelectHistoryItem}
            />
          )}

          {view === "screen" && (
            <div className="space-y-10">
              <ScreenForm onSubmit={handleSubmit} isSubmitting={isSubmitting} error={submitError} />
              {result && <ResultCard result={result} />}
            </div>
          )}

          {view === "history" && (
            <HistoryList
              screenings={screenings}
              isLoading={isLoadingHistory}
              error={historyError}
              onSelect={handleSelectHistoryItem}
            />
          )}
        </div>
      </div>
    </div>
  );
}
