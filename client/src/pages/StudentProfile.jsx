import { useState } from "react";
import api, { prepareSession } from "../api";
import StudentDataState from "../components/student/StudentDataState";
import { loadStudentProfile } from "../features/student/studentApi";
import useStudentData from "../features/student/useStudentData";
import DashboardSidebar from "../components/student/StudentDashboard/DashboardSidebar";
import ProfileHeader from "../components/student/StudentProfile/ProfileHeader";
import ProfileDetails from "../components/student/StudentProfile/ProfileDetails";
import StudentProfileForm from "../components/student/StudentProfile/StudentProfileForm";
import { profileLanguages } from "../components/student/StudentProfile/profileLanguages";
import "./StudentDashboard.css";
import "./StudentProfile.css";

export default function StudentProfile() {
  const { data: profile, setData: setProfile, error, retry } = useStudentData(loadStudentProfile);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");

  async function save(changes) {
    await prepareSession();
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
        {!profile && <StudentDataState error={error} retry={retry} />}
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
