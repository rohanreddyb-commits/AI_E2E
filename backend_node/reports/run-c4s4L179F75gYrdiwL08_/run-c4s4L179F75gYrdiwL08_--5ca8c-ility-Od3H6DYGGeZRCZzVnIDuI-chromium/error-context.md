# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-c4s4L179F75gYrdiwL08_\Od3H6DYGGeZRCZzVnIDuI.spec.ts >> Test search suggestions availability >> Od3H6DYGGeZRCZzVnIDuI
- Location: generated-tests\run-c4s4L179F75gYrdiwL08_\Od3H6DYGGeZRCZzVnIDuI.spec.ts:73:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.yt-ui-ellipsis yt-formatted-string style-scope ytd-suggestion-renderer')
Expected: "empty"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.yt-ui-ellipsis yt-formatted-string style-scope ytd-suggestion-renderer')

```

```yaml
- banner:
  - button "Guide"
  - link "YouTube Home":
    - /url: /
  - text: IN
  - button "Skip navigation"
  - search:
    - combobox "Search" [expanded]: test
    - button "Clear search query"
    - button "Search"
    - listbox:
      - option "test match highlights today":
        - button "test match highlights today"
      - option "testbook":
        - button "testbook"
      - option "testosterone booster foods":
        - button "testosterone booster foods"
      - option "testbook pass pro coupon code":
        - button "testbook pass pro coupon code"
      - option "test match":
        - button "test match"
      - option "testosterone kaise badhaye":
        - button "testosterone kaise badhaye"
      - option "test match live":
        - button "test match live"
      - option "test and measurement in physical education class 12":
        - button "test and measurement in physical education class 12"
      - option "testbook punjab":
        - button "testbook punjab"
      - option "test movie trailer":
        - button "test movie trailer"
      - option "testy nasta recipe":
        - button "testy nasta recipe"
      - option "test":
        - button "test"
      - option "testing":
        - button "testing"
      - option "test tube baby process animation":
        - button "test tube baby process animation"
      - button "Report search predictions"
  - button "Search with your voice"
  - tooltip "tooltip"
  - button "Settings"
  - link "Sign in":
    - /url: https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=https%3A%2F%2Fwww.youtube.com%2Fsignin%3Faction_handle_signin%3Dtrue%26app%3Ddesktop%26hl%3Den%26next%3Dhttps%253A%252F%252Fwww.youtube.com%252F&hl=en&ec=65620
- navigation:
  - link "Home":
    - /url: /
  - link "Shorts":
    - /url: /shorts/
  - link "Subscriptions":
    - /url: /feed/subscriptions
  - link "You":
    - /url: /feed/you
- main:
  - heading "Try searching to get started" [level=2]
  - text: Start watching videos to help us build a feed of videos you'll love.
