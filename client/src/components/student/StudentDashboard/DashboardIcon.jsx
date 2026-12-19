const paths = {
  logout: "M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5 M9 12h11 M16 8l4 4-4 4",
  payments: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M2 10h20 M6 15h4",
  profile: "M16 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2",
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  courses: "M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 1 1 0-4h13 M8 7h7 M8 11h5",
  analytics: "M3 3v18h18 M8 16v-4 M13 16V8 M18 16V5",
  assignments: "M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2 M8 3h8v4H8z M8 12h8 M8 16h5",
  calendar: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M7 3v4 M17 3v4 M3 10h18",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M16 16l4 4",
  arrow: "M4 12h15 M13 6l6 6-6 6",
  check: "M21 11v1a9 9 0 1 1-5.5-8.3 M8 11l3 3L21 4",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7v5l3 2",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7",
  film: "M3 4h18v16H3z M7 4v16 M17 4v16 M3 9h4 M3 15h4 M17 9h4 M17 15h4",
  play: "M8 5v14l11-7z",
  close: "m6 6 12 12 M18 6 6 18",
  focus: "M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
};

export default function DashboardIcon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
