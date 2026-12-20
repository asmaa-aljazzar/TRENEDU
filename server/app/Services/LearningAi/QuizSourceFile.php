<?php

namespace App\Services\LearningAi;

use DOMDocument;
use DOMXPath;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use ZipArchive;

class QuizSourceFile
{
    public function read(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        if (in_array($extension, ['pptx', 'docx'], true)) {
            return [$this->officeText($file, $extension), null];
        }

        $bytes = $file->get();
        $mime = $file->getMimeType();
        if (in_array($extension, ['txt', 'md', 'csv'], true) && mb_check_encoding($bytes, 'UTF-8')) {
            $text = trim($bytes);
            if ($text !== '') {
                return [$text, null];
            }
        }

        if (in_array($mime, ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'], true)) {
            return ['', ['mimeType' => $mime, 'data' => base64_encode($bytes)]];
        }

        $this->unreadable();
    }

    private function officeText(UploadedFile $file, string $extension): string
    {
        abort_unless(class_exists(ZipArchive::class), 503, 'Office file reading is unavailable.');
        $zip = new ZipArchive;
        if ($zip->open($file->getPathname(), ZipArchive::RDONLY) !== true) {
            $this->unreadable();
        }
        try {
            $entries = [];
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $name = $zip->getNameIndex($i);
                if ($extension === 'docx' ? $name === 'word/document.xml' : preg_match('~^ppt/slides/slide[0-9]+\.xml$~', $name)) {
                    $entries[] = $name;
                }
            }
            natsort($entries);
            $parts = [];
            $size = 0;
            foreach ($entries as $name) {
                $size += $zip->statName($name)['size'];
                if ($size > 5 * 1024 * 1024) {
                    $this->unreadable();
                }
                $xml = new DOMDocument;
                if (! $xml->loadXML($zip->getFromName($name), LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING)
                    || $xml->doctype !== null) {
                    $this->unreadable();
                }
                foreach ((new DOMXPath($xml))->query('//*[local-name()="t"]') as $node) {
                    $parts[] = $node->textContent;
                }
            }
            $text = trim(implode("\n", $parts));
            if ($text === '') {
                $this->unreadable();
            }

            return $text;
        } finally {
            $zip->close();
        }
    }

    private function unreadable(): never
    {
        throw ValidationException::withMessages(['slides' => 'This file could not be read. Try a PDF, image, PPTX, DOCX, or UTF-8 text file.']);
    }
}
