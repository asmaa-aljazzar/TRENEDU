# Quiz file provider credit

The configured OpenRouter account generated a question from a synthetic quiz title. A PDF request using a public sample returned HTTP 402 because the account had less than the USD 0.50 minimum balance required for file requests. No private file was sent during diagnosis.

Laravel now returns a safe credit message for provider HTTP 402 responses. The existing client error handler displays that message in the quiz form. Retry with a PDF after the provider balance is sufficient. Successful PDF processing is still unverified.
