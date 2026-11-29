#!/usr/bin/env python3
"""Bouwt de statische site van hippocampus.be in de map site/.

Gebruik:
    python3 build.py                      # bouw site/ opnieuw
    python3 build.py --import-assets PAD  # haal ontbrekende afbeeldingen/pdf's uit een oude webroot

Pas nooit iets rechtstreeks aan in site/: alles wordt bij elke build opnieuw aangemaakt.
Alleen Python 3, geen extra packages.
"""
import argparse, hashlib, html, json, re, shutil, sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent
CONTENT, SRC, STATIC, OUT = ROOT / "content", ROOT / "src", ROOT / "static", ROOT / "site"
CONFIG = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
BASE = CONFIG["baseUrl"].rstrip("/")

# Pagina's: sleutel -> {taal: (bestand in content/<taal>/, url)}
PAGES = {
    "home":       {"nl": ("home", "/"), "en": ("home", "/en/"), "de": ("home", "/de/")},
    "chef":       {"nl": ("chef", "/chef/"), "en": ("chef", "/en/chef/"), "de": ("chef", "/de/chef/")},
    "restaurant": {"nl": ("restaurant", "/restaurant/"), "en": ("restaurant", "/en/restaurant/"), "de": ("restaurant", "/de/restaurant/")},
    "hotel":      {"nl": ("hotel", "/hotel/"), "en": ("hotel", "/en/hotel/"), "de": ("hotel", "/de/hotel/")},
    "yacht":      {"nl": ("zeiljacht", "/zeiljacht/"), "en": ("yacht", "/en/yacht/"), "de": ("yacht", "/de/yacht/")},
    "contact":    {"nl": ("contact", "/contact/"), "en": ("contact", "/en/contact/"), "de": ("contact", "/de/contact/")},
    "confirm":    {"nl": ("contact-bevestiging", "/contact/bevestiging/"), "en": ("contact-confirmation", "/en/contact/confirmation/"),
                   "de": ("contact-confirmation", "/de/contact/confirmation/")},
    "reserve":    {"nl": ("reserveren", "/reserveren/"), "en": ("reservation", "/en/reservation/"), "de": ("reservierung", "/de/reservierung/")},
    "reserve-ok": {"nl": ("reserveren-bevestiging", "/reserveren/bevestiging/"), "en": ("reservation-confirmation", "/en/reservation/confirmation/"),
                   "de": ("reservierung-bestaetigung", "/de/reservierung/bestaetigung/")},
}
GALLERY = {"home": "main", "yacht": "boat"}         # welke galerij onder de pagina komt
NOINDEX = {"confirm", "reserve-ok"}                                # bevestigingspagina's niet in Google
LANGS = ("nl", "en", "de")
HREFLANG = {"nl": "nl-BE", "en": "en", "de": "de"}
FLAGS = {"nl": "/images/Hippocampus/v1/Belgium23_15.gif", "en": "/images/Hippocampus/v1/UK23_15.gif",
         "de": "/images/Hippocampus/v1/German23_15.gif"}
LANGNAME = {"nl": "Nederlands", "en": "English", "de": "Deutsch"}
CLOSE = {"nl": "Sluit", "en": "Close", "de": "Schließen"}
VIDEO = {"nl": "Bekijk de video (YouTube)", "en": "Watch the video (YouTube)", "de": "Video ansehen (YouTube)"}
NOTFOUND = {
    "nl": ("Pagina niet gevonden", "Deze pagina bestaat niet (meer).", "Naar de homepage"),
    "en": ("Page not found", "This page does not exist (anymore).", "To the homepage"),
    "de": ("Seite nicht gefunden", "Diese Seite existiert nicht (mehr).", "Zur Startseite"),
}

WARN = []


def warn(msg):
    WARN.append(msg)


