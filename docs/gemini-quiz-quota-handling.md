# Gemini quiz quota handling

The Learning AI service now distinguishes zero quota, daily quota, and temporary limits when Gemini returns quota details. For temporary limits it forwards the provider's retry interval when available. The browser uses the existing API error display.

A live diagnostic request timed out, so the project's current quota category could not be confirmed. To verify, retry a quiz request and compare the displayed quota message with the project limits shown in Google AI Studio.
