import StatCard from "./StatCard";

const stats = [
  { id: "enrolled", label: "Enrolled Courses", icon: "courses", value: "04", progress: 69 },
  { id: "assignments", label: "Total Assignments", icon: "assignments", value: "32",
    action: "View assignments", href: "#assignments" },
  { id: "completed", label: "Completed Courses", icon: "check", value: "01",
    action: "View courses", href: "#my-courses" },
  { id: "quiz", label: "Upcoming Quiz", icon: "calendar", value: "7", unit: "days",
    action: "View schedule", href: "#schedule" },
];

export default function DashboardStats({ onShowCompleted }) {
  return (
    <section className="dashboard-stats" aria-label="Learning statistics">
      {stats.map((stat) => (
        <StatCard key={stat.id} {...stat}
          onAction={stat.id === "completed" ? onShowCompleted : undefined} />
      ))}
    </section>
  );
}
