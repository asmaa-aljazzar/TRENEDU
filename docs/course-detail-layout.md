# Course detail layout

CourseEntry.jsx and CourseEntry.css group the cover on the left and the description, instructor and facts on the right for both /courses/:slug and /student/browse/:slug. The old banner sizing was removed from CourseCover.css. Below 768px the cover stacks above the text.

Run Laravel and Vite and open a catalog course to verify. Chrome checked all eight public courses at 1280, 768 and 390px for placement and horizontal overflow. The client build and targeted lint passed.
