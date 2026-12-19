import { useState } from "react";
import { sessionRequest } from "../../services/api";

export default function StudentDataState({ error, retry }) {
  const [loginError, setLoginError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const status = error?.response?.status;

  async function signIn(event) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setSigningIn(true);
    setLoginError("");
    try {
      await sessionRequest("sanctum/csrf-cookie");
      await sessionRequest("login", credentials);
      retry();
    } catch (failure) {
      setLoginError(failure.response?.data?.errors?.email?.[0]
        || failure.response?.data?.message
        || "Couldn’t reach Laravel. Start the server and try again.");
    } finally {
      setSigningIn(false);
    }
  }

  if (!error) {
    return <section className="dashboard-panel profile-card"><p role="status">Loading student data…</p></section>;
  }

  if (status === 401) {
    return (
      <section className="dashboard-panel profile-card student-sign-in">
        <h2>Sign in to your student account</h2>
        <form className="profile-form" onSubmit={signIn}>
          {loginError && <p role="alert" className="profile-error">{loginError}</p>}
          <fieldset disabled={signingIn}>
            <div className="profile-field">
              <label htmlFor="student-sign-in-email">Email</label>
              <input id="student-sign-in-email" name="email" type="email" autoComplete="username" required />
            </div>
            <div className="profile-field">
              <label htmlFor="student-sign-in-password">Password</label>
              <input id="student-sign-in-password" name="password" type="password" autoComplete="current-password" required />
            </div>
          </fieldset>
          <div><button type="submit" className="profile-button profile-button-primary" disabled={signingIn}>
            {signingIn ? "Signing in…" : "Sign in"}
          </button></div>
        </form>
      </section>
    );
  }

  const message = status === 403
    ? error.response.data?.message || "This account can’t access the student workspace."
    : status >= 500
      ? "Laravel responded with an error. Check the server and database configuration."
      : error.request && !error.response
        ? "Couldn’t reach Laravel. Check that the API server is running and allows this site."
        : error.message || "Couldn’t load student data.";

  return (
    <section className="dashboard-panel profile-card">
      <p className="profile-error" role="alert">{message}</p>
      <button type="button" className="profile-button profile-retry" onClick={retry}>Try again</button>
    </section>
  );
}
