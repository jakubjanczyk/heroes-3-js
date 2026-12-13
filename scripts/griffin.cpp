using Color = unsigned;

static int channel(int tone, int light) {
  if (light < 145) return tone * light / 145;
  return tone + (255 - tone) * (light - 145) / 110;
}

static int marking(int pattern, int x, int y) {
  switch (pattern) {
    case 1: return (x + y / 2) % 6 < 2 ? -42 : 0;
    case 2: return ((x + (y / 4) * 3) % 6 < 2 && y % 4 < 2) ? 42 : 0;
    case 3: return (x + (y % 6 < 3 ? y % 6 : 5 - y % 6)) % 8 < 2 ? -56 : 0;
    default: return 0;
  }
}

// The template separates cool flight feathers, pale plumage and warm fur by hue.
extern "C" Color shade(Color rgb, Color coat, Color wings, Color crest,
                        int pattern, int x, int y) {
  int red = rgb >> 16, green = (rgb >> 8) & 255, blue = rgb & 255;
  int light = (red * 3 + green * 6 + blue) / 10;
  if (light < 28) return rgb;
  Color pigment = coat;
  if (blue > red) {
    pigment = wings;
    light = light * 3 / 2;
  } else if (blue > 125 && red - blue < 92) {
    pigment = crest;
    light = light * 3 / 4;
  } else if (light > 70 && light < 200) {
    light += marking(pattern, x, y);
  }
  if (light > 255) light = 255;
  return (channel(pigment >> 16, light) << 16) |
         (channel((pigment >> 8) & 255, light) << 8) |
         channel(pigment & 255, light);
}
