import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Brand, Heading, MutationState, RequestState } from "../components/shared/ui";
import { useMutation, useResource } from "../hooks/useApi";
import { authApi } from "../services/api";

export default function AdminLayout() {
  const session = useResource("/user");
  const logout = useMutation();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = session.data?.role === "admin";

  if (session.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />;
  }

  async function signOut() {
    const done = await logout.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      await authApi.post("/logout");
      return true;
    });
    if (done) navigate("/login", { replace: true });
  }

  return <div className="studio">
    <aside>
      <Brand />
      <p className="eyebrow">Admin workspace</p>
      {isAdmin && <nav aria-label="Admin workspace">
        <NavLink to="/admin/dashboard">Dashboard</NavLink>
        <NavLink to="/admin/transactions">Transactions</NavLink>
      </nav>}
      {session.data && <div className="studio-account">
        <strong>{session.data.name}</strong>
        <button type="button" className="text-button" disabled={logout.pending} onClick={signOut}>Log out</button>
        <MutationState mutation={logout} />
      </div>}
    </aside>
    <main className="workspace">
      <RequestState resource={session}>
        {isAdmin ? <Outlet /> :
          <Heading label="Admin workspace" title="Administrator access required">
            Sign in with an administrator account to open this workspace.
          </Heading>}
      </RequestState>
    </main>
  </div>;
}
