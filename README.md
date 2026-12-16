# AI Content Factory · Step 4

CLI สำหรับตรวจคิววิดีโอภาษาไทยแบบ MANUAL เท่านั้น เจ้าของตรวจงานและเรียกทีละคำสั่งเอง PENDING หมายถึงพร้อมให้ตรวจแผน ไม่มี polling, cron, worker, การเขียน Sheets/Logs, อัปโหลด หรือเผยแพร่

## เตรียมเครื่อง

ใช้ Node.js 22 LTS รุ่น 22.14 ขึ้นไป หรือ 24 LTS เรียกจาก root ของโครงการ ชุดนี้ทดสอบด้วย Node 22.23.4 ติดตั้ง dependencies ไว้แล้ว สำหรับ checkout ใหม่ใช้ `npm ci` ดูเวอร์ชันจริงด้วย `npm ls --depth=0` และ package-lock.json

ใช้ .env เดิม เทียบชื่อคีย์กับ .env.example หากยังไม่มีจึงสร้างตามตัวอย่าง ค่าใน process environment จะมีผลก่อน .env ใช้ ID เดียวตามตัวอย่างและชื่อแท็บตรงตัว ช่อง Drive folder เว้นว่างได้ในขั้นนี้ ใช้ Desktop OAuth ที่ secrets/credentials.json กับ authorized_user ที่ secrets/token.json จากบัญชีเดิม โฟลเดอร์ใช้สิทธิ์ 0700 และไฟล์ 0600 ห้าม commit ไฟล์เหล่านี้

เฉพาะเมื่อต้องการอนุญาตครั้งแรกหรือแก้ปัญหา token หาย ไม่ตรงกับ client หรือ invalid_grant ให้เรียก `npm run auth:login` เอง คำสั่งเปิดเบราว์เซอร์ รับ callback ทาง loopback สูงสุด 5 นาที และแทนที่ token แบบ atomic เมื่อได้ refresh token ที่ตรวจแล้วเท่านั้น ใช้ scopes https://www.googleapis.com/auth/spreadsheets และ https://www.googleapis.com/auth/drive.file หากไม่ได้ refresh token ให้ตรวจการยินยอมในบัญชี Google ไม่มีการถอนสิทธิ์อัตโนมัติ เมื่ออัปเกรด local-auth ให้ตรวจวิธีสร้าง listener ใน src/google/loopback.ts อีกครั้ง

## ตรวจออฟไลน์

```sh
nvm use 22.23.4
npm run cli -- --help
npm run cli -- --version
npm run typecheck
npm run lint
npm test
npm run build
npm run format:check
node dist/main.js --help
npm run jobs:render -- CT-004
```

คำสั่งสุดท้ายต้องได้ PIPELINE_NOT_IMPLEMENTED และ exit 7 ก่อนอ่าน .env หรือเรียก Google ชุดทดสอบใช้ fixtures จำลองและปิดการโหลด env ของ Vite

## ทดสอบ Google แบบอ่านอย่างเดียวโดยเจ้าของ

```sh
npm run auth:test
node --env-file=.env test-google.mjs
npm run jobs:list
npm run jobs:list -- --status PENDING
npm run jobs:get -- CT-004
npm run jobs:validate -- CT-004
npm run jobs:status
npm run jobs:render -- CT-004 --dry-run
```

สองคำสั่งแรกทำงานเดียวกัน ตรวจแท็บ คิว Settings และ Drive files.list ซึ่งอาจว่างได้ เปลี่ยน ID ตัวอย่างตามคิวจริง ข้อมูล job เป็น JSON ที่อาจมีข้อมูลภายใน อย่าส่งต่อโดยไม่ตรวจสอบ ข้อผิดพลาดออก stderr ผ่าน Pino

- อ่าน Content Queue A1:Q1 ตาม AGENTS.md และ A2:Q แบบ UNFORMATTED_VALUE ข้ามแถวว่างโดยรักษาเลขแถวเดิม ตรวจ ID ซ้ำและฟิลด์สรุปทั้งคิว ตรวจรายละเอียดเฉพาะงานที่เลือก เวลาเป็นข้อความ ISO 8601 มี offset เช่น 2026-12-16T12:00:00+07:00 ใช้ Asia/Bangkok สำหรับเวลาใหม่ เซลล์วันที่ซึ่ง Google ส่งเป็นเลข serial จะไม่ผ่าน
- Settings แถวแรกเป็นหัวตาราง อ่าน A2:B ครั้งเดียวต่อการตรวจแผน ต้องมี execution_mode เป็น MANUAL และ polling_enabled, cron_enabled, auto_publish เป็น boolean false จริง ต้องมี language, width, height, fps, default_duration (ปกติ 45 วินาที), max_workers เท่ากับ 1 ปฏิเสธคีย์ซ้ำ ขาด หรือเกิน
- ตรวจ Scenes_JSON ตาม AGENTS.md ผลรวมคลาดเคลื่อนได้ 0.000001 วินาที ใช้ Duration จริงเสมอ เตือนเมื่ออยู่นอก 30–60 วินาที ตรวจภาษาเบื้องต้นจากตัวอักษรเท่านั้น คนต้องตรวจเวลาอ่าน ข้อเท็จจริงและสิทธิ์ในแหล่งข้อมูลเอง
- แผนต้องเป็น PENDING และ Output_URL ว่าง เส้นทาง outputs/CT-004.mp4 เป็นตัวอย่างเท่านั้น ไม่มีการสร้างไฟล์ เรียก provider หรือแก้สถานะ
- รหัสจบ 0 สำเร็จ, 1 ข้อมูลไม่ผ่าน, 2 คำสั่งหรือ config ผิด, 3 ไม่พบงาน, 4 settings หรือสถานะไม่ปลอดภัย, 5 ปัญหา credentials/token, 6 API/runtime, 7 ยังไม่เปิดผลิตจริง

## ระยะถัดไป (ยังไม่ได้เริ่ม)

ก่อนเปิดผลิตจริงให้เพิ่ม lock ที่ยึดตาม Job_ID แบบ atomic ในที่เก็บรองรับธุรกรรม ตรวจสถานะและผลลัพธ์ซ้ำหลังได้ lock เก็บ idempotency key และตรวจไฟล์ปลายทางก่อนบันทึกความสำเร็จ Google Sheets อย่างเดียวไม่รับประกัน distributed lock ต้องให้เจ้าของสั่งใหม่เองเมื่อเกิดข้อผิดพลาด

## เอกสารและการส่งต่องาน

ดู [สถานะและผลตรวจ](PROJECT_STATUS.md) · [แผนงาน](ROADMAP.md) · [สถาปัตยกรรม](ARCHITECTURE.md) · [ประวัติ](CHANGELOG.md) · [ข้อกำหนด](AGENTS.md)

jobs:list รับ --status ได้ครั้งเดียวและต้องตรงกับค่าที่กำหนดทุกตัวอักษร หากส่งซ้ำ CLI จะจบด้วยรหัส 2 ก่อนเชื่อมต่อ Google การทดสอบข้อมูลจริงใน Step 5 รออนุมัติแยกต่างหาก
