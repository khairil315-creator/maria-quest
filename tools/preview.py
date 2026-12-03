from PIL import Image, ImageDraw
import glob, os
files = sorted(f for f in glob.glob('assets/*.png') if not os.path.basename(f).startswith('_'))
S = 4; pad = 12; labelh = 14; cols = 6
cellw = max(Image.open(f).width for f in files) * S + pad * 2
cellh = max(Image.open(f).height for f in files) * S + pad * 2 + labelh
rows = (len(files) + cols - 1) // cols
M = Image.new('RGB', (cols * cellw, rows * cellh), (30, 26, 48))
d = ImageDraw.Draw(M)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA')
    im = im.resize((im.width * S, im.height * S), Image.NEAREST)
    x = (i % cols) * cellw; y = (i // cols) * cellh
    M.paste(im, (x + pad, y + pad), im)
    d.text((x + 8, y + cellh - 12), os.path.basename(f)[:-4], fill=(220, 220, 240))
M.save('assets/_preview.png')
print(M.size)