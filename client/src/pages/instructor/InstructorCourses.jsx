import PagedRecords from "../../components/shared/PagedRecords";
import Dropdown from "../../components/shared/Dropdown";
import FormDialog from "../../components/shared/FormDialog";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { useConfirmation } from "../../components/shared/confirmation/confirmationContext";
import { useMutation, useResource } from "../../hooks/useApi";
import { api, authApi } from "../../services/api";
import { extractYoutubeVideoId } from "../../features/courses/youtubeVideoId";
import { courseLanguages, courseLevels } from "../../features/courses/coursePresentation";
import "./InstructorCourses.css";

const coursesPath = "/instructor/courses";
const courseStatuses = {
  draft: "Draft",
  rejected: "Needs revisions",
  pending_review: "In review",
  published: "Published",
  archived: "Archived",
};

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

  function showCourse(course) {
    courses.reload();
    setSearch({ course: course.id }, { replace: true });
  }

  return <>
    <Heading label="Creator’s Studio" title="My courses" />
    <RequestState resource={courses}>
      <div className="instructor-course-builder">
        <NewCourse onCreated={showCourse} />
        <section className="panel" id="course-lessons" aria-labelledby="course-lectures" tabIndex={-1}>
          <h2 id="course-lectures">Course lessons</h2>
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

