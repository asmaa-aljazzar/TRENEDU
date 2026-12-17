<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\IndexReviewRequest;
use App\Http\Requests\Review\ModerateReviewRequest;
use App\Http\Resources\Review\ReviewResource;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ManageReviewController extends Controller
{
    public function index(IndexReviewRequest $request, Course $course): AnonymousResourceCollection
    {
        $reviews = $course->reviews();
        if ($request->routeIs('instructor.*')) {
            $reviews->where('is_hidden', false);
        }

        return ReviewResource::collection($reviews->orderByDesc('id')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString());
    }

    public function moderate(ModerateReviewRequest $request, Course $course, Review $review): ReviewResource
    {
        $review = DB::transaction(function () use ($course, $review, $request): Review {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);
            $review->update(['is_hidden' => $request->boolean('is_hidden')]);

            return $review;
        });

        return new ReviewResource($review);
    }
}
