import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useStudentData from "../features/student/useStudentData";
import { readActiveEnrollments } from "./student/studentCourseData";
import { CourseCover } from "../features/courses/CourseCover";
import api, { prepareSession } from "../api";
import ProfileHeader from "../components/student/StudentProfile/ProfileHeader";
import ProfileDetails from "../components/student/StudentProfile/ProfileDetails";
import StudentProfileForm from "../components/student/StudentProfile/StudentProfileForm";
import { profileLanguages } from "../components/student/StudentProfile/profileLanguages";
import "./StudentDashboard.css";
import "./StudentProfile.css";

function ProfileCertificates() {
  const { data, error, retry } = useStudentData(readActiveEnrollments);
  const earned = data?.filter(({ progress }) =>
    progress?.total_lessons > 0 && progress.completed_lessons === progress.total_lessons);

  return (
    <section className="dashboard-panel profile-card" aria-labelledby="profile-certificates-title">
      <h2 id="profile-certificates-title">My Certificates</h2>
      {error ? <div className="profile-retry">
        <p role="alert">Could not load certificates.</p>
        <button type="button" className="secondary" onClick={retry}>Try again</button>
      </div> : !earned ? <p role="status">Loading certificates…</p>
        : earned.length === 0 ? <p>Complete all lessons in a course to earn your first certificate.</p>
        : <ul className="profile-certificates">
          {earned.map(({ course }) => (
            <li key={course.id}>
              <CourseCover course={course} />
              <strong>{course.title}</strong>
              <Link className="button secondary" to={`/student/courses/${course.id}/certificate`}
                state={{ fromProfile: true }} aria-label={`View certificate for ${course.title}`}>
                View certificate
              </Link>
            </li>
          ))}
        </ul>}
    </section>
  );
}

export default function StudentProfile() {
  const { profile, setProfile } = useOutletContext();
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");

  if (profile.role !== "student") {
    return <main className="dashboard-content"><p role="alert">This page is available to students only.</p></main>;
  }

  async function save(changes) {
    await prepareSession();
    const { data } = await api.patch("/student/profile", changes);
    setProfile(data.data);
    setEditing(false);
    setNotice("Profile updated.");
  }

  return (
    <main className="student-dashboard student-profile-page dashboard-content student-profile-content" id="student-profile-content">
      <ProfileHeader />
      <div className="profile-grid">
        <ProfileDetails profile={profile} />
        <section className="dashboard-panel profile-card" aria-labelledby="profile-preferences-title">
          <div className="dashboard-panel-head">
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
            <dl className="profile-details">
              <div><dt>Full name</dt><dd>{profile.name}</dd></div>
              <div><dt>Preferred language</dt><dd lang={profile.locale}>{profileLanguages[profile.locale]}</dd></div>
            </dl>
          )}
          {notice && <p className="profile-success" role="status">{notice}</p>}
        </section>
        <ProfileCertificates key={profile.id} />
      </div>
    </main>
  );
}