function NewCourse({ onCreated }) {
  const categories = useResource("/instructor/course-categories");
  const mutation = useMutation();
  const [title, setTitle] = useState("");
  const [customSlug, setCustomSlug] = useState(null);
  const slug = title.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").slice(0, 255).replace(/^-|-$/g, "");

  async function create(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    fields.slug = fields.slug || slug || `course-${crypto.randomUUID()}`;
    fields.price = Number(fields.price).toFixed(2);
    const course = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.post(coursesPath, fields);
      return data.data;
    }, "Draft course created.");
    if (course) {
      form.reset();
      setTitle("");
      setCustomSlug(null);
      onCreated(course);
    }
  }

  return <section className="panel" id="new-course" aria-labelledby="new-course-title" tabIndex={-1}>
    <h2 id="new-course-title">Create a course</h2>
    <p>Start with a draft, then add lessons and submit the course for review.</p>
    <RequestState resource={categories}>
      {categories.data?.length ? <form onSubmit={create}>
        <fieldset disabled={mutation.pending}>
          <label>Course title<input name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={255} required /></label>
          <label>Course URL slug<input name="slug" value={customSlug ?? slug} onChange={(event) => setCustomSlug(event.target.value)}
            placeholder="Generated if left empty" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={255} aria-describedby="course-slug-help" /></label>
          <small id="course-slug-help">Use lowercase Latin letters, numbers, and hyphens for a custom URL.</small>
          <Dropdown label="Category" name="category_id" defaultValue="" required>
              <option value="" disabled>Select a category</option>
              {categories.data.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </Dropdown>
          <label>Description<textarea name="description" maxLength={10000} required /></label>
          <Dropdown label="Language" name="language" defaultValue="en">
            {Object.entries(courseLanguages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Dropdown>
          <Dropdown label="Level" name="level" defaultValue="all_levels">
            {Object.entries(courseLevels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Dropdown>
          <label>Price (USD)<input name="price" type="number" min="0" max="999999.99" step="0.01" defaultValue="0" required
            aria-describedby="course-price-help" onChange={({ target }) => {
              const amount = target.valueAsNumber;
              target.setCustomValidity(amount > 0 && amount < 0.50 ? "Enter 0 for a free course or at least $0.50." : "");
            }} /></label>
          <small id="course-price-help">Enter 0 for a free course. Paid courses start at $0.50.</small>
        </fieldset>
        <button disabled={mutation.pending}>Create draft course</button>
        <MutationState mutation={mutation} />
      </form> : <p>No course categories are available. Ask an administrator to add one.</p>}
    </RequestState>
  </section>;
}

function CourseLessons({ course, onStatusChanged }) {
  const coursePath = `${coursesPath}/${course.id}`;
  const path = `${coursePath}/lessons`;
  const lessons = useResource(path, true);
  const review = useMutation();
  const confirm = useConfirmation();
  const [addingLesson, setAddingLesson] = useState(false);
  const addLessonButton = useRef(null);
  const canSubmitForReview = ["draft", "rejected"].includes(course.status);
  const published = course.status === "published";
  const canAddLesson = canSubmitForReview || published;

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
    <div className="instructor-course-summary">
      <p><strong>{course.title}</strong> · {courseStatuses[course.status] ?? course.status}</p>
      {published && <Link className="button secondary" to={`/courses/${encodeURIComponent(course.slug)}`}>
        View public course <span aria-hidden="true">↗</span>
      </Link>}
    </div>
    {course.status === "pending_review" && <p>Lesson additions are paused while this course is in review.</p>}
    {course.status === "archived" && <p>This course is archived. An administrator can reopen it for changes.</p>}
    <RequestState resource={lessons}>
      {lessons.data?.length ? <PagedRecords items={lessons.data} pageSize={6}>{rows => <ul className="record-list">
        {rows.map((lesson) => <li className="spread" key={lesson.id}>
          <span>{lesson.position}. {lesson.title}</span>
          <Link className="button secondary" to={`/instructor/quizzes?course=${course.id}&lesson=${lesson.id}`}>Open assessments</Link>
        </li>)}
      </ul>}</PagedRecords> : <p>No lessons yet.</p>}
      {lessons.data && canAddLesson && <>
        <button type="button" ref={addLessonButton} onClick={() => setAddingLesson(true)}>Add lesson</button>
        <FormDialog open={addingLesson} onClose={() => setAddingLesson(false)} title="Add a lesson" triggerRef={addLessonButton}>
          <NewLesson path={path} published={published} onCreated={() => {
            setAddingLesson(false);
            lessons.reload();
          }} />
        </FormDialog>
      </>}
    </RequestState>
    {canSubmitForReview && <div className="instructor-course-review">
      <button type="button" className="secondary" onClick={submitForReview} disabled={review.pending}>Submit for review</button>
      <MutationState mutation={review} />
    </div>}
  </>;
}

function NewLesson({ path, published, onCreated }) {
  const mutation = useMutation();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeUrlError, setYoutubeUrlError] = useState("");

  async function create(event) {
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
    const lesson = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.post(path, fields);
      return data.data;
    }, "Lesson added.");
    if (lesson) {
      form.reset();
      setYoutubeUrl("");
      setYoutubeUrlError("");
      onCreated();
    }
  }

  const detectedVideoId = extractYoutubeVideoId(youtubeUrl);

  return <form onSubmit={create}>
    {published && <p>New lessons are available to enrolled students as soon as you save them.</p>}
    <fieldset disabled={mutation.pending}>
      <label>Lesson title<input name="title" maxLength={255} required /></label>
      <label>Lesson position (optional)<input name="position" type="number" min="1" max="4294967295"
        aria-describedby="lesson-position-help" /></label>
      <small id="lesson-position-help">Leave blank to add this lesson at the end.</small>
      <label>YouTube video link (optional)<input name="youtube_url" type="url" value={youtubeUrl}
        onChange={(event) => {
          setYoutubeUrl(event.target.value);
          setYoutubeUrlError("");
        }} placeholder="https://youtu.be/..." /></label>
      {detectedVideoId && <p role="status">YouTube link recognized.</p>}
      {youtubeUrlError && <p role="alert" className="error">{youtubeUrlError}</p>}
      <label>Lesson notes (optional)<textarea name="content" maxLength={100000} /></label>
      <label>Estimated study time in minutes (optional)<input name="estimated_minutes" type="number"
        min="1" max="1440" step="1" /></label>
    </fieldset>
    <button disabled={mutation.pending}>Add lesson</button>
    <MutationState mutation={mutation} />
  </form>;
}