def read_content(path):
    """Bestand met een <!-- key: value --> kop, gevolgd door HTML."""
    text = path.read_text(encoding="utf-8")
    meta = {}
    m = re.match(r"<!--\n(.*?)\n-->\n", text, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        text = text[m.end():]
    return meta, text


def asset(path):
    """URL met een versie-hash, zodat browsers na een wijziging de nieuwe CSS/JS ophalen
    (de bestanden worden een week in de cache bewaard)."""
    rel = path.lstrip("/")
    f = (SRC / rel) if rel.startswith("assets/") else (STATIC / rel)   # /assets/... komt uit src/assets
    if not f.exists():
        return path
    return "%s?v=%s" % (path, hashlib.sha256(f.read_bytes()).hexdigest()[:10])


def partial(name):
    return (SRC / "partials" / name).read_text(encoding="utf-8")


def esc(s):
    return html.escape(s, quote=True)


def header(lang, key):
    h = partial("header-%s.html" % lang)
    # Taalkeuze: vlaggen naar dezelfde pagina in de andere talen (vervangt de oude, foutieve links)
    flags = "".join(
        '<a class="hp-lang" href="%s" hreflang="%s" lang="%s"><img src="%s" width="23" height="15" alt="%s" /></a>'
        % (PAGES[key][l][1], HREFLANG[l], l, FLAGS[l], LANGNAME[l]) for l in LANGS if l != lang)
    h = re.sub(r'(<span class="rd-navbar-hidden rd-navbar-title">[^<]*</span>)(?:</a>)?.*?(</li>)',
               lambda m: m.group(1) + "</a>&nbsp;&nbsp;" + flags + m.group(2), h, count=1, flags=re.S)
    # Submenu herkenbaar maken voor site.js
    h = re.sub(r'<li class="rd-nav-item">(<a class="rd-nav-link" href="[^"]*">[^<]*</a>)(\s*<!-- RD Navbar Dropdown-->\s*<ul class="rd-menu)',
               r'<li class="rd-nav-item rd-navbar--has-dropdown rd-navbar-submenu">\1<span class="rd-navbar-submenu-toggle"></span>\2', h)
    # Actieve pagina
    url = PAGES[key][lang][1]
    h = h.replace('<li class="rd-nav-item"><a class="rd-nav-link" href="%s">' % url,
                  '<li class="rd-nav-item active"><a class="rd-nav-link" href="%s" aria-current="page">' % url, 1)
    h = h.replace('<a class="hp-res-btn" href="%s">' % url, '<a class="hp-res-btn" href="%s" aria-current="page">' % url, 1)
    h = h.replace('<button class="rd-navbar-toggle"', '<button class="rd-navbar-toggle" type="button" aria-label="Menu"', 1)
    return h


def video_facade(body, lang):
    def rep(m):
        vid = m.group(1)
        return ('<div class="video-container js-video" data-youtube="%s" data-title="Hippocampus">'
                '<button type="button" style="background-image:url(/images/Hippocampus/Hippocampus01.jpg)">'
                '<span>%s</span></button></div>' % (vid, VIDEO[lang]))
    return re.sub(r'<div class="video-container"[^>]*>\s*<iframe[^>]*src="https://www\.youtube(?:-nocookie)?\.com/embed/([\w-]+)[^"]*"[^>]*></iframe>\s*</div>',
                  rep, body)


def lazy(s, skip_first=True):
    """loading=lazy op afbeeldingen (behalve de eerste, die meestal bovenaan staat)."""
    n = [0]

    def rep(m):
        n[0] += 1
        tag = m.group(0)
        if "loading=" in tag or (skip_first and n[0] == 1):
            return tag
        return tag[:-2].rstrip() + ' loading="lazy" decoding="async" />' if tag.endswith("/>") else tag[:-1] + ' loading="lazy" decoding="async">'
    return re.sub(r"<img\b[^>]*>", rep, s)


def popups(body, lang):
    out = []
    for name in dict.fromkeys(re.findall(r'data-popup="([^"]+)"', body)):
        f = CONTENT / lang / "popups" / (name + ".html")
        if not f.exists():
            warn("%s: popup '%s' ontbreekt (content/%s/popups/%s.html)" % (lang, name, lang, name))
            continue
        meta, pbody = read_content(f)
        if not pbody.strip():
            continue
        out.append(
            '<dialog class="hp-dialog" id="popup-%s" aria-label="%s">\n'
            '<form method="dialog"><button class="hp-dialog-close" aria-label="%s">&times;</button></form>\n'
            '<div class="hp-dialog-body">\n%s</div>\n'
            '<form method="dialog" class="hp-dialog-footer"><button class="button button-sm button-primary">%s</button></form>\n'
            "</dialog>" % (name, esc(meta.get("title", name)), CLOSE[lang], lazy(pbody, False), CLOSE[lang]))
    return "\n".join(out)


def page(lang, key, title, desc, body, robots=None, canonical=True):
    url = PAGES[key][lang][1] if key else None
    alt = ""
    if key and canonical:
        alt = "".join('<link rel="alternate" hreflang="%s" href="%s%s" />\n' % (HREFLANG[l], BASE, PAGES[key][l][1]) for l in LANGS)
        alt += '<link rel="alternate" hreflang="x-default" href="%s%s" />\n' % (BASE, PAGES[key]["nl"][1])
        alt = '<link rel="canonical" href="%s%s" />\n' % (BASE, url) + alt
    contact = "js-contactform" in body or "js-reservationform" in body
    if "js-reservationform" in body:
        rules = {k: v for k, v in CONFIG["reservations"].items() if not k.startswith("_")}
        body = body.replace('<form class="js-reservationform"',
                            '<form class="js-reservationform" data-rules="%s"' % esc(json.dumps(rules, separators=(",", ":"))), 1)
    turnstile = ""
    if contact:
        body = body.replace('<div class="cf-turnstile"', '<div class="cf-turnstile" data-sitekey="%s"' % esc(CONFIG["contactForm"]["turnstileSiteKey"]))
        turnstile = '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>\n'
    og_img = BASE + "/images/Hippocampus/Hippocampus01.jpg"
    return """<!DOCTYPE html>
<html class="wide wow-animation" lang="{lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{title}</title>
<meta name="description" content="{desc}" />
{robots}{alt}<meta property="og:type" content="website" />
<meta property="og:site_name" content="Hotel-Restaurant Hippocampus" />
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{desc}" />
{ogurl}<meta property="og:image" content="{og_img}" />
<meta property="og:locale" content="{locale}" />
{endpoint}<link rel="icon" href="/favicon.ico" />
<noscript><style>.preloader{{display:none}}.wow{{visibility:visible!important}}</style></noscript>
<link rel="stylesheet" href="{a_assets_css_webfonts_css}" />
<link rel="stylesheet" href="{a_css_bootstrap_css}" />
<link rel="stylesheet" href="{a_css_fonts_css}" />
<link rel="stylesheet" href="{a_css_style_css}" />
<link rel="stylesheet" href="{a_css_AD_css}" />
<link rel="stylesheet" href="{a_assets_vendor_glightbox_glightbox_min_css}" />
<link rel="stylesheet" href="{a_assets_css_site_css}" />
</head>
<body>
<div class="preloader" aria-hidden="true">
<div class="preloader-logo"><img src="/images/logo-default-165x38.png" alt="" width="165" height="38" /></div>
<div class="preloader-body"><div id="loadingProgressG"><div class="loadingProgressG" id="loadingProgressG_1"></div></div></div>
</div>
<div class="page">
{header}
<main>
{body}
</main>
{footer}
</div>
{popups}
<script src="{a_assets_vendor_glightbox_glightbox_min_js}"></script>
<script src="{a_assets_js_site_js}"></script>
{turnstile}</body>
</html>
""".format(
        **{"a_" + p.strip("/").replace("/", "_").replace(".", "_").replace("-", "_"): asset(p) for p in (
            "/assets/css/webfonts.css", "/css/bootstrap.css", "/css/fonts.css", "/css/style.css", "/css/AD.css",
            "/assets/vendor/glightbox/glightbox.min.css", "/assets/css/site.css",
            "/assets/vendor/glightbox/glightbox.min.js", "/assets/js/site.js")},
        lang=lang, title=esc(title), desc=esc(desc), alt=alt, og_img=og_img,
        robots='<meta name="robots" content="%s" />\n' % robots if robots else "",
        ogurl='<meta property="og:url" content="%s%s" />\n' % (BASE, url) if url else "",
        locale={"nl": "nl_BE", "en": "en_GB", "de": "de_DE"}[lang],
        endpoint=('<meta name="contactform-endpoint" content="%s" />\n<meta name="contactform-site" content="%s" />\n'
                  % (esc(CONFIG["contactForm"]["endpoint"]), esc(re.sub(r"^https?://(www\.)?", "", BASE)))) if contact else "",
        header=header(lang, key or "home"), body=body, footer=partial("footer-%s.html" % lang),
        popups=popups(body, lang), turnstile=turnstile)


def build_pages():
    for key, langs in PAGES.items():
        for lang, (fname, url) in langs.items():
            meta, body = read_content(CONTENT / lang / (fname + ".html"))
            g = GALLERY.get(key)
            if g == "main":
                body += "\n" + partial("gallery-%s.html" % lang)
            elif g == "boat":
                body += "\n" + partial("gallery-boat.html")
            body = lazy(video_facade(body, lang))
            doc = page(lang, key, meta.get("title", "Hippocampus"), meta.get("description", ""), body,
                       robots="noindex" if key in NOINDEX else None)
            target = OUT / url.strip("/") / "index.html"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(doc, encoding="utf-8")
    # 404 (in drie talen op één pagina is onhandig; NL met links naar EN/DE)
    t = NOTFOUND
    body = ('<section class="section section-lg text-center"><div class="container">'
            '<h1>%s</h1><p>%s</p><p><a class="button button-primary button-winona" href="/">%s</a></p>'
            '<p lang="en">%s &middot; <a href="/en/">%s</a></p><p lang="de">%s &middot; <a href="/de/">%s</a></p>'
            "</div></section>" % (t["nl"][0], t["nl"][1], t["nl"][2], t["en"][0], t["en"][2], t["de"][0], t["de"][2]))
    (OUT / "404.html").write_text(page("nl", None, "Pagina niet gevonden - Hippocampus", "", body, robots="noindex", canonical=False), encoding="utf-8")


def sitemap():
    urls = [u for k, ls in PAGES.items() if k not in NOINDEX for (_, u) in ls.values()]
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join("  <url><loc>%s%s</loc></url>\n" % (BASE, u) for u in urls) + "</urlset>\n", encoding="utf-8")
    (OUT / "robots.txt").write_text("User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n" % BASE, encoding="utf-8")


