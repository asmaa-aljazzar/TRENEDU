<?php

use App\Http\Controllers\Catalog\CatalogCourseController;
use App\Http\Controllers\Catalog\CatalogInstructorController;
use Illuminate\Support\Facades\Route;

Route::name('catalog.')->group(function () {
    Route::get('categories', [CatalogCourseController::class, 'categories'])->name('categories.index');
    Route::get('instructors', [CatalogInstructorController::class, 'index'])->name('instructors.index');
    Route::get('instructors/{instructor}', [CatalogInstructorController::class, 'show'])
        ->whereNumber('instructor')->name('instructors.show');
    Route::get('courses', [CatalogCourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{slug}', [CatalogCourseController::class, 'show'])
        ->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*')->name('courses.show');
});
