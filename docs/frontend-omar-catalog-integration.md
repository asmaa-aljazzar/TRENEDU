# Omar public catalog integration and route cleanup

The `/courses` page now uses Laravel's paginated course catalog directly for search, level and price filtering, and sorting. The homepage requests three courses and three instructors independently. The directory and `/instructors/:id` use dedicated public endpoints that list active, approved instructors, including instructors with zero published courses. The profile displays the headline and bio. Course detail links to the instructor profile when it is publicly available.

The assessment and submission pages now share URL builders, and the unused `client/src/styles/App.css` was removed. The active stylesheet remains `client/src/styles/index.css`.

To verify locally, run Laravel and Vite. On `/courses`, search for a demo course, set its price filter and sort, and open its detail and instructor profile. In the browser, the paid search for Practical MySQL returned the expected course and linked to Dina Mansour's profile and published course. Quiz Studio opened both the assessment editor and its scoped submissions list. Laravel tests cover public profile visibility and catalog pagination and filters. The browser check used existing catalog fixtures, which fit on one page.
