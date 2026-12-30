# แหล่งข้อมูลของ AgroEye

รหัสในคอลัมน์ซ้ายตรงกับช่อง `source` ใน `crops.json`, `test-scenarios.json` และ `survey-points.json`
ถ้าจะเพิ่มค่าใหม่ ให้เพิ่มแหล่งที่นี่ก่อน แล้วค่อยอ้างรหัสในไฟล์ข้อมูล

ค่าจาก ECOCROP กับ ICRAF เป็นค่าทั่วโลก ไม่ได้วัดเฉพาะประเทศไทย ใช้เป็นจุดเริ่มต้นได้ ถ้าเจอแหล่งไทยที่ดีกว่า (กรมวิชาการเกษตร, กรมการข้าว, กรมพัฒนาที่ดิน) ให้ใช้แหล่งไทยแทน

| รหัส | แหล่ง | ใช้กับ |
| --- | --- | --- |
| ECOCROP-MAIZE | FAO ECOCROP, Zea mays — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=2175 | ข้าวโพด |
| ECOCROP-CASSAVA | FAO ECOCROP, Manihot esculenta — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=1420 | มันสำปะหลัง |
| ECOCROP-SUGARCANE | FAO ECOCROP, Saccharum officinarum — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=1884 | อ้อย |
| ECOCROP-MANGO | FAO ECOCROP, Mangifera indica — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=1416 | มะม่วง |
| ECOCROP-PEANUT | FAO ECOCROP, Arachis hypogaea — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=2199 | ถั่วลิสง |
| ECOCROP-WATERMELON | FAO ECOCROP, Citrullus lanatus — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=708 | แตงโม |
| DOA-CASSAVA-2563 | สถาบันวิจัยพืชไร่และพืชทดแทนพลังงาน กรมวิชาการเกษตร (2563) เทคโนโลยีการผลิตมันสำปะหลัง — https://www.doa.go.th/fcri/wp-content/uploads/2020/tachno/E-Book-2.pdf | มันสำปะหลัง |
| LDD-RICE-REQ | กรมพัฒนาที่ดิน ตารางระดับความต้องการปัจจัยของข้าว (S1–N) — https://e-library.ldd.go.th/library/flip/bib1605f/files/basic-html/page72.html และ https://e-library.ldd.go.th/library/flip/bib10145f/files/basic-html/page146.html | ข้าว |
| LDD-ACID-RICE | กรมพัฒนาที่ดิน คู่มือจัดการดินเปรี้ยวจัดสำหรับปลูกข้าว — https://lddmordin.ldd.go.th/web/data/Knowledge_9.pdf | ข้าว, ถั่วลิสง (พืชหมุนเวียน) |
| LDD-GINGER | กรมพัฒนาที่ดิน การศึกษาการปลูกขิงด้วยวิธีการอนุรักษ์ดินและน้ำบนพื้นที่สูง — https://orgweb.ldd.go.th/sources/img/part_km/FILES_2675_67bfc4c22f982.pdf | ขิง |
| LDD-HUASUEA-2567 | สถานีพัฒนาที่ดินลำปาง (ก.ย. 2567) แผนการใช้ที่ดิน ต.หัวเสือ อ.แม่ทะ — https://service.ldd.go.th/lpd/node_modules/img/Landusedistrict/r06_lpg.67_08.pdf | พื้นที่ปลูกในแม่ทะ, ชุดดิน |
| ICRAF-HEVEA | World Agroforestry, Agroforestree Database: Hevea brasiliensis — https://apps.worldagroforestry.org/treedb2/AFTPDFS/Hevea_brasiliensis.PDF | ยางพารา |
| LDD-RUBBER-NAN29 | กรมพัฒนาที่ดิน การจัดการดินเพื่อปลูกยางพาราในกลุ่มชุดดินที่ 29 จังหวัดน่าน หน้า 23: "ปริมาณน้ำฝนที่เหมาะสมสำหรับการปลูกยางพาราไม่ควรน้อยกว่า 1,250 มิลลิเมตรต่อปี" (เอกสารอ้างต่อจากการยางแห่งประเทศไทย 2556) — https://e-library.ldd.go.th/library/flip/bib9784f/files/basic-html/page23.html | ยางพารา (ปริมาณน้ำฝน) |
| ICRAF-TAMARIND | World Agroforestry, Agroforestree Database: Tamarindus indica — https://apps.worldagroforestry.org/treedb/AFTPDFS/Tamarindus_indica.PDF | มะขาม |
| UF-IFAS-LONGAN | Crane และคณะ (2020) Longan Growing in the Florida Home Landscape, UF/IFAS — https://ask.ifas.ufl.edu/publication/MG049 | ลำไย (ข้อมูลจากฟลอริดา ควรหาแหล่งไทยแทน) |
| STOU-MAIZE-MAETHA | บุญช่วย อุดคำมี (2562) การส่งเสริมการใช้เทคโนโลยีการผลิตข้าวโพดเลี้ยงสัตว์ของเกษตรกรอำเภอแม่ทะ (มสธ.) — https://repository.stou.ac.th/items/69e78451-7a4a-42b9-a796-40bc0f9a24eb/full | ข้าวโพด |
| LDD-MAIZE-REQ | กรมพัฒนาที่ดิน ตารางผนวกที่ 3 ระดับความเหมาะสมของค่าพิสัยของคุณภาพที่ดินสำหรับข้าวโพด (การวิเคราะห์ปัจจัยทางกายภาพและคุณภาพที่ดิน ลุ่มน้ำสาขาลำเชิงไกร หน้า 118): ชั้นการระบายน้ำ 5,6 = S1, 4 = S2, 3 = S3, 1,2 = N, "excessive moisture within the rootzone for 36 hrs will injure the plants", เนื้อดิน sl, l, sil, cl, อายุ 110–120 วัน — https://e-library.ldd.go.th/library/flip/bib10145f/files/basic-html/page148.html | ข้าวโพด |
| MJU-MAIZE | ห้องสมุดมหาวิทยาลัยแม่โจ้ (MJU The Library) เปิดสูตรเด็ด..ปลูกข้าวโพดเลี้ยงสัตว์ให้ฝักโต เต็มเมล็ด ผลิตผลเต็มไร่: รุ่นฤดูฝนปลูกต้นฝน เม.ย.–มิ.ย. และปลายฝน ก.ค.–ส.ค., รุ่นหลังนา พ.ย.–ธ.ค., ดินโปร่งระบายน้ำดี — https://thelibrary.mju.ac.th/11734/ | ข้าวโพด |
| THEPRAK-2568 | Theprak และคณะ (2568) การพัฒนาระบบการผลิตข้าวและเมล็ดพันธุ์ข้าววิถีวัฒนธรรมของชุมชนลุ่มน้ำจาง อ.แม่ทะ — https://so04.tci-thaijo.org/index.php/JMHR/article/download/aa-0006/aaa-006 | ข้าว กข6, หอมมะลิ 105 |
| GP-MAETHA-STORY | Greenpeace Thailand, แม่ทะบ้านฉัน — https://www.greenpeace.org/thailand/story/53831/maetha-lifestlye-may-change-after-coal-mining-project/ | มันสำปะหลัง, แตงโม |
| GP-MAETHA-CHECKPOINTS | Greenpeace Thailand, Mae Tha check points — https://www.greenpeace.org/thailand/explore/resist/coal/maetha-check-points | ช่วงปลูกข้าว |
| DOAE-FAW-NEWS | ข่าวประชาสัมพันธ์กรมส่งเสริมการเกษตร: เฝ้าระวังหนอนกระทู้ข้าวโพดลายจุด (Thai Post) — https://www.thaipost.net/public-relations-news/431112/ | ข้าวโพด |
| OPEN-METEO | Open-Meteo API (ฟรีสำหรับงานไม่แสวงกำไร ไม่ต้องใช้ key) — https://open-meteo.com/ | สภาพอากาศ |
| SURVEY-TEAM | ผลสำรวจภาคสนามของทีม AgroEye (ภาคผนวก ก ในรายงาน) | จุดสำรวจ |
| SALLEY-2018 | Salley และคณะ (2018) ความแม่นยำของการประเมินเนื้อดินด้วยมือ, Soil Science Society of America Journal 82:1526–1537 | วิธีทดสอบเนื้อดิน (ผู้ฝึกน้อยทายถูก 27–41%) |
| NRCS-TEXTURE-FEEL | USDA NRCS, Guide to Texture by Feel (ผังตัดสินใจ ดัดแปลงจาก Thien 1979) | วิธีปั้นบอลและปั้นเส้น |
| THIEN-1979 | Thien (1979) A flow diagram for teaching texture-by-feel analysis, Journal of Agronomic Education 8:54–55 | วิธีปั้นบอลและปั้นเส้น |
| NRCS-NH-SOILS-2024 | USDA NRCS, New Hampshire Soils Handbook (2024) ตาราง soil reaction classes | คำเรียก pH (ปกติ = 6.6–7.3) |
| NRCS-053252 | USDA NRCS, เอกสาร nrcs142p2_053252 (soil reaction classes) | คำเรียก pH |
| LDD-ZONE1-ASS | สถานีพัฒนาที่ดินสุพรรณบุรี นิยาม "ดินเปรี้ยวจัด" = ดินกรดกำมะถัน (Acid Sulfate Soils) | เหตุผลที่แอปไม่ใช้คำว่า "ดินเปรี้ยวจัด" กับค่า pH อย่างเดียว |
| RKB-RD6 | กรมการข้าว คลังความรู้เรื่องข้าว (Rice Knowledge Bank) ข้าวพันธุ์ กข6: ไวต่อช่วงแสง เก็บเกี่ยวประมาณ 21 พฤศจิกายน | ข้าวเหนียว กข6 |
| RKB-KDML105 | กรมการข้าว คลังความรู้เรื่องข้าว (Rice Knowledge Bank) ข้าวขาวดอกมะลิ 105: ไวต่อช่วงแสง เก็บเกี่ยวประมาณ 25 พฤศจิกายน | ข้าวหอมมะลิ 105 |
| KUBOTA-RICE-SEASON | สยามคูโบต้า ช่วงปลูกข้าวนาปี พ.ค.–ส.ค. (แหล่งเอกชน **รอยืนยัน** กับสำนักงานเกษตรอำเภอแม่ทะหรือศูนย์วิจัยข้าว ยังไม่ใช้ในแอป) | ช่วงปลูกข้าว |
| FAO-ITC-ECOCROP | FAO/ITC คู่มือฐานข้อมูล ECOCROP: ค่าอุณหภูมิเป็นช่วงของอุณหภูมิเฉลี่ยตลอดฤดูเติบโต และมีอุณหภูมิที่ทำให้ตายแยกต่างหาก | วิธีเทียบอุณหภูมิ |
| CDKN-CIRCA-WP21 | CDKN CIRCA Working Paper 21 สรุปแบบจำลอง EcoCrop ของ CIAT (Hijmans) | วิธีเทียบอุณหภูมิ |
| TMD-LAMPANG-9120 | กรมอุตุนิยมวิทยา สถิติภูมิอากาศ พ.ศ. 2534–2563 สถานีลำปาง (48328): เฉลี่ยทั้งปี 26.7°C, ต่ำสุดเฉลี่ย ธ.ค. 16.2 / ม.ค. 15.6°C, ฝนเฉลี่ย 1,107 มม./ปี (ค่าเดือนกันยายน 8.0 ในตารางต้นฉบับผิดปกติ ห้ามใช้) | อากาศลำปาง (ใช้แทนแม่ทะ) |
| LDD-RUBBER | กรมพัฒนาที่ดิน ความต้องการของยางพารา: อุณหภูมิเฉลี่ยเหมาะสม 22–30°C ถ้ามีช่วงต่ำกว่า 15°C นานเกินไปจะโตช้า | ยางพารา |
| FAO-RUBBERWOOD | FAO, Rubberwood outlook: อุณหภูมิเหมาะสม 20–28°C | ยางพารา |
| FIO-RUBBER-2550 | องค์การอุตสาหกรรมป่าไม้ (2550) เกณฑ์ปลูกยาง: ต่ำสุดเฉลี่ย >18°C = L1, 14–18°C = L2, <14°C = L3 | ยางพารา |
| OIE-RUBBER | rubber.oie.go.th เกณฑ์ฝนปลูกยาง 1,250 มม./ปี (ใช้ประกอบรายงาน ยังไม่ใช้ในสูตร) | ยางพารา |
| PFAF-TAMARIND | Plants For A Future, Tamarindus indica: ทนหนาวได้ราว -1 ถึง -3°C (ข้อมูลมือสอง) | มะขาม |
| DOA-FIELD-2564 | กองวิจัยพัฒนาปัจจัยการผลิตทางการเกษตร กรมวิชาการเกษตร คำแนะนำการใช้ปุ๋ยตามค่าวิเคราะห์ดินสำหรับพืชไร่เศรษฐกิจ (มันสำปะหลัง ตารางที่ 3–7, ข้าวโพดเลี้ยงสัตว์ ตารางที่ 5–8, อ้อย หน้า 6–8, ถั่วลิสง หน้า 78–93) — https://www.doa.go.th/ac/phetchaburi/wp-content/uploads/2023/02/%E0%B8%84%E0%B8%B3%E0%B9%81%E0%B8%99%E0%B8%B0%E0%B8%99%E0%B8%B3%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%83%E0%B8%8A%E0%B9%89%E0%B8%9B%E0%B8%B8%E0%B9%8B%E0%B8%A2%E0%B8%95%E0%B8%B2%E0%B8%A1%E0%B8%84%E0%B9%88%E0%B8%B2%E0%B8%A7%E0%B8%B4%E0%B9%80%E0%B8%84%E0%B8%A3%E0%B8%B2%E0%B8%B0%E0%B8%AB%E0%B9%8C%E0%B8%94%E0%B8%B4%E0%B8%99%E0%B8%AA%E0%B8%B3%E0%B8%AB%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%9E%E0%B8%B7%E0%B8%8A%E0%B9%84%E0%B8%A3%E0%B9%88%E0%B9%80%E0%B8%A8%E0%B8%A3%E0%B8%A9%E0%B8%90%E0%B8%81%E0%B8%B4%E0%B8%88-1.pdf | ข้าวโพด, มันสำปะหลัง, ถั่วลิสง (คู่มือ), อ้อย |
| DOA-FRUIT-2566 | กรมวิชาการเกษตร (2566) คำแนะนำการใช้ปุ๋ยสำหรับไม้ผล การใช้ปุ๋ยสำหรับลำไยและมะม่วง (ตารางอ้างที่มา กรมวิชาการเกษตร 2553 และกองปฐพีวิทยา 2545, มะม่วงอ้าง กรมวิชาการเกษตร 2548) — https://www.doa.go.th/ac/nan/wp-content/uploads/2023/11/%E0%B9%80%E0%B8%AD%E0%B8%81%E0%B8%AA%E0%B8%B2%E0%B8%A3-km-%E0%B8%84%E0%B8%B3%E0%B9%81%E0%B8%99%E0%B8%B0%E0%B8%99%E0%B8%B3%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%83%E0%B8%8A%E0%B9%89%E0%B8%9B%E0%B8%B8%E0%B9%8B%E0%B8%A2%E0%B8%AA%E0%B8%B3%E0%B8%AB%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B8%9C%E0%B8%A5-16.10.66.pdf | ลำไย, มะม่วง (คู่มือ) |
| ECOCROP-RICE | FAO ECOCROP, Oryza sativa — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=1574 | ข้าว (แสง) |
| ECOCROP-LONGAN | FAO ECOCROP, Dimocarpus longan — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=5349 | ลำไย (ช่วงที่ทนได้ และแสง) |
| ECOCROP-RUBBER | FAO ECOCROP, Hevea brasiliensis — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=1212 | ยางพารา (pH ที่เหมาะ อุณหภูมิที่ทนได้ แสง) |
| ECOCROP-TAMARIND | FAO ECOCROP, Tamarindus indica — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=2047 | มะขาม (pH อุณหภูมิที่ทนได้ ดิน) |
| ECOCROP-GINGER | FAO ECOCROP, Zingiber officinale — https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=2177 | ขิง (ช่วงที่ทนได้ และแสง) |
| DOA-MAIZE-2563 | สถาบันวิจัยพืชไร่และพืชทดแทนพลังงาน กรมวิชาการเกษตร (2563) เทคโนโลยีการผลิตข้าวโพดเลี้ยงสัตว์ — https://www.doa.go.th/fcri/wp-content/uploads/2020/tachno/E-Book-4.pdf | ข้าวโพด (การดูแล) |
| DOA-PEANUT-2563 | สถาบันวิจัยพืชไร่และพืชทดแทนพลังงาน กรมวิชาการเกษตร (2563) เทคโนโลยีการผลิตถั่วลิสง — https://www.doa.go.th/fcri/wp-content/uploads/2020/tachno/E-Book-8.pdf | ถั่วลิสง (คู่มือ) |
| DOA-NORTH-2563 | สำนักวิจัยและพัฒนาการเกษตรเขตที่ 1 กรมวิชาการเกษตร (2563) ระบบการปลูกพืชที่เหมาะสมในพื้นที่ภาคเหนือตอนบน — https://www.doa.go.th/share/attachment.php?aid=3122 | ยางพารา, ถั่วลิสง (เดือนปลูก) |
| LDD-SUGARCANE-REQ | กรมพัฒนาที่ดิน การประเมินคุณภาพที่ดินด้านกายภาพสำหรับการวางแผนการใช้ที่ดินลุ่มน้ำสาขาคลองพระสทึง ตารางผนวกที่ 4 อ้อย: ชั้นการระบายน้ำ 4–6 = S1, 3 = S2, 2 = S3, 1 = N — https://e-library.ldd.go.th/library/flip/bib9847f/files/basic-html/page168.html | อ้อย (การระบายน้ำ) |
| DOA-SUGARCANE-PEST | ศูนย์วิจัยพืชไร่นครสวรรค์ กรมวิชาการเกษตร แนวทางการป้องกันกำจัดศัตรูอ้อยในภาวะแล้ง — https://www.doa.go.th/fc/nakhonsawan/?p=2795 | อ้อย (โรคและแมลง) |
| MOAC-CRI-SUGARCANE-2569 | สำนักงานเกษตรและสหกรณ์จังหวัดเชียงราย (เม.ย. 2569) เตือนโรคใบขาวในอ้อย — https://www.opsmoac.go.th/chiangrai-warning-preview-481191792843 | อ้อย (โรคใบขาว) |
| DOA-LONGAN-PEST | กรมวิชาการเกษตร โรค แมลง ศัตรูลำไยและการป้องกันกำจัด — https://www.doa.go.th/share/docs/longgan/diseaseinsectlonggan.pdf | ลำไย (คู่มือ โรคและแมลง) |
| DOA-TAMARIND | สถาบันวิจัยพืชสวน กรมวิชาการเกษตร ฐานข้อมูลมะขาม — https://www.doa.go.th/hort/?page_id=52299 | มะขาม (แสง) |
| DOA-TAMARIND-KM | สำนักวิจัยและพัฒนาการเกษตรเขตที่ 2 กรมวิชาการเกษตร องค์ความรู้พืชอัตลักษณ์: มะขามหวาน — https://www.doa.go.th/ac/sukhothai/wp-content/uploads/dlm_uploads/2021/09/KM-%E0%B8%A3%E0%B8%A7%E0%B8%A1%E0%B8%9E%E0%B8%B7%E0%B8%8A%E0%B8%AD%E0%B8%B1%E0%B8%95%E0%B8%A5%E0%B8%B1%E0%B8%81%E0%B8%A9%E0%B8%93%E0%B9%8C-%E0%B8%AA%E0%B8%A7%E0%B8%9E.2-1.pdf | มะขาม (โรคและแมลง) |
| MOAC-CRI-TAMARIND-2568 | สำนักงานเกษตรและสหกรณ์จังหวัดเชียงราย (ก.ย. 2568) เตือนหนอนเจาะฝักมะขาม — https://www.opsmoac.go.th/chiangrai-warning-preview-471691791183 | มะขาม (หนอนเจาะฝัก) |
| DOAE-MANGO | เอกสารการปลูกมะม่วง เผยแพร่โดยสำนักงานเกษตรและสหกรณ์จังหวัดฉะเชิงเทรา — https://www.opsmoac.go.th/chachoengsao-article_prov-files-431591791811 | มะม่วง (คู่มือ) |
| DOAE-MANGO-LESSON | กรมส่งเสริมการเกษตร คลังเกษตร บทเรียนการปลูกและดูแลมะม่วง — https://khlangkaset.doae.go.th/courses/%e0%b8%a1%e0%b8%b0%e0%b8%a1%e0%b9%88%e0%b8%a7%e0%b8%87-%e0%b8%97%e0%b8%94%e0%b8%aa%e0%b8%ad%e0%b8%9a/lessons/%e0%b8%81%e0%b8%b2%e0%b8%a3%e0%b8%9b%e0%b8%a5%e0%b8%b9%e0%b8%81%e0%b9%81%e0%b8%a5%e0%b8%b0%e0%b8%94%e0%b8%b9%e0%b9%81%e0%b8%a5%e0%b8%a1%e0%b8%b0%e0%b8%a1%e0%b9%88%e0%b8%a7%e0%b8%87/ | มะม่วง (คู่มือ การเก็บเกี่ยวและห่อผล) |
| MOAC-CMI-MANGO | สำนักงานเกษตรและสหกรณ์จังหวัดเชียงใหม่ ระวังโรคแอนแทรคโนสในมะม่วง — https://www.opsmoac.go.th/chiangmai-warning-preview-461691791328 | มะม่วง (คู่มือ) |
| MOAC-CRI-MANGO-2569 | สำนักงานเกษตรและสหกรณ์จังหวัดเชียงราย (ก.พ. 2569) เตือนเพลี้ยจักจั่นมะม่วง — https://www.opsmoac.go.th/chiangrai-warning-preview-481991791677 | มะม่วง (คู่มือ) |
| MOAC-CPN-MANGO-2564 | กรมวิชาการเกษตร เผยแพร่โดยสำนักงานเกษตรและสหกรณ์จังหวัดชุมพร (ม.ค. 2564) เตือนโรคราแป้งในมะม่วง — https://www.opsmoac.go.th/chumphon-warning-files-431891791867 | มะม่วง (คู่มือ) |
| DOA-MANGO-WATCH-OARD3 | สำนักวิจัยและพัฒนาการเกษตรเขตที่ 3 กรมวิชาการเกษตร ข้อมูลเตือนภัยศัตรูพืช มะม่วง เดือนเมษายน — https://www.doa.go.th/plprotect/wp-content/uploads/2023/09/%E0%B8%AA%E0%B8%A7%E0%B8%9E.3-%E0%B8%A1%E0%B8%B0%E0%B8%A1%E0%B9%88%E0%B8%A7%E0%B8%87-%E0%B9%80%E0%B8%A1.%E0%B8%A2.pdf | มะม่วง (คู่มือ แมลงวันผลไม้) |
| DOAE-WATERMELON | กรมส่งเสริมการเกษตร การปลูกแตงโม (เฉลิมเกียรติ โภคาวัฒนา และเกตุอร ราชบุตร) เผยแพร่โดยสำนักงานเกษตรและสหกรณ์จังหวัดปทุมธานี — https://www.opsmoac.go.th/pathumthani-manual-files-461291791803 | แตงโม (เดือนปลูก อายุ และคู่มือ) |

