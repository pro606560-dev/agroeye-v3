// ข้อมูลพืชชุดที่ใช้ทำข้อสอบเดิม (ก่อนเติมข้อมูล 30 ธ.ค. 2569) ห้ามแก้ไฟล์ใน golden/data/
// ข้อสอบเทียบแอปรุ่นเดิมต้องอ่านชุดนี้ จึงยังพิสูจน์ได้ว่าสูตรไม่เปลี่ยน แม้ข้อมูลในแอปเพิ่มขึ้น
import cropsJson from "./data/crops.json";
import guidesJson from "./data/crop-guides.json";

export const goldenCrops = cropsJson.crops;
export const goldenGuides = guidesJson.guides;
