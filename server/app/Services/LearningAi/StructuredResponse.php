<?php

namespace App\Services\LearningAi;

use GuzzleHttp\Exception\ConnectException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class StructuredResponse
{
    private const REQUEST_TIMEOUT = 90;

    public function generate(string $name, string $instructions, array $input, array $schema,
        bool $search = false, ?array $attachment = null): array
    {
        $key = config('services.openrouter.key');
        abort_unless(is_string($key) && trim($key) !== '', 409, 'Configure OPENROUTER_API_KEY on the server.');

        $isQuiz = $name === 'lesson_quiz';
        $isFeedback = $name === 'quiz_feedback';
        $text = json_encode($input, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        $media = $attachment === null ? null : 'data:'.$attachment['mimeType'].';base64,'.$attachment['data'];
        $isPdf = ($attachment['mimeType'] ?? null) === 'application/pdf';
        $requestInput = $media === null ? $text : [[
            'role' => 'user',
            'content' => [
                ['type' => 'input_text', 'text' => $text],
                $isPdf ? ['type' => 'input_file', 'filename' => 'slides.pdf', 'file_data' => $media]
                    : ['type' => 'input_image', 'image_url' => $media],
            ],
        ]];

        // Give the HTTP client time to report a timeout before PHP terminates the request on Windows.
        $executionLimit = (int) ini_get('max_execution_time');
        if ($executionLimit > 0 && $executionLimit < self::REQUEST_TIMEOUT + 10) {
            set_time_limit(self::REQUEST_TIMEOUT + 10);
        }

        try {
            $response = Http::withToken($key)->acceptJson()->connectTimeout(8)->timeout(self::REQUEST_TIMEOUT)
                ->post('https://openrouter.ai/api/v1/responses', [
                    'model' => config('services.openrouter.model'),
                    'store' => false,
                    'provider' => [
                        'require_parameters' => true,
                        'data_collection' => 'deny',
                        ...($isQuiz || $isFeedback ? ['sort' => 'latency'] : []),
                    ],
                    'instructions' => $instructions,
                    'input' => $requestInput,
                    'max_output_tokens' => $isFeedback ? 1800 : ($isQuiz ? 4096 : 6000),
                    ...($isQuiz || $isFeedback ? ['reasoning' => ['effort' => 'low']] : []),
                    ...($search ? ['tools' => [['type' => 'openrouter:web_search']]] : []),
                    ...($isPdf ? ['plugins' => [['id' => 'file-parser', 'pdf' => ['engine' => 'mistral-ocr']]]] : []),
                    'text' => ['format' => [
                        'type' => 'json_schema', 'name' => $name, 'strict' => true, 'schema' => $schema,
                    ]],
                ]);
        } catch (ConnectionException $error) {
            if ($error->getPrevious() instanceof ConnectException
                && ($error->getPrevious()->getHandlerContext()['errno'] ?? null) === 28) {
                abort(504, 'OpenRouter did not respond in time.');
            }
            abort(503, 'Learning AI is temporarily unavailable.');
        }

        abort_if($response->status() === 402, 402, 'The OpenRouter account has insufficient credit for this request.');
        abort_if($response->status() === 429, 429, 'OpenRouter reached its usage limit. Try again later.');
        abort_if(in_array($response->status(), [401, 403], true), 409, 'Check the OpenRouter API key and permissions.');
        abort_if($response->status() === 404, 409, 'The configured OpenRouter model is unavailable.');
        if (! $response->successful() || $response->json('status') !== 'completed') {
            Log::warning('OpenRouter generation did not complete.', [
                'http_status' => $response->status(),
                'response_status' => $response->json('status'),
            ]);
        }
        abort_unless($response->successful(), 503, 'Learning AI is temporarily unavailable.');
        abort_unless($response->json('status') === 'completed', 502, 'Learning AI did not complete the request.');

        $output = collect($response->json('output', []))->where('type', 'message')->pluck('content')->collapse();
        $text = $output->firstWhere('type', 'output_text')['text'] ?? null;
        $result = is_string($text) ? json_decode($text, true) : null;
        abort_if($output->contains('type', 'refusal') || ! is_array($result), 502, 'Learning AI returned no usable result.');

        return $result;
    }

    public static function objectSchema(array $properties): array
    {
        return ['type' => 'object', 'properties' => $properties, 'required' => array_keys($properties),
            'additionalProperties' => false];
    }
}
