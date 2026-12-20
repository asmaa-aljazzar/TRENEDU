# Windows quiz OCR fallback

The local Windows host has Poppler's pdfinfo and pdftoppm and Windows OCR in English and Arabic. It does not have pdftotext or Tesseract on PATH. Laravel now falls back to rendering PDF pages and reading them with Windows OCR. The PowerShell script normalizes paths before opening images through Windows Runtime.

Verified that the Laravel source reader extracts text from a generated PNG using the fallback. The PDF pipeline reached the OCR step before the path normalization fix. A full PDF upload and quiz generation in the browser still need verification.

Retry from Assignments & quizzes by uploading the PDF and generating a quiz preview. The Laravel process needs pdfinfo and pdftoppm on PATH or their absolute paths in `QUIZ_PDFINFO` and `QUIZ_PDFTOPPM`.
