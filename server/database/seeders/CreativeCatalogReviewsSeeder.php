<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use LogicException;

class CreativeCatalogReviewsSeeder extends Seeder
{
    public function run(): void
    {
        $connection = DB::connection();
        if (! app()->environment('local') || $connection->getDriverName() !== 'mysql'
            || ! in_array($connection->getConfig('host'), ['localhost', '127.0.0.1', '::1'], true)
            || $connection->getDatabaseName() !== 'trenedu') {
            throw new LogicException('Creative catalog reviews require the local trenedu MySQL database.');
        }

        $reviews = [
            ['the-art-of-seeing', 'omar.khalil', 5, 'Maya explains light in a way I could use the same afternoon. Her framing exercise helped me cut a nine-image set down to five photographs that felt connected.'],
            ['cinematic-filmmaking', 'lea.santos', 5, 'André made blocking less intimidating for our two-person crew. We rehearsed before picking an angle and the actors had more room to work.'],
            ['the-editors-eye', 'nour.darwish', 4, 'Juno’s comparison of three ways to cut one gesture made the idea click. I wanted one more example using dialogue, but the action exercise was clear.'],
            ['color-as-story', 'samir.nasser', 5, 'Juno shows what to look for before changing any controls. Matching the neutral surfaces first finally kept my indoor shots from drifting green.'],
            ['shape-the-light', 'yara.matar', 5, 'The one-light setup was small enough for my apartment. Maya’s notes on moving the subject away from the wall gave the portrait the separation I wanted.'],
            ['street-photography-on-mobile', 'mina.farah', 4, 'Maya’s advice to choose the frame first helped me wait for better gestures instead of chasing them. I would have liked a few more examples from busy locations.'],
            ['shoot-a-story-in-30-seconds', 'adam.fawzi', 5, 'André’s three-beat plan gave my clip an ending that paid off the first shot. I also caught a caption that would have been covered on my phone.'],
            ['a-creative-identity', 'lina.haddad', 5, 'André’s project-note structure made it easier to explain what I contributed. My portfolio is shorter now, and each project has a clear reason to be there.'],
        ];

        $connection->transaction(function () use ($reviews): void {
            foreach ($reviews as [$slug, $account, $rating, $comment]) {
                $course = Course::where('slug', $slug)->first();
                $student = User::where('email', $account.'@trenedu.test')->where('role', 'student')->first();
                if ($course && $student && Gate::forUser($student)->allows('create', [Review::class, $course])) {
                    $course->reviews()->firstOrCreate(['student_id' => $student->id], [
                        'rating' => $rating, 'comment' => $comment,
                    ]);
                }
            }
        });
    }
}