```

# Test source

```ts
  17  |   const getLocator = (sel: string) => {
  18  |     if (sel.startsWith('button') || sel.startsWith('input') || sel.startsWith('a[') || sel.startsWith('.') || sel.startsWith('#')) {
  19  |       return page.locator(sel);
  20  |     }
  21  |     return page.getByText(sel.replace(/['"]/g, ''));
  22  |   };
  23  | 
  24  |   try {
  25  |     const locator = getLocator(originalSelector);
  26  |     await locator.waitFor({ state: 'visible', timeout: 5000 });
  27  |     if (actionType === 'click') {
  28  |       await locator.click();
  29  |     } else if (actionType === 'type') {
  30  |       await locator.fill(value);
  31  |     }
  32  |   } catch (err) {
  33  |     console.log('[Self-Healing] Selector ' + originalSelector + ' failed. Scrape elements & attempt recovery...');
  34  |     
  35  |     let elements = [];
  36  |     try {
  37  |       elements = await page.evaluate(() => {
  38  |         return Array.from(document.querySelectorAll('button, input, a, [role="button"], select')).map(el => ({
  39  |           tagName: el.tagName.toLowerCase(),
  40  |           id: el.id || '',
  41  |           className: el.className || '',
  42  |           text: el.textContent?.trim().slice(0, 50) || '',
  43  |           placeholder: (el as HTMLInputElement).placeholder || '',
  44  |           role: el.getAttribute('role') || ''
  45  |         }));
  46  |       });
  47  |     } catch (_) {}
  48  | 
  49  |     try {
  50  |       const response = await page.request.post('http://localhost:8000/api/run/' + runId + '/heal', {
  51  |         data: { stepId, failedSelector: originalSelector, elements }
  52  |       });
  53  |       const result = await response.json();
  54  | 
  55  |       if (result && result.healedSelector) {
  56  |         console.log('[Self-Healing] Successfully healed selector to: ' + result.healedSelector);
  57  |         const healedLocator = getLocator(result.healedSelector);
  58  |         if (actionType === 'click') {
  59  |           await healedLocator.click();
  60  |         } else if (actionType === 'type') {
  61  |           await healedLocator.fill(value);
  62  |         }
  63  |       } else {
  64  |         throw err;
  65  |       }
  66  |     } catch (healErr) {
  67  |       throw err;
  68  |     }
  69  |   }
  70  | }
  71  | 
  72  | test.describe('Test search suggestions availability', () => {
  73  |   test('Od3H6DYGGeZRCZzVnIDuI', async ({ page }) => {
  74  |     const runId = process.env.PW_RUN_ID || 'local';
  75  |     console.log('Starting test execution flow_Od3H6DYGGeZRCZzVnIDuI');
  76  |     
  77  |     // Attach CDP screencast stream
  78  |     try {
  79  |       const client = await page.context().newCDPSession(page);
  80  |       await client.send('Page.startScreencast', { format: 'jpeg', quality: 40 });
  81  |       client.on('Page.screencastFrame', ({ data, sessionId }) => {
  82  |         console.log('SCREENCAST_FRAME:' + data);
  83  |         client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  84  |       });
  85  |     } catch (cdpErr) {
  86  |       console.error('Failed to start CDP screencast:', cdpErr);
  87  |     }
  88  | 
  89  |     try {
  90  |       // Step 0: Navigate to YouTube home page
  91  |       await checkPause(runId);
  92  |       console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_83tZq9p9j2yrV9YT3HPwc');
  93  |       await page.goto('https://youtube.com');
  94  |       console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_83tZq9p9j2yrV9YT3HPwc');
  95  |       
  96  |       // Step 1: Wait for the page to load completely
  97  |       await checkPause(runId);
  98  |       console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_vipen1mnA2ixa7fJRc1Ho');
  99  |       await page.waitForTimeout(5000);
  100 |       console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_vipen1mnA2ixa7fJRc1Ho');
  101 |       
  102 |       // Step 2: Type a search query in the search bar
  103 |       await checkPause(runId);
  104 |       console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_VFQF_F4xVTZgFQn0XErH9');
  105 |       await executeActionWithHealing(page, 'VFQF_F4xVTZgFQn0XErH9', 'type', 'input[placeholder=\'Search\']', 'test', runId);
  106 |       console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_VFQF_F4xVTZgFQn0XErH9');
  107 |       
  108 |       // Step 3: Wait for any suggestions to appear or disappear
  109 |       await checkPause(runId);
  110 |       console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_KBxLdusE8YSFpoRmRuZCD');
  111 |       await page.waitForTimeout(2000);
  112 |       console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_KBxLdusE8YSFpoRmRuZCD');
  113 |       
  114 |       // Step 4: Verify that no search suggestions are displayed
  115 |       await checkPause(runId);
  116 |       console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_bc1TdRRuC5Sr6CDcL_gk_');
> 117 |       await expect(page.locator('.yt-ui-ellipsis yt-formatted-string style-scope ytd-suggestion-renderer')).toHaveText('empty');
      |                                                                                                             ^ Error: expect(locator).toHaveText(expected) failed
  118 |       console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_bc1TdRRuC5Sr6CDcL_gk_');
  119 |       
  120 |     } catch (err: any) {
  121 |       console.error('failed step flow_Od3H6DYGGeZRCZzVnIDuI');
  122 |       throw err;
  123 |     }
  124 |   });
  125 | });
  126 | 
```