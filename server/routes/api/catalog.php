<?php

use App\Http\Controllers\Catalog\CatalogCourseController;
use Illuminate\Support\Facades\Route;

Route::name('catalog.')->group(function () {
    Route::get('courses', [CatalogCourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{slug}', [CatalogCourseController::class, 'show'])
        ->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*')->name('courses.show');
});
