# Assessment dialog dropdown follow-up

At `/instructor/quizzes`, Type and Answer type used React Aria's default body portal. Chrome showed the Type listbox outside the open native dialog, with neither option reachable by viewport hit testing. The native top layer takes precedence over page-level stacking.

`FormDialog.jsx` now provides the native dialog as the portal container for `Dropdown.jsx`. The scrollable form sits inside the dialog so its edges do not clip the menus. Dropdowns elsewhere keep their existing portal behavior.

Verified against the real Laravel API in the instructor Chrome session at 1440 px and 390 px. Both lists rendered on top and passed hit testing. Arrow keys opened and navigated the menus, Enter selected an answer type, the first Escape closed the menu and returned focus to its trigger, and Escape from the form returned focus to Create an assessment. No assessment was submitted and no API writes were observed.
