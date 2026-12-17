<?php

namespace App\Services\LearningAi;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class StructuredResponse
{
    public function generate(string $name, string $instructions, array $input, array $schema): array
    {
        $key = config('services.openrouter.key');
        abort_unless(is_string($key) && trim($key) !== '', 503, 'Learning AI is not configured.');

        try {
            $response = Http::withToken($key)->acceptJson()->connectTimeout(5)->timeout(45)
                ->post('https://openrouter.ai/api/v1/responses', [
                    'model' => config('services.openrouter.model'),
                    'store' => false,
                    'provider' => ['require_parameters' => true, 'data_collection' => 'deny'],
                    'instructions' => $instructions,
                    'input' => json_encode($input, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                    'max_output_tokens' => 6000,
                    'text' => ['format' => [
                        'type' => 'json_schema', 'name' => $name, 'strict' => true, 'schema' => $schema,
                    ]],
                ]);
        } catch (ConnectionException) {
            abort(503, 'Learning AI is temporarily unavailable.');
        }

        abort_unless($response->successful(), 503, 'Learning AI is temporarily unavailable.');
        abort_unless($response->json('status') === 'completed', 502, 'Learning AI did not complete the request.');

        $output = collect($response->json('output', []))->where('type', 'message')
            ->pluck('content')->collapse();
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
