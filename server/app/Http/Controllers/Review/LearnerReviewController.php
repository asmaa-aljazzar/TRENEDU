<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\IndexReviewRequest;
use App\Http\Requests\Review\SaveReviewRequest;
use App\Http\Resources\Review\ReviewResource;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class LearnerReviewController extends Controller
{
    public function mine(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ]);

        return ReviewResource::collection(
            Review::query()->where('student_id', $request->user()->id)
                ->with('course:id,title,slug,status,deleted_at')
                ->latest('updated_at')->orderByDesc('id')
                ->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function index(IndexReviewRequest $request, Course $course): AnonymousResourceCollection
    {
        $reviews = $course->reviews()
            ->where(fn ($query) => $query->where('is_hidden', false)
                ->orWhere('student_id', $request->user()->id))
            ->orderByDesc('id')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return ReviewResource::collection($reviews);
    }

    public function status(Request $request, Course $course): JsonResponse
    {
        Gate::authorize('viewAny', [Review::class, $course]);
        $review = $course->reviews()->where('student_id', $request->user()->id)->first();

        return response()->json(['data' => [
            'can_review' => Gate::allows('create', [Review::class, $course]),
            'instructor_name' => $course->instructor?->name,
            'review' => $review ? (new ReviewResource($review))->resolve($request) : null,
        ]]);
    }

    public function store(SaveReviewRequest $request, Course $course): JsonResponse
    {
        try {
            $review = DB::transaction(function () use ($request, $course): Review {
                $course = Course::query()->lockForUpdate()->findOrFail($course->id);
                Gate::authorize('create', [Review::class, $course]);

                return $course->reviews()->create([
                    ...$request->validated(),
                    'student_id' => $request->user()->id,
                    'is_hidden' => false,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'You already reviewed this course.');
        }

        return (new ReviewResource($review))->response()
            ->setStatusCode(201)
            ->header('Location', route('student.courses.reviews.show', [$course, $review]));
    }

    public function show(Course $course, Review $review): ReviewResource
    {
        Gate::authorize('view', [$review, $course]);

        return new ReviewResource($review);
    }

    public function update(SaveReviewRequest $request, Course $course, Review $review): ReviewResource
    {
        $review = DB::transaction(function () use ($request, $course, $review): Review {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);
            Gate::authorize('update', [$review, $course]);

            $data = $request->validated();
            if ($request->isMethod('PUT')) {
                $data += ['comment' => null];
            }
            $review->update($data);

            return $review;
        });

        return new ReviewResource($review);
    }

    public function destroy(Course $course, Review $review): Response
    {
        DB::transaction(function () use ($course, $review): void {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);
            Gate::authorize('delete', [$review, $course]);
            abort_if($review->is_hidden, 409, 'An admin must restore this review before you can delete it.');
            abort_if(
                $review->reports()->where('status', 'pending')->exists(),
                409,
                'An admin must decide all pending reports before you can delete this review.'
            );
            $review->delete();
        });

        return response()->noContent();
    }
}
