# Lancer

[Play on Render](https://lancer-ten-chess.onrender.com) · Ten files, eight ranks, twenty pieces on each side.

Use **Invite a friend** to copy a private game link. The first other browser to open it plays Black. The game runs without a login. Choose **Play online** to find another waiting player or **Play locally** to share one board. Rematches require both players and swap sides.

## Playing

Each Lancer can jump exactly two squares horizontally or vertically, or step one square diagonally. It captures on landing. Try b1 to b3. Standard chess moves apply to other pieces. Castle by moving the king from f to d or h. Pawns may also promote to a Lancer.

Tap two squares or drag a piece. Use the navigation bar to flip the board, read the rules, or mute the game. The button beside the top player hides the game panel. The default maple and walnut board has classic ivory and charcoal pieces. Piece movement toggles between a 105 ms slide and instant moves. Dragging always drops immediately. Your sound and board color preferences stay in your browser. Audio starts after a user gesture. The game respects reduced motion.

## Running

Use Node.js 20 or later. No install or API keys are required. Run `node server.js`, then open http://localhost:3000 in two independent browser profiles. Open Lancer.html directly for same-device play. To run the integration tests, use `PORT=3210 node server.js` and run `node test.js` in another terminal.

The single-page client embeds the rules from rules.js for offline play. The server validates every online move. Tests check that both copies match and cover two independent clients, turn validation, friend invitations, matchmaking, rejoining, resignation, rematches and special moves.

## Hosting

The existing free Render web service follows the main branch. Use one instance. Rooms are kept in memory and disappear on restart or after two hours without requests. The service may sleep when idle. Browser storage identifies the player, so refresh the same URL in the same profile to resume. Only share unused invite links with the intended opponent.

## Assets

Original vector pieces and landscape. Original wood sound effects generated with Sound, trimmed into four mono samples and mixed with Web Audio. DM Sans is served locally under the SIL Open Font License in assets/OFL.txt.
