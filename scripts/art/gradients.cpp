#include "light.h"
#include "scenery.h"

using Byte = unsigned char;
static Byte source[1500000];
static char css[7200000];
static unsigned used;
extern "C" Byte *input() { return source; }
extern "C" char *output() { return css; }

struct RowStop {
  unsigned short x1, x2;
  Color color;
  Byte alpha;
  bool transparent;
};

static RowStop rowBuf[1000];

static int landHeight;
static unsigned landRowStart[500];
static unsigned short landRowCount[500];
static unsigned short landX[140000];
static Color landC[140000];
static unsigned landUsed;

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
static Color pigment(int code, int x, int y, bool land, int season) {
  const Byte *rgb = source + 4 + 3 * code;
  int r = rgb[0], g = rgb[1], b = rgb[2];
  int light = (3 * r + 5 * g + 2 * b) / 10;
  return season < 0 ? Color((r << 16) | (g << 8) | b)
                      : shade(light, r - g, b - g, x, y, land, season);
}
static void hex(Color c, Byte alpha) {
  static const char digits[] = "0123456789abcdef";
  put('#');
  int r = (c >> 16) & 255;
  int g = (c >> 8) & 255;
  int b = c & 255;
  if (alpha >= 250 && (r >> 4) == (r & 15) && (g >> 4) == (g & 15) &&
      (b >> 4) == (b & 15)) {
    put(digits[r & 15]);
    put(digits[g & 15]);
    put(digits[b & 15]);
    return;
  }
  for (int shift = 20; shift >= 0; shift -= 4)
    put(digits[(c >> shift) & 15]);
  if (alpha < 250) {
    put(digits[alpha >> 4]);
    put(digits[alpha & 15]);
  }
}

static void beginRow(bool vertical) {
  if (used) put(',');
  text(vertical ? "linear-gradient(180deg," : "linear-gradient(90deg,");
}
static void position(int x) {
  put(' ');
  number(unsigned(x + 1));
  text("px");
}
static void finishRow(int y, bool vertical) {
  if (vertical) {
    text(") ");
    number(unsigned(y));
    text("px 0");
  } else {
    text(") 0 ");
    number(unsigned(y));
    text("px");
  }
}

static void emitColor(const RowStop &s) {
  if (s.transparent) text("#0000");
  else hex(s.color, s.alpha);
}

static void emitBufferedRow(int count, int y, bool vertical) {
  if (!count) return;
  int out = 0;
  for (int k = 0; k < count; k++) {
    const RowStop &cur = rowBuf[k];
    if (out && rowBuf[out - 1].transparent == cur.transparent &&
        (cur.transparent ||
         (rowBuf[out - 1].color == cur.color && rowBuf[out - 1].alpha == cur.alpha))) {
      rowBuf[out - 1].x2 = cur.x2;
    } else {
      rowBuf[out++] = cur;
    }
  }
  beginRow(vertical);
  if (out == 1) {
    emitColor(rowBuf[0]);
    put(',');
    emitColor(rowBuf[0]);
    finishRow(y, vertical);
    return;
  }
  for (int k = 0; k < out; k++) {
    const RowStop &s = rowBuf[k];
    if (k) put(',');
    emitColor(s);
    if (s.x1 != s.x2) {
      position(s.x1);
      position(s.x2);
    } else if (!k || k + 1 == out ||
               (s.x1 - rowBuf[k - 1].x2) != (rowBuf[k + 1].x1 - s.x1)) {
      position(s.x1);
    }
  }
  finishRow(y, vertical);
}

static int landWidth;
static Color landBase[500];

static int colorDiffSq(Color a, Color b) {
  int dr = int((a >> 16) & 255) - int((b >> 16) & 255);
  int dg = int((a >> 8) & 255) - int((b >> 8) & 255);
  int db = int(a & 255) - int(b & 255);
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
}

static Color interpColor(Color a, Color b, int num, int den) {
  if (den <= 0) return a;
  int r = int((a >> 16) & 255);
  int g = int((a >> 8) & 255);
  int bl = int(a & 255);
  int r2 = int((b >> 16) & 255);
  int g2 = int((b >> 8) & 255);
  int b2 = int(b & 255);
  r += (r2 - r) * num / den;
  g += (g2 - g) * num / den;
  bl += (b2 - bl) * num / den;
  return (unsigned(r) << 16) | (unsigned(g) << 8) | unsigned(bl);
}

static int pruneCollinearFast(int count, int tolSq9) {
  if (count <= 2) return count;
  int out = 1;
  for (int k = 1; k < count - 1; k++) {
    const RowStop &prev = rowBuf[out - 1];
    const RowStop &cur = rowBuf[k];
    const RowStop &next = rowBuf[k + 1];
    Color pred = interpColor(prev.color, next.color, cur.x1 - prev.x1, next.x1 - prev.x1);
    if (colorDiffSq(cur.color, pred) > tolSq9) {
      rowBuf[out++] = cur;
    }
  }
  rowBuf[out++] = rowBuf[count - 1];
  return out;
}

static void emitLandRow(int y, int leftX, int rightX) {
  unsigned start = landRowStart[y];
  int count = landRowCount[y];
  if (!count) return;
  int lo = 0;
  for (int k = 0; k < count; k++) {
    if (landX[start + k] <= leftX) lo = k;
    else break;
  }
  int hi = count - 1;
  for (int k = lo; k < count; k++) {
    if (landX[start + k] >= rightX) {
      hi = k;
      break;
    }
  }
  int n = 0;
  for (int k = lo; k <= hi; k++) {
    unsigned short x = landX[start + k];
    rowBuf[n++] = {x, x, landC[start + k], 255, false};
  }
  emitBufferedRow(n, y, false);
}

