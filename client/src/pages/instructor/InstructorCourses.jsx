import PagedRecords from "../../components/shared/PagedRecords";
import Dropdown from "../../components/shared/Dropdown";
import FormDialog from "../../components/shared/FormDialog";
import { CourseCover } from "../../features/courses/CourseCover";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { useConfirmation } from "../../components/shared/confirmation/confirmationContext";
import { useAsyncAction, useResource } from "../../hooks/useApi";
import { api, authApi } from "../../services/api";
import { extractYoutubeVideoId } from "../../features/courses/youtubeVideoId";
import { courseLanguages, courseLevels } from "../../features/courses/coursePresentation";
import { instructorCourseStyles as courseStyle } from "./instructorCourseStyles";

const coursesPath = "/instructor/courses";
const courseStatuses = {
  draft: "Draft",
  rejected: "Needs revisions",
  pending_review: "In review",
  published: "Published",
  archived: "Archived",
};

// Let instructors create courses and manage their selected course's lessons.
export default function InstructorCourses() {
  const courses = useResource(coursesPath, true);
  const { hash } = useLocation();
  const [search, setSearch] = useSearchParams();
  const requested = search.get("course");
  const selected = requested === null
    ? courses.data?.find((course) => ["draft", "rejected"].includes(course.status)) ?? courses.data?.[0]
    : courses.data?.find((course) => String(course.id) === requested);

  useEffect(() => {
    if (courses.loading || !["#new-course", "#course-lessons"].includes(hash)) return;
    const section = document.getElementById(hash.slice(1));
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  }, [hash, courses.loading]);

  // Select a newly created course after refreshing the owned course list.
  function showCourse(course) {
    courses.reload();
    setSearch({ course: course.id }, { replace: true });
  }

  return <>
    <Heading label="Creator’s Studio" title="My courses" />
    <RequestState resource={courses}>
      <div className={courseStyle.builder}>
        <section className="panel" id="new-course" aria-labelledby="new-course-title" tabIndex={-1}>
          <h2 id="new-course-title">Create a course</h2>
          <p>Start with a draft, then add lessons and submit the course for review.</p>
          <CourseForm onSaved={showCourse} />
        </section>
        <section className="panel" id="course-lessons" aria-labelledby="course-lectures" tabIndex={-1}>
          <h2 id="course-lectures">Manage course</h2>
          {courses.data?.length ? <>
            <Dropdown label="Course" value={selected?.id ?? ""} onChange={value => setSearch({ course: value })}>
              {!selected && <option value="" disabled>Select a course</option>}
              {courses.data.map((course) => <option key={course.id} value={course.id}>
                {`${course.title} · ${courseStatuses[course.status] ?? course.status}`}
              </option>)}
            </Dropdown>
            {selected ? <CourseLessons key={selected.id} course={selected} onStatusChanged={courses.reload} />
              : <p>Choose one of your courses to view its lessons.</p>}
          </> : <p>Create a course to add its first lesson.</p>}
        </section>
      </div>
    </RequestState>
  </>;
}

