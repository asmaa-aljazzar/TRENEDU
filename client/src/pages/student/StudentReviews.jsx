import { Link, useSearchParams } from "react-router-dom";
import { Heading, Pagination, RequestState } from "../../components/shared/ui";
import StudentDataState from "../../components/student/StudentDataState/StudentDataState";
import { useResource } from "../../hooks/useApi";
import { readPositiveId } from "./studentCourseData";

const reviewDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default function StudentReviews() {
  const [query, setQuery] = useSearchParams();
  const page = readPositiveId(query, "page") ?? 1;
  const reviews = useResource(`/student/reviews?page=${page}`);
  const setPage = next => setQuery(next > 1 ? { page: next } : {});

  return <main className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)] student-reviews">
    <Heading title="My Reviews">See the ratings and reviews you’ve left on courses.</Heading>
    {reviews.error ? <StudentDataState error={reviews.error} retry={reviews.reload} /> :
      <RequestState resource={reviews} loadingVariant="cards" loadingLabel="Loading reviews…">
        {reviews.data?.length > 0 && <div className="cards">
          {reviews.data.map(review => <article className="panel course-card content-start break-words" key={review.id}>
            <h2>{review.course?.title ?? "Course review"}</h2>
            <p className="m-0 flex flex-wrap items-baseline gap-2 text-[var(--wine)]">
              <span className="tracking-[.1em]" aria-hidden="true">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
              <strong>Course {review.rating} / 5</strong>
            </p>
            {review.comment && <p className="whitespace-pre-wrap">{review.comment}</p>}
            {review.instructor_rating && <p className="font-bold">Instructor ★ {review.instructor_rating} / 5</p>}
            {review.instructor_comment && <p className="whitespace-pre-wrap">{review.instructor_comment}</p>}
            <div className="actions">
              {review.updated_at && <time className="text-sm text-[var(--muted)]" dateTime={review.updated_at}>{reviewDate.format(new Date(review.updated_at))}</time>}
              {review.is_hidden && <span>Hidden from public view</span>}
            </div>
            {review.course?.slug && <div className="actions">
              <Link className="button secondary" to={`/student/browse/${encodeURIComponent(review.course.slug)}`}>View course</Link>
            </div>}
          </article>)}
        </div>}
        {reviews.meta && (page > reviews.meta.last_page
          ? <button type="button" className="secondary" onClick={() => setPage(reviews.meta.last_page)}>Back to last page</button>
          : <>
            {reviews.data.length === 0 && <p>You haven’t reviewed any courses yet.</p>}
            <Pagination page={page} pageCount={reviews.meta.last_page} setPage={setPage} />
          </>)}
      </RequestState>}
  </main>;
}
