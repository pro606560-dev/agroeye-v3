// AgroEye: ค้นหาเซนเซอร์ดิน RS485 (CM-8in1) แล้วพิมพ์ค่าดิบทุกช่อง
// ใช้ตอนไม่มีคู่มือ Modbus: ลองทีละความเร็วและทีละหมายเลขเครื่อง จนกว่าเซนเซอร์จะตอบ
// อ่านอย่างเดียว (คำสั่ง 0x03 และ 0x04) ไม่เขียนค่าใดลงเซนเซอร์
//
// ต่อสาย (ถอด USB ก่อนต่อทุกครั้ง)
//   MAX485: RO→D2  DI→D3  RE และ DE→D4  VCC→5V  GND→GND
//   เซนเซอร์: แดง→5V  ดำ→GND  เหลือง→A  เขียว→B
// Serial Monitor: 115200 baud

#include <SoftwareSerial.h>

const byte PIN_RO = 2;
const byte PIN_DI = 3;
const byte PIN_DIR = 4;  // HIGH = ส่ง, LOW = รับ

const long BAUDS[] = { 4800, 9600, 2400, 19200 };
const byte FUNCTIONS[] = { 0x03, 0x04 };
// บางรุ่นไม่ตอบเลยถ้าถามช่องที่ไม่มี รอบเร็วจึงลองช่องแรกของผังที่พบบ่อยหลายแบบ
const byte PROBE_REGISTERS[] = { 0, 6, 18 };
const byte FIRST_ADDRESS = 1;
const byte QUICK_LAST = 10;    // รอบเร็ว: หมายเลขที่โรงงานมักตั้ง
const byte FULL_LAST = 247;    // รอบละเอียด: ทุกหมายเลขที่ Modbus ใช้ได้
const byte REGISTER_COUNT = 40;
const unsigned int REPLY_TIMEOUT_MS = 150;

const byte FRAME_GAP_MS = 20;  // เว้นให้เซนเซอร์ตอบจบก่อนถามใหม่ ไม่อย่างนั้นสัญญาณชนกัน

SoftwareSerial bus(PIN_RO, PIN_DI);

long foundBaud = 0;
byte foundAddress = 0;
byte foundFunction = 0;

unsigned int crc16(const byte *data, byte length) {
  unsigned int crc = 0xFFFF;
  for (byte i = 0; i < length; i++) {
    crc ^= data[i];
    for (byte bit = 0; bit < 8; bit++) crc = (crc & 1) ? (crc >> 1) ^ 0xA001 : crc >> 1;
  }
  return crc;
}

// คืน 1 = ได้ค่า, 0 = เงียบหรือข้อความเสีย, 2 = เซนเซอร์ตอบแต่บอกว่าอ่านช่องนี้ไม่ได้
byte readRegister(byte address, byte function, unsigned int reg, unsigned int &value) {
  byte ask[8] = { address, function, highByte(reg), lowByte(reg), 0, 1 };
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
    if (got == 0 && incoming != address) continue;  // ข้ามสัญญาณรบกวนก่อนคำตอบ
    reply[got++] = incoming;
    if (got == 5 && reply[1] == (function | 0x80)) {
      crc = crc16(reply, 3);
      return reply[3] == lowByte(crc) && reply[4] == highByte(crc) ? 2 : 0;
    }
  }
  if (got < 7 || reply[1] != function || reply[2] != 2) return 0;
  crc = crc16(reply, 5);
  if (reply[5] != lowByte(crc) || reply[6] != highByte(crc)) return 0;
  value = word(reply[3], reply[4]);
  return 1;
}

bool search(byte firstAddress, byte lastAddress, byte probes) {
  unsigned int value;
  for (byte b = 0; b < sizeof(BAUDS) / sizeof(BAUDS[0]); b++) {
    bus.begin(BAUDS[b]);
    delay(20);
    Serial.print(F("ลองความเร็ว "));
    Serial.println(BAUDS[b]);
    for (int address = firstAddress; address <= lastAddress; address++) {
      for (byte f = 0; f < sizeof(FUNCTIONS); f++) {
        for (byte p = 0; p < probes; p++) {
          if (readRegister(address, FUNCTIONS[f], PROBE_REGISTERS[p], value) == 0) continue;
          foundBaud = BAUDS[b];
          foundAddress = address;
          foundFunction = FUNCTIONS[f];
          return true;
        }
      }
    }
  }
  return false;
}

void setup() {
  pinMode(PIN_DIR, OUTPUT);
  digitalWrite(PIN_DIR, LOW);
  Serial.begin(115200);
  Serial.println(F("AgroEye ค้นหาเซนเซอร์ดิน"));
  delay(2000);  // รอเซนเซอร์พร้อม
}

void loop() {
  if (foundBaud == 0) {
    Serial.println(F("รอบเร็ว (ไม่เกิน 1 นาที)"));
    if (!search(FIRST_ADDRESS, QUICK_LAST, sizeof(PROBE_REGISTERS))) {
      Serial.println(F("ยังไม่เจอ เริ่มรอบละเอียด (ราว 6 นาที) ระหว่างนี้อย่าถอดสาย"));
      if (!search(QUICK_LAST + 1, FULL_LAST, 1)) {
        Serial.println(F("ไม่เจอเซนเซอร์ ถอด USB แล้วเช็ก: ไฟแดง 5V, ดำ GND, RE กับ DE ต่อ D4 ทั้งคู่, ลองสลับสายเหลืองกับเขียว"));
        delay(10000);
        return;
      }
    }
    Serial.print(F("เจอแล้ว ความเร็ว="));
    Serial.print(foundBaud);
    Serial.print(F(" หมายเลข="));
    Serial.print(foundAddress);
    Serial.print(F(" คำสั่ง=0x0"));
    Serial.println(foundFunction, HEX);
    Serial.println(F("[เลขช่อง]=ค่าดิบ ช่องที่เซนเซอร์ไม่ตอบจะไม่แสดง คัดลอกข้อความทั้งหมดส่งให้ผู้ช่วยได้เลย"));
  }

  Serial.print(millis() / 1000);
  Serial.print(F("s"));
  for (byte reg = 0; reg < REGISTER_COUNT; reg++) {
    unsigned int value;
    if (readRegister(foundAddress, foundFunction, reg, value) != 1) continue;
    Serial.print(F("  ["));
    Serial.print(reg);
    Serial.print(F("]="));
    Serial.print(value);
  }
  Serial.println();
  delay(2000);
}
