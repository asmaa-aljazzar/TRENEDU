import DashboardIcon from "../StudentDashboard/DashboardIcon";
import { profileStyles } from "./profileStyles";
import { dashboardClass } from "../../../pages/student/dashboardStyles";

export default function ProfileDetails({ profile }) {
  const initials = profile.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toUpperCase();

  return (
    <section className={`${dashboardClass("dashboard-panel")} ${profileStyles.card}`} aria-labelledby="profile-account-title">
      <h2 id="profile-account-title">Account details</h2>
      <div className="mt-[18px] flex items-center gap-[13px] border-b border-[var(--dashboard-line)] pb-[18px]">
        <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-xl bg-[var(--dashboard-tinted)] font-[var(--dashboard-display)] text-[22px] leading-none font-bold text-[var(--dashboard-accent-deep)]" aria-hidden="true">{initials}</span>
        <div className="min-w-0 break-words [&>*]:block [&_strong]:text-base [&_span]:text-[13px] [&_span]:text-[var(--dashboard-muted)]">
          <strong>{profile.name}</strong>
          <span>{profile.email}</span>
        </div>
      </div>
      <dl className={profileStyles.details}>
        <div><dt>Role</dt><dd className="capitalize">{profile.role}</dd></div>
        <div><dt>Account status</dt><dd className="capitalize">{profile.status}</dd></div>
        <div>
          <dt>Email verification</dt>
          <dd className="flex items-center gap-[5px] [&_svg]:text-[var(--dashboard-accent)]">
            {profile.email_verified_at && <DashboardIcon name="check" size={16} />}
            {profile.email_verified_at ? "Verified" : "Pending"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
