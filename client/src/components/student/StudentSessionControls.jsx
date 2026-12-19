export default function StudentSessionControls({ session, loading, guest, signedIn, signInPrompt }) {
  const Form = session.Form;

  return (
    <>
      {/* Placeholder for the shared sign-in form and session controls. */}
      {guest && (
        <Form method="post">
          <p>{signInPrompt}</p>
          <p><label>Email <input name="email" type="email" autoComplete="username" required /></label></p>
          <p><label>Password <input name="password" type="password" autoComplete="current-password" required /></label></p>
          <button disabled={loading}>Sign in</button>
        </Form>
      )}
      {signedIn && (
        <Form method="post">
          <input type="hidden" name="intent" value="logout" />
          <button disabled={loading}>Sign out</button>
        </Form>
      )}
      {!loading && session.data?.message && <p role="alert">{session.data.message}</p>}
    </>
  );
}
