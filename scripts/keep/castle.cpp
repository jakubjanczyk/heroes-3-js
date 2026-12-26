#include "paint.h"

// All dimensions use the same local coordinates as the 262 by 182 keep.
// Each drawing operation starts with a verb and has a fixed number of arguments.
void box(int c, double x, double y, double w, double h) {
  reserve();
  emit(0);
  emit(c);
  emit(x);
  emit(y);
  emit(w);
  emit(h);
}
void quad(int c, double x, double y, double u, double v, double a, double b, double p, double q) {
  reserve();
  emit(1);
  emit(c);
  emit(x);
  emit(y);
  emit(u);
  emit(v);
  emit(a);
  emit(b);
  emit(p);
  emit(q);
}
void triangle(int c, double x, double y, double u, double v, double a, double b) {
  quad(c, x, y, u, v, a, b, a, b);
}
void rule(int c, double w, double x, double y, double u, double v) {
  reserve();
  emit(2);
  emit(c);
  emit(w);
  emit(x);
  emit(y);
  emit(u);
  emit(v);
}
void shade(int c, double start, double end, double x, double y, double w, double h, int vertical) {
  reserve();
  emit(3);
  emit(c);
  emit(start);
  emit(end);
  emit(x);
  emit(y);
  emit(w);
  emit(h);
  emit(vertical);
}
void face(double x, double y, double slope) {
  reserve();
  emit(4);
  emit(x);
  emit(y);
  emit(slope);
}
void pop() {
  reserve();
  emit(5);
}
void dots(int c) {
  reserve();
  emit(6);
  emit(c);
}
void dab(double x, double y, double w, double h) {
  reserve();
  emit(7);
  emit(x);
  emit(y);
  emit(w);
  emit(h);
}
void fill() {
  reserve();
  emit(8);
}
double minOf(double a, double b) {
  return a < b ? a : b;
}

int tone(int rgb, int delta) {
  int r = int(minOf(255, (rgb >> 16) + delta));
  int g = int(minOf(255, ((rgb >> 8) & 255) + delta));
  int b = int(minOf(255, (rgb & 255) + delta));
  return (r << 16) | (g << 8) | b;
}

// Travertine courses, staggered joints, worn edges and fine broken highlights.
void stone(double x, double y, double w, double h) {
  box(0x887057, x, y, w, h);
  double v = y;
  while (v < y + h - 0.1) {
    double span = minOf(y + h - v, 2.4 + rnd() * 2.2);
    double u = x;
    while (u < x + w - 0.1) {
      double len = minOf(x + w - u, (u == x ? 0.48 : 1) * (4 + rnd() * 6.5));
      int base = rnd() < 0.26 ? 0xc0ad98 : 0xe7be8a;
      int light = int(rnd() * 8) * 7 - 21;
      box(tone(base, light), u, v, len - 0.3, span - 0.38);
      box(tone(base, light + 38), u + 0.12, v, len * (0.5 + rnd() * 0.5), 0.56);
      if (rnd() < 0.33) box(0x906e51, u + 0.2, v + span - 0.85, len * 0.52, 0.46);
      u += len;
    }
    v += span;
  }
  for (int side = 0; side < 2; side++) {
    dots(side ? 0xffedcd : 0x916c49);
    int count = int(w * h * 0.119);
    for (int i = 0; i < count; i++)
      dab(x + rnd() * (w - 1), y + rnd() * (h - 0.6), 0.33 + rnd() * 1.04, 0.32 + rnd() * 0.68);
    fill();
  }
}

void cornice(double x, double y, double w) {
  shade(0x180f1b, 0.85, 0, x, y, w, 4.7, 1);
  box(0x563c31, x - 0.45, y - 1.6, w + 0.9, 2.22);
  box(0xd0b28f, x - 0.65, y - 1.9, w + 1.3, 1.8);
  box(0xffefd7, x - 0.7, y - 2, w + 1.4, 0.78);
}
void parapet(double w, int count) {
  double step = w / count;
  shade(0x140e1c, 0.94, 0.0, 1.4, 13, w - 2.8, 17, 1);
  stone(0, 6, w, 7);
  for (int i = 0; i < count; i++) {
    double x = i * step;
    double m = step * 0.64;
    box(0x624a3d, x, 0, m, 7.2);
    box(0xe4c6a9, x, 0, m - 1.25, 7.1);
    box(0xfff0d7, x, 0, m, 0.9);
    box(0x90735d, x, 3.55, m, 0.56);
    box(0xc39568, x + 0.8, 1.48, m * 0.42, 1.8);
    quad(0x3c2a29, x + 1.4, 13, x + m + 4, 13, x + m + 1, 19.5, x + 1.4, 22);
    box(0x30222a, x + 1.7, 13, m - 0.3, 8.2);
    box(0x725441, x + 1.6, 13, m - 1.5, 7.6);
    box(0xc8a481, x + 1.4, 13, m - 2.1, 6.6);
    box(0x997258, x + 1.5, 14, m - 2, 2);
    box(0xeed6aa, x + 1.48, 18.9, m - 2.1, 0.85);
    box(0x9c7d68, x + 1.75, 20, m - 3, 1.85);
    box(0xebd2a7, x + 1.75, 20.8, m - 3.1, 0.75);
  }
  cornice(0, 13, w);
}

