"""Draw the six original Otter Salvage sprites into one transparent WebP atlas."""
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw, ImageFilter


SIZE = 160
SCALE = 2
SIZE_HI = SIZE * SCALE


def path(start, curves):
    """Sample cubic Bézier curves for the supersampled raster painter."""
    points = [start]
    for ax, ay, bx, by, x, y in curves:
        sx, sy = points[-1]
        for index in range(1, 21):
            t = index / 20
            u = 1 - t
            points.append((
                u**3 * sx + 3 * u * u * t * ax + 3 * u * t * t * bx + t**3 * x,
                u**3 * sy + 3 * u * u * t * ay + 3 * u * t * t * by + t**3 * y,
            ))
    return points


def pixels(points):
    return [(round(x * SCALE), round(y * SCALE)) for x, y in points]


class Sprite:
    def __init__(self):
        self.image = Image.new("RGBA", (SIZE_HI, SIZE_HI))
        self.mask = None
        self.detail = Image.new("RGBA", self.image.size)

    def shape(self, points, stops, edge):
        outline = pixels(points)
        self.mask = Image.new("L", self.image.size)
        ImageDraw.Draw(self.mask).polygon(outline, fill=255)

        shadow = self.mask.filter(ImageFilter.GaussianBlur(4 * SCALE))
        shadow = shadow.point(lambda alpha: alpha * 52 // 100)
        layer = Image.new("RGBA", self.image.size, "#031525")
        layer.putalpha(shadow)
        self.image.alpha_composite(layer, (0, 4 * SCALE))

        top, bottom = min(y for _, y in outline), max(y for _, y in outline)
        gradient = Image.new("RGB", self.image.size)
        draw = ImageDraw.Draw(gradient)
        stops = [(index / (len(stops) - 1), ImageColor.getrgb(tone)) for index, tone in enumerate(stops)]
        for y in range(top, bottom + 1):
            ratio = (y - top) / (bottom - top)
            left, right = next((a, b) for a, b in zip(stops, stops[1:]) if a[0] <= ratio <= b[0])
            blend = (ratio - left[0]) / (right[0] - left[0])
            color = tuple(round(a + (b - a) * blend) for a, b in zip(left[1], right[1]))
            draw.line((0, y, SIZE_HI, y), fill=color)
        gradient.putalpha(self.mask)
        self.image.alpha_composite(gradient)
        self.stroke([*points, points[0]], edge, 3.2)

    def stroke(self, points, tone, width=2):
        coords = pixels(points)
        draw = ImageDraw.Draw(self.detail)
        draw.line(coords, fill=tone, width=max(1, round(width * SCALE)), joint="curve")
        for x, y in (coords[0], coords[-1]):
            radius = width * SCALE / 2
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=tone)

    def dot(self, x, y, r, tone):
        x, y, r = x * SCALE, y * SCALE, r * SCALE
        ImageDraw.Draw(self.detail).ellipse((x - r, y - r, x + r, y + r), fill=tone)

    def plate(self, points, fill):
        ImageDraw.Draw(self.detail).polygon(pixels(points), fill=fill)

    def finish(self):
        self.image.alpha_composite(Image.composite(self.detail, Image.new("RGBA", self.detail.size), self.mask))
        return self.image.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def coral():
    sprite = Sprite()
    shape = path((45, 136), [
        (60, 124, 53, 114, 41, 102), (23, 91, 18, 75, 20, 58), (20, 42, 33, 35, 42, 45),
        (49, 53, 42, 62, 49, 72), (59, 85, 69, 77, 63, 65), (49, 44, 54, 19, 72, 16),
        (88, 13, 90, 25, 85, 36), (79, 59, 93, 61, 98, 45), (101, 31, 110, 23, 120, 29),
        (133, 38, 126, 54, 117, 65), (101, 82, 108, 91, 119, 85), (131, 72, 145, 80, 143, 94),
        (139, 106, 126, 110, 115, 114), (104, 119, 104, 132, 116, 136), (106, 149, 60, 151, 45, 136),
    ])
    sprite.shape(shape, ["#ffe5b1", "#ff977f", "#e95068", "#a6325e"], "#722a51")
    veins = [
        ((61, 133), [(65, 102, 31, 91, 32, 53)]),
        ((78, 132), [(80, 105, 84, 86, 73, 60), (66, 47, 70, 34, 75, 26)]),
        ((84, 111), [(91, 82, 108, 57, 116, 40)]),
        ((95, 129), [(92, 110, 119, 105, 135, 91)]),
    ]
    for start, curves in veins:
        points = path(start, curves)
        sprite.stroke(points, "#9c426676", 8)
        sprite.stroke([(x - 2, y - 2) for x, y in points], "#ffe4c4a6", 3)
    for x, y, r in [(35, 57, 2.4), (38, 70, 1.4), (70, 29, 2.3), (67, 38, 1.8), (110, 49, 2), (122, 38, 2.2), (126, 93, 1.4), (96, 125, 1.9), (76, 122, 2)]:
        sprite.dot(x, y, r, "#ffe5c0d8")
    return sprite.finish()


