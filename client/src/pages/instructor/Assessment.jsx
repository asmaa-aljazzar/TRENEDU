import { Link, useNavigate, useParams } from 'react-router-dom'
import { useResource } from '../../hooks/useApi'
import { Heading, RequestState } from '../../components/shared/ui'
import { canEdit, coursePath, quizPath, tasksPath } from '../../features/assessments/routes'
import { TaskForm } from '../../features/assessments/TaskForm'

export function Assessment() {
  const { course, lesson, task } = useParams()
  const navigate = useNavigate()
  const studioUrl = quizPath + '?course=' + course + '&lesson=' + lesson
  const courseResource = useResource(coursePath + '/' + course)
  const path = tasksPath(course, lesson)
  const resource = useResource(path + '/' + task)
  return <>
    <Link className="button secondary" to={studioUrl}>← Quiz studio</Link>
    <RequestState resource={courseResource}><RequestState resource={resource}>
      {resource.data && <>
        <Heading label="Creator’s Studio / Instructor" title={resource.data.is_ai_generated ? 'Review generated quiz' : resource.data.title}>
          Check the wording and correct answers before saving.
        </Heading>
        <TaskForm key={path + '/' + task} path={path} task={resource.data} readOnly={!canEdit(courseResource.data)}
          onDeleted={() => navigate(studioUrl, { replace: true })} />
      </>}
    </RequestState></RequestState>
  </>
}