## ข้อมูลที่ยังขาด (ช่อง `todo` ใน crops.json)

หลักฐานของค่าที่เติมเมื่อ 30 ธ.ค. 2569 (ข้อความต้นฉบับ เลขหน้า ลิงก์) อยู่ใน `docs/data-evidence.csv` ค่า ECOCROP ชุดนี้อ่านจากสำเนาฐานข้อมูล https://raw.githubusercontent.com/OpenCLIM/ecocrop/main/EcoCrop_DB.csv

- เดือนที่ปลูกได้ของมะขาม
- ปริมาณฝนของข้าว (ไม่ชัดว่าเป็นต่อปีหรือต่อฤดู) ฝนที่เหมาะของมะขาม และฝนที่ทนได้ของขิง
- โรคและแมลงของยางพารา และวิธีแก้ไรแดงของมันสำปะหลังที่ไม่ใช้สารเคมี
- แหล่งไทยแทนข้อมูลฟลอริดาของลำไย (ดิน การระบายน้ำ การดูแล)
- ตารางปุ๋ยตามค่าวิเคราะห์ดินของแตงโม
- คู่มือเต็มของ ข้าว อ้อย ยางพารา มะขาม ขิง
- ลิงก์ของแหล่งที่เพิ่มเมื่อ 5 พ.ย. 2569 (SALLEY-2018 ถึง PFAF-TAMARIND) ผู้ใช้ให้ชื่อเอกสารมา แต่ยังไม่ได้ใส่ลิงก์
- เอกสารกรมพัฒนาที่ดินที่ใช้เกณฑ์ pH 6.6–7.3 = กลาง (ยังไม่ได้ระบุชื่อเอกสาร)
- พืชผักเพิ่มเติม (พริก มะเขือ ถั่วฝักยาว ฯลฯ) จากการถามเกษตรกรวันลงสำรวจ เพื่อให้ครบ 15–25 ชนิด
