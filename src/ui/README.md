# ui: what you see

- `screens/`: one file per screen (start screen, character, GM board, …).
- `blocks/`: reusable building blocks (checkbox, track, move card, finder, …). A new screen combines existing blocks; blocks are reused, never copied (rule G6).

Screens get their texts from `../texts/` and their look from `../theme/`.
