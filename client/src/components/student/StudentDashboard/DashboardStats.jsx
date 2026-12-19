import StatCard from "./StatCard";

export default function DashboardStats({ meta, onShowCompleted }) {
  const { total, completed } = meta.lesson_progress;
  const progress = total ? Math.round(completed * 100 / total) : 0;
  const quizDate = meta.next_quiz_due_at;
  const quiz = quizDate
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(quizDate))
    : "None";
  const stats = [
    { id: "enrolled", label: "Enrolled Courses", icon: "courses", value: meta.enrolled_courses_total, progress },
    { id: "assignments", label: "Total Assignments", icon: "assignments", value: meta.assignment_counts.total,
      action: "View assignments", href: "#assignments" },
    { id: "completed", label: "Completed Courses", icon: "check", value: meta.completed_courses_total,
      action: "View courses", href: "#my-courses", onAction: onShowCompleted },
    { id: "quiz", label: "Next Quiz", icon: "calendar", value: quiz,
      action: "View schedule", href: "#schedule" },
  ];

  return (
    <section className="dashboard-stats" aria-label="Learning statistics">
      {stats.map((stat) => <StatCard key={stat.id} {...stat} />)}
    </section>
  );
}
