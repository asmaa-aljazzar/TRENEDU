import DashboardIcon from "../StudentDashboard/DashboardIcon";

export default function ProfileDetails({ profile }) {
  const initials = profile.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toUpperCase();

  return (
    <section className="dashboard-panel profile-card" aria-labelledby="profile-account-title">
      <h2 id="profile-account-title">Account details</h2>
      <div className="profile-identity">
        <span className="profile-avatar" aria-hidden="true">{initials}</span>
        <div className="profile-identity-text">
          <strong>{profile.name}</strong>
          <span>{profile.email}</span>
        </div>
      </div>
      <dl className="profile-details">
        <div><dt>Role</dt><dd className="profile-capitalize">{profile.role}</dd></div>
        <div><dt>Account status</dt><dd className="profile-capitalize">{profile.status}</dd></div>
        <div>
          <dt>Email verification</dt>
          <dd className="profile-verification">
            {profile.email_verified_at && <DashboardIcon name="check" size={16} />}
            {profile.email_verified_at ? "Verified" : "Pending"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
