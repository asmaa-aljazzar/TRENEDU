# My Courses card layout

[My Courses card styles](../client/src/pages/student/MyCourses.css) reserve two lines for the title and clip longer text with an ellipsis. The full title is still available through the title attribute and the course link's accessible label. Each **Open course** button sits at the bottom of its card.

Browser checks at 375px, 750px, and 1280px confirmed equal bottom spacing across the two seeded cards and a two-line title clamp. Frontend lint and build passed.
