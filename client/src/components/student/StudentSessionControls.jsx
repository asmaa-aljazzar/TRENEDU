import { Navigate, useLocation } from "react-router-dom";

export default function StudentSessionControls({ session, loading, guest, signedIn }) {
  const Form = session.Form;
  const { pathname, search, hash } = useLocation();

  if (guest) return <Navigate replace to="/login" state={{ from: pathname + search + hash }} />;

  return (
    <>
      {signedIn && (
        <Form method="post">
          <button disabled={loading}>Sign out</button>
        </Form>
      )}
      {!loading && session.data?.message && <p role="alert">{session.data.message}</p>}
    </>
  );
}
