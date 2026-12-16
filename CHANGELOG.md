# ประวัติการพัฒนา

## 2026-12-16 · Git

- ตั้งค่า main และ origin สำหรับ GitHub ตรวจการละเว้นไฟล์ลับและการอ่าน branch ปลายทางแล้ว ส่ง e0e3858 ขึ้น GitHub แล้วและตั้ง main ให้ติดตาม origin/main ผ่าน macOS Keychain เฉพาะคำสั่ง

## 2026-12-16 · การส่งต่อบริบทข้าม Session

- เพิ่มลำดับอ่านเอกสาร ตรวจงานค้าง และบันทึกผลใน AGENTS.md คงข้อกำหนดเดิมและโหมด MANUAL / ON-DEMAND ตรวจผลและคำสั่งซ้ำได้ใน [PROJECT_STATUS.md](PROJECT_STATUS.md) ยังรออนุมัติ Step 5

## 2026-12-16 · ตรวจรับ Step 4

- แก้ CLI ที่เคยยอมรับ --status ผิดเมื่อมีค่าถูกต้องตามหลัง ปฏิเสธตัวกรองซ้ำและตรวจ filter ที่ job service ก่อนอ่านข้อมูล
- เพิ่ม 15 tests ครอบคลุม config, filter, JSON, ความคลาดเคลื่อนของเวลา, dry run และ auth:test จำลอง รวมผ่าน 65 รายการ
- เพิ่มเอกสารส่งต่อ เกณฑ์อนุมัติทีละขั้น และแผน Step 5

## 2026-12-16 · Step 4 รุ่นเริ่มต้น

- เพิ่ม TypeScript CLI, OAuth2Client, Sheets/Drive readers, Zod schemas, MANUAL guard และการวางแผนแบบอ่านอย่างเดียว พร้อม 50 tests ออฟไลน์
