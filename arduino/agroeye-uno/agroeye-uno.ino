// AgroEye: อ่านเซนเซอร์ทุกตัวแล้วส่งเข้าแอปทาง USB บรรทัดละชุด ทุก 2 วินาที
// ตัวอย่าง: AE1;PH=6.2;SM=31.0;ST=27.4;EC=210;N=12;P=8;K=60;SAL=115;CAP=412;RES=530;AT=29.0;AH=64;*5C
// ท้ายบรรทัดหลัง * คือผลรวมตรวจความถูกต้อง (XOR ของทุกตัวอักษรก่อน *)
// เซนเซอร์ที่ไม่ได้ต่อหรืออ่านพลาดจะไม่มีในบรรทัด ไม่ส่งเลขแทน
//
// ต่อสาย (ถอด USB ก่อนต่อทุกครั้ง)
//   MAX485: RO→D2  DI→D3  RE และ DE→D4  VCC→5V  GND→GND
//   CM-8in1: แดง→5V  ดำ→GND  เหลือง→A  เขียว→B
//   DHT11: ขาข้อมูล→D5  ไฟ→5V  GND→GND
//   ความชื้น Capacitive: AOUT→A0  VCC→5V  GND→GND
//   แผงสีฟ้าของก้ามปู: AO→A1  VCC→D7  GND→GND
// ไม่ต้องลงไลบรารีเพิ่ม
// Serial Monitor: 115200 baud

#include <SoftwareSerial.h>

// ---------- ตั้งค่าตรงนี้ ----------
// ใส่ 1 = ต่ออยู่, 0 = ไม่ได้ต่อ (ขาอ่านแอนะล็อกที่ลอยอยู่จะได้เลขมั่ว จึงต้องบอกบอร์ด)
#define HAS_SOIL_8IN1 0
#define HAS_CAPACITIVE 1
#define HAS_RESISTIVE 1
#define HAS_DHT11 1

// ค่าจาก find-sensor ตอนนี้เป็นค่าเดาจากคู่มือรุ่นใกล้เคียง (CWT) ยังไม่ยืนยันกับ CM-8in1
const long SOIL_BAUD = 4800;
const byte SOIL_ADDRESS = 1;
const byte SOIL_FUNCTION = 0x03;

// ช่องไหนคือค่าอะไร ช่องที่ยังไม่รู้ให้ลบบรรทัดออก
struct SoilField { const char *name; byte reg; byte decimals; bool isSigned; };
const SoilField SOIL_FIELDS[] = {
  { "SM", 0, 1, false },   // ความชื้นดิน %
  { "ST", 1, 1, true },    // อุณหภูมิดิน องศา
  { "EC", 2, 0, false },   // µS/cm
  { "PH", 3, 1, false },
  { "N", 4, 0, false },    // mg/kg ค่าประมาณ ห้ามใช้คำนวณปุ๋ย
  { "P", 5, 0, false },
  { "K", 6, 0, false },
  { "SAL", 7, 0, false },
};
// -----------------------------------

const byte PIN_RO = 2;
const byte PIN_DI = 3;
const byte PIN_DIR = 4;
const byte PIN_DHT = 5;
const byte PIN_RESISTIVE_POWER = 7;
const byte PIN_CAPACITIVE = A0;
const byte PIN_RESISTIVE = A1;
const unsigned int REPLY_TIMEOUT_MS = 300;
const unsigned int SEND_EVERY_MS = 2000;  // DHT11 อ่านถี่กว่า 1 วินาทีไม่ได้

const byte FRAME_GAP_MS = 20;  // เว้นให้เซนเซอร์ตอบจบก่อนถามใหม่ ไม่อย่างนั้นสัญญาณชนกัน

SoftwareSerial bus(PIN_RO, PIN_DI);
byte checksum;

// พิมพ์พร้อมสะสมผลรวมตรวจความถูกต้อง
void out(char c) { Serial.write(c); checksum ^= c; }
void out(const char *text) { while (*text) out(*text++); }

void sendValue(const char *name, long value, byte decimals) {
  char digits[12];
  out(name);
  out('=');
  if (value < 0) { out('-'); value = -value; }
  ltoa(decimals ? value / 10 : value, digits, 10);
  out(digits);
  if (decimals) { out('.'); out('0' + value % 10); }
  out(';');
}

unsigned int crc16(const byte *data, byte length) {
  unsigned int crc = 0xFFFF;
  for (byte i = 0; i < length; i++) {
    crc ^= data[i];
    for (byte bit = 0; bit < 8; bit++) crc = (crc & 1) ? (crc >> 1) ^ 0xA001 : crc >> 1;
  }
  return crc;
}

