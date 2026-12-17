<?php

namespace App\Http\Resources\Submission;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'task_id' => $this->task_id,
            'student_id' => $this->student_id,
            'attempt_number' => $this->attempt_number,
            'answers' => $this->answers,
            'file_url' => $this->file_url,
            'grade' => $this->grade,
            'ai_suggested_grade' => $this->when(! $request->routeIs('student.*'), $this->ai_suggested_grade),
            'ai_feedback' => $this->when(! $request->routeIs('student.*'), $this->ai_feedback),
            'status' => $this->status,
            'passed' => $this->grade === null ? null : $this->grade >= $this->task->pass_score,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'graded_at' => $this->graded_at?->toISOString(),
        ];
    }
}
