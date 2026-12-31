# The room, the shelf, the board and the counter

`room.js` is the hostel room on the home page, with one broken thing for each trade. `shelf.js` is the repair shop shelf behind sign in and sign up. `board.js` is the noticeboard on Post a job. Everything in them is modelled in code; `counter.js` is the dashboard's counter (`counter` for repairers, with tools on the wall; `home` for customers, with none), and the ten things that stand on it (`things`). `kit.js` holds what they share.

```bash
npm i --prefix /tmp/shot puppeteer-core
mkdir /tmp/room
node scripts/room/render.mjs /tmp/shot/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js /usr/bin/chromium /tmp/room
python3 scripts/room/encode.py /tmp/room public        # needs Pillow 11.3 or newer
```

Add a name to render one picture (`shelf`), and a number after it for fewer passes (`shelf 30`). Rendering also writes `src/components/home/room.json`, which says where each close-up and pin sits.

`loops` renders everything that moves: eight parts of the room and eight on the shelf. Each room loop is saved twice, `live-*` for the whole room and `near-*` for close up. `TASTE=1` renders four frames of each, to look at before the full run.
