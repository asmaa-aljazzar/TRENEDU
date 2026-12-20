<?php

use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Models\Course;
use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ReviewReportController;
use App\Http\Controllers\Subscription\SubscriptionController;
use App\Http\Controllers\Instructor\InstructorProfileController;
use App\Http\Controllers\Instructor\PremiumController;
use App\Http\Controllers\Dashboard\InstructorDashboardController;
use App\Http\Controllers\Billing\InstructorSettlementController;

Route::prefix('instructor')->name('instructor.')->group(function () {
    Route::get('dashboard', [InstructorDashboardController::class, 'show'])
        ->middleware('cache.headers:private;no_store')->name('dashboard.show');
    Route::get('profile', [InstructorProfileController::class, 'show'])->name('profile.show');
    Route::patch('profile', [InstructorProfileController::class, 'update'])->name('profile.update');
    Route::post('profile/submit', [InstructorProfileController::class, 'submit'])->name('profile.submit');
    Route::get('subscription-plans', [SubscriptionController::class, 'plans'])->name('subscription-plans.index');
    Route::post('subscriptions/checkout', [SubscriptionController::class, 'checkout'])->name('subscriptions.checkout');
    Route::post('subscriptions/portal', [SubscriptionController::class, 'portal'])->name('subscriptions.portal');
    Route::get('subscriptions', [SubscriptionController::class, 'mine'])->name('subscriptions.index');
    Route::get('subscriptions/{subscription}', [SubscriptionController::class, 'showMine'])->name('subscriptions.show');
    Route::post('subscriptions/{subscription}/confirm', [SubscriptionController::class, 'confirmMine'])
        ->middleware('throttle:6,1,subscription-confirm')->name('subscriptions.confirm');
});

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::get('course-categories', [CourseController::class, 'categories'])->name('course-categories.index');
    Route::get('premium', [PremiumController::class, 'show'])->name('premium.show');
    Route::get('courses/{course}/report.csv', [PremiumController::class, 'export'])->name('courses.export');
    Route::get('submissions/pending', [SubmissionController::class, 'pending'])
        ->middleware('cache.headers:private;no_store')->name('submissions.pending');
    Route::middleware('cache.headers:private;no_store')->group(function () {
        Route::get('payout-account', [InstructorSettlementController::class, 'status'])->name('payout-account.show');
        Route::post('payout-account/onboarding', [InstructorSettlementController::class, 'onboarding'])
            ->middleware('throttle:6,1,payout-onboarding')->name('payout-account.onboarding');
        Route::get('settlements', [InstructorSettlementController::class, 'index'])->name('settlements.index');
    });
    Route::get('courses/{course}/orders', [OrderController::class, 'forCourse'])->name('courses.orders.index');
    Route::get('courses/{course}/orders/{order}', [OrderController::class, 'showForCourse'])
        ->scopeBindings()->name('courses.orders.show');
    Route::apiResource('courses.reviews.reports', ReviewReportController::class)->only('store')->scoped();
    Route::apiResource('courses.reviews', ManageReviewController::class)->only('index');
    Route::get('courses/{course}/enrollments/{enrollment}/progress', [LessonProgressController::class, 'index'])
        ->scopeBindings()->name('courses.enrollments.progress.index');
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show'])->scoped();
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::post('courses/{course}/lessons/{lesson}/tasks/generate-quiz', [TaskController::class, 'generate'])
        ->scopeBindings()->middleware('throttle:6,1,learning-ai')->name('courses.lessons.tasks.generate-quiz');
    Route::post('courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission}/suggest-grade', [SubmissionController::class, 'suggestGrade'])
        ->scopeBindings()->middleware('throttle:6,1,learning-ai')->name('courses.lessons.tasks.submissions.suggest-grade');
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
});
