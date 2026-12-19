import Dropdown from "../../components/shared/Dropdown";
import { useSearchParams } from 'react-router-dom'
import { Heading, Pagination, RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { CourseCard } from '../../features/courses/CourseCard'

export function CatalogEntry({ catalogPath = '/courses' }) {
  const [params, setParams] = useSearchParams()
  const courses = useResource('/courses?' + params)
  const page = courses.meta?.current_page ?? 1
  const pageCount = courses.meta?.last_page ?? 1

  function filter(event) {
    event.preventDefault()
    const filters = new URLSearchParams()
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (value.trim()) filters.set(name, value.trim())
    }
    setParams(filters)
  }

  function setPage(next) {
    const updated = new URLSearchParams(params)
    if (next === 1) updated.delete('page')
    else updated.set('page', next)
    setParams(updated)
  }

  return <div className="container">
    <Heading label="Course catalog" title="Explore courses" />
    <form className="panel" key={params.toString()} onSubmit={filter}>
      <div className="form-grid">
        <label>Search courses<input type="search" name="search" maxLength={100} defaultValue={params.get('search') ?? ''} /></label>
        <Dropdown label="Level" name="level" defaultValue={params.get('level') ?? ''}>
          <option value="">Any level</option><option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          <option value="all_levels">All levels</option>
        </Dropdown>
        <Dropdown label="Price" name="pricing" defaultValue={params.get('pricing') ?? ''}>
          <option value="">Any price</option><option value="free">Free</option><option value="paid">Paid</option>
        </Dropdown>
        <Dropdown label="Sort by" name="sort" defaultValue={params.get('sort') ?? ''}>
          <option value="">Newest</option><option value="price_asc">Lowest price</option>
          <option value="price_desc">Highest price</option>
        </Dropdown>
      </div>
      <button>Apply filters</button>
    </form>
    <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading courses…">
      {courses.data?.length ? <div className="cards">{courses.data.map(course =>
        <CourseCard key={course.id} course={course} catalogPath={catalogPath} />)}</div> : <p>No matching courses.</p>}
      {page > pageCount ? <button className="secondary" onClick={() => setPage(pageCount)}>Back to last page</button>
        : <Pagination page={page} pageCount={pageCount} setPage={setPage} />}
    </RequestState>
  </div>
}
