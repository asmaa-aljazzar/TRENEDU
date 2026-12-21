import Dropdown from "../../components/shared/Dropdown";
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { Pagination, RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { CourseCard } from '../../features/courses/CourseCard'
import styles from './catalogEntryStyles'

export function CatalogEntry({ catalogPath = '/courses' }) {
  const [params, setParams] = useSearchParams()
  const account = useOutletContext()
  const courseQuery = new URLSearchParams(params)
  courseQuery.set('per_page', '9')
  const courses = useResource('/courses?' + courseQuery)
  const disciplines = useResource('/categories')
  const page = courses.meta?.current_page ?? 1
  const pageCount = courses.meta?.last_page ?? 1
  const total = courses.meta?.total ?? courses.data?.length
  const hasFilters = [...params.keys()].some(key => key !== 'page')
  const rolePath = account?.path?.split('/')[1]
  const canOpenRecommendations = (account?.sessionChecked || Boolean(account?.profile)) &&
    ['student', 'login'].includes(account?.profile?.role ?? rolePath)
  const guest = account?.profile?.role !== 'student' && rolePath !== 'student'

  function setFilter(name, value) {
    const updated = new URLSearchParams(params)
    updated.delete('page')
    if (value) updated.set(name, value)
    else updated.delete(name)
    setParams(updated)
  }

  function search(event) {
    event.preventDefault()
    setFilter('search', String(new FormData(event.currentTarget).get('search')).trim())
  }

  function setPage(next) {
    const updated = new URLSearchParams(params)
    if (next === 1) updated.delete('page')
    else updated.set('page', next)
    setParams(updated)
  }

  return <section className={styles.page} aria-labelledby="catalog-entry-title">
    <header className={styles.heading}>
      <p className="eyebrow">Course catalog</p>
      <h1 id="catalog-entry-title">
        <span className="max-[650px]:hidden">Find your next project.</span>
        <span className="hidden max-[650px]:inline">Find your focus.</span>
      </h1>
      <p className={styles.intro}>Browse creative courses by discipline, skill level and price.</p>
    </header>
    <form className={styles.toolbar} aria-label="Filter courses" onSubmit={search}>
      <div className={styles.search}>
        <label htmlFor="catalog-entry-search">Search</label>
        <div className={styles.searchField}>
          <input id="catalog-entry-search" type="search" name="search" maxLength={100}
            key={params.get('search')} defaultValue={params.get('search') ?? ''}
            placeholder="Photography, editing, or an instructor" />
          <button className="secondary" type="submit" aria-label="Search courses">
            <span className={styles.searchIcon} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div>
        <Dropdown label="Discipline" value={params.get('category_id') ?? ''}
          disabled={!disciplines.data} onChange={value => setFilter('category_id', value)}>
          <option value="">All disciplines</option>
          {disciplines.data?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </Dropdown>
        {disciplines.error && <button className={`secondary ${styles.reset}`} type="button" onClick={disciplines.reload}>Retry disciplines</button>}
      </div>
      <Dropdown label="Level" value={params.get('level') ?? ''} onChange={value => setFilter('level', value)}>
        <option value="">All levels</option><option value="beginner">Beginner</option>
        <option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
        <option value="all_levels">For all levels</option>
      </Dropdown>
      <Dropdown label="Price" value={params.get('pricing') ?? ''} onChange={value => setFilter('pricing', value)}>
        <option value="">Any price</option><option value="free">Free</option><option value="paid">Paid</option>
      </Dropdown>
      <div className={styles.sort}>
        <Dropdown label="Sort by" value={params.get('sort') ?? ''} onChange={value => setFilter('sort', value)}>
          <option value="">Newest</option><option value="price_asc">Lowest price</option>
          <option value="price_desc">Highest price</option>
        </Dropdown>
      </div>
      <div className={styles.summary}>
        <span role="status">{total != null && `${total} ${total === 1 ? 'course' : 'courses'}`}</span>
        {hasFilters && <button className={`secondary ${styles.reset}`} type="button"
          onClick={() => setParams(new URLSearchParams())}>Clear filters</button>}
      </div>
    </form>
    <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading courses…">
      {courses.data?.length ? <div className="cards">{courses.data.map(course =>
        <CourseCard key={course.id} course={course} catalogPath={catalogPath} catalog />)}</div>
        : <p className={styles.empty}>No matching courses.</p>}
      {page > pageCount ? <button className="secondary" onClick={() => setPage(pageCount)}>Back to last page</button>
        : <Pagination page={page} pageCount={pageCount} setPage={setPage} />}
    </RequestState>
    {canOpenRecommendations && <aside className={styles.recommendations} aria-labelledby="catalog-recommendations-title">
      <div>
        <h2 id="catalog-recommendations-title">Find a course for your goal</h2>
        <p>Explore recommendations based on what you’ve been learning.</p>
      </div>
      <Link className="button" to={guest ? '/login' : '/student/course-recommendations'}
        state={guest ? { from: '/student/course-recommendations' } : undefined}>
        {guest ? 'Log in for recommendations' : 'Try recommendations'}
      </Link>
    </aside>}
  </section>
}
