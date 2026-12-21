import { useState } from 'react'
import { Heading, MutationState, Pagination, RequestState } from '../../components/shared/ui'
import { useConfirmation } from '../../components/shared/confirmation/confirmationContext'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import api from '../../services/api'
import { adminStyles } from './adminStyles'

const emptyCategory = { name: '', slug: '' }

function categorySlug(name) {
  return name.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 255).replace(/^-|-$/g, '')
}

// Manage catalog categories through the protected admin endpoints.
export default function AdminCategories() {
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [customSlug, setCustomSlug] = useState(false)
  const [form, setForm] = useState(emptyCategory)
  const categories = useResource(`/admin/categories?per_page=6&page=${page}`)
  const mutation = useAsyncAction()
  const confirm = useConfirmation()

  // Populate the form for an existing category, or clear it for creation.
  function selectCategory(category) {
    setEditing(category?.id ?? null)
    setCustomSlug(Boolean(category))
    setForm(category ? { name: category.name, slug: category.slug } : emptyCategory)
  }

  // Save the category and refresh the list after the API responds.
  async function save(event) {
    event.preventDefault()
    const result = await mutation.run(() => editing
      ? api.patch(`/admin/categories/${editing}`, form)
      : api.post('/admin/categories', form), editing ? 'Category updated.' : 'Category created.')
    if (result) { selectCategory(null); categories.reload() }
  }

  // Confirm removal; Laravel rejects categories that still contain courses.
  async function remove(category) {
    if (!await confirm({ title: `Delete ${category.name}?`, message: 'Categories used by courses cannot be deleted until those courses are reassigned.', confirmLabel: 'Delete category' })) return
    const result = await mutation.run(() => api.delete(`/admin/categories/${category.id}`), 'Category deleted.')
    if (result) {
      if (editing === category.id) selectCategory(null)
      if (categories.data.length === 1 && page > 1) setPage(page - 1)
      else categories.reload()
    }
  }

  return <section className={adminStyles.page}>
    <Heading label="Admin workspace" title="Categories">Organize the public course catalog.</Heading>
    <form className={`panel ${adminStyles.filters}`} onSubmit={save}>
      <h2>{editing ? 'Edit category' : 'New category'}</h2>
      <label>Name<input value={form.name} maxLength={255} required onChange={event => setForm(current => ({ ...current, name: event.target.value,
        slug: customSlug ? current.slug : categorySlug(event.target.value) }))} /></label>
      <label>Slug<input placeholder="Lowercase letters, numbers and hyphens" value={form.slug} maxLength={255} required pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use lowercase letters, numbers, and hyphens." onChange={event => {
        setCustomSlug(true)
        setForm(current => ({ ...current, slug: event.target.value }))
      }} /></label>
      <div className="actions"><button disabled={mutation.pending}>{editing ? 'Save changes' : 'Create category'}</button>{editing && <button type="button" className="secondary" onClick={() => selectCategory(null)}>Cancel edit</button>}</div>
    </form>
    <MutationState mutation={mutation} />
    <RequestState resource={categories} loadingVariant="table" loadingLabel="Loading categories…">
      {categories.data && <div className="panel">
        {categories.data.length ? <div className={`${adminStyles.scroll} max-[35rem]:[&_table]:min-w-0 max-[35rem]:[&_table]:table-fixed max-[35rem]:[&_td]:break-all max-[35rem]:[&_td]:p-1.5 max-[35rem]:[&_th]:p-1.5 max-[35rem]:[&_thead_th:last-child]:w-[5.5rem] max-[35rem]:[&_td_.actions]:grid max-[35rem]:[&_td_button]:px-1`} tabIndex={0} role="region" aria-label="Categories table"><table><thead><tr><th scope="col">Name</th><th scope="col">Slug</th><th scope="col">Actions</th></tr></thead><tbody>
          {categories.data.map(category => <tr key={category.id}><th scope="row">{category.name}</th><td>{category.slug}</td><td><div className="actions"><button type="button" className="secondary" onClick={() => selectCategory(category)}>Edit</button><button type="button" className="secondary" disabled={mutation.pending} onClick={() => remove(category)}>Delete</button></div></td></tr>)}
        </tbody></table></div> : <p>No categories yet.</p>}
        <Pagination page={page} pageCount={categories.meta?.last_page ?? 1} setPage={setPage} />
      </div>}
    </RequestState>
  </section>
}