def scallop():
    sprite = Sprite()
    shape = path((68, 139), [
        (58, 133, 61, 125, 56, 123), (41, 114, 22, 97, 18, 73), (13, 60, 20, 48, 28, 45),
        (31, 29, 44, 26, 51, 28), (59, 14, 72, 13, 80, 20), (90, 13, 104, 16, 109, 28),
        (120, 25, 131, 32, 133, 45), (146, 47, 148, 62, 143, 77), (137, 99, 121, 115, 105, 123),
        (101, 127, 102, 134, 93, 139), (85, 143, 75, 143, 68, 139),
    ])
    sprite.shape(shape, ["#fff5bc", "#ffd473", "#f1a347", "#ac601e"], "#82531f")
    for x, y in [(25, 61), (39, 45), (58, 34), (80, 26), (101, 34), (122, 45), (136, 61)]:
        rib = path((x, y), [(x, y + 28, 67 + x * .08, 108, 80, 132)])
        sprite.stroke(rib, "#b25e28ad", 7)
        sprite.stroke([(rx - 2.4, ry) for rx, ry in rib], "#fff0aeeb", 3.5)
    sprite.stroke(path((60, 125), [(73, 132, 87, 134, 102, 125)]), "#ffda8f", 4)
    return sprite.finish()


def spiral():
    sprite = Sprite()
    shape = path((24, 91), [
        (13, 70, 20, 45, 39, 32), (48, 18, 72, 11, 94, 20), (116, 22, 133, 44, 131, 64),
        (145, 76, 143, 94, 132, 105), (132, 126, 104, 145, 76, 141),
        (53, 142, 45, 132, 31, 128), (23, 126, 17, 115, 22, 109), (28, 101, 29, 101, 24, 91),
    ])
    sprite.shape(shape, ["#d3ffbb", "#91e5aa", "#45bb92", "#176d72"], "#1a575d")
    ridge = path((28, 109), [
        (43, 127, 87, 131, 113, 106), (145, 75, 116, 30, 85, 31), (59, 29, 32, 53, 39, 78),
        (44, 103, 72, 110, 92, 95), (109, 82, 104, 56, 85, 50), (66, 46, 55, 59, 59, 73),
        (62, 85, 80, 85, 82, 73), (84, 68, 78, 64, 74, 67),
    ])
    sprite.stroke(ridge, "#177b6ebd", 15)
    sprite.stroke([(x - 1.7, y - 3) for x, y in ridge], "#a6f4b5", 10)
    sprite.stroke([(x - 2.5, y - 5) for x, y in ridge], "#eaffc997", 3)
    for x, y, r in [(36, 48, 2), (45, 37, 2.7), (72, 22, 2), (120, 52, 2), (125, 60, 1.5), (60, 123, 2)]:
        sprite.dot(x, y, r, "#e2ffccdc")
    return sprite.finish()


def moon():
    sprite = Sprite()
    shape = path((128, 56), [
        (117, 46, 108, 42, 98, 45), (72, 47, 57, 73, 63, 94), (69, 117, 105, 121, 128, 103),
        (138, 96, 144, 104, 136, 115), (111, 146, 61, 147, 34, 119), (8, 93, 15, 49, 44, 28),
        (69, 8, 110, 14, 131, 42), (137, 51, 136, 59, 128, 56),
    ])
    sprite.shape(shape, ["#ecfcff", "#a1dfff", "#6fa9ed", "#4f59ac"], "#344f8f")
    sprite.stroke(path((123, 43), [(100, 16, 65, 18, 43, 38), (26, 54, 22, 74, 27, 88)]), "#f3ffffdb", 4)
    sprite.stroke(path((30, 82), [(29, 110, 61, 136, 94, 132)]), "#c5efffc5", 4)
    for x, y, r in [(43, 64, 5), (34, 87, 3), (51, 106, 4), (62, 37, 3.2), (88, 30, 2)]:
        sprite.dot(x + 1, y + 1, r, "#d4f6ff81")
        sprite.dot(x, y, r * .8, "#6493d98c")
    body = sprite.finish()
    pearl = Sprite()
    orbit = [(103 + cos(angle * pi / 40) * 24, 81 + sin(angle * pi / 40) * 24) for angle in range(80)]
    pearl.shape(orbit, ["#fffefa", "#ecfbff", "#a6caf7", "#6558b2"], "#3b568f")
    pearl.dot(98, 73, 7, "#fffefa")
    pearl.dot(108, 90, 3.8, "#bdd9ffaa")
    body.alpha_composite(pearl.finish())
    return body


