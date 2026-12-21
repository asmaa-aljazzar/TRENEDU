# Course recommendation ranking

`CatalogCourseController::recommend` ranks eligible published courses by whether the category matches the learner's eligible enrollment history, then whether the language matches the learner's locale or prior course languages, then by eligible enrollment count, most recent publication and descending ID. Already-enrolled courses and self-authored courses are excluded, and candidates require an active instructor.

The existing ranking uses database rules, not an AI model. The algorithm and API default limit are preserved. The existing recommendation test passed.