// Wedge-shaped blocks around a semicircular opening.
void ring(double x, double y, double r, double thickness, int blocks) {
  for (int i = 0; i < blocks; i++) {
    double a = 3.141592653589793 * i / blocks;
    double b = 3.141592653589793 * (i + 0.965) / blocks;
    double outer = r + thickness + (i * 2 == blocks - 1 ? thickness * 0.24 : 0);
    int c = tone(0xd0b292, int(rnd() * 56) - 17);
    quad(c, x - r * cosine(a), y - r * sine(a), x - outer * cosine(a), y - outer * sine(a),
         x - outer * cosine(b), y - outer * sine(b), x - r * cosine(b), y - r * sine(b));
    rule(0xffedc4, 0.7, x - outer * cosine(a), y - outer * sine(a), x - outer * cosine(b),
         y - outer * sine(b));
  }
}
void slit(double x, double y, double w, double h) {
  double r = w / 2;
  box(0x705038, x - r - 1, y, w + 2, h);
  box(0xc39560, x - r - 2, y, 1.1, h);
  rule(0x553623, 0.86, x - r - 2, y, x, y - 4);
  rule(0x704734, 0.86, x + r + 2, y, x, y - 4);
  box(0x1d1920, x - r, y, w, h);
  triangle(0x261d1e, x - r, y, x, y - 2.4, x + r, y);
  rule(0x835f49, 1, x - r - 1, y, x, y - 3);
  rule(0xffe1ad, 0.9, x + r + 0.7, y, x, y - 3);
  box(0xffedc1, x + r, y, 1, h);
  box(0x5f4636, x - r - 1.6, y + h, w + 3.2, 1.4);
  box(0xffdbac, x - r - 1.6, y + h - 0.45, w + 3.2, 0.8);
}
void quoin(double x, double y, double h) {
  for (double v = y; v < y + h - 2; v += 5.2) {
    double w = 4.2 + rnd() * 2.2;
    box(0x8d6853, x, v, w, 5.1);
    box(tone(0xc8ac8f, int(rnd() * 52) - 12), x, v, w - 0.55, 4.54);
    box(0xffeac7, x, v, w, 0.64);
    box(0xffdba8, x, v, 0.61, 4.1);
  }
}
void tower(double x, double y, double w, double depth, double h, int rear) {
  face(x + w, y - w * 0.045, 0.32);
  stone(-2, 6, depth + 1, h - 12);
  parapet(depth, 2);
  slit(depth * 0.47, 38, 2.7, 14);
  shade(0x171323, 0.84, 0.64, 0, 0, depth + 1, h - 5, 0);
  pop();
  face(x, y, -0.045);
  stone(2, 7, w - 4, h - 7);
  quoin(2, 16, h - 19);
  shade(0x452315, 0.81, 0, 2, 18, 2.4, h - 20, 0);
  quoin(w - 7.8, 16, h - 19);
  shade(0xffe4b7, 0.18, 0, 3, 7, w - 6, h - 7, 0);
  shade(0x39211b, 0, 0.13, 2, 7, w - 4, h - 7, 1);
  parapet(w, rear ? 6 : 5);
  shade(0x231422, 0, 0.32, w - 5, 13, 4, h - 13, 0);
  if (rear) {
    slit(w * 0.39, 42, 4, 16);
    slit(w * 0.61, 42, 4, 16);
    for (int i = -1; i <= 1; i++) slit(w * 0.5 + i * 7, 77, 3.4, 13);
    cornice(12, 68, w - 24);
    for (int i = 0; i < 2; i++) {
      double u = 14 + i * (w - 29);
      box(0x52311c, u, 62, 3, 7);
      box(0xd8af6a, u, 61, 1.3, 6);
      box(0x493524, u, 60, 2.4, 2.5);
    }
  } else {
    slit(w * 0.5, 41, 4.6, 16);
    shade(0x392218, 0, 0.58, 2, h - 34, w - 3, 34, 1);
    shade(0x261726, 0, 0.81, 0.63 * w, 61, 0.37 * w, h - 61, 0);
    cornice(1, h - 9, w - 1);
  }
  pop();
}

