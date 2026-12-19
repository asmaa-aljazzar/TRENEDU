# Course details enrollment and checkout

Course details now sends signed-out visitors through login and returns them to the course they selected. An eligible learner who already has course access sees the first lesson link. For a free course, the enroll action uses the existing Sanctum and enrollment endpoints, then refreshes the ordered lesson list. For a paid course, the checkout link opens the existing order summary.

Run Laravel and Vite locally. With an unenrolled demo student, open a free course, log in from the course page, enroll, and open the first lesson. Open a paid course and follow its checkout link to the order summary.

The payment requests use paths relative to the shared Axios API base URL. This fixes the duplicate /api segment that prevented the order summary from loading after the link was added.

Verified in the local browser with student.new@trenedu.test. Signing in returned to Laravel API Foundations. Enrolling displayed the success toast and enabled the first lesson link. Build your first route rendered with reading material and resources at /student/courses/1/lessons/1. The paid course Practical MySQL for Laravel opened the order summary at $29.00 with Continue to Stripe available. The browser check stopped at the local order summary.
