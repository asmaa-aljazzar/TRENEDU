export const coursePath = '/instructor/courses'
export const quizPath = '/instructor/quizzes'
export const tasksPath = (course, lesson) => `${coursePath}/${course}/lessons/${lesson}/tasks`
export const taskPath = (course, lesson, task) => `${tasksPath(course, lesson)}/${task}`
export const assessmentUrl = (course, lesson, task) => `${quizPath}/${course}/${lesson}/${task}`
export const canEdit = course => ['draft', 'rejected'].includes(course?.status)
