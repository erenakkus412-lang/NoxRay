#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NEXORA gorsel/doku uretici (logo, ikon, dokular, kategori ikonlari, banner).
Gerekli: Pillow, numpy.   Calistir:  python tools/gen_assets.py
"""
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1234)

BG = (14, 17, 24)
PANEL = (22, 27, 38)
ACC1 = (56, 189, 248)
ACC2 = (99, 102, 241)
RED = (220, 38, 38)

FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def font(sz, bold=True):
    try:
        return ImageFont.truetype(FONT_B if bold else FONT_R, sz)
    except Exception:
        return ImageFont.load_default()


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(w, h, c1, c2, diagonal=True):
    y, x = np.mgrid[0:h, 0:w]
    t = ((x / max(1, w - 1)) + (y / max(1, h - 1))) / 2 if diagonal else x / max(1, w - 1)
    arr = np.zeros((h, w, 3), dtype=np.float32)
    for i in range(3):
        arr[..., i] = c1[i] + (c2[i] - c1[i]) * t
    return Image.fromarray(arr.astype(np.uint8), "RGB")


def hexagon(cx, cy, r, rot=90):
    return [(cx + r * math.cos(math.radians(rot + 60 * i)), cy + r * math.sin(math.radians(rot + 60 * i))) for i in range(6)]


def make_logo(size=1024, accent=(ACC1, ACC2), bg=None):
    S = size
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0) if bg is None else bg + (255,))
    # dis hex glow
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.polygon(hexagon(S / 2, S / 2, S * 0.44), fill=accent[0] + (150,))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.035))
    img = Image.alpha_composite(img, glow)
    # hex govde (gradyan)
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).polygon(hexagon(S / 2, S / 2, S * 0.42), fill=255)
    body = gradient(S, S, accent[0], accent[1]).convert("RGBA")
    img.paste(body, (0, 0), mask)
    # ic hex (koyu)
    inner = Image.new("L", (S, S), 0)
    ImageDraw.Draw(inner).polygon(hexagon(S / 2, S / 2, S * 0.355), fill=255)
    dark = Image.new("RGBA", (S, S), (12, 15, 22, 255))
    img.paste(dark, (0, 0), inner)
    d = ImageDraw.Draw(img)
    # "N" harfi: iki dikey + capraz, gradyan cizgi
    nmask = Image.new("L", (S, S), 0)
    nd = ImageDraw.Draw(nmask)
    w = S * 0.075
    l, r, t, b = S * 0.34, S * 0.66, S * 0.30, S * 0.70
    nd.line([(l, b), (l, t)], fill=255, width=int(w))
    nd.line([(r, b), (r, t)], fill=255, width=int(w))
    nd.line([(l, t), (r, b)], fill=255, width=int(w))
    for px, py in [(l, t), (l, b), (r, t), (r, b)]:
        nd.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=255)
    ng = gradient(S, S, (255, 255, 255), accent[0]).convert("RGBA")
    img.paste(ng, (0, 0), nmask)
    # goz/halka noktasi (seffaflik simgesi)
    ring = Image.new("L", (S, S), 0)
    rd = ImageDraw.Draw(ring)
    rd.ellipse([S * 0.455, S * 0.130, S * 0.545, S * 0.220], outline=255, width=int(S * 0.016))
    img.paste(Image.new("RGBA", (S, S), accent[0] + (255,)), (0, 0), ring)
    return img


def save_bmp(img, path, size=None, flatten=BG):
    im = img
    if size:
        im = im.resize((size, size), Image.LANCZOS)
    if im.mode == "RGBA":
        bgim = Image.new("RGB", im.size, flatten)
        bgim.paste(im, (0, 0), im)
        im = bgim
    im.convert("RGB").save(path, "BMP")


def carbon_tile(size=128, period=16):
    # dokuma karbon: tekrarlanan 2x2 diyagonal
    y, x = np.mgrid[0:size, 0:size]
    px, py = x % period, y % period
    cell = ((px // (period // 2)) + (py // (period // 2))) % 2
    base = np.where(cell == 0, 26, 18).astype(np.float32)
    # ince bilgisayar izgara cizgisi
    grid = ((px == 0) | (py == 0)).astype(np.float32) * 6
    shade = (np.sin((px / period) * math.pi) * np.sin((py / period) * math.pi)) * 8
    noise = rng.normal(0, 1.6, (size, size))
    v = base + grid + shade + noise
    arr = np.stack([v * 0.82, v * 0.95, v * 1.25], axis=-1)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def header_tile(w=256, h=76):
    y, x = np.mgrid[0:h, 0:w]
    t = y / (h - 1)
    base = np.zeros((h, w, 3), dtype=np.float32)
    top, bot = np.array([26, 34, 54]), np.array([18, 22, 33])
    for i in range(3):
        base[..., i] = top[i] + (bot[i] - top[i]) * t
    diag = (((x + y) % 4) == 0).astype(np.float32) * 5
    dots = (((x % 16) == 0) & ((y % 16) == 0)).astype(np.float32) * 22
    for i, k in enumerate((0.7, 1.0, 1.5)):
        base[..., i] += (diag + dots) * k
    base += rng.normal(0, 1.0, base.shape)
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")


def hex_grid_bg(w, h, cell=46):
    img = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(img)
    dx = cell * 1.5
    dy = cell * math.sqrt(3) / 2
    cols = int(w / dx) + 3
    rows = int(h / dy) + 3
    for c in range(-1, cols):
        for r in range(-1, rows):
            cx = c * dx
            cy = r * dy * 2 + (dy if c % 2 else 0)
            d.polygon(hexagon(cx, cy, cell - 2, 0), outline=(30, 40, 62))
    return img


CAT_COLORS = [
    (56, 189, 248), (167, 139, 250), (52, 211, 153), (251, 191, 36), (248, 113, 113), (251, 146, 60),
    (96, 165, 250), (244, 114, 182), (163, 230, 53), (45, 212, 191), (192, 132, 252), (125, 211, 252),
    (253, 224, 71), (134, 239, 172), (252, 165, 165), (147, 197, 253), (216, 180, 254), (110, 231, 183),
    (253, 186, 116), (94, 234, 212), (186, 230, 253), (190, 242, 100), (249, 168, 212), (248, 113, 113),
    (129, 140, 248), (45, 212, 191), (251, 207, 232), (103, 232, 249), (190, 242, 100), (252, 211, 77),
    (165, 180, 252), (239, 68, 68),
]
# permissions_generated.cpp icindeki kategori sirasi ile AYNI olmali
CAT_CODES = ["SCR", "INP", "CLP", "FIL", "PRC", "SVC", "SYS", "PRF", "PWR", "REG", "NET", "AUD", "WIN", "USR", "SFT", "UPD",
             "TSK", "LOG", "DGN", "UIX", "ACC", "LAN", "CHT", "SEC", "DEV", "PRN", "DSK", "BRW", "VRT", "APP", "SES", "TRM"]
CAT_NAMES = ["Ekran", "Klavye/Fare", "Pano", "Dosyalar", "Surecler", "Servisler", "Sistem", "Performans", "Guc", "Kayit Defteri", "Ag",
             "Ses/Kamera", "Pencereler", "Kullanicilar", "Yazilim", "Guncelleme", "Gorevler", "Gunlukler", "Tanilama", "Gorunum",
             "Erisilebilirlik", "Dil/Bolge", "Iletisim", "Guvenlik", "Aygitlar", "Yazicilar", "Disk", "Tarayici", "Sanallastirma",
             "Uygulama", "Oturum", "Terminal"]
NCAT = len(CAT_CODES)


def cat_icon(i, size=96):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    c = CAT_COLORS[i % len(CAT_COLORS)]
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).polygon(hexagon(S / 2, S / 2, S * 0.46), fill=255)
    grad = gradient(S, S, lerp(c, (255, 255, 255), 0.15), lerp(c, (0, 0, 0), 0.45)).convert("RGBA")
    img.paste(grad, (0, 0), mask)
    inner = Image.new("L", (S, S), 0)
    ImageDraw.Draw(inner).polygon(hexagon(S / 2, S / 2, S * 0.38), fill=255)
    img.paste(Image.new("RGBA", (S, S), (14, 17, 24, 255)), (0, 0), inner)
    d = ImageDraw.Draw(img)
    f = font(int(S * 0.22))
    txt = CAT_CODES[i]
    bb = d.textbbox((0, 0), txt, font=f)
    d.text(((S - (bb[2] - bb[0])) / 2 - bb[0], (S - (bb[3] - bb[1])) / 2 - bb[1]), txt, font=f, fill=c)
    return img.resize((size, size), Image.LANCZOS)


def main():
    logo = make_logo(1024)
    logo.save(os.path.join(OUT, "logo_1024.png"))
    logo.resize((256, 256), Image.LANCZOS).save(os.path.join(OUT, "logo_256.png"))
    save_bmp(logo, os.path.join(OUT, "logo_64.bmp"), 64, PANEL)
    save_bmp(logo, os.path.join(OUT, "logo_128.bmp"), 128, PANEL)
    # ikon
    ico_base = make_logo(512, bg=None)
    ico_base.save(os.path.join(OUT, "nexora.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    # God Mode kirmizi logo
    make_logo(512, accent=((255, 90, 90), RED)).save(os.path.join(OUT, "logo_god_256.png"))
    # dokular
    carbon_tile().save(os.path.join(OUT, "tex_overlay.bmp"))
    header_tile().save(os.path.join(OUT, "tex_header.bmp"))
    hex_grid_bg(1280, 720).save(os.path.join(OUT, "bg_hex_1280.png"))
    # kategori ikonlari + sayfa
    sheet = Image.new("RGB", (8 * 112, 4 * 132), PANEL)
    sd = ImageDraw.Draw(sheet)
    strip = Image.new("RGB", (NCAT * 24, 24), (22, 27, 38))
    for i in range(NCAT):
        ic = cat_icon(i, 96)
        ic.save(os.path.join(OUT, "cat_%02d.png" % i))
        save_bmp(ic, os.path.join(OUT, "cat_%02d.bmp" % i), 48, PANEL)
        sm = ic.resize((22, 22), Image.LANCZOS)
        strip.paste(sm, (i * 24 + 1, 1), sm)
        x, y = (i % 8) * 112 + 8, (i // 8) * 132 + 6
        sheet.paste(ic, (x, y), ic)
        sd.text((x + 48, y + 112), CAT_NAMES[i], font=font(12, False), fill=(200, 210, 230), anchor="mm")
    strip.save(os.path.join(OUT, "cats_24.bmp"))  # ListView simge seridi (24x24 x kategori)
    sheet.save(os.path.join(OUT, "categories_sheet.png"))
    # banner
    W, H = 1600, 400
    ban = hex_grid_bg(W, H, 54)
    ov = Image.new("RGBA", (W, H), (14, 17, 24, 150))
    ban = Image.alpha_composite(ban.convert("RGBA"), ov)
    ban.alpha_composite(logo.resize((300, 300), Image.LANCZOS), (110, 50))
    d = ImageDraw.Draw(ban)
    d.text((470, 120), "NEXORA", font=font(120), fill=(236, 242, 255))
    d.text((476, 250), "Onayli  ·  Seffaf  ·  Yonetilebilir uzaktan yardim", font=font(34, False), fill=(142, 154, 178))
    d.rectangle([476, 305, 476 + 420, 311], fill=ACC1)
    ban.convert("RGB").save(os.path.join(OUT, "banner.png"))
    # arayuz onizleme (panel temsili)
    prev = Image.new("RGB", (760, 330), BG)
    pd = ImageDraw.Draw(prev)
    pd.rounded_rectangle([20, 20, 400, 148], 16, fill=PANEL, outline=ACC1, width=2)
    pd.text((70, 34), "● Eren size bağlandı", font=font(17), fill=(226, 232, 244))
    pd.text((70, 58), "192.168.1.20 · süre 00:42", font=font(12, False), fill=(142, 154, 178))
    pd.text((34, 84), "Aktif yetki: 4 · Risk %45 (Orta)", font=font(12, False), fill=(226, 232, 244))
    pd.rectangle([34, 106, 386, 112], fill=(30, 37, 52)); pd.rectangle([34, 106, 34 + 158, 112], fill=(251, 191, 36))
    pd.rounded_rectangle([296, 112, 388, 140], 10, fill=(200, 30, 36))
    pd.text((342, 126), "PANİK", font=font(13), fill=(255, 255, 255), anchor="mm")
    prev.paste(logo.resize((40, 40), Image.LANCZOS), (24, 28), logo.resize((40, 40), Image.LANCZOS))
    pd.rounded_rectangle([20, 170, 400, 310], 16, fill=(48, 10, 12), outline=RED, width=2)
    pd.text((70, 184), "⚠ GOD MODE — Eren tam erişimde", font=font(16), fill=(255, 140, 140))
    pd.text((34, 232), "TÜM YETKİLER AÇIK · kalan 29:10 · kapat: klavyede 1-2-3", font=font(12, False), fill=(255, 170, 170))
    pd.rectangle([34, 256, 386, 262], fill=RED)
    pd.rounded_rectangle([296, 270, 388, 298], 10, fill=(200, 30, 36))
    pd.text((342, 284), "PANİK", font=font(13), fill=(255, 255, 255), anchor="mm")
    pd.text((430, 40), "Şeffaf bilgi paneli örnekleri", font=font(18), fill=(226, 232, 244))
    pd.text((430, 74), "Üst: normal oturum", font=font(14, False), fill=(142, 154, 178))
    pd.text((430, 94), "Alt: God Mode (kırmızı)", font=font(14, False), fill=(142, 154, 178))
    prev.save(os.path.join(OUT, "preview_overlay.png"))
    print("Gorseller uretildi:", len(os.listdir(OUT)), "dosya ->", OUT)


if __name__ == "__main__":
    main()
