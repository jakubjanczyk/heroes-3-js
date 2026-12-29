// Neighbouring gradients have different stops. Interpolate between them so
// the vertical filter can compare colours at the same horizontal position.
struct SceneryRow {
  Pigment pixel[1000];
  unsigned short stops[1000];
  int count;

  void add(int x, Color c) {
    Pigment next{int(c >> 16), int((c >> 8) & 255), int(c & 255)};
    if (count) {
      int prev = stops[count - 1];
      for (int j = prev + 1; j < x; ++j) {
        pixel[j] = pixel[prev].blend(next, 255 * (j - prev) / (x - prev));
        // Long sky gradients need a few interior samples to follow the clouds above and below.
        if (j % 12 == 0 && j - prev >= 6 && x - j >= 6)
          stops[count++] = j;
      }
    }
    pixel[x] = next;
    stops[count++] = x;
  }
};

// Hold just two neighbours on each side of the row being drawn.
static SceneryRow rows[5];

static Color filtered(int x, int y, int height) {
  Pigment center = rows[y % 5].pixel[x];
  int weight = 6;
  Pigment sum{6 * center.red, 6 * center.green, 6 * center.blue};
  for (int k = -2; k <= 2; k++) {
    if (!k || y + k < 0 || y + k >= height) continue;
    Pigment p = rows[(y + k) % 5].pixel[x];
    // Downweight distant colours to preserve roof edges and mountain silhouettes.
    int d = __builtin_abs(p.red - center.red) + __builtin_abs(p.green - center.green)
            + __builtin_abs(p.blue - center.blue);
    if (d >= 130) continue;
    int w = (__builtin_abs(k) == 1 ? 7 : 3) * (130 - d) / 130;
    weight += w;
    sum.red += p.red * w;
    sum.green += p.green * w;
    sum.blue += p.blue * w;
  }
  return Pigment{sum.red / weight, sum.green / weight, sum.blue / weight}.rgb();
}
