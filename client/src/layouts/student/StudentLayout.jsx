import { useRef, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Brand } from "../../components/shared/ui";
import "./StudentLayout.css";

const studentLinks = [
    { label: "Dashboard", to: "/student/dashboard" },
    { label: "Course progress", to: "/student/course-progress" },
    { label: "Course materials", to: "/student/course-materials" },
    { label: "Recommendations", to: "/student/course-recommendations" },
    { label: "Payment history", to: "/student/payment-history" },
    { label: "Browse courses", to: "/courses" },
    { label: "Dashboard", to: "/student/dashboard" },
    { label: "Progress", to: "/student/course-progress" },
    { label: "Materials", to: "/student/course-materials" },
    { label: "Recommendations", to: "/student/course-recommendations" },
    { label: "Payment history", to: "/student/payment-history" },
];

export default function StudentLayout() {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuButton = useRef(null);

    function dismissMenu(event) {
        if (menuOpen && event.key === "Escape") {
            setMenuOpen(false);
            menuButton.current?.focus();
        }
    }

    return (
        <div className="student-layout">
            <aside className="student-layout__sidebar" aria-label="Student workspace" onKeyDown={dismissMenu}>
                <div className="student-layout__sidebar-top">
                    <Brand />

                    <button
                        ref={menuButton}
                        type="button"
                        className="student-layout__menu"
                        aria-controls="student-navigation"
                        aria-expanded={menuOpen}
                        aria-label={menuOpen ? "Close student navigation" : "Open student navigation"}
                        onClick={() => setMenuOpen((open) => !open)}
                    >
                        <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
                    </button>
                </div>
                <p className="student-layout__label">Student workspace</p>
                <nav
                    id="student-navigation"
                    className="student-layout__nav"
                    aria-label="Student navigation"
                    data-open={menuOpen}
                >
                    {studentLinks.map(({ label, to, end }) => (
                        <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)}>
                            {label}
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <div className="student-layout__content">
                <Outlet />
            </div>
        </div>
    );
}
