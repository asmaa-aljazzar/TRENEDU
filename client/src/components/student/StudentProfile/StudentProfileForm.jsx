import Dropdown from "../../../components/shared/Dropdown";
import LoadingState from "../../shared/loading/LoadingState";
import { useState } from "react";
import { profileLanguages } from "./profileLanguages";

export default function StudentProfileForm({ profile, onSave, onCancel }) {
  const [draft, setDraft] = useState({ name: profile.name, locale: profile.locale });
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  function setField(name, value) {
    setDraft((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSaveError("");
  }

  function updateField(event) {
    setField(event.target.name, event.target.value);
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    const name = draft.name.trim();
    if (!name || Array.from(name).length > 255) {
      setErrors({ name: [name ? "Enter a name with 255 characters or fewer." : "Enter your name."] });
      return;
    }

    const changes = {};
    if (name !== profile.name) changes.name = name;
    if (draft.locale !== profile.locale) changes.locale = draft.locale;
    if (Object.keys(changes).length === 0) {
      onCancel();
      return;
    }

    setSaving(true);
    setErrors({});
    setSaveError("");

    try {
      await onSave(changes);
    } catch (error) {
      const status = error.response?.status;
      if (status === 422 && error.response.data.errors) {
        setErrors(error.response.data.errors);
      } else if (status === 401 || status === 419) {
        setSaveError("Your session has expired. Sign in again and retry.");
      } else if (status === 403) {
        setSaveError("This account does not have permission to edit the profile.");
      } else {
        setSaveError("We couldn’t save your profile. Try again.");
      }
      setSaving(false);
    }
  }

  return (
    <form className="mt-[18px] grid gap-[15px]" onSubmit={submit} aria-busy={saving} noValidate>
      {saveError && <p className="text-[13px] text-[var(--dashboard-accent-deep)]" role="alert">{saveError}</p>}
      <fieldset className="m-0 grid min-w-0 gap-[14px] border-0 p-0" disabled={saving}>
        <div className="grid gap-[5px] [&_label]:m-0 [&_label]:font-bold [&_input]:min-h-[42px] [&_input]:w-full [&_input]:rounded-[7px] [&_input]:border [&_input]:border-[var(--dashboard-line)] [&_input]:bg-[var(--dashboard-bg)] [&_input]:px-[10px] [&_input]:py-[7px] [&_input]:text-[var(--dashboard-ink)] [&_input[aria-invalid=true]]:border-[var(--dashboard-accent)]">
          <label htmlFor="profile-name">Full name</label>
          <input id="profile-name" name="name" value={draft.name} onChange={updateField}
            autoComplete="name" required aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "profile-name-error" : undefined} />
          {errors.name && <p id="profile-name-error" className="text-[13px] text-[var(--dashboard-accent-deep)]" role="alert">{errors.name[0]}</p>}
        </div>
        <div className="grid gap-[5px]">
          <Dropdown label="Preferred language" name="locale" value={draft.locale} onChange={value => setField("locale", value)}
            isInvalid={Boolean(errors.locale)}
            aria-describedby={errors.locale ? "profile-locale-error" : undefined}>
            {Object.entries(profileLanguages).map(([code, label]) => (
              <option key={code} value={code} lang={code}>{label}</option>
            ))}
          </Dropdown>
          {errors.locale && <p id="profile-locale-error" className="text-[13px] text-[var(--dashboard-accent-deep)]" role="alert">{errors.locale[0]}</p>}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-[9px]">
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button type="button" className="secondary" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
      {saving && <LoadingState label="Saving profile…" compact />}
    </form>
  );
}
