"""
실제 브라우저 2개로 하는 종단 테스트:
 회원가입(UI) → 서버 저장 확인 → 온라인 빠른 대전 매칭 → 두 '사람'이 번갈아 실제 UI 동작으로 대전
 → (중간에 한쪽 연결을 일부러 끊었다 복구) → 결과 모달 · 두 화면 상태 일치 · 레이팅/보상/저장 확인
사용: python3 test/e2e_browser.py   (서버는 스스로 띄웁니다)
"""
import json, os, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('PORT', 3777)); BASE = f'http://127.0.0.1:{PORT}'
SHOT = os.environ.get('SHOT_DIR')

BOT = r"""
() => {
  window.__botDone = false; window.__botResult = null; window.__botLog = [];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const counts = {};
  (async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 240000) {
      await sleep(120);
      const ovs = [...document.querySelectorAll('.ov:not(.out)')];
      if (ovs.length) {
        const ov = ovs[ovs.length - 1], h1 = ov.querySelector('h1');
        if (h1 && /승리|패배|무효|무승부/.test(h1.textContent)) { window.__botResult = ov.innerText; window.__botDone = true; return; }
        const cell = ov.querySelector('.grid button.cell:not(.off)'); if (cell) { cell.click(); continue; }
        const bs = [...ov.querySelectorAll('button')];
        const yes = bs.find(b => b.textContent.trim() === '응'); if (yes) { yes.click(); continue; }
        const ok = bs.find(b => b.textContent.trim() === '확인'); if (ok) { ok.click(); continue; }
        const ch = ov.querySelector('.bar.wrap button'); if (ch) { ch.click(); continue; }
        continue;
      }
      if (typeof slotAsk !== 'undefined' && slotAsk && slotAsk.p === viewer) { slotAsk.done(slotAsk.free[0]); continue; }
      if (!G || G.over || busy || !myTurnNow()) continue;
      const me = viewer, op = 1 - viewer, P = G.pl[me], key = G.turn + ':' + G.cur;
      counts[key] = (counts[key] || 0) + 1;
      if (counts[key] > 14) { aiming = sel = placing = null; endTurn(); continue; }
      let did = false;
      for (const c of [...P.hand]) {
        const acts = handActions(me, c).filter(a => !/덮어|턴 스킵/.test(a[0]));
        if (acts.length) { acts[0][1](); did = true; break; }
      }
      if (!did) for (const c of G.mons(me)) {
        if (G.canAttack(me, c)) { aiming = c; const en = G.mons(op); doAttack(en.length ? en[0] : null); did = true; break; }
      }
      if (!did) { aiming = sel = placing = null; endTurn(); }
    }
    window.__botResult = 'TIMEOUT'; window.__botDone = true;
  })();
}
"""

def api(path, token=None, method='GET', body=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + token} if token else {})})
    with urllib.request.urlopen(req, timeout=10) as r: return json.loads(r.read())

def check(cond, msg):
    print(('  ✔ ' if cond else '  ✘ ') + msg)
    if not cond: raise AssertionError(msg)

