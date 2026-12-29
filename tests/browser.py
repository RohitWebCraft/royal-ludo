# Plays real matches on a phone-sized screen by tapping the board. Needs: npm run build, Python Playwright.
import functools, http.server, threading, time
from playwright.sync_api import sync_playwright
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory='dist')
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
server = http.server.ThreadingHTTPServer(('127.0.0.1', 4599), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    page = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']).new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.goto('http://127.0.0.1:4599')
    page.screenshot(path='/tmp/home.png', full_page=True)
    for button in ['[data-players="2"]', '[data-players="4"]', '[data-players="3"]', '[data-bots="3"]']:
        page.click(button)
        page.wait_for_function('window.ludo.scene.tokens')
        page.evaluate('() => { const s = window.ludo.scene; s.time.timeScale = 40; s.tweens.timeScale = 40; for (const q of window.ludo.state.players) q.tokens = [-1, 46, 52, 55]; s.layout(); }')
        if 'bots' not in button and '4' in button: page.screenshot(path='/tmp/board.png')
        start, taps = time.time(), 0
        while time.time() - start < 80:
            action = page.evaluate('''() => {
              const { scene: s, state: g } = window.ludo;
              if (g.winner) return { done: g.winner };
              const me = g.players[g.turn];
              if (me.bot || s.busy) return null;
              if (g.dice === null) { document.getElementById('dice').click(); return null; }
              const i = me.tokens.findIndex(p => p === -1 ? g.dice === 6 : p + g.dice <= 56);
              if (i < 0) return null;
              const t = s.tokens[me.color][i], r = s.game.canvas.getBoundingClientRect();
              return { x: r.left + (t.x + 6) / 612 * r.width, y: r.top + (t.y + 12) / 612 * r.height };
            }''')
            if action and 'done' in action: break
            if action: page.mouse.click(action['x'], action['y']); taps += 1
            page.wait_for_timeout(15)
        print(button, 'winner:', action.get('done') if action else None, 'taps:', taps, 'secs:', int(time.time() - start))
        page.evaluate("() => window.ludo.scene.time.timeScale = 40")
        page.wait_for_selector('#modal', state='visible', timeout=15000)
        page.click('#mNo')
    print('errors:', errors[:5])
server.shutdown()