void archway() {
  double x = 127;
  double y = 144;
  double r = 14;
  box(0x1e1215, x - r, y, r * 2, 35);
  for (int i = 0; i < 24; i++) {
    double a = 3.141592653589793 * i / 24;
    double b = 3.141592653589793 * (i + 1) / 24;
    triangle(0x1e1215, x, y + 1, x - r * cosine(a), y - r * sine(a), x - r * cosine(b),
             y - r * sine(b));
  }
  for (int i = -3; i <= 3; i++) {
    double u = x + i * 3.84;
    double top = y - root(r * r - i * i * 3.84 * 3.84);
    box(0x5c3619, u - 1.1, top, 2.1, 177 - top);
    box(0xd38f46, u - 1.05, top, 0.65, 176 - top);
  }
  for (int i = 0; i < 7; i++) {
    double v = y - 7 + i * 6.4;
    double span = i ? 14 : 12;
    box(0x382117, x - span, v, span * 2, 2.55);
    box(0xa3672c, x - span, v, span * 2, 1.77);
    box(0xdaa052, x - span, v, span * 2, 0.58);
    for (int j = -3; j <= 3; j++) box(0x543017, x + 3.84 * j - 0.31, v + 0.65, 0.83, 0.82);
  }
  shade(0x0b0917, 0.83, 0.04, 113, 139, 27, 17, 1);
  shade(0x100812, 0.87, 0.0, 113, 143, 12, 34, 0);
  for (int d = -1; d <= 1; d += 2) {
    double left = d < 0 ? x - 22 : x + 14;
    stone(left, y, 8, 35);
    box(0x70462c, left + 1.4, y, 1, 33);
    box(0xffebc3, left + 3.4, y, 1.2, 33);
    box(0x76513a, left + 5.4, y, 1.2, 33);
    cornice(left - 0.45, y + 1, 9);
    cornice(left - 0.45, y + 28, 9);
  }
  shade(0x27131a, 0.65, 0, 104, 144, 14, 33, 0);
  shade(0x27131a, 0.45, 0, 143, 144, 14, 33, 0);
  ring(x, y, r, 1.6, 17);
  ring(x, y, r + 2.6, 5.1, 17);
  for (int i = 0; i < 24; i++) {
    double a = i * 3.141592653589793 / 24;
    double b = (i + 1) * 3.141592653589793 / 24;
    rule(0x47312b, 0.85, x - 22 * cosine(a), y - 22 * sine(a), x - 22 * cosine(b),
         y - 22 * sine(b));
  }
  box(0x604636, 104, 178, 46, 2);
  box(0xffe6bc, 104, 177, 46, 1.4);
  box(0xb39472, 101, 180, 51, 1.4);
}

void pennant(double x, double y) {
  face(x, y, 0);
  for (int side = -1; side <= 1; side += 2) {
    double e = side * 10;
    quad(0x382638, 2, 2, e + 2, 2, e + 2, 58, 2, 50);
    quad(0xffc446, 0, 0, e, 0, e, 56, 0, 48);
    quad(0x151545, 0, 0, e * 0.94, 0, e * 0.94, 54.4, 0, 46.6);
    quad(0x203894, 0, 0, e * 0.87, 0, e * 0.87, 53, 0, 46.6);
    shade(0x6773ff, 0, 0.44, side < 0 ? -8 : 0, 1, 8, 46, 0);
    shade(0x080220, 0.73, 0, side < 0 ? -9 : 6, 1, 3, 49, 0);
    // Folded golden wings and tail feathers.
    for (int j = 0; j < 4; j++) {
      double u = (8.6 - j * 0.64) * side;
      triangle(0xffcb43, side * 0.7, 23 + j * 0.6, u, 15 + j * 2.33, u * 0.72, 21 + j * 1.56);
      rule(0xffe57a, 0.71, side * 1.61, 23 + j * 0.3, u, 16 + j * 2.26);
    }
    triangle(0xffc939, 0, 24, side * 4, 32, 0, 29);
    rule(0xe9a526, 0.73, 0, 25, side * 5, 28);
    box(0xfee495, side * 7.7 - 0.7, -2, 1.5, 4);
  }
  box(0xffbd36, -1.2, 19, 2.4, 8);
  for (int i = 0; i < 7; i++) rule(0xc9993a, 0.48, -1.3, 21 + i, 1.3, 21 + i);
  triangle(0xffe47a, -1.5, 19, -1, 16, 3.4, 18);
  box(0x47311c, 0, 17, 0.72, 0.72);
  for (int i = 0; i < 6; i++) {
    shade(0x090d30, 0.36, 0, -8, 3 + i * 6, 16, 2, 1);
  }
  triangle(0xffdb65, -1.5, 26, 1.55, 26, 0, 35);
  shade(0x110b24, 0.86, 0, -9, 0, 18, 8, 1);
  box(0x30202a, -15, -2, 30, 3);
  box(0xe4a139, -15, -2, 30, 1.7);
  box(0xffeb88, -15, -2, 30, 0.64);
  for (int d = -1; d <= 1; d += 2) {
    box(0x805024, 14 * d - 1.7, -3.3, 3.5, 4.2);
    box(0xffdd74, 14 * d - 1.4, -3.4, 2.6, 2.8);
  }
  pop();
}

