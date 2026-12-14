using Color = unsigned;

static int clamp(int x) { return x < 0 ? 0 : (x > 255 ? 255 : x); }
static int mix(int a, int b, int t) { return a + (b - a) * t / 255; }
static int grain(int x, int y) {
  unsigned n = unsigned(x) * 0x9e3779b9u + unsigned(y) * 0x85ebca6bu;
  n = (n ^ (n >> 16)) * 0x7feb352du;
  return (n ^ (n >> 15)) & 255;
}

struct Pigment {
  int red, green, blue;
  Pigment blend(Pigment other, int t) const {
    return {mix(red, other.red, t), mix(green, other.green, t), mix(blue, other.blue, t)};
  }
  Pigment lit(int light) const {
    return {red + light, green + light, blue + light};
  }
  Color rgb() const {
    return (clamp(red) << 16) | (clamp(green) << 8) | clamp(blue);
  }
};

// Deltas from the local light value for neutral stone, slate, sky,
// pennants, vegetation, limestone, tile, timber, canvas and sandstone.
static constexpr Pigment tones[] = {
  {}, {0,0,0}, {6,-14,31}, {-10,0,17}, {-31,0,42}, {-57,0,95},
  {-16,14,-16}, {14,14,-56}, {8,6,-29}, {11,-1,-15}, {33,-11,-24},
  {73,-16,-69}, {55,0,-88}, {42,-9,-41}, {34,-1,-53}, {24,-4,-27}
};

static Pigment surface(int m, int light, int x, int y, bool land) {
  int texture = grain(x,y) / 22 - 5;
  if (m >= 6 && m <= 8) {
    // Grass clumps and short blades.
    texture += grain(x / 6, y / 2) / 16 - 8;
  } else if (!land && (m == 9 || m == 15)) {
    // Stagger the joints between courses of stone.
    int joint = (x + (y / 5 % 2) * 5) % 11;
    texture += y % 5 == 0 || joint == 0 ? -12 : 3;
  } else if (!land && (m == 10 || m == 13)) {
    texture += (x + y / 4 * 3) % 6 == 0 ? -12 : 2;
  }
  int chroma = clamp(light * 3);
  if (light > 170) chroma = (255 - light) * 3;
  if (m == 7 || m == 8) chroma = clamp(chroma + 30);
  return Pigment{0,0,0}.blend(tones[m],chroma).lit(light + texture);
}

static Pigment sky(int x, int y, int cloud, int style) {
  int horizon = clamp(y * 255 / 209);
  Pigment clear = Pigment{49,96,189}.blend({152,194,249},horizon);
  Pigment mist = {255,255,255};
  if (style == 1) {
    clear = Pigment{53,49,109}.blend({250,129,75},horizon);
    int dx = (x - 604) / 4, dy = (y - 168) / 4;
    int glow = 255 * 720 / (720 + dx*dx + dy*dy);
    clear = clear.blend({255,225,129},glow);
    if ((x-604)*(x-604)+(y-168)*(y-168)<169) clear = {255,250,195};
    mist = Pigment{221,159,180}.blend({255,229,166},horizon);
  } else if (style == 2) {
    clear = Pigment{58,87,135}.blend({196,226,240},horizon);
  }
  return clear.blend(mist,cloud).lit(grain(x,y)/64-2);
}

static Color shade(int sample, int x, int y, int land, int style) {
  int material = sample >> 4;
  if (land && material >= 3 && material <= 5)
    return sky(x,y,(sample-48)*255/47,style).rgb();
  if (land && material == 2) {
    int wave = (sample & 15)*17 + grain(x/11,y)/12 - 10;
    if (style == 1) {
      int distance = __builtin_abs(x-604);
      return Pigment{wave-8,wave-52,wave+5}.blend({255,173,83},clamp(196-distance*5+grain(x,y)/4)).rgb();
    }
    return Pigment{wave-54,wave,wave+78}.rgb();
  }
  int light = (sample & 15) * 17;
  Pigment color = surface(material,light,x,y,land);
  if (style == 1) {
    int sun = clamp(light * 2 - 100);
    color = color.blend({36,24,65},143 - sun/3);
    color.red += sun/5;
    color.green += sun/24;
    color.blue -= sun/8;
    if (!land && (material == 11 || material == 12) && light > 126)
      color = {255,light+18,light/2};
  } else if (style == 2) {
    int frost = light + grain(x/4,y/3)/6;
    if (land && material >= 6 && material <= 8)
      return Pigment{45,62,93}.blend({253,255,255},clamp(frost*2-55)).rgb();
    if (!land && (material == 10 || material == 13) && frost>134)
      return Pigment{96,135,182}.blend({252,255,255},clamp(frost*2-194)).rgb();
    color = color.blend({light-14, light+4, light+29},96);
  }
  return color.rgb();
}

// One sample per column at most, plus a continuation byte every 255 columns.
static unsigned char samples[2048];
static char stops[18000];
extern "C" unsigned char* input() { return samples; }
extern "C" char* output() { return stops; }

extern "C" int render(int size, int width, int y, int land, int style) {
  if (size < 2 || size > 2048 || width <= 0 || width > 1000) return 0;
  char* p = stops;
  int x = 0;
  int scale = land ? width : 1000;
  for (int i = 0; i < size;) {
    int step = samples[i++];
    x += step;
    if (x >= width || i == size) return 0;
    if (step == 255) continue;
    int sample = samples[i++];
    if (p != stops) *p++ = ',';
    *p++ = '#';
    Color rgb = sample ? shade(sample,x*1000/scale,y*1000/scale,land,style) : 0;
    for (int bit = sample ? 20 : 12; bit >= 0; bit -= 4)
      *p++ = "0123456789abcdef"[(rgb >> bit) & 15];
    *p++ = ' ';
    if (x >= 100) *p++ = '0' + x / 100;
    if (x >= 10) *p++ = '0' + (x / 10) % 10;
    *p++ = '0' + x % 10;
    *p++ = '.';
    *p++ = '5';
    *p++ = 'p';
    *p++ = 'x';
  }
  return p - stops;
}
