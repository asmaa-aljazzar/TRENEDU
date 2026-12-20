# Gemini request timeout on Windows

Laravel answered the health and database-backed catalog requests. The quiz endpoint also answered the browser preflight. Laravel logs showed PHP terminating instructor quiz requests at 30 seconds in Guzzle while waiting for Gemini.

The Learning AI service now allows enough PHP execution time for its 50-second HTTP deadline to expire normally. Laravel returns HTTP 504 for upstream connection timeouts, and the client displays a timeout message.

Browser checks used an instructor account, Laravel API Foundations, and five questions about Laravel seeds and controllers. One request exceeded the upstream deadline and correctly displayed the timeout message. A subsequent request returned Gemini HTTP 503 with provider status `UNAVAILABLE`, confirmed in Laravel's safe status log. No generated questions appeared and no quiz was saved. Quiz generation on Gemini 3 now requests low thinking to reduce processing latency. A successful browser run is still pending.
