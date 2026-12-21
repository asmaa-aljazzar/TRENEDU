import { Link, Navigate, Outlet, useLoaderData, useLocation, useParams, useRevalidator } from "react-router-dom";
import StudentDataState from "../../../components/student/StudentDataState/StudentDataState";

export default function StudentLessonRoute() {
  const { courseId, lessonId, lessonPath, lessons, notFound, error } = useLoaderData();
  const { pathname, search, hash, state } = useLocation();
  const { taskId } = useParams();
  const revalidator = useRevalidator();

  if (error) return <main className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)]"><StudentDataState error={error} retry={revalidator.revalidate} /></main>;
  if (notFound) return <main className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)]">
    <h1>Lesson unavailable</h1>
    <p>Check the lesson link or open the course from My Courses.</p>
    <Link className="button secondary" to="/student/my-courses">My Courses</Link>
  </main>;

  const canonicalPath = taskId ? `${lessonPath}/tasks/${encodeURIComponent(taskId)}` : lessonPath;
  if (pathname !== canonicalPath) {
    return <Navigate replace to={{ pathname: canonicalPath, search, hash }} state={state} />;
  }
  return <Outlet context={{ courseId, lessonId, lessonPath, lessons }} />;
}
