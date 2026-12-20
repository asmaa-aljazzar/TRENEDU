# Public instructor profile and reviews

The public instructor profile follows the project’s Figma frame with a portrait, biography, verified status, rating summary, learner comments, and courses. The rating includes public reviews on the instructor’s published courses. The profile shows the latest six comments with reviewer first names and links to the associated courses. Hidden reviews, deleted accounts, and unpublished or deleted courses are excluded.

The Rate instructor action uses the existing course review endpoints. Eligible learners can select an enrolled course and post or update a review. Guests can sign in and return to the review form.

`CreativeCatalogReviewsSeeder` adds eight reviews to the existing creative catalog without replacing other data. Run `php artisan db:seed --class=CreativeCatalogReviewsSeeder` from `server` on the local `trenedu` database. The full catalog replacement seeder also runs this step. Running the review seeder twice on the existing catalog left 16 reviews across the three instructors.

Verified the public profile, seeded reviews, and layout at 1280px and 390px, along with targeted catalog and review tests. An enrolled student signed in from the review form, posted a review, and saw the aggregate refresh. The verification review was removed afterward.
