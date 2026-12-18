export const coursePath = '/instructor/courses'
export const quizPath = '/instructor/quizzes'
export const canEdit = course => ['draft', 'rejected'].includes(course?.status)