static void scenery(int y, int height, bool saveLand) {
  const SceneryRow &row = rows[y % 5];
  int n = 0;
  for (int k = 0; k < row.count; k++) {
    int x = row.stops[k];
    Color c = filtered(x, y, height);
    rowBuf[n++] = {static_cast<unsigned short>(x), static_cast<unsigned short>(x), c, 255, false};
  }
  n = pruneCollinearFast(n, 9 * 5 * 5);
  if (saveLand) {
    landRowStart[y] = landUsed;
    landRowCount[y] = 0;
    int rSum = 0, gSum = 0, bSum = 0;
    for (int k = 0; k < n && landUsed < 140000; k++) {
      landX[landUsed] = rowBuf[k].x1;
      landC[landUsed] = rowBuf[k].color;
      landUsed++;
      landRowCount[y]++;
    }
    int step = n > 16 ? n / 16 : 1;
    int samples = 0;
    for (int k = 0; k < n; k += step) {
      Color sc = rowBuf[k].color;
      rSum += (sc >> 16) & 255;
      gSum += (sc >> 8) & 255;
      bSum += sc & 255;
      samples++;
    }
    landBase[y] = samples
      ? (unsigned(rSum / samples) << 16) | (unsigned(gSum / samples) << 8) | unsigned(bSum / samples)
      : 0;
  }
  emitBufferedRow(n, y, false);
}

static unsigned renderCore(unsigned length, int height, int land, int season,
                           int drawingWidth, int backgroundWidth, bool vertical) {
  if (length < 772 || length > sizeof source || height < 1 || height > 1000)
    return 0;
  if (backgroundWidth < 0 || backgroundWidth > 1000) return 0;
  used = 0;
  unsigned i = 4 + 3 * 256;
  unsigned end = source[0] | (source[1] << 8) | (source[2] << 16) |
                 (unsigned(source[3]) << 24);
  if (end < i || end > length)
    return 0;
  if (drawingWidth < 0 || drawingWidth > 1000 || (drawingWidth && (length - end) % 2))
    return 0;
  unsigned color = end, colorEnd = drawingWidth ? (length + end) / 2 : length;
  unsigned alpha = colorEnd;
  if (backgroundWidth) {
    for (unsigned j = color; j < colorEnd; ++j)
      if (!source[j] || (drawingWidth && source[alpha + j - color] < 250)) {
        backgroundWidth = 0;
        break;
      }
  }
  bool saveLand = land && backgroundWidth && !vertical && height <= 500;
  if (saveLand) {
    landHeight = height;
    landWidth = backgroundWidth;
    landUsed = 0;
  }
  if (drawingWidth && season == 0)
    season = -1;
  for (int y = height - 1; y >= 0; --y) {
    if (i + 2 > end)
      return 0;
    int count = source[i] + 256 * source[i + 1];
    i += 2;
    if (backgroundWidth) {
      rows[y % 5].count = 0;
      if (!count) return 0;
    } else if (!count) {
      continue;
    }
    int x = 0;
    int n = 0;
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
      int code = source[color++];
      Color c = land && drawingWidth && season >= 0
        ? pigment(code, x * 1000 / drawingWidth, y * 468 / height, land, season)
        : pigment(code, vertical ? y : x, vertical ? x : y, land, season);
      if (backgroundWidth) {
        if (x >= backgroundWidth || (k && !delta) || (!k && x)) return 0;
        rows[y % 5].add(x, c);
        continue;
      }
      Byte op = drawingWidth ? source[alpha++] : 255;
      rowBuf[n++] = {
        static_cast<unsigned short>(x),
        static_cast<unsigned short>(x),
        c,
        code ? op : Byte(0),
        code == 0
      };
    }
    if (backgroundWidth) {
      if (x != backgroundWidth - 1) return 0;
      if (y + 2 < height) scenery(y + 2, height, saveLand);
      continue;
    }
    emitBufferedRow(n, y, vertical);
  }
  if (backgroundWidth) {
    if (height > 1) scenery(1, height, saveLand);
    scenery(0, height, saveLand);
  }
  return i == end && color == colorEnd && used < sizeof css ? used : 0;
}

extern "C" unsigned render(unsigned length, int height, int land, int season,
                           int drawingWidth, int backgroundWidth) {
  return renderCore(length, height, land, season, drawingWidth, backgroundWidth, false);
}

extern "C" unsigned renderVertical(unsigned length, int height, int land, int season,
                                   int drawingWidth, int backgroundWidth) {
  return renderCore(length, height, land, season, drawingWidth, backgroundWidth, true);
}

extern "C" unsigned renderLandBase() {
  if (landHeight <= 1) return 0;
  used = 0;
  text("linear-gradient(180deg");
  const int steps = 20;
  for (int s = 0; s <= steps; s++) {
    int y = s * (landHeight - 1) / steps;
    put(',');
    hex(landBase[y], 255);
    put(' ');
    number(unsigned(s * 100 / steps));
    put('%');
  }
  put(')');
  return used < sizeof css ? used : 0;
}

extern "C" unsigned renderLandTile(int firstY, int lastY, int leftX, int rightX) {
  if (landHeight <= 0 || landUsed == 0) return 0;
  if (firstY < 0) firstY = 0;
  if (lastY > landHeight) lastY = landHeight;
  if (firstY >= lastY) return 0;
  used = 0;
  // Building cards display tiles scaled down, so every second filtered row suffices.
  int lastEmitted = -1;
  for (int y = lastY - 1; y >= firstY; y -= 2) {
    emitLandRow(y, leftX, rightX);
    lastEmitted = y;
  }
  if (lastEmitted != firstY) {
    emitLandRow(firstY, leftX, rightX);
  }
  return used < sizeof css ? used : 0;
}
