# Royal Ludo (Stages 1 to 3)

## Run (Node.js 20+)
    npm install      # once, needs internet
    npm test         # rule tests
    npm run dev      # open the printed local URL
    npm run build    # offline-ready files in dist/

## Rules chosen
- A 6 is needed to leave the base. A 6 or a capture gives one extra roll (they do not stack).
- Third consecutive 6: that roll is not played and the turn ends; earlier moves stay.
- A 6 with no legal move still allows another roll.
- Safe squares: the 4 start squares and 4 stars.
- No blocks: tokens may pass or share squares. Landing on a non-safe square captures every opponent token there.
- Exact number needed to finish. Reaching home gives no extra turn.
- The match ends at the first winner.
- Against the computer you play Red. Levels: Easy (random), Medium (greedy), Hard (also weighs danger).
- 2 players use Red and Yellow; 3 use Red, Green, Yellow.

## Manual test checklist
- [ ] 2, 3 and 4 player games start with the right colours
- [ ] Only glowing tokens move; no-move turns pass automatically
- [ ] Captured token returns to base; safe squares protect
- [ ] Tokens turn into their own home column
- [ ] Winner animation, statistics, Play again, Home
- [ ] Pause, Exit confirmation, sound setting survives reload
- [ ] Fits a small portrait phone screen
