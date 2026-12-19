import { Form } from "react-router-dom";

export default function CourseSearchForm({ term = "" }) {
  return (
    <Form action="/courses/search" role="search">
      {/* Placeholder for the shared course search input and button. */}
      <label htmlFor="course-search">Search courses</label>{" "}
      <input id="course-search" key={term} name="q" type="search" defaultValue={term} maxLength={100} required />{" "}
      <button type="submit">Search</button>
    </Form>
  );
}
