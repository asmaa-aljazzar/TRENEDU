import { useEffect, useState } from "react";
import api from "../api";
import DashboardSidebar from "../components/student/StudentDashboard/DashboardSidebar";
import ProfileHeader from "../components/student/StudentProfile/ProfileHeader";
import ProfileDetails from "../components/student/StudentProfile/ProfileDetails";
import StudentProfileForm from "../components/student/StudentProfile/StudentProfileForm";
import { profileLanguages } from "../components/student/StudentProfile/profileLanguages";
import "./StudentDashboard.css";
import "./StudentProfile.css";

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    api.get("/user", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data.data.role === "student") {
          setProfile(data.data);
        } else {
          setLoadError("This profile page is available to students only.");
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        if (status === 401) {
          setLoadError("Sign in with a student account to view your profile.");
        } else if (status === 403) {
          setLoadError(error.response.data.message || "You don’t have access to this profile.");
        } else {
          setLoadError("We couldn’t load your profile. Try again.");
        }
      });

    return () => controller.abort();
  }, [loadAttempt]);

  function retry() {
    setLoadError("");
    setLoadAttempt((attempt) => attempt + 1);
  }

  async function save(changes) {
    const apiRoot = new URL(api.defaults.baseURL.replace(/\/?$/, "/"), window.location.origin);
    await api.get(new URL("../sanctum/csrf-cookie", apiRoot).href);
    const { data } = await api.patch("/student/profile", changes);
    setProfile(data.data);
    setEditing(false);
    setNotice("Profile updated.");
  }

  return (
    <div className="student-dashboard student-profile-page">
      <a className="dashboard-skip" href="#student-profile-content">Skip to profile content</a>
      <DashboardSidebar studentName={profile?.name} currentPage="profile" />
      <main className="dashboard-content student-profile-content" id="student-profile-content" tabIndex={-1}>
        <ProfileHeader />
        {!profile && (
          <section className="dashboard-panel profile-card">
            {loadError ? (
              <>
                <p className="profile-error" role="alert">{loadError}</p>
                <button type="button" className="profile-button profile-retry" onClick={retry}>Try again</button>
              </>
            ) : <p role="status">Loading profile…</p>}
          </section>
        )}
        {profile && (
          <div className="profile-grid">
            <ProfileDetails profile={profile} />
            <section className="dashboard-panel profile-card" aria-labelledby="profile-preferences-title">
              <div className="dashboard-panel-head">
                <h2 id="profile-preferences-title">Personal information</h2>
                {!editing && (
                  <button type="button" className="profile-button"
                    onClick={() => { setNotice(""); setEditing(true); }}>
                    Edit profile
                  </button>
                )}
              </div>
              {editing ? (
                <StudentProfileForm profile={profile} onSave={save} onCancel={() => setEditing(false)} />
              ) : (
                <dl className="profile-details">
                  <div><dt>Full name</dt><dd>{profile.name}</dd></div>
                  <div><dt>Preferred language</dt><dd lang={profile.locale}>{profileLanguages[profile.locale]}</dd></div>
                </dl>
              )}
              {notice && <p className="profile-success" role="status">{notice}</p>}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
