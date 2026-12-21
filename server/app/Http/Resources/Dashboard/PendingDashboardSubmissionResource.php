<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PendingDashboardSubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lesson = $this->task->lesson;

        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'student_name' => $this->whenLoaded('student', fn () => $this->student?->name),
            'attempt_number' => $this->attempt_number,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'course_id' => $lesson->course_id,
            'course_title' => $lesson->course->title,
            'lesson_id' => $lesson->id,
            'lesson_title' => $lesson->title,
            'task_id' => $this->task_id,
            'task_title' => $this->task->title,
            'task_type' => $this->task->type,
        ];
    }
}
