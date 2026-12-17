<?php

namespace App\Http\Resources\Review;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'review_id' => $this->review_id,
            'reason' => $this->reason,
            'status' => $this->status,
            'created_at' => $this->created_at?->toISOString(),
            $this->mergeWhen($request->routeIs('admin.*'), fn () => [
                'reporter_id' => $this->reporter_id,
                'resolved_by' => $this->resolved_by,
                'resolved_at' => $this->resolved_at?->toISOString(),
                'review' => $this->whenLoaded('review', fn () => [
                    'course_id' => $this->review->course_id,
                    'rating' => $this->review->rating,
                    'comment' => $this->review->comment,
                    'is_hidden' => $this->review->is_hidden,
                ]),
            ]),
        ];
    }
}