// Use one form for new drafts and editable existing courses.
function CourseForm({ course, onSaved, onCancel }) {
  const categories = useResource("/instructor/course-categories");
  const mutation = useAsyncAction();
  const [title, setTitle] = useState(course?.title ?? "");
  const [customSlug, setCustomSlug] = useState(course?.slug ?? null);
  const showDraftFields = course?.status !== "published";
  const [preview, setPreview] = useState("");
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // Preview a valid image before uploading it with the course.
  function chooseCover(event) {
    const input = event.target;
    const file = input.files[0];
    const valid = file && ["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 5 * 1024 * 1024;
    input.setCustomValidity(file && !valid ? "Choose a JPG, PNG or WebP image up to 5 MB." : "");
    setPreview(valid ? URL.createObjectURL(file) : "");
    if (file && !valid) input.reportValidity();
  }
  const slug = title.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").slice(0, 255).replace(/^-|-$/g, "");

  // Send the course fields and optional cover through the session API.
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (showDraftFields) {
      fields.set("slug", fields.get("slug") || slug || `course-${crypto.randomUUID()}`);
      fields.set("price", Number(fields.get("price")).toFixed(2));
    }
    if (!fields.get("cover_image").size) fields.delete("cover_image");
    if (course) fields.set("_method", "PATCH");
    const saved = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.postForm(course ? `${coursesPath}/${course.id}` : coursesPath, fields);
      return data.data;
    }, course ? "Course details saved." : "Draft course created.");
    if (saved) {
      if (!course) {
        form.reset();
        setTitle("");
        setPreview("");
        setCustomSlug(null);
      }
      onSaved(saved);
    }
  }

  const fieldId = course ? "edit" : "new";
  return <RequestState resource={categories}>
      {categories.data?.length ? <form onSubmit={save}>
        <fieldset disabled={mutation.pending}>
          <label>Course title<input name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={255} required /></label>
          <div className={courseStyle.coverUpload}>
            <label htmlFor={`${fieldId}-course-cover`}>{course ? "Replace cover image" : "Course cover image (required)"}</label>
            {(preview || course?.cover_url) && <img className="catalog-cover" src={preview || course.cover_url} alt="Course cover preview" />}
            <input id={`${fieldId}-course-cover`} type="file" name="cover_image" required={!course} onChange={chooseCover}
              accept="image/jpeg,image/png,image/webp" aria-describedby={`${fieldId}-cover-help`} />
            <small id={`${fieldId}-cover-help`}>JPG, PNG or WebP up to 5 MB. A 16:9 image works best.</small>
          </div>
          {showDraftFields && <>
            <label>Course URL slug<input name="slug" value={customSlug ?? slug} onChange={(event) => setCustomSlug(event.target.value)}
              placeholder="Generated if left empty" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={255} aria-describedby={`${fieldId}-slug-help`} /></label>
            <small id={`${fieldId}-slug-help`}>Use lowercase Latin letters, numbers, and hyphens for a custom URL.</small>
          </>}
          <Dropdown label="Category" name="category_id" defaultValue={course?.category_id ?? ""} required>
              <option value="" disabled>Select a category</option>
              {categories.data.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </Dropdown>
          <label>Description<textarea name="description" defaultValue={course?.description} maxLength={10000} required /></label>
          <Dropdown label="Language" name="language" defaultValue={course?.language ?? "en"}>
            {Object.entries(courseLanguages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Dropdown>
          <Dropdown label="Level" name="level" defaultValue={course?.level ?? "all_levels"}>
            {Object.entries(courseLevels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Dropdown>
          {showDraftFields && <>
          <label>Price (USD)<input name="price" type="number" min="0" max="999999.99" step="0.01" defaultValue={course?.price ?? "0"} required
            aria-describedby={`${fieldId}-price-help`} onChange={({ target }) => {
              const amount = target.valueAsNumber;
              target.setCustomValidity(amount > 0 && amount < 0.50 ? "Enter 0 for a free course or at least $0.50." : "");
            }} /></label>
          <small id={`${fieldId}-price-help`}>Enter 0 for a free course. Paid courses start at $0.50.</small>
          </>}
        </fieldset>
        <div className="actions">
          <button disabled={mutation.pending}>{course ? "Save changes" : "Create draft course"}</button>
          {course && <button type="button" className="secondary" onClick={onCancel} disabled={mutation.pending}>Cancel</button>}
        </div>
        <MutationState mutation={mutation} />
      </form> : <p>No course categories are available. Ask an administrator to add one.</p>}
    </RequestState>;
}

// Manage a course's publication state, details, and lesson rows.
function CourseLessons({ course, onStatusChanged }) {
  const coursePath = `${coursesPath}/${course.id}`;
  const path = `${coursePath}/lessons`;
  const lessons = useResource(path, true);
  const review = useAsyncAction();
  const confirm = useConfirmation();
  const [addingLesson, setAddingLesson] = useState(false);
  const addLessonButton = useRef(null);
  const [editing, setEditing] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState(null);
  const editButton = useRef(null);
  const editHeading = useRef(null);
  useEffect(() => {
    if (editing) editHeading.current?.focus();
  }, [editing]);
  const canSubmitForReview = ["draft", "rejected"].includes(course.status);
  const published = course.status === "published";
  const canManageLessons = canSubmitForReview || published;

  // Confirm the course lock before submitting it for admin review.
  async function submitForReview() {
    if (!await confirm({
      title: "Submit this course for review?",
      message: "Course and lesson changes are paused while an administrator reviews the course.",
      confirmLabel: "Submit for review",
    })) return;
    const updated = await review.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.patch(coursePath, { status: "pending_review" });
      return data.data;
    }, "Course submitted for review.");
    if (updated) onStatusChanged();
  }

  return <>
    <div className={courseStyle.summary}>
      <CourseCover course={course} className={courseStyle.cover} />
      <div>
        <span className={courseStyle.status} data-status={course.status}>{courseStatuses[course.status] ?? course.status}</span>
        <h3>{course.title}</h3>
        <div className="actions">
          {(canSubmitForReview || published) && <button type="button" ref={editButton} aria-expanded={editing}
            onClick={() => setEditing(true)}>Edit course</button>}
          {published && <Link className="button secondary" to={`/courses/${encodeURIComponent(course.slug)}`}>View public course</Link>}
        </div>
      </div>
    </div>
    {editing && (canSubmitForReview || published) && <section className={courseStyle.editor} aria-labelledby="edit-course-heading">
      <h3 id="edit-course-heading" ref={editHeading} tabIndex={-1}>Edit course details</h3>
      {published && <p>Changes appear on the public course as soon as you save. The course URL and price are locked after publishing.</p>}
      <CourseForm course={course} onSaved={() => { setEditing(false); onStatusChanged(); }}
        onCancel={() => { setEditing(false); editButton.current?.focus(); }} />
    </section>}
    {course.status === "pending_review" && <p>Lesson changes are paused while this course is in review.</p>}
    {course.status === "archived" && <p>This course is archived. An administrator can reopen it for changes.</p>}
    <h3 className="mt-5 mb-2">Course lessons</h3>
    <RequestState resource={lessons}>
      {lessons.data?.length ? <PagedRecords items={lessons.data} pageSize={6}>{rows => <ul className="record-list">
        {rows.map((lesson) => <li key={lesson.id}>
          <div className={`spread ${courseStyle.lessonRow}`}>
            <span>{lesson.position}. {lesson.title}</span>
            <div className="actions">
              {canManageLessons && <button type="button" className="secondary" aria-expanded={editingLessonId === lesson.id}
                onClick={() => setEditingLessonId(lesson.id)}>Edit lesson</button>}
              <Link className="button secondary" to={`/instructor/quizzes?course=${course.id}&lesson=${lesson.id}`}>Open assessments</Link>
            </div>
          </div>
          {canManageLessons && editingLessonId === lesson.id && <LessonForm path={`${path}/${lesson.id}`} lesson={lesson}
            onCancel={() => setEditingLessonId(null)} onSaved={() => { setEditingLessonId(null); lessons.reload(); }} />}
        </li>)}
      </ul>}</PagedRecords> : <p>No lessons yet.</p>}
      {lessons.data && canManageLessons && <>
        <button type="button" ref={addLessonButton} onClick={() => setAddingLesson(true)}>Add lesson</button>
        <FormDialog open={addingLesson} onClose={() => setAddingLesson(false)} title="Add a lesson" triggerRef={addLessonButton}>
          <LessonForm path={path} published={published} onSaved={() => {
            setAddingLesson(false);
            lessons.reload();
          }} />
        </FormDialog>
      </>}
    </RequestState>
    {canSubmitForReview && <div className="mt-5">
      <button type="button" className="secondary" onClick={submitForReview} disabled={review.pending}>Submit for review</button>
      <MutationState mutation={review} />
    </div>}
  </>;
}

// Add or edit a lesson with a validated YouTube link.
function LessonForm({ path, published, lesson, onSaved, onCancel }) {
  const mutation = useAsyncAction();
  const [youtubeUrl, setYoutubeUrl] = useState(lesson?.youtube_id ? `https://youtu.be/${lesson.youtube_id}` : "");
  const [youtubeUrlError, setYoutubeUrlError] = useState("");
  const titleInput = useRef(null);
  useEffect(() => {
    if (lesson) titleInput.current?.focus();
  }, [lesson]);

  // Save the lesson and notify the parent list when the API accepts it.
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const youtubeLink = String(formData.get("youtube_url") || "").trim();
    const youtubeId = youtubeLink ? extractYoutubeVideoId(youtubeLink) : null;
    if (youtubeLink && !youtubeId) {
      setYoutubeUrlError("Enter a valid YouTube video link.");
      return;
    }

    const fields = Object.fromEntries(formData);
    delete fields.youtube_url;
    if (!fields.position) delete fields.position;
    if (!fields.estimated_minutes) delete fields.estimated_minutes;
    fields.youtube_id = youtubeId;
    const saved = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = lesson ? await api.patch(path, fields) : await api.post(path, fields);
      return data.data;
    }, lesson ? "Lesson updated." : "Lesson added.");
    if (saved) {
      form.reset();
      setYoutubeUrl("");
      setYoutubeUrlError("");
      onSaved();
    }
  }

  const detectedVideoId = extractYoutubeVideoId(youtubeUrl);

  return <form onSubmit={save} className={lesson ? courseStyle.lessonEditor : undefined}>
    {lesson && <h3>Edit lesson details</h3>}
    {published && !lesson && <p>New lessons are available to enrolled students as soon as you save them.</p>}
    <fieldset disabled={mutation.pending}>
      <label>Lesson title<input ref={titleInput} name="title" defaultValue={lesson?.title} maxLength={255} required /></label>
      {!lesson && <><label>Lesson position (optional)<input name="position" type="number" min="1" max="4294967295"
        aria-describedby="lesson-position-help" /></label>
      <small id="lesson-position-help">Leave blank to add this lesson at the end.</small></>}
      <label>YouTube video link (optional)<input name="youtube_url" type="url" value={youtubeUrl}
        onChange={(event) => {
          setYoutubeUrl(event.target.value);
          setYoutubeUrlError("");
        }} placeholder="https://youtu.be/..." /></label>
      {detectedVideoId && <p role="status">YouTube link recognized.</p>}
      {youtubeUrlError && <p role="alert" className="error">{youtubeUrlError}</p>}
      <label>Lesson notes (optional)<textarea name="content" defaultValue={lesson?.content} maxLength={100000} /></label>
      {!lesson && <label>Estimated study time in minutes (optional)<input name="estimated_minutes" type="number"
        min="1" max="1440" step="1" /></label>}
    </fieldset>
    <div className="actions">
      <button disabled={mutation.pending}>{lesson ? "Save changes" : "Add lesson"}</button>
      {lesson && <button type="button" className="secondary" onClick={onCancel} disabled={mutation.pending}>Cancel</button>}
    </div>
    <MutationState mutation={mutation} />
  </form>;
}
