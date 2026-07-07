# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-T8R6gaJJib8V4QgtX5rW8\T8R6gaJJib8V4QgtX5rW8_scenario_03.spec.ts >> Check for Typos and Grammar in Video Descriptions >> T8R6gaJJib8V4QgtX5rW8_scenario_03
- Location: generated-tests\run-T8R6gaJJib8V4QgtX5rW8\T8R6gaJJib8V4QgtX5rW8_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[aria-label or video description]')
Expected: "Text should be free of spelling and grammatical errors"
Error: SyntaxError: Failed to execute 'querySelectorAll' on 'Document': '[aria-label or video description]' is not a valid selector.
    at query (<anonymous>:5448:41)
    at <anonymous>:5458:7
    at SelectorEvaluatorImpl._cached (<anonymous>:5235:20)
    at SelectorEvaluatorImpl._queryCSS (<anonymous>:5445:17)
    at SelectorEvaluatorImpl._querySimple (<anonymous>:5325:19)
    at <anonymous>:5273:29
    at SelectorEvaluatorImpl._cached (<anonymous>:5235:20)
    at SelectorEvaluatorImpl.query (<anonymous>:5266:19)
    at Object.query (<anonymous>:5480:44)
    at <anonymous>:5438:21

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[aria-label or video description]')

```