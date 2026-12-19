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

// Lift the midtones without flattening dark arches or clipping sunlit stone.
static Pigment daylight(Pigment color, int light, int red, int blue, bool land) {
  int level = clamp(light);
  int sun = level * (255 - level) / 560;
  // The hillside has more yellow than the russet timber and roof tiles.
  int grass = land ? clamp((-blue - 8) * 9) * clamp((30 - red) * 12) / 255 : 0;
  int leaf = grass * sun / 255;
  return {
    color.red + sun + (color.red - light) / 3 - leaf / 2,
    color.green + sun + (color.green - light) / 3 + leaf / 2,
    color.blue + sun + (color.blue - light) / 2
  };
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

static Pigment snow(Pigment color, int light, int red, int blue, int x, int y, bool land) {
  Pigment cool = color.blend({45,65,112},60);
  int frost = light + grain(x / 4,y / 3) / 8 - 16;
  if (land) {
    int grass = clamp((-blue + 1) * 14) * clamp((36-red)*9) / 255;
    int cover = grass * clamp((frost - 36) * 4) / 255;
    Pigment snow = Pigment{83,98,129}.blend({245,250,255},clamp(frost * 2 - 69));
    return cool.blend(snow,cover);
  }
  int tiles = clamp((red - 24) * 14) * clamp((12 - blue) * 12) / 255;
  return cool.blend({234,242,252},tiles*clamp((frost-100)*5)/255);
}

// Elevations sampled across the bare hillside, at 32-pixel intervals.
// Feather the edge across rocks, treetops and the distant mountain ridge.
static int skyCoverage(int x, int y) {
  static const unsigned char horizon[] = {
    146, 141, 135, 125, 115, 115, 132, 150, 160, 169, 178,
    184, 193, 198, 208, 211, 216, 219, 224, 214, 209, 198,
    216, 222, 209, 202, 195, 199, 205, 211, 214, 210, 206
  };
  if (y < 100) return 255;
  int i = x / 32;
  int edge = mix(horizon[i], horizon[i+1], (x % 32)*8);
  return clamp(128 + (edge-y)*19);
}

extern "C" Color shade(int light, int red, int blue, int x, int y, int land, int style) {
  int green = light - (3 * red + 2 * blue) / 10;
  Pigment color = {green + red, green, green + blue};
  if (style == 0) color = daylight(color, light, red, blue, land);
  int noise = grain(x, y);
  if (land && style && y < 246) {
    int coverage = skyCoverage(x, y);
    if (coverage) {
      int base = 49 + 103 * y / 209;
      int cloud = clamp(255 * (color.red - base) / (255 - base));
      Pigment skyColor = sky(x, y, cloud, style);
      if (coverage == 255) return skyColor.lit(noise / 85 - 1).rgb();
      Pigment rock = style == 1 ? color.blend({61,35,58},109)
                                : snow(color,light,red,blue,x,y,land);
      return rock.blend(skyColor,coverage).lit(noise / 32 - 4).rgb();
    }
  }
  if (land && !style && y < 192) {
    int skyline = clamp((blue - red + 7) * 9) * clamp((light - 90) * 5) / 255;
    if (y < 95 || (y < 132 && x > 218 && x < 955)) skyline = 255;
    if (skyline == 255) return color.lit(noise / 85 - 1).rgb();
    if (skyline > 0) return color.lit(noise / 32 - 4).rgb();
  }
  if (land && y >= 242 && y < 282 && blue-red>30 && style==1) {
    int distance = __builtin_abs(x-604);
    return color.blend({252,173,83},clamp(196-distance*5+grain(x,y)/4)).rgb();
  }
  int texture = noise/15 - 8;
  if (land && blue < -12 && red < 15) texture += grain(x/3,y/3)/19 - 6;
  if (style == 1) {
    int sun = clamp(light * 2 - 100);
    color = color.blend({36,24,65},143 - sun/3);
    color.red += sun/5;
    color.green += sun/24;
    color.blue -= sun/8;
    if (!land && red > 40 && light > 126)
      color = {255,light+18,light/2};
  } else if (style == 2) {
    color = snow(color,light,red,blue,x,y,land);
  }
  return color.lit(texture).rgb();
}
