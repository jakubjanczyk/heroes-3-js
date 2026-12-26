// Fixed scratch space, flushed to the worklet in batches of vector commands.
// No shared memory, filesystem or runtime libraries.
extern "C" __attribute__((import_module("env"), import_name("flush"))) void flush(int count);
extern "C" __attribute__((import_module("env"), import_name("sine"))) double sine(double angle);
extern "C" __attribute__((import_module("env"), import_name("cosine"))) double cosine(double angle);
static float commands[8192];
static int used;
static unsigned seed;

extern "C" float* buffer() {
  return commands;
}
static void reserve() {
  if (used > 8176) {
    flush(used);
    used = 0;
  }
}
static void emit(double value) {
  commands[used++] = value;
}
static double rnd() {
  seed ^= seed << 13;
  seed ^= seed >> 17;
  seed ^= seed << 5;
  return seed / 4294967296.0;
}
static double root(double x) {
  return __builtin_sqrt(x);
}