def swa_config():
    old = {  # oude URL's (hoofdletters, /E/ en /D/) -> nieuwe
        "/E/": "/en/", "/E/chef/": "/en/chef/", "/E/Restaurant/": "/en/restaurant/", "/E/hotel/": "/en/hotel/",
        "/E/yacht/": "/en/yacht/", "/E/Contact/": "/en/contact/",
        "/D/": "/de/", "/D/chef/": "/de/chef/", "/D/Restaurant/": "/de/restaurant/", "/D/hotel/": "/de/hotel/",
        "/D/yacht/": "/de/yacht/", "/D/Contact/": "/de/contact/",
        "/Default.aspx": "/", "/Contacten.aspx": "/contact/", "/index.html": "/",
    }
    routes = [{"route": r, "redirect": t, "statusCode": 301} for r, t in old.items()]
    # Oude links met hoofdletters (/Restaurant/, /Hotel/, /Contact/) blijven werken
    for path in ("/restaurant/", "/hotel/", "/contact/", "/chef/", "/zeiljacht/"):
        cap = "/" + path.strip("/").capitalize() + "/"
        routes.append({"route": cap, "rewrite": path + "index.html"})
    routes += [
        {"route": "/E/*", "redirect": "/en/", "statusCode": 301},
        {"route": "/D/*", "redirect": "/de/", "statusCode": 301},
    ]
    for p in ("/assets/*", "/css/*", "/fonts/*", "/images/*", "/UserFiles/*"):
        routes.append({"route": p, "headers": {"Cache-Control": "public, max-age=604800"}})
    fe = CONFIG["contactForm"]["endpoint"]
    fe_origin = re.match(r"https?://[^/]+", fe).group(0) if fe.startswith("http") else ""
    csp = ("default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
           "script-src 'self' https://challenges.cloudflare.com; font-src 'self'; "
           "connect-src 'self' %s; frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com https://www.openstreetmap.org; "
           "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" % fe_origin).replace("  ", " ")
    cfg = {
        "routes": [r for r in routes if r["route"]],
        "responseOverrides": {"404": {"rewrite": "/404.html", "statusCode": 404}},
        "globalHeaders": {
            "Content-Security-Policy": csp,
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
            "Strict-Transport-Security": "max-age=31536000",
        },
        "mimeTypes": {".woff2": "font/woff2", ".woff": "font/woff"},
    }
    if CONFIG.get("noindex"):
        cfg["globalHeaders"]["X-Robots-Tag"] = "noindex, nofollow"
    # dubbele routes eruit
    seen, uniq = set(), []
    for r in cfg["routes"]:
        if r["route"].lower() + str(r.get("redirect", r.get("rewrite", ""))) in seen:
            continue
        seen.add(r["route"].lower() + str(r.get("redirect", r.get("rewrite", ""))))
        uniq.append(r)
    cfg["routes"] = uniq
    (OUT / "staticwebapp.config.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


CSS_ONLY = set()  # alleen vanuit de template-CSS gebruikt (ontbreken is geen probleem)
ASSET_RE = re.compile(r'''(?:src|href|data-src)="(/(?:images|UserFiles|css|fonts|favicon)[^"#?]*)"|url\(\s*['"]?(/(?:images|UserFiles)[^'")?#]*)''', re.I)


def referenced_assets():
    """Alle lokale bestanden waarnaar de gebouwde pagina's en de CSS verwijzen."""
    refs = set()
    for f in OUT.rglob("*.html"):
        for m in ASSET_RE.finditer(f.read_text(encoding="utf-8")):
            refs.add(unquote(html.unescape(m.group(1) or m.group(2))))
    refs.add("/favicon.ico")
    CSS_ONLY.clear()
    for css in ("css/bootstrap.css", "css/fonts.css", "css/style.css", "css/AD.css"):
        refs.add("/" + css)
        p = STATIC / css
        if p.exists():
            for m in re.finditer(r'url\(\s*[\'"]?([^\'")]+)', p.read_text(encoding="utf-8", errors="replace")):
                u = re.split(r"[?#]", m.group(1))[0]
                if u.startswith("data:") or u.startswith("http"):
                    continue
                if re.search(r"\.(eot|svg|ttf|otf)$", u, re.I):   # moderne browsers gebruiken woff2/woff
                    continue
                r = "/" + str((Path("css") / u).as_posix()).replace("css/../", "").replace("css/./../", "")
                if r not in refs:
                    CSS_ONLY.add(r)
                refs.add(r)
    return {r for r in refs if not r.endswith("/")}


def import_assets(old_root):
    old_root = Path(old_root)
    n = 0
    for r in sorted(referenced_assets()):
        dst = STATIC / r.lstrip("/")
        if dst.exists():
            continue
        src = old_root / r.lstrip("/")
        if not src.exists():  # IIS is niet hoofdlettergevoelig
            cand = [p for p in src.parent.glob("*") if p.name.lower() == src.name.lower()] if src.parent.exists() else []
            src = cand[0] if cand else src
        if src.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            n += 1
    print("geïmporteerd: %d bestanden" % n)


def copy_static():
    for base in (STATIC, SRC / "assets"):
        prefix = "" if base == STATIC else "assets"
        for f in base.rglob("*"):
            if f.is_file():
                dst = OUT / prefix / f.relative_to(base)
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, dst)
    for r in sorted(referenced_assets()):
        if not (OUT / r.lstrip("/")).exists() and r not in CSS_ONLY:
            warn("ontbrekend bestand: " + r)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--import-assets", metavar="OUDE_WEBROOT")
    a = ap.parse_args()
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    build_pages()
    if a.import_assets:
        import_assets(a.import_assets)
    copy_static()
    sitemap()
    swa_config()
    for w in WARN:
        print("LET OP:", w)
    print("klaar: %d pagina's in %s" % (len(list(OUT.rglob("*.html"))), OUT.relative_to(ROOT)))
    return 1 if any(w.startswith("ontbrekend") for w in WARN) else 0


if __name__ == "__main__":
    sys.exit(main())
