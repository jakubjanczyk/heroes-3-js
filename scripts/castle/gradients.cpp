#include "light.h"
#include "plumage.h"

using Byte = unsigned char;
static Byte source[1500000];
static char css[7200000];
static unsigned used;
extern "C" Byte *input() { return source; }
extern "C" char *output() { return css; }

static void put(char c) {
  if (used < sizeof css)
    css[used++] = c;
}
static void text(const char *s) {
  while (*s)
    put(*s++);
}
static void number(unsigned v) {
  if (v >= 10)
    number(v / 10);
  put('0' + v % 10);
}
static void pigment(int code, int x, int y, bool land, int season) {
  if (!code) {
    text("#0000");
    return;
  }
  const Byte *rgb = source + 4 + 3 * code;
  int r = rgb[0], g = rgb[1], b = rgb[2];
  int light = (3 * r + 5 * g + 2 * b) / 10;
  auto c = season < 0 ? Color((r << 16) | (g << 8) | b)
                      : shade(light, r - g, b - g, x, y, land, season);
  if (season == -2)
    c = plumageColor(x, y, light);
  put('#');
  for (int shift = 20; shift >= 0; shift -= 4)
    put("0123456789abcdef"[(c >> shift) & 15]);
}

// Each row contains an ordered list of gradient stops. A straight run
// between adjacent stops needs no extra samples or explicit positions.
extern "C" unsigned render(unsigned length, int height, int land, int season, int drawingWidth) {
  if (length < 772 || length > sizeof source || height < 1 || height > 500)
    return 0;
  used = 0;
  unsigned i = 4 + 3 * 256;
  unsigned end = source[0] | (source[1] << 8) | (source[2] << 16) |
                 (unsigned(source[3]) << 24);
  if (end < i || end > length)
    return 0;
  // Detailed drawings store an opacity byte per stop after the palette indices.
  // Their daylight colours are already lit. Other seasons use town coordinates.
  if (drawingWidth < 0 || drawingWidth > 1000 || (drawingWidth && (length - end) % 2))
    return 0;
  unsigned color = end, colorEnd = drawingWidth ? (length + end) / 2 : length;
  unsigned alpha = colorEnd;
  if (drawingWidth && season == 0)
    season = -1;
  for (int y = height - 1; y >= 0; --y) {
    if (i + 2 > end)
      return 0;
    int count = source[i] + 256 * source[i + 1];
    i += 2;
    if (!count)
      continue;
    if (used)
      put(',');
    text("linear-gradient(90deg,");
    int x = 0;
    for (int k = 0; k < count; k++) {
      if (i >= end || color >= colorEnd)
        return 0;
      int delta = source[i++];
      if (delta == 255) {
        if (i + 2 > end)
          return 0;
        delta = source[i] + 256 * source[i + 1];
        i += 2;
      }
      x += delta;
      if (x >= (drawingWidth ? drawingWidth : 1000))
        return 0;
      if (k)
        put(',');
      int code = source[color++];
      if (land && drawingWidth && season >= 0)
        pigment(code, x * 1000 / drawingWidth, y * 468 / height, land, season);
      else
        pigment(code, x, y, land, season);
      if (drawingWidth) {
        unsigned opacity = source[alpha++];
        if (code && opacity < 250) {
          put("0123456789abcdef"[opacity >> 4]);
          put("0123456789abcdef"[opacity & 15]);
        }
      }
      if (!k || k + 1 == count || i >= end || delta >= 255 || delta != source[i]) {
        put(' ');
        number(x);
        text(".5px");
      }
    }
    text(") 0 ");
    number(y);
    text("px");
  }
  return i == end && color == colorEnd && used < sizeof css ? used : 0;
}
