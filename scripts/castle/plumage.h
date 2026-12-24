// Retain the ink and highlights of each pose when applying a Studio dye.
static Color coat, wings, crest;
static int marking, pose;

extern "C" void plumage(Color body, Color feathers, Color head, int pattern,
                        int frame) {
  coat = body;
  wings = feathers;
  crest = head;
  marking = pattern;
  pose = frame;
}

static Color plumageColor(int x, int y, int light) {
  const bool portrait = pose == -1;
  const bool extended = pose == 1 || pose == 4;
  const int breast = portrait ? 42 : extended ? 76 : 60;
  const int eye = portrait ? 50 : pose == 6 ? 98 : 74;
  const bool mantle = x > breast && y < eye;
  const bool feather = !mantle && (y < 74 || (portrait && x < 42));
  const Color dye = mantle ? crest : feather ? wings : coat;
  if (!mantle && light > 50) {
    if (marking == 1 && (x + y / 2) % 12 < 3)
      light -= 33;
    if (marking == 2 && (x + y / 9 * 5) % 11 < 3 && y % 9 < 3)
      light += 42;
    if (marking == 3 && (y + (x > 56 ? x - 56 : 56 - x) / 2) % 12 < 3)
      light -= 44;
  }
  Pigment color = {int(dye >> 16), int(dye >> 8 & 255), int(dye & 255)};
  if (light < 142)
    return Pigment{12, 9, 20}.blend(color, light * 255 / 142).rgb();
  return color.blend({255, 248, 224}, clamp((light - 142) * 2)).rgb();
}
