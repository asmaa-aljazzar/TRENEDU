# Active student sidebar corners

The active link style in `client/src/pages/StudentDashboard.css` squares both left corners while retaining the right corner radius and active accent.

Open any student workspace page and inspect its active sidebar entry. On mobile, open the navigation menu first. Verified that the CSS targets links with `aria-current` and that the frontend production build succeeds. Browser verification remains open.