def star():
    sprite = Sprite()
    shape = path((72, 24), [
        (76, 11, 88, 11, 92, 25), (96, 39, 95, 49, 102, 53), (111, 58, 132, 51, 142, 63),
        (151, 75, 138, 84, 124, 88), (113, 92, 110, 99, 115, 108), (118, 120, 124, 135, 114, 141),
        (103, 150, 88, 134, 81, 125), (75, 119, 71, 118, 62, 126), (50, 139, 38, 148, 30, 140),
        (20, 130, 31, 112, 37, 102), (40, 94, 37, 90, 25, 85), (10, 80, 7, 69, 15, 62),
        (27, 52, 48, 60, 57, 53), (65, 47, 66, 32, 72, 24),
    ])
    sprite.shape(shape, ["#fee3ff", "#d68aff", "#a259e8", "#653fa5"], "#513577")
    for end_x, end_y in [(81, 30), (127, 70), (105, 126), (42, 125), (26, 68)]:
        curve = path((78, 84), [(84, 78, end_x - 6, end_y + 9, end_x, end_y)])
        sprite.stroke(curve, "#edb8fd80", 9)
        for index in range(7, 20, 4):
            x, y = curve[index]
            sprite.dot(x, y, 2.8 - index * .065, "#fff0ffc7")
    sprite.dot(77, 85, 5, "#844bc1")
    sprite.dot(76, 83, 3.6, "#ffe2ff")
    return sprite.finish()


def treasure():
    sprite = Sprite()
    shape = path((20, 68), [
        (20, 43, 37, 29, 57, 27), (72, 25, 94, 26, 112, 28), (132, 30, 141, 45, 141, 69),
        (141, 82, 139, 103, 136, 120), (134, 127, 129, 131, 122, 132), (92, 136, 61, 136, 32, 129),
        (25, 128, 22, 122, 21, 115), (19, 94, 19, 76, 20, 68),
    ])
    sprite.shape(shape, ["#ffbf66", "#ab6540", "#8f4c38", "#472840"], "#713f3c")
    sprite.plate([(21, 71), (78, 80), (140, 71), (139, 85), (78, 96), (21, 85)], "#ffd488")
    sprite.stroke([(21, 72), (78, 81), (140, 72)], "#fff1b2", 4)
    for x in (35, 113):
        strap = path((x + 9, 31), [(x, 49, x - 1, 62, x, 85), (x + 1, 102, x + 1, 114, x + 4, 128)])
        sprite.stroke(strap, "#8a502c", 15)
        sprite.stroke(strap, "#edb45b", 10)
        sprite.stroke([(px - 3, py) for px, py in strap], "#fff3bdce", 3)
        for row in (53, 71, 108, 121):
            sprite.dot(x + 3, row, 2.7, "#965430")
    sprite.stroke(path((55, 40), [(76, 38, 89, 39, 101, 42)]), "#ffc984a8", 3)
    sprite.stroke(path((57, 110), [(70, 115, 95, 115, 107, 107)]), "#e0985965", 2)
    sprite.plate([(65, 76), (79, 72), (94, 76), (92, 99), (79, 108), (66, 99)], "#aa6a35")
    sprite.plate([(69, 78), (79, 75), (90, 78), (88, 96), (79, 103), (70, 96)], "#fff2b2")
    sprite.plate([(79, 81), (86, 88), (79, 98), (72, 88)], "#248a98")
    sprite.plate([(79, 81), (79, 91), (72, 88)], "#a5fff2")
    return sprite.finish()


if __name__ == "__main__":
    sprites = [coral(), scallop(), spiral(), moon(), star(), treasure()]
    atlas = Image.new("RGBA", (SIZE * len(sprites), SIZE))
    for index, sprite in enumerate(sprites):
        atlas.alpha_composite(sprite, (index * SIZE, 0))
    output = Path(__file__).resolve().parents[1] / "public" / "assets" / "otter-sprites.webp"
    atlas.save(output, quality=91, method=6)
