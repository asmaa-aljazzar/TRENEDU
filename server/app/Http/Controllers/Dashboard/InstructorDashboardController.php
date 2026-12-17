<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowInstructorDashboardRequest;
use App\Http\Resources\Dashboard\InstructorDashboardResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\Submission;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class InstructorDashboardController extends Controller
{
    public function show(ShowInstructorDashboardRequest $request): InstructorDashboardResource
    {
        $instructorId = $request->user()->id;
        $courseLimit = $request->integer('course_limit', 10);
        $enrollmentLimit = $request->integer('enrollment_limit', 10);
        $submissionLimit = $request->integer('submission_limit', 10);
        $from = $request->validated('earnings_from');
        $to = $request->validated('earnings_to');

        $courses = Course::query()->where('instructor_id', $instructorId);
        $courseIds = (clone $courses)->select('courses.id');
        $enrollments = Enrollment::query()->whereIn('course_id', $courseIds);
        $pending = Submission::query()->where('status', 'submitted')
            ->whereHas('task', fn (Builder $task) => $task->withoutTrashed()
                ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                    ->whereIn('course_id', $courseIds)));

        $courseCounts = $this->statusCounts(clone $courses, ['draft', 'pending_review', 'published', 'rejected', 'archived']);
        $enrollmentCounts = $this->statusCounts(clone $enrollments, ['active', 'completed', 'revoked']);

        return (new InstructorDashboardResource([
            'totals' => [
                'courses' => ['total' => array_sum($courseCounts), ...$courseCounts],
                'enrollments' => ['total' => array_sum($enrollmentCounts), ...$enrollmentCounts],
                'pending_submissions' => (clone $pending)->count(),
            ],
            'courses' => $courses->withCount('enrollments')->orderByDesc('updated_at')
                ->orderByDesc('id')->limit($courseLimit)->get(),
            'enrollments' => $enrollments->with('course:id,title')->orderByDesc('enrolled_at')
                ->orderByDesc('id')->limit($enrollmentLimit)->get(),
            'submissions' => $pending->with(['task:id,lesson_id,title,type', 'task.lesson:id,course_id,title', 'task.lesson.course:id,title'])
                ->orderBy('submitted_at')->orderBy('id')->limit($submissionLimit)
                ->get(['id', 'task_id', 'student_id', 'attempt_number', 'submitted_at']),
            'earnings' => $this->earnings($instructorId, $from, $to),
        ]))->additional([
            'meta' => [
                'course_limit' => $courseLimit,
                'enrollment_limit' => $enrollmentLimit,
                'submission_limit' => $submissionLimit,
                'earnings_from' => $from,
                'earnings_to' => $to,
                'earnings_timezone' => 'UTC',
            ],
        ]);
    }

    private function statusCounts(Builder $query, array $statuses): array
    {
        $counts = $query->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $result = [];

        foreach ($statuses as $status) {
            $result[$status] = (int) ($counts[$status] ?? 0);
        }

        return $result;
    }

    private function earnings(int $instructorId, ?string $from, ?string $to): Collection
    {
        $orders = Order::query()
            ->whereHas('course', fn (Builder $course) => $course->withTrashed()->where('instructor_id', $instructorId))
            ->where('status', 'completed')->where('amount', '>', 0)
            ->whereNotNull('completed_at')->whereNull('refunded_at');

        if ($from !== null) {
            $orders->where('completed_at', '>=', CarbonImmutable::createFromFormat('!Y-m-d', $from, 'UTC'));
        }
        if ($to !== null) {
            $orders->where('completed_at', '<', CarbonImmutable::createFromFormat('!Y-m-d', $to, 'UTC')->addDay());
        }

        return $orders->selectRaw(
            'currency, count(*) as paid_orders, sum(amount) as gross_sales, '
            .'sum(platform_fee) as platform_fees, sum(instructor_earning) as instructor_earnings'
        )->groupBy('currency')->orderBy('currency')->withCasts([
            'gross_sales' => 'decimal:2',
            'platform_fees' => 'decimal:2',
            'instructor_earnings' => 'decimal:2',
        ])->get();
    }
}
