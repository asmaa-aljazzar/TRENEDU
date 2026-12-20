<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Submission;
use App\Services\Subscription\InstructorPremium;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PremiumController extends Controller
{
    public function show(Request $request, InstructorPremium $premium): JsonResponse
    {
        return response()->json(['data' => $premium->summary($request->user())]);
    }

    public function export(Request $request, Course $course, InstructorPremium $premium): StreamedResponse
    {
        Gate::authorize('view', $course);
        abort_unless($premium->active($request->user()), 403, 'An active Instructor Premium subscription is required.');

        return response()->streamDownload(function () use ($course): void {
            $output = fopen('php://output', 'w');
            fwrite($output, "\xEF\xBB\xBF");
            $write = static function (array $row) use ($output): void {
                fputcsv($output, array_map(static fn ($value) =>
                    is_string($value) && preg_match('/^[\s\x00-\x1f]*[=+@-]|^[\t\r\n]/u', $value)
                        ? "'".$value : $value, $row), ',', '"', '');
            };
            $write(['Record type', 'Course', 'Student', 'Email', 'Enrollment status', 'Total lessons',
                'Completed lessons', 'Progress %', 'Assessment', 'Assessment type', 'Submission status', 'Grade']);
            $total = $course->lessons()->count();
            foreach ($course->enrollments()->allowsContent()->with('student')
                ->withCount(['lessonProgress as lessons_done' => fn ($query) => $query->whereNotNull('completed_at')
                    ->whereHas('lesson', fn ($lesson) => $lesson->where('course_id', $course->id)->withoutTrashed())])
                ->lazyById(100) as $enrollment) {
                $write(['Progress', $course->title, $enrollment->student?->name, $enrollment->student?->email,
                    $enrollment->status, $total, $enrollment->lessons_done,
                    $total ? round(100 * $enrollment->lessons_done / $total, 1) : 0, null, null, null, null]);
            }
            foreach (Submission::query()->whereHas('task.lesson', fn ($lesson) => $lesson->where('course_id', $course->id)->withoutTrashed())
                ->whereIn('student_id', $course->enrollments()->allowsContent()->select('student_id'))
                ->with(['student', 'task'])->lazyById(100) as $submission) {
                $write(['Assessment', $course->title, $submission->student?->name, $submission->student?->email,
                    null, null, null, null, $submission->task->title, $submission->task->type, $submission->status, $submission->grade]);
            }
            fclose($output);
        }, "course-{$course->id}-grades-and-progress.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
