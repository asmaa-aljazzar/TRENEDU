<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\StoreReviewReportRequest;
use App\Http\Resources\Review\ReviewReportResource;
use App\Models\Course;
use App\Models\Review;
use App\Models\ReviewReport;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ReviewReportController extends Controller
{
    public function store(StoreReviewReportRequest $request, Course $course, Review $review): JsonResponse
    {
        try {
            $report = DB::transaction(function () use ($request, $course, $review): ReviewReport {
                $course = Course::query()->lockForUpdate()->findOrFail($course->id);
                $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);

                Gate::authorize('create', [ReviewReport::class, $course, $review, $request->routeIs('instructor.*')]);

                return $review->reports()->create([
                    'reporter_id' => $request->user()->id,
                    'reason' => $request->validated('reason'),
                    'status' => 'pending',
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'You already reported this review.');
        }

        return (new ReviewReportResource($report))->response()->setStatusCode(201);
    }
}
