# iosfs.py: iPad and iPhone fullscreen fix, shared by the table builders.
# Safari on iPad shows "typing is not allowed in full screen websites" when a page in fullscreen gets key
# presses, and iPhone has no page fullscreen at all. So on those devices the page never asks for fullscreen:
# it fills the screen as it is, and the Fullscreen button is swapped for a short Add to Home Screen tip.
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
HEAD_NEW = HEAD_OLD + '\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
def patch(src):
    if 'const iOSDev' in src: return src
    for a, b in ((OLD_OK, NEW_OK), (OLD_NOTE, NEW_NOTE)):
        if src.count(a) != 1: sys.exit(f'iosfs patch failed ({src.count(a)} hits): {a[:60]!r}')
        src = src.replace(a, b)
    if 'apple-mobile-web-app-capable' not in src and src.count(HEAD_OLD) == 1: src = src.replace(HEAD_OLD, HEAD_NEW)
    # never ask for fullscreen on iPad or iPhone, even if the hidden button were pressed
    a = "    if (fsEl()) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }\n"
    if src.count(a) != 1: sys.exit('iosfs patch failed: goFullscreen')
    return src.replace(a, a + "    if (iOSDev) return;\n")
if __name__ == '__main__':
    for p in sys.argv[1:]:
        s = open(p).read(); open(p, 'w').write(patch(s)); print('patched', p)
