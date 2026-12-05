# texts: interface texts

- `en.json`, `de.json`: every button, heading and message, by key. Both files have the same keys.
- `texts.ts`: `t('key')` returns the text in the current language.

To add a text: add the key to both JSON files, then use `t('the.key')` in a screen.
