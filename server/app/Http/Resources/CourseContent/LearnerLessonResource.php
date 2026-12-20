<?php

namespace App\Http\Resources\CourseContent;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LearnerLessonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('student.courses.lessons.show');

        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'title' => $this->title,
            'position' => $this->position,
            'study_minutes' => $this->studyMinutes(),
            'has_video' => $this->youtube_id !== null && $this->youtube_id !== '',
            'resources_count' => $this->whenCounted('resources'),
            'is_completed' => $this->whenHas('is_completed'),
            'is_last_viewed' => $this->whenHas('is_last_viewed', fn () => (bool) $this->is_last_viewed),
            'youtube_id' => $this->when($detail, $this->youtube_id),
            'content' => $this->when($detail, $this->content),
        ];
    }
}
