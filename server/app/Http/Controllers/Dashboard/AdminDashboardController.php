<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowAdminDashboardRequest;
use App\Http\Resources\Dashboard\AdminDashboardResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\Review;
use App\Models\User;
use App\Services\Dashboard\CourseOrderRevenue;
use Illuminate\Database\Eloquent\Builder;

class AdminDashboardController extends Controller
{
    public function show(ShowAdminDashboardRequest $request, CourseOrderRevenue $revenue): AdminDashboardResource
    {
        $userLimit = $request->integer('user_limit', 10);
        $courseLimit = $request->integer('course_limit', 10);
        $enrollmentLimit = $request->integer('enrollment_limit', 10);
        $orderLimit = $request->integer('order_limit', 10);
        $from = $request->validated('revenue_from');
        $to = $request->validated('revenue_to');

        $usersByRole = $this->counts(User::query(), 'role', ['student', 'instructor', 'admin']);
        $usersByStatus = $this->counts(User::query(), 'status', ['active', 'suspended']);
        $coursesByStatus = $this->counts(Course::query(), 'status', ['draft', 'pending_review', 'published', 'rejected', 'archived']);
        $enrollmentsByStatus = $this->counts(Enrollment::query(), 'status', ['active', 'completed', 'revoked']);
        $ordersByStatus = $this->counts(Order::query(), 'status', ['pending', 'completed', 'failed', 'cancelled', 'refunded']);

        return (new AdminDashboardResource([
            'totals' => [
                'users' => ['total' => array_sum($usersByRole), 'by_role' => $usersByRole, 'by_status' => $usersByStatus],
                'courses' => ['total' => array_sum($coursesByStatus), 'by_status' => $coursesByStatus],
                'enrollments' => ['total' => array_sum($enrollmentsByStatus), 'by_status' => $enrollmentsByStatus],
                'orders' => ['total' => array_sum($ordersByStatus), 'by_status' => $ordersByStatus],
            ],
            'analytics' => [
                'registrations_by_month' => $this->registrationsByMonth(),
                'course_ratings' => $this->courseRatings(),
            ],
            'users' => User::query()->latest('created_at')->orderByDesc('id')->limit($userLimit)
                ->get(['id', 'name', 'email', 'role', 'status', 'avatar', 'locale', 'email_verified_at', 'created_at', 'updated_at']),
            'courses' => Course::query()->select('id', 'title', 'slug', 'status', 'updated_at')->withCount('enrollments')
                ->latest('updated_at')->orderByDesc('id')->limit($courseLimit)->get(),
            'enrollments' => Enrollment::query()->with('course:id,title,slug,status,deleted_at')
                ->latest('enrolled_at')->orderByDesc('id')->limit($enrollmentLimit)->get(),
            'orders' => Order::query()->with('course:id,title,deleted_at')
                ->latest('created_at')->orderByDesc('id')->limit($orderLimit)
                ->get(['id', 'student_id', 'course_id', 'status', 'amount', 'currency', 'platform_fee',
                    'instructor_earning', 'created_at', 'completed_at', 'refunded_at']),
            'revenue' => $revenue->summarize($from, $to),
        ]))->additional([
            'meta' => [
                'user_limit' => $userLimit,
                'course_limit' => $courseLimit,
                'enrollment_limit' => $enrollmentLimit,
                'order_limit' => $orderLimit,
                'revenue_from' => $from,
                'revenue_to' => $to,
                'revenue_timezone' => 'UTC',
            ],
        ]);
    }

    private function registrationsByMonth(): array
    {
        $now = now('UTC');
        $start = $now->copy()->startOfMonth()->subMonths(5);
        $counts = User::query()
            ->whereBetween('created_at', [$start, $now])
            ->selectRaw('substr(created_at, 1, 7) as month, count(*) as total')
            ->groupBy('month')->pluck('total', 'month');

        return array_map(function (int $offset) use ($start, $counts): array {
            $month = $start->copy()->addMonths($offset)->format('Y-m');

            return ['month' => $month, 'total' => (int) ($counts[$month] ?? 0)];
        }, range(0, 5));
    }

    private function courseRatings(): array
    {
        $reviews = Review::query()->where('is_hidden', false)
            ->whereHas('course', fn (Builder $course) => $course->withoutTrashed()->where('status', 'published'));
        $stars = $this->counts(clone $reviews, 'rating', [1, 2, 3, 4, 5]);

        return [
            'by_stars' => (object) $stars,
            'positive_reviewers' => $reviews->whereBetween('rating', [4, 5])->distinct()->count('student_id'),
        ];
    }

    private function counts(Builder $query, string $column, array $values): array
    {
        $counts = $query->select($column)->selectRaw('count(*) as total')
            ->groupBy($column)->pluck('total', $column);
        $result = [];

        foreach ($values as $value) {
            $result[$value] = (int) ($counts[$value] ?? 0);
        }

        return $result;
    }
}
