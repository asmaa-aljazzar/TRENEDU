<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\DecideReviewReportRequest;
use App\Http\Requests\Review\IndexReviewReportRequest;
use App\Http\Resources\Review\ReviewReportResource;
use App\Models\ReviewReport;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ManageReviewReportController extends Controller
{
    public function index(IndexReviewReportRequest $request): AnonymousResourceCollection
    {
        $status = $request->validated('status', 'pending');
        $reports = ReviewReport::query()->with('review')->orderBy('id');

        if ($status !== 'all') {
            $reports->where('status', $status);
        }

        return ReviewReportResource::collection(
            $reports->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(ReviewReport $reviewReport): ReviewReportResource
    {
        Gate::authorize('moderate', ReviewReport::class);

        return new ReviewReportResource($reviewReport->load('review'));
    }

    public function update(DecideReviewReportRequest $request, ReviewReport $reviewReport): ReviewReportResource
    {
        $report = DB::transaction(function () use ($request, $reviewReport): ReviewReport {
            $report = ReviewReport::query()->lockForUpdate()->findOrFail($reviewReport->id);
            $status = $request->validated('status');

            if ($report->status !== 'pending') {
                abort_if($report->status !== $status, 409, 'This report already has a final decision.');

                return $report->load('review');
            }

            $report->update([
                'status' => $status,
                'resolved_by' => $request->user()->id,
                'resolved_at' => now(),
            ]);

            return $report->load('review');
        });

        return new ReviewReportResource($report);
    }
}
