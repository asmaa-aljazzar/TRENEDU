import { dashboardClass } from "./dashboardStyles";
import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import api, { prepareSession } from "../../api";
import useStudentData from "../../features/student/useStudentData";
import { readActiveEnrollments } from "./studentCourseData";
import { CourseCover } from "../../features/courses/CourseCover";
import ProfileHeader from "../../components/student/StudentProfile/ProfileHeader";
import ProfileDetails from "../../components/student/StudentProfile/ProfileDetails";
import StudentProfileForm from "../../components/student/StudentProfile/StudentProfileForm";
import { profileLanguages } from "../../components/student/StudentProfile/profileLanguages";
import { profileStyles } from "../../components/student/StudentProfile/profileStyles";

// List certificates earned through completed course lessons.
function ProfileCertificates() {
  const { data, error, retry } = useStudentData(readActiveEnrollments);
  const earned = data?.filter(({ progress }) =>
    progress?.total_lessons > 0 && progress.completed_lessons === progress.total_lessons);

  return <section className={`${dashboardClass("dashboard-panel")} ${profileStyles.card}`} aria-labelledby="profile-certificates-title">
    <h2 id="profile-certificates-title">My Certificates</h2>
    {error ? <div className="mt-3">
      <p role="alert">Could not load certificates.</p>
      <button type="button" className="secondary" onClick={retry}>Try again</button>
    </div> : !earned ? <p role="status">Loading certificates…</p>
      : earned.length === 0 ? <p>Complete all lessons in a course to earn your first certificate.</p>
        : <ul className="mt-4 m-0 list-none p-0 [&_li]:flex [&_li]:flex-wrap [&_li]:items-center [&_li]:gap-3 [&_li+li]:mt-4 [&_li+li]:border-t [&_li+li]:border-[var(--dashboard-line)] [&_li+li]:pt-4 [&_strong]:min-w-0 [&_strong]:flex-[1_1_9rem] [&_strong]:break-words max-[540px]:[&_.button]:w-full">
          {earned.map(({ course }) => <li key={course.id}>
            <CourseCover course={course} className="mb-0! w-[5.5rem]!" />
            <strong>{course.title}</strong>
            <Link className="button secondary" to={`/student/courses/${course.id}/certificate`}
              state={{ fromProfile: true }} aria-label={`View certificate for ${course.title}`}>View certificate</Link>
          </li>)}
        </ul>}
  </section>;
}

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
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-[15px] min-[901px]:[&>:first-child]:row-span-2 max-[900px]:grid-cols-1">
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
        <ProfileCertificates key={profile.id} />
      </div>
    </main>
  );
}
