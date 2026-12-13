# ABC Puzzle

A letter-matching game for toddlers, part of Orbit Games.

## How to play

A grown-up picks 3 to 5 letters and a puzzle size (4, 6 or 9 pieces). The child picks a dino buddy, then taps the letter that matches the one shown and presses **Submit**. Each right answer, the buddy brings a puzzle piece. Find every piece to finish the puzzle.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The four screens (setup, buddy, play, done) and their styles |
| `game.js` | All the game logic. Settings are at the top. |
| `images/` | The six dino pictures (buddies and puzzles) |
| `../shared/orbit.css` | Orbit colours, font, buttons and cards |

## Changing things

- **Letters' words and pictures:** edit `WORDS` near the top of `game.js`.
- **Dino names or pictures:** edit `DINOS` in `game.js`. Pictures should be square, with a see-through background (`.webp` or `.png`).
- **Puzzle sizes:** edit `puzzleSizes` in `SETTINGS`.
- **Version:** change `version` in `SETTINGS` each time you deploy, so you can see the new one is live.

## Notes

- Nothing is sent anywhere. The chosen letters, puzzle size, buddy and the number of finished puzzles are saved on the device (`localStorage`).
- Sound: words are only read aloud after a tap (the speaker button, picking a buddy, or Submit). It uses the phone's built-in voice, so it sounds different on each phone. It stops when the app is hidden.
- There is no timer, so there is no pause button. Leaving mid-game asks first, so a stray tap on Home doesn't end the puzzle.
- The dino pictures are stock clip art licensed for personal use only. Don't reuse them in anything public or commercial.