bool readRegister(unsigned int reg, unsigned int &value) {
  byte ask[8] = { SOIL_ADDRESS, SOIL_FUNCTION, highByte(reg), lowByte(reg), 0, 1 };
  unsigned int crc = crc16(ask, 6);
  ask[6] = lowByte(crc);
  ask[7] = highByte(crc);
  delay(FRAME_GAP_MS);
  while (bus.available()) bus.read();
  digitalWrite(PIN_DIR, HIGH);
  delayMicroseconds(100);
  bus.write(ask, 8);
  digitalWrite(PIN_DIR, LOW);

  byte reply[7];
  byte got = 0;
  unsigned long start = millis();
  while (millis() - start < REPLY_TIMEOUT_MS && got < 7) {
    if (!bus.available()) continue;
    byte incoming = bus.read();
    if (got == 0 && incoming != SOIL_ADDRESS) continue;
    reply[got++] = incoming;
  }
  if (got < 7 || reply[1] != SOIL_FUNCTION || reply[2] != 2) return false;
  crc = crc16(reply, 5);
  if (reply[5] != lowByte(crc) || reply[6] != highByte(crc)) return false;
  value = word(reply[3], reply[4]);
  return true;
}

void sendSoil() {
  for (byte i = 0; i < sizeof(SOIL_FIELDS) / sizeof(SOIL_FIELDS[0]); i++) {
    unsigned int raw;
    bool ok = readRegister(SOIL_FIELDS[i].reg, raw) || readRegister(SOIL_FIELDS[i].reg, raw);
    if (!ok) {
      if (i == 0) return;  // ไม่ตอบตั้งแต่ช่องแรก ไม่ต้องรอช่องที่เหลือ
      continue;
    }
    long value = SOIL_FIELDS[i].isSigned ? (long)(int)raw : (long)raw;
    sendValue(SOIL_FIELDS[i].name, value, SOIL_FIELDS[i].decimals);
  }
}

int averageAnalog(byte pin) {
  long sum = 0;
  analogRead(pin);  // ทิ้งค่าแรกหลังสลับขา
  for (byte i = 0; i < 10; i++) { sum += analogRead(pin); delay(5); }
  return sum / 10;
}

// ความกว้างของสัญญาณ HIGH (µs) คืน 0 ถ้าไม่มีสัญญาณ pulseIn นับด้วยรอบคำสั่ง จึงใช้ได้ตอนปิด interrupt
unsigned int highPulse() {
  return pulseIn(PIN_DHT, HIGH, 1000);
}

// DHT11: 40 บิต คือ ความชื้น 2 ไบต์ อุณหภูมิ 2 ไบต์ ผลรวม 1 ไบต์
void sendDht() {
  byte data[5] = { 0, 0, 0, 0, 0 };
  pinMode(PIN_DHT, OUTPUT);
  digitalWrite(PIN_DHT, LOW);
  delay(20);
  pinMode(PIN_DHT, INPUT_PULLUP);
  delayMicroseconds(40);

  bool ok = true;
  noInterrupts();
  if (!highPulse()) ok = false;  // สัญญาณตอบรับ 80 µs
  for (byte i = 0; ok && i < 40; i++) {
    unsigned int width = highPulse();
    if (width == 0) ok = false;
    data[i / 8] = data[i / 8] << 1 | (width > 48);  // 0 = ราว 27 µs, 1 = ราว 70 µs
  }
  interrupts();
  if (!ok || data[4] != (byte)(data[0] + data[1] + data[2] + data[3])) return;
  if (data[0] == 0 && data[2] == 0) return;
  long tenths = data[2] * 10L + (data[3] & 0x7F);
  sendValue("AT", data[3] & 0x80 ? -tenths : tenths, 1);
  sendValue("AH", data[0], 0);
}

void setup() {
  pinMode(PIN_DIR, OUTPUT);
  digitalWrite(PIN_DIR, LOW);
  pinMode(PIN_RESISTIVE_POWER, OUTPUT);
  digitalWrite(PIN_RESISTIVE_POWER, LOW);
  Serial.begin(115200);
  bus.begin(SOIL_BAUD);
  delay(2000);
}

void loop() {
  unsigned long start = millis();
  checksum = 0;
  out("AE1;");
#if HAS_SOIL_8IN1
  sendSoil();
#endif
#if HAS_CAPACITIVE
  sendValue("CAP", averageAnalog(PIN_CAPACITIVE), 0);  // ค่าดิบ 0–1023 ยิ่งต่ำยิ่งชื้น
#endif
#if HAS_RESISTIVE
  digitalWrite(PIN_RESISTIVE_POWER, HIGH);  // จ่ายไฟเฉพาะตอนอ่าน ก้านจะได้ไม่ขึ้นสนิมเร็ว
  delay(50);
  sendValue("RES", averageAnalog(PIN_RESISTIVE), 0);  // ค่าดิบ 0–1023 ยิ่งต่ำยิ่งชื้น
  digitalWrite(PIN_RESISTIVE_POWER, LOW);
#endif
#if HAS_DHT11
  Serial.flush();  // ส่งข้อความค้างให้หมดก่อน เพราะช่วงอ่าน DHT11 จะปิด interrupt
  sendDht();
#endif
  Serial.write('*');
  if (checksum < 16) Serial.write('0');
  Serial.println(checksum, HEX);
  while (millis() - start < SEND_EVERY_MS) {}
}
