<?php

namespace App\Services\Dashboard;

use App\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class CourseOrderRevenue
{
    public function summarize(?string $from, ?string $to, ?int $instructorId = null): Collection
    {
        $orders = Order::query()->where('status', 'completed')->where('amount', '>', 0)
            ->whereNotNull('completed_at')->whereNull('refunded_at');

        if ($instructorId !== null) {
            $orders->whereHas('course', fn (Builder $course) => $course->withTrashed()->where('instructor_id', $instructorId));
        }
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
