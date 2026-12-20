# Local quiz document reading

Laravel now extracts quiz source text locally and sends only text to OpenRouter. PDFs use Poppler to extract selectable text and render pages without text. Tesseract reads those rendered pages and uploaded images. PPTX and DOCX use their embedded text. Image-only Office documents can be exported to PDF. Temporary rendered pages are deleted after processing.

Install Poppler and Tesseract with English and Arabic language data on the Laravel host. Keep their commands on PATH or configure `QUIZ_PDFTOTEXT`, `QUIZ_PDFTOPPM`, `QUIZ_TESSERACT`, and `QUIZ_OCR_LANGUAGES` in `server/.env`. Restart Laravel after configuration. The default OCR languages are `eng+ara`. Upload limits are 5 MB, 20 PDF pages, and 12,000 extracted characters. OpenRouter still must accept requests for the configured text model.

To verify, generate a quiz from both a text PDF and a scanned PDF, then compare the preview against the source. The local PATH did not resolve Tesseract or pdftotext during implementation. End-to-end OCR verification is pending.
