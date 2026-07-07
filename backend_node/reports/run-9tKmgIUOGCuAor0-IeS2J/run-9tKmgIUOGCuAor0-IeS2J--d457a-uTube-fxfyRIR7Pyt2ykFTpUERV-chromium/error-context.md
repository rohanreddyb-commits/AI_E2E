# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-9tKmgIUOGCuAor0-IeS2J\fxfyRIR7Pyt2ykFTpUERV.spec.ts >> Search for MrBeast on YouTube >> fxfyRIR7Pyt2ykFTpUERV
- Location: generated-tests\run-9tKmgIUOGCuAor0-IeS2J\fxfyRIR7Pyt2ykFTpUERV.spec.ts:73:7

# Error details

```
Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - banner [ref=e4]:
    - generic [ref=e6]:
      - generic [ref=e7]:
        - button "Guide" [ref=e9] [cursor=pointer]:
          - generic [ref=e12]:
            - img
        - generic [ref=e13]:
          - link "YouTube Home" [ref=e14] [cursor=pointer]:
            - /url: /
            - generic [ref=e19]:
              - img
          - generic [ref=e20]: IN
        - button "Skip navigation" [ref=e24] [cursor=pointer]:
          - generic [ref=e25]: Skip navigation
      - generic [ref=e29]:
        - search [ref=e30]:
          - generic [ref=e32]:
            - generic [ref=e34]:
              - generic [ref=e38]:
                - img
              - combobox "Search" [expanded] [active] [ref=e39]
            - button "Search" [ref=e40] [cursor=pointer]:
              - generic [ref=e43]:
                - img
        - generic [ref=e45]:
          - button "Search with your voice" [ref=e47] [cursor=pointer]:
            - generic [ref=e51]:
              - img
          - tooltip "tooltip"
      - generic [ref=e56]:
        - button "Settings" [ref=e61] [cursor=pointer]:
          - generic [ref=e64]:
            - img
        - link "Sign in" [ref=e67] [cursor=pointer]:
          - /url: https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=https%3A%2F%2Fwww.youtube.com%2Fsignin%3Faction_handle_signin%3Dtrue%26app%3Ddesktop%26hl%3Den%26next%3Dhttps%253A%252F%252Fwww.youtube.com%252F&hl=en&ec=65620
          - generic [ref=e71]:
            - img
          - generic [ref=e72]: Sign in
  - navigation [ref=e76]:
    - generic [ref=e77]:
      - link "Home" [ref=e79] [cursor=pointer]:
        - /url: /
        - generic [ref=e82]:
          - img
        - generic [ref=e83]: Home
      - link "Shorts" [ref=e85] [cursor=pointer]:
        - /url: /shorts/
        - generic [ref=e88]:
          - img
        - generic [ref=e89]: Shorts
      - link "Subscriptions" [ref=e91] [cursor=pointer]:
        - /url: /feed/subscriptions
        - generic [ref=e94]:
          - img
        - generic [ref=e95]: Subscriptions
      - link "You" [ref=e97] [cursor=pointer]:
        - /url: /feed/you
        - generic [ref=e100]:
          - img
        - generic [ref=e101]: You
  - generic [ref=e102]:
    - main [ref=e103]:
      - generic [ref=e113]:
        - heading "Try searching to get started" [level=2] [ref=e114]
        - generic [ref=e115]: Start watching videos to help us build a feed of videos you'll love.
    - text: •
```