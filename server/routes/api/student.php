<?php

use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\Dashboard\StudentDashboardController;
use App\Http\Controllers\Student\StudentProfileController;
use App\Http\Controllers\CourseContent\LearnerLessonController;
use App\Http\Controllers\CourseContent\LearnerAssignmentController;
use App\Http\Controllers\CourseContent\LearnerResourceController;
use App\Http\Controllers\CourseContent\LearnerTaskController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\LearnerReviewController;
use App\Http\Controllers\Review\ReviewReportController;
use App\Http\Controllers\Catalog\CatalogCourseController;

Route::prefix('student')->name('student.')->group(function () {
    Route::patch('profile', [StudentProfileController::class, 'update'])
        ->middleware('cache.headers:private;no_store')->name('profile.update');
    Route::get('dashboard', [StudentDashboardController::class, 'show'])
        ->middleware('cache.headers:private;no_store')->name('dashboard.show');
    Route::get('recommendations', [CatalogCourseController::class, 'recommend'])
        ->middleware('cache.headers:private;no_store')->name('recommendations.index');
    Route::middleware('cache.headers:private;no_store')->group(function () {
        Route::get('courses/{course}/certificate', [LessonProgressController::class, 'certificate'])
            ->name('courses.certificate');
        Route::get('assignments', [LearnerAssignmentController::class, 'index'])->name('assignments.index');
        Route::get('reviews', [LearnerReviewController::class, 'mine'])->name('reviews.mine');
        Route::get('courses/{course}/review-status', [LearnerReviewController::class, 'status'])->name('courses.review-status');
        Route::apiResource('courses.lessons', LearnerLessonController::class)->only(['index', 'show'])->scoped();
        Route::put('courses/{course}/lessons/{lesson}/visit', [LearnerLessonController::class, 'visit'])
            ->scopeBindings()->name('courses.lessons.visit');
        Route::apiResource('courses.lessons.resources', LearnerResourceController::class)->only(['index', 'show'])->scoped();
        Route::apiResource('courses.lessons.tasks', LearnerTaskController::class)->only(['index', 'show'])->scoped();
    });
    Route::post('courses/{course}/checkout', [OrderController::class, 'checkout'])->name('courses.checkout');
    Route::get('orders', [OrderController::class, 'mine'])->name('orders.index');
    Route::get('orders/{order}', [OrderController::class, 'showMine'])->name('orders.show');
    Route::post('orders/{order}/confirm', [OrderController::class, 'confirmMine'])->name('orders.confirm');
    Route::apiResource('courses.reviews.reports', ReviewReportController::class)->only('store')->scoped();
    Route::apiResource('courses.reviews', LearnerReviewController::class)->scoped();
    Route::get('courses/{course}/progress', [LessonProgressController::class, 'mine'])->name('courses.progress.index');
    Route::get('courses/{course}/lessons/{lesson}/progress', [LessonProgressController::class, 'show'])
        ->scopeBindings()->name('courses.lessons.progress.show');
    Route::put('courses/{course}/lessons/{lesson}/progress', [LessonProgressController::class, 'update'])
        ->scopeBindings()->name('courses.lessons.progress.update');
    Route::get('enrollments', [EnrollmentController::class, 'mine'])->name('enrollments.index');
    Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'showMine'])->name('enrollments.show');
    Route::post('courses/{course}/enrollments', [EnrollmentController::class, 'store'])->name('courses.enrollments.store');
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'store', 'show'])->scoped();
    Route::post('courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission}/explain',
        [SubmissionController::class, 'explain'])->scopeBindings()
        ->middleware('throttle:6,1,learner-quiz-feedback')->name('courses.lessons.tasks.submissions.explain');
});
