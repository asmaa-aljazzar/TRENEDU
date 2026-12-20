import { dashboardClass } from "./dashboardStyles";
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import api, { prepareSession } from "../../api";
import ProfileHeader from "../../components/student/StudentProfile/ProfileHeader";
import ProfileDetails from "../../components/student/StudentProfile/ProfileDetails";
import StudentProfileForm from "../../components/student/StudentProfile/StudentProfileForm";
import { profileLanguages } from "../../components/student/StudentProfile/profileLanguages";
import { profileStyles } from "../../components/student/StudentProfile/profileStyles";

export default function StudentProfile() {
  const { profile, setProfile } = useOutletContext();
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");

  if (profile.role !== "student") {
    return <main className={dashboardClass("dashboard-content")}><p role="alert">This page is available to students only.</p></main>;
  }

  async function save(changes) {
    await prepareSession();
    const { data } = await api.patch("/student/profile", changes);
    setProfile(data.data);
    setEditing(false);
    setNotice("Profile updated.");
  }

  return (
    <main className={dashboardClass("student-dashboard dashboard-content max-w-[1340px] gap-6 max-[720px]:gap-4")} id="student-profile-content">
      <ProfileHeader />
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-[15px] max-[900px]:grid-cols-1">
        <ProfileDetails profile={profile} />
        <section className={`${dashboardClass("dashboard-panel")} ${profileStyles.card}`} aria-labelledby="profile-preferences-title">
          <div className={dashboardClass("dashboard-panel-head")}>
            <h2 id="profile-preferences-title">Personal information</h2>
            {!editing && (
              <button type="button" className="secondary"
                onClick={() => { setNotice(""); setEditing(true); }}>
                Edit profile
              </button>
            )}
          </div>
          {editing ? (
            <StudentProfileForm profile={profile} onSave={save} onCancel={() => setEditing(false)} />
          ) : (
            <dl className={profileStyles.details}>
              <div><dt>Full name</dt><dd>{profile.name}</dd></div>
              <div><dt>Preferred language</dt><dd lang={profile.locale}>{profileLanguages[profile.locale]}</dd></div>
            </dl>
          )}
          {notice && <p className="mt-[15px] font-bold text-[var(--success)]" role="status">{notice}</p>}
        </section>
      </div>
    </main>
  );
}
