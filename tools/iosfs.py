# iosfs.py: iPad and iPhone fullscreen fix, shared by the table builders.
# Safari on iPad shows "typing is not allowed in full screen websites" when a page in fullscreen gets key
# presses, and iPhone has no page fullscreen at all. So on those devices the page never asks for fullscreen:
# it fills the screen as it is, and the Fullscreen button is swapped for a short Add to Home Screen tip.
# Android keeps its Fullscreen button exactly as before.
# Usage: from iosfs import patch; src = patch(src)   or   python3 tools/iosfs.py page.html [...]  (edits in place)
import sys
OLD_OK = "const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);\n"
NEW_OK = OLD_OK + ("const iOSDev = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);\n"
  "const homeApp = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));\n")
OLD_NOTE = "if (!fsOK) fsNote('Fullscreen isn’t allowed in this viewer. Turn your phone sideways to play.');\n"
NEW_NOTE = ("if (iOSDev) { for (const b of document.querySelectorAll('.fsBtn')) b.hidden = true;\n"
  "  let framed = true; try { framed = window.self !== window.top; } catch (_) {}\n"
  "  if (framed) fsNote('iPad and iPhone don’t allow full screen inside this viewer. Turn your screen sideways to play.');\n"
  "  else if (!homeApp) fsNote('For full screen on iPad or iPhone: tap Share, then Add to Home Screen, and play from that icon.'); }\n"
  "else if (!fsOK) fsNote('Fullscreen isn’t allowed in this viewer. Turn your phone sideways to play.');\n")
HEAD_OLD = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
# Home Screen: what iPad and iPhone (and Android's Install app) read when the page is added to the Home Screen from
# its own web address. Inside the Claude viewer these do nothing. `up` is the path back to the repo root, where the
# manifest and icons live: '../' for the tables in their own folders, '' for the root page.
HOME_A, HOME_B = '<!-- home screen -->', '<!-- /home screen -->'
def home_block(up, viewport):
    return '\n'.join([HOME_A] + ([HEAD_OLD] if viewport else []) + [
        '<meta name="apple-mobile-web-app-capable" content="yes">',
        '<meta name="mobile-web-app-capable" content="yes">',
        '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
        '<meta name="apple-mobile-web-app-title" content="Bruhball">',
        '<meta name="theme-color" content="#16001a">',
        f'<link rel="manifest" href="{up}manifest.webmanifest">',
        f'<link rel="apple-touch-icon" href="{up}apple-touch-icon.png">', HOME_B])
OLD_TAGS = ('\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">')
def home(src, up):
    # drop any earlier copy (the tables are built from the root page, which carries its own), then add it once
    while HOME_A in src:
        a = src.index(HOME_A); b = src.index(HOME_B, a) + len(HOME_B)
        head = src[:a].rstrip('\n'); src = (head + '\n' if head else '') + src[b:].lstrip('\n')
    src = src.replace(OLD_TAGS, '')
    if src.count(HEAD_OLD) == 1: return src.replace(HEAD_OLD, HEAD_OLD + '\n' + home_block(up, False))
    if src.count('<title>') != 1: sys.exit('iosfs: no place for the Home Screen tags')
    return src.replace('<title>', home_block(up, True) + '\n<title>', 1)
def patch(src, up='../'):
    src = home(src, up)
    if 'const iOSDev' in src: return src
    for a, b in ((OLD_OK, NEW_OK), (OLD_NOTE, NEW_NOTE)):
        if src.count(a) != 1: sys.exit(f'iosfs patch failed ({src.count(a)} hits): {a[:60]!r}')
        src = src.replace(a, b)
    # never ask for fullscreen on iPad or iPhone, even if the hidden button were pressed
    a = "    if (fsEl()) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }\n"
    if src.count(a) != 1: sys.exit('iosfs patch failed: goFullscreen')
    return src.replace(a, a + "    if (iOSDev) return;\n")
if __name__ == '__main__':
    import os
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for p in sys.argv[1:]:
        up = os.path.relpath(root, os.path.dirname(os.path.abspath(p))).replace(os.sep, '/')
        up = '' if up == '.' else up + '/'
        s = open(p).read(); open(p, 'w').write(patch(s, up)); print('patched', p, 'root at', up or './')