def main():
    data = tempfile.mkdtemp(prefix='hj-e2e-')
    srv = subprocess.Popen(['node', 'server.js'], cwd=ROOT, env={**os.environ, 'PORT': str(PORT), 'DATA_DIR': data}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    try:
        for _ in range(50):
            try: urllib.request.urlopen(BASE + '/', timeout=1); break
            except Exception: time.sleep(0.2)
        with sync_playwright() as p:
            browser = p.chromium.launch()
            ctxs = [browser.new_context(viewport={'width': 844, 'height': 390}) for _ in range(2)]
            for c in ctxs: c.add_init_script("localStorage.setItem('heojeop-motion','off')")
            pages = [c.new_page() for c in ctxs]
            errors = []
            for i, pg in enumerate(pages):
                pg.on('pageerror', lambda e, i=i: errors.append(f'P{i} pageerror: {e}'))
                pg.on('console', lambda m, i=i: errors.append(f'P{i} console: {m.text}') if m.type == 'error' and 'Failed to load resource' not in m.text else None)

            names = ['라이언', '어피치']
            print('1) 회원가입 (실제 화면 조작)')
            for pg, nm in zip(pages, names):
                pg.goto(BASE + '/')
                pg.wait_for_selector('.startbtn', state='visible', timeout=60000)
                pg.click('.startbtn')
                pg.get_by_role('button', name='회원가입', exact=True).click()
                pg.get_by_placeholder('아이디').fill(nm)
                pg.get_by_placeholder('비밀번호', exact=True).fill('pass1234')
                pg.get_by_placeholder('비밀번호 확인').fill('pass1234')
                pg.get_by_role('button', name='가입하고 시작').click()
                pg.wait_for_function('typeof Online !== "undefined" && Online.name() !== null', timeout=10000)
                check(pg.evaluate('Online.name()') == nm, f'{nm} 가입 후 로그인됨')
            if SHOT: pages[0].screenshot(path=os.path.join(SHOT, '1_menu.png'))
            time.sleep(2.5)  # 저장 디바운스
            toks = [pg.evaluate("localStorage.getItem('heojeop-token')") for pg in pages]
            me0 = api('/api/me', toks[0])
            check(me0['save'] and len(me0['save']['own']) > 10 and me0['save']['tickets'] == 3, '기기의 진행 상황이 서버 계정에 저장됨')

            print('3) 온라인 매칭')
            for pg in pages:
                pg.get_by_role('button', name='듀얼', exact=True).first.click()
                pg.get_by_role('button', name='온라인 대전').click()
                pg.get_by_role('button', name='빠른 대전').click()
                time.sleep(0.6)
            for pg in pages: pg.wait_for_function('mode === "net" && G !== null', timeout=20000)
            seats = [pg.evaluate('viewer') for pg in pages]
            check(sorted(seats) == [0, 1], f'두 사람이 서로 다른 자리로 매칭됨 {seats}')
            check(pages[0].evaluate('JSON.stringify(G.pl.map(P=>P.deck.map(c=>c.uid)))') == pages[1].evaluate('JSON.stringify(G.pl.map(P=>P.deck.map(c=>c.uid)))'), '두 화면의 덱 순서(셔플)가 완전히 같음')
            time.sleep(1.5)
            if SHOT: pages[0].screenshot(path=os.path.join(SHOT, '2_duel.png'))

            print('4) 실제 UI 동작으로 대전 진행 (중간에 한쪽 연결 끊기 포함)')
            for pg in pages: pg.evaluate(BOT)
            t0 = time.time(); dropped = False; drops = 0
            while time.time() - t0 < int(os.environ.get('WAIT', 270)):
                if all(pg.evaluate('window.__botDone') for pg in pages): break
                every = float(os.environ.get('DROP_EVERY', 3))
                if time.time() - t0 > every * (drops + 1) and not all(pg.evaluate('window.__botDone') for pg in pages):
                    pages[drops % 2].evaluate('Online._drop()'); drops += 1; dropped = True
                time.sleep(1)
            DIAG = "() => JSON.stringify({turn:G.turn,cur:G.cur,viewer,busy,over:!!G.over,life:G.pl.map(P=>P.life),hand:G.pl.map(P=>P.hand.length),deck:G.pl.map(P=>P.deck.length),ov:[...document.querySelectorAll('.ov:not(.out)')].map(o=>o.innerText.slice(0,80)),slot:!!slotAsk,logs:logs.slice(-3)})"
            if not all(pg.evaluate('window.__botDone') for pg in pages):
                for i, pg in enumerate(pages): print('   [진단]', i, pg.evaluate(DIAG))
            res = [pg.evaluate('window.__botResult') for pg in pages]
            print('   결과 화면 A:', (res[0] or '').replace('\n', ' | ')); print('   결과 화면 B:', (res[1] or '').replace('\n', ' | '))
            check(dropped or os.environ.get('NODROP'), f'대전 중 연결을 {drops}번 번갈아 끊었다가 자동 복구됨')
            check(all(r and r != 'TIMEOUT' for r in res), '두 화면 모두 결과 화면까지 도착')
            if SHOT: pages[0].screenshot(path=os.path.join(SHOT, '3_result.png'))
            state = [pg.evaluate('JSON.stringify(G.pl.map(P=>[P.life,P.hand.length,P.deck.length,P.grave.length,P.mon.map(c=>c?c.uid:0)]))') for pg in pages]
            check(state[0] == state[1], '끝난 뒤 두 화면의 게임 상태가 완전히 일치')
            w = ['승리' in r for r in res]; l = ['패배' in r for r in res]; d = ['무승부' in r for r in res]
            check((w[0] and l[1]) or (w[1] and l[0]) or (d[0] and d[1]), '한쪽은 승리, 한쪽은 패배(또는 둘 다 무승부)')
            check(not any('무효' in r for r in res), '무효 대전 아님(양쪽 결과 일치)')

            print('5) 서버에 기록된 결과')
            time.sleep(2.5)
            rank = api('/api/ranking')['rows']
            check(len(rank) == 2 and sorted(r['rating'] for r in rank) in ([984, 1016], [1000, 1000]), f'랭킹 반영: {[(r["name"], r["rating"]) for r in rank]}')
            mine = [api('/api/me', t) for t in toks]
            tickets = [m['save']['tickets'] for m in mine]
            check(sorted(tickets) == [4, 6] or sorted(tickets) == [4, 4] or sorted(tickets) == [4, 6], f'보상이 계정 저장 데이터에 반영됨 (뽑기권 {tickets})')
            check(all(not m['pending'] for m in mine), '받은 보상은 대기열에서 정리됨')
            print('6) 다른 기기에서 로그인 (이후 같은 계정의 기존 접속은 종료됨)')
            pg3 = browser.new_context(viewport={'width': 844, 'height': 390}).new_page()
            pg3.goto(BASE + '/'); pg3.wait_for_selector('.startbtn', state='visible', timeout=60000); pg3.click('.startbtn')
            pg3.get_by_placeholder('아이디').fill(names[0]); pg3.get_by_placeholder('비밀번호', exact=True).fill('pass1234')
            pg3.get_by_role('button', name='로그인', exact=True).nth(1).click()
            pg3.wait_for_function('Online.name() !== null', timeout=10000)
            check(pg3.evaluate('JSON.stringify(save.own)') == json.dumps(mine[0]['save']['own'], separators=(',', ':')), '새 기기에서 로그인하면 같은 카드가 불러와짐')
            pg3.close()

            errs = [e for e in errors if 'desync' not in e.lower()]
            print('   브라우저 오류 로그:', errs if errs else '없음')
            check(not errs, '브라우저에 자바스크립트 오류가 없음')
            browser.close()
        print('\nOK: 종단 테스트 통과')
    except Exception as e:
        print('\nFAIL:', e)
        try: print(srv.stdout.read(2000) if srv.poll() is not None else '')
        except Exception: pass
        sys.exit(1)
    finally:
        srv.terminate()

main()
