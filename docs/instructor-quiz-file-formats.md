# Quiz source file formats

The instructor quiz generator accepts PDFs, including scans, PPTX, DOCX, PNG, JPEG, WebP, GIF, and UTF-8 TXT, Markdown, and CSV files up to 5 MB. PDFs use OpenRouter OCR and no longer depend on local Poppler. Images require a vision-capable configured model. Office files use PHP ZIP and XML support to extract text. Export image-only Office slides as PDF for OCR. The 12,000-character limit still applies to text extracted locally.

To verify, generate a quiz preview from a scanned PDF, an image, and a text-based PowerPoint in `/instructor/quizzes`. Check that the questions refer to each file before saving. Live OCR and model responses were not verified.
