# Games: notes for Claude

Two games on GitHub Pages. `index.html` is the front page with two picture cards: `word-village/` and `story-time/`. Player: age 5, learning to read and speak English.

## Rules from the owner
- Simple English only, on screen and in the voice. No Hindi or Hinglish.
- No child or school name in the game. The child's part must not look like a lesson.
- No lives lost, no timers. A letter that does not fit hops back; after two misses the box opens as a clue.
- When he changes a sentence, show only the words that can replace the chosen yellow word.

## Speaking step
Minty says it, he taps the mic and says it, the game plays his own voice back, Minty says it again, then he taps Again or Next. Keep this order. His recording lives in memory only: never store or upload it. On phones only the recorder uses the microphone (speech recognition would fight for it); on desktop Chrome both run.

## Files
- `word-village/index.html`: the built game (word list, drawings, dictionary and sound cue table are inside).
- `word-village/audio/<voice>-<place>.mp3`: one sound file per place. `amy` (ElevenLabs, "Amy - Natural and Sweet") is the main voice; `bf_emma` and `af_heart` are free spares. `amy-more.mp3` holds 107 more notebook words.
- `src/`: the parts it was built from. `build.py` needs the separate sound clips, which are not stored here, so for small fixes edit the built `index.html` and the matching file in `src/` together.
- Progress is kept in the browser on each device.

## Story time
Six short stories with moving pictures. One self-contained file, `story-time/index.html`, sound included (Amy). Lines on the left and picture on the right; on a phone the picture is on top. He can tap any line to go back to it, record a line and hear it. Parts are in `src/story-time/`. It shares the recorder code with Word Village: fix both.

## The old games
All earlier games and the story reader are on the branch `all-games-archive`, unchanged. To bring one back:
`git checkout all-games-archive -- <file or folder>`, then link it from a menu.
