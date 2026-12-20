import Dropdown from "../../components/shared/Dropdown";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { useMutation, useResource } from "../../hooks/useApi";
import { api, authApi } from "../../services/api";
import { extractYoutubeVideoId } from "../../features/courses/youtubeVideoId";
import "./InstructorCourses.css";

const coursesPath = "/instructor/courses";

export default function InstructorCourses() {
  const courses = useResource(coursesPath, true);
  const [search, setSearch] = useSearchParams();
  const requested = search.get("course");
  const selected = requested === null
    ? courses.data?.find((course) => ["draft", "rejected"].includes(course.status)) ?? courses.data?.[0]
    : courses.data?.find((course) => String(course.id) === requested);

  function showCourse(course) {
    courses.reload();
    setSearch({ course: course.id }, { replace: true });
  }

  return <>
    <Heading label="Creator’s Studio" title="My courses" />
    <RequestState resource={courses}>
      <div className="instructor-course-builder">
        <NewCourse onCreated={showCourse} />
        <section className="panel" id="course-lessons" aria-labelledby="course-lectures">
          <h2 id="course-lectures">Course lessons</h2>
          {courses.data?.length ? <>
            <Dropdown label="Course" value={selected?.id ?? ""} onChange={value => setSearch({ course: value })}>
              {!selected && <option value="" disabled>Select a course</option>}
              {courses.data.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </Dropdown>
            {selected ? <Lectures key={selected.id} course={selected} /> : <p>Choose one of your courses to view its lessons.</p>}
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
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  async function create(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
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

  return <section className="panel" id="new-course" aria-labelledby="new-course-title">
    <h2 id="new-course-title">Create a course</h2>
    <RequestState resource={categories}>
      {categories.data?.length ? <form onSubmit={create}>
        <fieldset disabled={mutation.pending}>
          <label>Course title<input name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={255} required /></label>
          <label>Course URL slug<input name="slug" value={customSlug ?? slug} onChange={(event) => setCustomSlug(event.target.value)}
            placeholder="example-course" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={255} required /></label>
          <Dropdown label="Category" name="category_id" defaultValue="" required>
              <option value="" disabled>Select a category</option>
              {categories.data.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </Dropdown>
          <label>Description<textarea name="description" maxLength={10000} required /></label>
          <Dropdown label="Language" name="language" defaultValue="en"><option value="en">English</option><option value="ar">Arabic</option></Dropdown>
          <Dropdown label="Level" name="level" defaultValue="all_levels">
            <option value="all_levels">All levels</option><option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          </Dropdown>
          <label>Price (USD)<input name="price" type="number" min="0" max="9999999999.99" step="0.01" defaultValue="0" required /></label>
        </fieldset>
        <button disabled={mutation.pending}>Create draft course</button>
        <MutationState mutation={mutation} />
      </form> : <p>No course categories are available. Ask an administrator to add one.</p>}
    </RequestState>
  </section>;
}

function Lectures({ course }) {
  const path = `${coursesPath}/${course.id}/lessons`;
  const lessons = useResource(path, true);
  const editable = ["draft", "rejected"].includes(course.status);
  const position = (lessons.data?.at(-1)?.position ?? 0) + 1;

  return <>
    <p>{course.title} · {course.status.replaceAll("_", " ")}</p>
    <RequestState resource={lessons}>
      {lessons.data?.length ? <ul className="record-list">
        {lessons.data.map((lesson) => <li className="spread" key={lesson.id}>
          <span>{lesson.position}. {lesson.title}</span>
          <Link className="button secondary" to={`/instructor/quizzes?course=${course.id}&lesson=${lesson.id}`}>Open assessments</Link>
        </li>)}
      </ul> : <p>No lessons yet.</p>}
      {lessons.data && (editable
        ? <NewLecture key={position} path={path} position={position} onCreated={lessons.reload} />
      : <p>You can add lessons to draft or rejected courses.</p>)}
    </RequestState>
  </>;
}

function NewLecture({ path, position, onCreated }) {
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
    fields.youtube_id = youtubeId;
    const lecture = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.post(path, fields);
      return data.data;
    }, "Lesson added.");
    if (lecture) {
      form.reset();
      setYoutubeUrl("");
      setYoutubeUrlError("");
      onCreated();
    }
  }

  const detectedVideoId = extractYoutubeVideoId(youtubeUrl);

  return <form onSubmit={create}>
    <h3>Add a lesson</h3>
    <fieldset disabled={mutation.pending}>
      <label>Lesson title<input name="title" maxLength={255} required /></label>
      <label>Position<input name="position" type="number" min="1" max="4294967295" defaultValue={position} required /></label>
      <label>YouTube video link<input name="youtube_url" type="url" value={youtubeUrl}
        onChange={(event) => {
          setYoutubeUrl(event.target.value);
          setYoutubeUrlError("");
        }} placeholder="https://youtu.be/..." /></label>
      {detectedVideoId && <p role="status">Video ID detected: {detectedVideoId}</p>}
      {youtubeUrlError && <p role="alert" className="error">{youtubeUrlError}</p>}
      <label>Lecture notes<textarea name="content" maxLength={100000} /></label>
    </fieldset>
    <button disabled={mutation.pending}>Add a lesson</button>
    <MutationState mutation={mutation} />
  </form>;
}
