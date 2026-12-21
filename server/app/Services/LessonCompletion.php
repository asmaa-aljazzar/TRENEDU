<?php

namespace App\Services;

use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use Illuminate\Validation\ValidationException;

class LessonCompletion
{
    // Call inside the course and enrollment write transaction.
    public function sync(Enrollment $enrollment, Lesson $lesson, array $event = []): LessonProgress
    {
        $progress = $enrollment->lessonProgress()->where('lesson_id', $lesson->id)->lockForUpdate()->first()
            ?? new LessonProgress(['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id]);
        if ($progress->completed_at) {
            return $progress;
        }

        $playback = $progress->playback ?? [];
        if (($playback['video'] ?? null) !== $lesson->youtube_id) {
            $playback = [];
        }
        if (isset($event['event']) && $event['event'] !== 'open') {
            $playback = $this->record($lesson, $playback, $event);
        }
        $progress->playback = $playback;
        $pending = $lesson->tasks()->whereDoesntHave('submissions', function ($query) use ($enrollment) {
            $query->where('student_id', $enrollment->student_id)
                ->where(fn ($result) => $result->where('tasks.type', 'assignment')
                    ->orWhere(fn ($quiz) => $quiz->where('status', 'graded')->whereColumn('grade', '>=', 'tasks.pass_score')));
        })->get(['id', 'type']);
        $videoReady = ! $lesson->youtube_id || ($playback['percent'] ?? 0) >= 90;
        if ($videoReady && $pending->isEmpty()) {
            $progress->completed_at = now();
        }
        $progress->save();
        $progress->pending_tasks = $pending->pluck('type')->countBy()->all();

        return $progress;
    }

    private function record(Lesson $lesson, array $state, array $event): array
    {
        $duration = (float) $event['duration'];
        $position = (float) $event['position'];
        if ($lesson->youtube_id !== $event['video_id'] || $position > $duration + 1
            || abs(($state['duration'] ?? $duration) - $duration) > 1) {
            throw ValidationException::withMessages(['position' => 'Invalid playback sample.']);
        }
        $duration = $state['duration'] ?? $duration;
        $position = min($position, $duration);
        $time = now()->getTimestampMs();
        $ranges = $state['ranges'] ?? [];
        $elapsed = ($time - ($state['time'] ?? $time)) / 1000;
        $start = $state['position'] ?? $position;
        // A seek or a long gap starts a new interval. Replays only count once.
        if ($event['event'] === 'sample' && $elapsed > 0 && $elapsed <= 15
            && $position > $start && $position - $start <= 2 * $elapsed + 0.5) {
            $ranges[] = [$start, $position];
            sort($ranges);
        }
        $merged = [];
        foreach ($ranges as [$from, $to]) {
            $last = array_key_last($merged);
            if ($last === null || $from > $merged[$last][1]) {
                $merged[] = [$from, $to];
            } else {
                $merged[$last][1] = max($merged[$last][1], $to);
            }
        }
        $watched = array_sum(array_column($merged, 1)) - array_sum(array_column($merged, 0));

        return ['video' => $lesson->youtube_id, 'duration' => $duration, 'position' => $position,
            'time' => $time, 'ranges' => $merged, 'percent' => (int) floor(100 * $watched / $duration)];
    }
}
