import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { Heading, RequestState } from "../components/shared/ui";
import WorkspaceSidebar from "../components/shared/WorkspaceSidebar";
import { useResource } from "../hooks/useApi";

const links = [
  { to: "/admin/dashboard", text: "Dashboard", icon: "dashboard" },
  { to: "/admin/users", text: "Users", icon: "students" },
  { to: "/admin/instructor-approvals", text: "Instructor approvals", icon: "profile" },
  { to: "/admin/course-approvals", text: "Course approvals", icon: "check" },
  { to: "/admin/categories", text: "Categories", icon: "courses" },
  { to: "/admin/transactions", text: "Transactions", icon: "payments" },
];

export default function AdminLayout() {
  const session = useResource("/user");
  const location = useLocation();
  const isAdmin = session.data?.role === "admin";

  if (session.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />;
  }

  return <div className="studio admin-studio">
    <a className="button skip-content" href="#admin-content">Skip to content</a>
    {isAdmin && <WorkspaceSidebar label="Admin workspace" name={session.data.name} links={links} compact />}
    <main id="admin-content" tabIndex={-1} className="workspace">
      <RequestState resource={session}>
        {isAdmin ? <Outlet context={{ user: session.data }} /> :
          <Heading label="Admin workspace" title="Administrator access required">
            Sign in with an administrator account to open this workspace. {session.data?.role === 'instructor' && <Link to="/instructor/analytics">Return to Studio</Link>}{session.data?.role === 'student' && <Link to="/student/dashboard">Return to your dashboard</Link>}
          </Heading>}
      </RequestState>
    </main>
  </div>;
}
