import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api";
import CoursePerformanceReport from "../../components/instructor/CoursePerformance/CoursePerformanceReport";
import "./CoursePerformance.css";

function sessionRequest(path, data) {
  const baseURL = new URL("../", new URL(`${api.defaults.baseURL.replace(/\/$/, "")}/`, window.location.origin)).href;
  return api({ url: path, baseURL, method: path === "sanctum/csrf-cookie" ? "get" : "post", data });
}

export default function CoursePerformance() {
  const [status, setStatus] = useState("loading");
  const [report, setReport] = useState(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    if (status !== "loading") return;
    const controller = new AbortController();
    api.get("/instructor/dashboard", {
      params: { course_limit: 50, enrollment_limit: 1, submission_limit: 1 },
      headers: { Accept: "application/json" },
      signal: controller.signal,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!data?.data?.totals || !Array.isArray(data.data.courses) || !Array.isArray(data.data.earnings)) {
        throw new Error("Unexpected dashboard response");
      }
      setReport(data.data);
      setStatus("ready");
    }).catch(error => {
      if (controller.signal.aborted) return;
      const code = error.response?.status;
      setStatus(code === 401 ? "guest" : code === 403 ? "denied" : "error");
    });
    return () => controller.abort();
  }, [status]);

  async function signIn(event) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setSessionError("");
    setSessionBusy(true);
    try {
      await sessionRequest("sanctum/csrf-cookie");
      await sessionRequest("login", credentials);
      setStatus("loading");
    } catch (error) {
      setSessionError(error.response?.status === 422
        ? "Check your email and password."
        : "Sign-in failed. Please try again.");
    } finally {
      setSessionBusy(false);
    }
  }

  async function signOut() {
    setSessionBusy(true);
    setSessionError("");
    try {
      await sessionRequest("sanctum/csrf-cookie");
      await sessionRequest("logout");
      setReport(null);
      setStatus("guest");
    } catch {
      setSessionError("Sign-out failed. Please try again.");
    } finally {
      setSessionBusy(false);
    }
  }

  return (
    <main className="course-performance">
      <header className="performance-header">
        <h1>Course performance reports</h1>
        {(status === "ready" || status === "denied") &&
          <button type="button" disabled={sessionBusy} onClick={signOut}>Sign out</button>}
      </header>
      {sessionError && <p role="alert">{sessionError}</p>}
      {status === "loading" && <p role="status">Loading course performance…</p>}
      {status === "guest" && (
        <form onSubmit={signIn}>
          <p>Sign in with your instructor account to view the report.</p>
          <label>Email <input name="email" type="email" autoComplete="username" required /></label>
          <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
          <button disabled={sessionBusy}>{sessionBusy ? "Signing in…" : "Sign in"}</button>
        </form>
      )}
      {status === "denied" && <p role="alert">An active, approved instructor account is required.</p>}
      {status === "error" && (
        <div>
          <p role="alert">The report couldn’t load.</p>
          <button type="button" onClick={() => setStatus("loading")}>Try again</button>
        </div>
      )}
      {status === "ready" && (
        <>
          {/* Placeholder for shared instructor navigation. */}
          <Link to="/instructor/enrolled-students">View enrolled students</Link>
          <CoursePerformanceReport report={report} />
        </>
      )}
    </main>
  );
}
