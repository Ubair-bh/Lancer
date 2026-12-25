# Lancer
Open Lancer.html directly for offline play. For multiplayer, use Node 20 or newer and run `node server.js`. Open http://localhost:3000 in two separate browser profiles. Choose Play online in both or share an invite with a second player. For a LAN game open the host's LAN address on both devices.

## Deployment
Push the extracted files to a new GitHub repository at its root and connect it to Render as a Blueprint using render.yaml. Use one instance. Games are in memory and disappear on restart or after two hours without requests. The free service may sleep. Anyone with an unused invite link can take the second seat. Player identity uses browser storage. Games are untimed.

## Tests
Run `PORT=3210 node server.js` and in a second terminal run `node test.js`. The Node tests simulate two independent clients with DOM stubs. Keep the rules.js copy at the start of the HTML script in sync when editing.
