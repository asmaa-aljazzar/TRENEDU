# Instructor course covers

InstructorCourses.jsx requires a JPG, PNG or WebP cover up to 5 MB when creating an instructor draft. StoreCourseRequest validates it and CourseController saves the generated path on the public disk. CourseResource and the catalog return the cover URL. Run php artisan storage:link in server on new installations.

Chrome verified required-field validation and image preview on /instructor/courses. The 21 course and catalog tests passed, including file storage and the published cover URL. Build and targeted lint passed.
