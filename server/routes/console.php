<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Services\Settlement\RunInstructorSettlements;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('settlements:run', function (RunInstructorSettlements $runner): int {
    return $runner->run() ? 0 : 1;
})->purpose('Reconcile and release due instructor earnings');

Schedule::command('settlements:run')->everyFiveMinutes()->withoutOverlapping();
