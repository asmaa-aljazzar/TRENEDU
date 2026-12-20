<?php

namespace App\Http\Controllers\Enrollment;

use App\Http\Controllers\Controller;
use App\Http\Requests\Enrollment\IndexEnrollmentRequest;
use App\Http\Requests\Enrollment\StoreEnrollmentRequest;
use App\Http\Requests\Enrollment\UpdateEnrollmentRequest;
use App\Http\Resources\Enrollment\EnrollmentResource;
use App\Models\Course;
use App\Models\Enrollment;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class EnrollmentController extends Controller
{
    public function mine(IndexEnrollmentRequest $request): AnonymousResourceCollection
    {
        $enrollments = $request->user()->enrollments();
        $enrollments->withLessonProgressCounts()->with('course.category:id,name');

        return $this->listing($request, $enrollments);
    }

    public function index(IndexEnrollmentRequest $request, Course $course): AnonymousResourceCollection
    {
        return $this->listing($request, $course->enrollments());
    }

    private function listing(IndexEnrollmentRequest $request, HasMany $query): AnonymousResourceCollection
    {
        if ($request->has('status')) {
            $query->where('status', $request->validated('status'));
        }

        return EnrollmentResource::collection($query->with('course')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreEnrollmentRequest $request, Course $course): JsonResponse
    {
        [$enrollment, $created] = DB::transaction(function () use ($request, $course): array {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('create', [Enrollment::class, $parent]);
            $existing = $parent->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            if ($existing !== null) {
                abort_if($existing->status === 'revoked' || $existing->revoked_at !== null, 409, 'Enrollment is revoked. Contact an administrator.');

                return [$existing, false];
            }
            $orderId = $this->qualifyingOrder($parent, $request->user()->id);

            return [$parent->enrollments()->create([
                'student_id' => $request->user()->id, 'order_id' => $orderId,
                'status' => 'active', 'enrolled_at' => now(),
            ]), true];
        });

        return (new EnrollmentResource($enrollment->refresh()->load('course')))->response()
            ->setStatusCode($created ? 201 : 200)
            ->header('Location', route('student.enrollments.show', $enrollment));
    }

    public function show(Request $request, Course $course, Enrollment $enrollment): EnrollmentResource
    {
        Gate::authorize('review', [Enrollment::class, $course]);
        Gate::authorize('view', $enrollment);

        return new EnrollmentResource($enrollment->load('course'));
    }

    public function showMine(Request $request, Enrollment $enrollment): EnrollmentResource
    {
        abort_unless($request->user()->id === $enrollment->student_id, 403);
        Gate::authorize('view', $enrollment);

        return new EnrollmentResource($enrollment->load('course'));
    }

    public function update(UpdateEnrollmentRequest $request, Course $course, Enrollment $enrollment): EnrollmentResource
    {
        $updated = DB::transaction(function () use ($request, $course, $enrollment): Enrollment {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->enrollments()->lockForUpdate()->findOrFail($enrollment->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('update', $locked);
            $status = $request->validated('status');
            if ($status !== 'revoked') {
                $student = $locked->student;
                abort_unless($student && ! $student->trashed() && $student->status === 'active'
                    && in_array($student->role, ['student', 'instructor'], true)
                    && $parent->instructor_id !== $student->id, 409, 'The learner is not eligible for access.');
                // Keep the original free grant if the catalog price changed later.
                if ($locked->order_id !== null) {
                    $locked->order_id = $this->qualifyingOrder($parent, $locked->student_id, true);
                }
            }
            $locked->status = $status;
            $locked->revocation_reason = $status === 'revoked' ? 'admin' : null;
            $locked->revoked_at = $status === 'revoked' ? ($locked->revoked_at ?? now()) : null;
            if ($status === 'completed') {
                $locked->completed_at ??= now();
            } elseif ($status === 'active') {
                $locked->completed_at = null;
            }
            $locked->save();

            return $locked;
        });

        return new EnrollmentResource($updated->refresh()->load('course'));
    }

    private function qualifyingOrder(Course $course, int $studentId, bool $requireOrder = false): ?int
    {
        if (! $requireOrder && $course->price === '0.00') {
            return null;
        }
        $order = $course->orders()->where('student_id', $studentId)->where('status', 'completed')
            ->whereNotNull('completed_at')->whereNull('refunded_at')->where('amount', '>', 0)
            ->where('currency', $course->currency)->orderByDesc('id')->lockForUpdate()->first();
        abort_unless($order, 409, 'A completed, unrefunded order is required for this course.');

        return $order->id;
    }
}