void cypress(double x, double y, double h) {
  box(0x37231c, x - 1, y - h, 2, h);
  triangle(0x1c2616, x, y - h, x - h * 0.145, y - 4, x + h * 0.15, y - 4);
  for (int shade = 0; shade < 4; shade++) {
    int c = shade == 0 ? 0x0e1717 : shade == 1 ? 0x172b1e : shade == 2 ? 0x2d401e : 0x55642d;
    dots(c);
    for (int i = 0; i < 55; i++) {
      double t = rnd();
      double w = h * 0.132 * root(t);
      double dx = (rnd() * 1.75 - 0.65 - 0.24 * shade) * w;
      dab(x + dx, y - h + t * (h - 5), 0.63 + rnd() * 1.36, 0.73 + rnd() * 2.4);
    }
    fill();
  }
}

void scrub(double x, double y, double r) {
  for (int layer = 0; layer < 5; layer++) {
    int c = layer == 0   ? 0x353018
            : layer == 1 ? 0x5e5819
            : layer == 2 ? 0x91801e
            : layer == 3 ? 0xab9426
                         : 0xe1c539;
    dots(c);
    for (int i = 0; i < 42 - 9 * layer; i++) {
      double a = rnd() * 6.283;
      double s = rnd() * r;
      dab(x + cosine(a) * s - 0.48 * layer, y + s * sine(a) * 0.63 - layer * 0.79, 1.15 + rnd(),
          0.89 + rnd() * 1.03);
    }
    fill();
  }
}

void walls() {
  face(1, 105, -0.1);
  stone(0, 7, 30, 65);
  parapet(29, 4);
  shade(0x27182b, 0.25, 0.85, 0, 7, 30, 66, 0);
  pop();
  face(232, 98, 0.37);
  stone(0, 7, 28, 58);
  parapet(28, 4);
  shade(0x221829, 0.87, 0.44, 0, 0, 28, 65, 0);
  pop();
  face(59, 73, 0);
  stone(1, 7, 138, 88);
  parapet(138, 17);
  shade(0x23172a, 0.31, 0.79, 0, 4, 138, 59, 1);
  pop();
}
void entrance() {
  face(57, 91, -0.034);
  stone(0, 5, 129, 84);
  shade(0x2c1810, 0, 0.51, 0, 72, 129, 17, 1);
  parapet(129, 16);
  shade(0x492c21, 0.51, 0, 0, 13, 22, 70, 0);
  for (int d = -1; d <= 1; d += 2) {
    double x = 70 + d * 25;
    quoin(x - 2, 16, 67);
    cornice(x - 2, 67, 7);
  }
  pop();
  shade(0x281624, 0, 0.59, 181, 101, 12, 71, 0);
  shade(0x24101c, 0.48, 0, 104, 111, 46, 16, 1);
  archway();
  pennant(83, 103);
  pennant(167, 100);
}
extern "C" void castle() {
  seed = 271828;
  used = 0;
  quad(0x645135, 3, 164, 252, 159, 201, 178, 4, 179);
  walls();
  tower(94, 4, 67, 15, 104, 1);
  tower(20, 43, 46, 15, 134, 0);
  tower(179, 34, 45, 15, 141, 0);
  entrance();
  cypress(22, 177, 50);
  cypress(43, 179, 33);
  cypress(206, 175, 53);
  cypress(218, 173, 29);
  for (int i = 0; i < 6; i++) scrub(46 + i * 10, 178, 2.9 + rnd() * 1.8);
  for (int i = 0; i < 10; i++) {
    scrub(6 + i * 6, 176 + rnd() * 2, 3 + rnd() * 2);
    scrub(185 + i * 7.5, 177 - i * 1.49, 6 + rnd() * 3);
  }
  flush(used);
}
