# AI Content Factory · Step 10

CLI สำหรับตรวจคิววิดีโอภาษาไทยแบบ MANUAL เท่านั้น เจ้าของตรวจงานและเรียกทีละคำสั่งเอง PENDING หมายถึงพร้อมให้ตรวจแผน ไม่มี polling, cron, worker, การเขียน Sheets/Logs, อัปโหลด หรือเผยแพร่

## Moonlight Thai E

เจ้าของเลือกรูปแบบ E เป็นมาตรฐานอ้างอิงของช่อง เปิดต้นแบบในเครื่องด้วย `open .tts-private/moonlight-step10/E/Moonlight-E.mp4` ยังไม่ได้เชื่อมเป็นพรีเซ็ต CLI

- เสียงพูด Moonlight Thai A — Tova Original คงจังหวะสนทนา ดนตรีบรรเลงเบาให้คำพูดชัด ต้นแบบวัดได้ -17.4 LUFS
- วิดีโอแนวตั้ง 1080×1920 30 fps โทนเย็น เปลี่ยนมุมตามเนื้อหา ละลายภาพ 0.6 วินาทีในต้นแบบ
- ซับ Sukhumvit Set สีขาว เน้นคำสำคัญสีทอง แบ่งหนึ่งถึงสองบรรทัดและเลื่อนขึ้นเบา ๆ ตามจังหวะพูด
- ต้นแบบ 21.90 วินาที มี 5 มุมและซับ 9 ช่วง ปรับจำนวนตามบทและเสียงจริงแต่ละคลิป

## Step 10 · ตรวจความพร้อม

เจ้าของตรวจแบบอ่านอย่างเดียวด้วย `npm run jobs:review -- CT-004` โดยเปลี่ยน ID ตามคิว คำสั่งอ่าน Settings ครั้งเดียว แสดงเวลาซับตามแผนเป็นมิลลิวินาที จำนวนหน้าซับและเฟรม ไม่สร้างไฟล์ ไม่ส่งบทไป TTS และไม่เขียน Google หาก test_data เป็น true จะแสดง TEST_DATA หากไม่มีคีย์จะแสดง TEST_MODE_UNKNOWN รหัสจบ 0 หมายถึงตรวจสำเร็จ ต้องดู blockers และ pendingChecks ด้วย productionEnabled ยังเป็น false เสมอ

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
- Settings แถวแรกเป็นหัวตาราง อ่าน A2:B ครั้งเดียวต่อการตรวจแผน ต้องมี execution_mode เป็น MANUAL และ polling_enabled, cron_enabled, auto_publish เป็น boolean false จริง ต้องมี language, width, height, fps, default_duration (ปกติ 45 วินาที), max_workers เท่ากับ 1 รองรับทั้งชุดหลัก 10 คีย์และชุดขยาย 16 คีย์ ตรวจ queue_tab และ logs_tab ให้ตรงชื่อแท็บ รับ output_folder_id ว่างได้ ตรวจ schema_version กับ render_command เป็นข้อความไม่ว่าง และ test_data เป็น boolean ไม่เรียกใช้ข้อความคำสั่งจากชีต ปฏิเสธคีย์ซ้ำ ชุดที่ไม่ครบ หรือคีย์อื่น
- ตรวจ Scenes_JSON ตาม AGENTS.md ผลรวมคลาดเคลื่อนได้ 0.000001 วินาที ใช้ Duration จริงเสมอ เตือนเมื่ออยู่นอก 30–60 วินาที ตรวจภาษาเบื้องต้นจากตัวอักษรเท่านั้น คนต้องตรวจเวลาอ่าน ข้อเท็จจริงและสิทธิ์ในแหล่งข้อมูลเอง
- แผนต้องเป็น PENDING และ Output_URL ว่าง เส้นทาง outputs/CT-004.mp4 เป็นตัวอย่างเท่านั้น ไม่มีการสร้างไฟล์ เรียก provider หรือแก้สถานะ
- รหัสจบ 0 สำเร็จ, 1 ข้อมูลไม่ผ่าน, 2 คำสั่งหรือ config ผิด, 3 ไม่พบงาน, 4 settings หรือสถานะไม่ปลอดภัย, 5 ปัญหา credentials/token, 6 API/runtime, 7 ยังไม่เปิดผลิตจริง

## Step 9 · ตรวจโฟลเดอร์แบบอ่านอย่างเดียว

ตั้งค่าครั้งแรกด้วย `npm run drive:setup` เท่านั้นเมื่ออนุมัติให้สร้างโฟลเดอร์จริง คำสั่งนี้อ่าน Settings และหัว Logs แล้วสร้าง AI Content Factory - Clips ใน My Drive และตรวจว่าเป็นของบัญชีนี้ ไม่แชร์ และเพิ่มไฟล์ได้ เครื่องนี้ตั้งค่าแล้ว ไม่ต้องสร้างใหม่ เก็บ ID ใน .delivery-private/folder.id ห้ามลบหรือคัดลอกข้ามบัญชี ถ้าการเชื่อมต่อขาดให้เจ้าของเรียกคำสั่งเดิมเพื่อตรวจ ID ที่จองไว้ ห้ามสร้างจากสำเนาโปรเจกต์อื่น

เจ้าของตรวจแบบอ่านอย่างเดียวด้วย `npm run delivery:check` ที่ใช้ ID ที่บันทึกไว้ หากไม่มีไฟล์ ID จะตรวจ Clips เดิมเท่านั้น ไม่ต้องแก้ .env เมื่อค่าโฟลเดอร์ว่าง ค่าที่ไม่ว่างใน .env หรือ Settings ต้องตรงกับปลายทาง ผล uploadEnabled ยังเป็น false คำสั่ง drive:check แยกต่างหากใช้เฉพาะค่า env

ถ้า `npm run delivery:check` ล้มเหลว ส่งเฉพาะค่า msg เพื่อตรวจต่อ SHEETS_SETTINGS, SHEETS_LOGS และ DRIVE_FOLDER คือขั้นที่เกิดปัญหา ส่วน HTTP ตามด้วยรหัสตอบกลับ NETWORK ระบุข้อผิดพลาดเครือข่ายที่รู้จัก และ READ_FAILED หมายถึงยังระบุสาเหตุไม่ได้ หากได้ DRIVE_FOLDER_HTTP_404 ให้ตรวจ ID และสิทธิ์ของแอปตาม [คำอธิบายของ Google](https://developers.google.com/workspace/drive/api/guides/handle-errors) การเห็นโฟลเดอร์ผ่านบัญชีหรือปลั๊กอินไม่ยืนยันสิทธิ์ CLI ห้ามแก้ sharing หรือขยาย scope เพื่อข้ามการตรวจ

สำหรับตรวจเฉพาะ Drive เจ้าของรัน `npm run drive:check` แยกจากชุดทดสอบ เมื่อมี GOOGLE_DRIVE_OUTPUT_FOLDER_ID ของโฟลเดอร์ที่ยืนยันแล้วและ token เดิม ใช้ ID โดยตรง ไม่ใช้ URL หรือ root คำสั่งอ่าน metadata จาก Drive เท่านั้น ไม่อ่าน Settings ไม่สร้างโฟลเดอร์ ไม่เปลี่ยนสิทธิ์ และไม่เปิด login

ถ้า ID ว่างจะจบด้วยรหัส 2 ก่อนเชื่อมต่อ ถ้าโฟลเดอร์ไม่ผ่านเงื่อนไขจะจบด้วย 4 หาก API ปฏิเสธการอ่านให้ตรวจการเข้าถึงของแอปภายใต้ drive.file ผลสำเร็จแสดง readOnly, folderVerified และ canAddChildren เป็น true ยืนยันได้เฉพาะสิทธิ์เพิ่มไฟล์ตาม metadata ต้องตรวจผู้ที่เข้าถึงโฟลเดอร์และสิทธิ์สื่อก่อนส่งออกเสมอ ห้ามอัปโหลดเดโม Step 8

## ส่วนที่ยังไม่เปิดใช้งาน

ใช้ Google Sheets เดิมเป็นฐานข้อมูล สั่งเองทีละงานจาก Mac เครื่องเดียวและสำเนาโปรเจกต์เดียว มีโมดูลจอง Job_ID ใน .delivery-private/ สำหรับการส่งออกในอนาคต อย่าลบไฟล์จองเพื่อสั่งงานซ้ำ โมดูลนี้ยังไม่เชื่อมการเขียนจริง ก่อนส่งออกต้องตรวจสถานะและผลลัพธ์ซ้ำหลังได้ lock เก็บ idempotency key และตรวจไฟล์ปลายทางก่อนบันทึกความสำเร็จ Google Sheets อย่างเดียวไม่รับประกัน distributed lock ต้องให้เจ้าของสั่งใหม่เองเมื่อเกิดข้อผิดพลาด

## เอกสารและการส่งต่องาน

ดู [สถานะและผลตรวจ](PROJECT_STATUS.md) · [แผนงาน](ROADMAP.md) · [สถาปัตยกรรม](ARCHITECTURE.md) · [ประวัติ](CHANGELOG.md) · [ข้อกำหนด](AGENTS.md)

jobs:list รับ --status ได้ครั้งเดียวและต้องตรงกับค่าที่กำหนดทุกตัวอักษร หากส่งซ้ำ CLI จะจบด้วยรหัส 2 ก่อนเชื่อมต่อ Google jobs:validate แสดง ID แถว สถานะ จำนวนฉาก Duration ผลรวมวินาที และการมี Output_URL โดยไม่แสดงบทพูด ตรวจด้วย ID ปัจจุบันจาก jobs:list เวลาเป็นค่าตามแผน ยังไม่ได้วัดเสียงจริง

## Step 6 · ทดสอบเสียงส่วนตัวบน macOS

ใช้เฉพาะบทจำลอง 3 ฉากที่กำหนดใน src/audio/demo.ts คำสั่งนี้ไม่รับ Job ID หรือข้อความภายนอก ไม่โหลด .env และไม่ติดต่อ Google ต้องมี Kanya ในเครื่อง

```sh
say -v '?' | grep Kanya
npm run tts:demo
npm run tts:demo
```

รอบแรกสร้าง WAV mono PCM 16-bit 24 kHz ใน .tts-private/ (ไม่เข้า Git) รอบถัดไปดู cacheHit ใช้ `afplay` ตามด้วยพาธ file ที่รายงานเพื่อฟังส่วนตัว ค่า seconds วัดจากไฟล์จริง overrun เป็นคำเตือนเฉพาะฉาก ไม่มีการตัดเสียงอัตโนมัติ รหัส 8 หมายถึงข้อผิดพลาดเสียงหรือ cache หากไฟล์เสียให้แยกโฟลเดอร์เดิมออกก่อนทดสอบใหม่ หากพบ demo.lock ให้ตรวจว่าไม่มีคำสั่งเดโมอื่นกำลังทำงานก่อนจัดการ lock ค้าง

ห้ามนำเสียง Kanya ไปเผยแพร่ อัปโหลด หรือใช้เชิงพาณิชย์ ดู [ผลเปรียบเทียบและข้อจำกัดสิทธิ์](TTS_PROVIDERS.md) การผลิตจริงยังปิดอยู่

## Step 7 · วิดีโอ CC0 และซับไทย

คำสั่งแยกกัน เรียกเองทีละครั้ง ไม่อ่านชีต ไม่รับ Job ID ไม่สร้างเสียงหรือเรนเดอร์

```sh
npm run assets:search -- "rain in Sonoma"
npm run assets:get -- 180672367
npm run subs:demo
```

ส่งเฉพาะคำค้นตัวอย่างภาษาอังกฤษให้ Commons (ตัวอักษร ตัวเลข ช่องว่าง เริ่มด้วยตัวอักษร สูงสุด 80 ตัว) ตรวจผลได้สูงสุด 10 รายการแรกก่อนกรอง เลือก pageid ด้วยตนเอง คำสั่ง get ตรวจ metadata ใหม่แม้ไฟล์อยู่ใน cache เลือกเฉพาะ WebM ไม่เกิน 64 MiB ที่ระบุ CC0 และผู้สร้าง บันทึกไฟล์กับข้อมูลสิทธิ์ .webm.json ใน assets/commons/ หากบริการไม่พร้อมให้หยุดและรันเองใหม่ภายหลัง รหัส 9 ครอบคลุมปัญหาสื่อ สิทธิ์ เวลา และการไม่มีเสียงเดโม

[ตัวอย่างวิดีโอฝนของ Missvain](https://commons.wikimedia.org/wiki/File:Rain_in_Sonoma_-_December_2025_-_Sarah_Stierch.webm) เป็นแนวนอน ตรวจภาพจริงและเสียงประกอบก่อนใช้ ห้ามถือว่า metadata ยืนยันสิทธิ์ทั้งหมด [CC0](https://creativecommons.org/publicdomain/zero/1.0/) ไม่ลบสิทธิ์บุคคลหรือเครื่องหมายการค้า ดู [คำแนะนำการนำไฟล์ Commons ไปใช้](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) ทางเลือก [Pexels API](https://www.pexels.com/api/documentation/) ต้องใช้คีย์และทำตามแนวทางลิงก์และเครดิตร่วมกับ [ใบอนุญาต Pexels](https://www.pexels.com/license/) จึงไม่ได้เปิดใช้

subs:demo อ่าน WAV ส่วนตัวที่มี checksum ตรงจาก Step 6 บน Mac เดิมเท่านั้น หากไม่มีจะหยุด เขียน demo.srt และ demo.vtt ลงโฟลเดอร์ใหม่ใน .tts-private/ ตามพาธ dir ในผลลัพธ์ ใช้ส่วนตัวเท่านั้น เวลาเริ่มและสิ้นสุดเป็นมิลลิวินาทีแบบต่อเนื่อง หากแบ่งหลายหน้าต่อฉากจะประมาณเวลาและระบุ estimated ไม่มีการจับเสียงรายคำ

## Step 8 · MP4 ส่วนตัวบน Mac Intel

เปิดไฟล์เดิมด้วย `open .tts-private/render-Y4uvpH/rain.mp4` บนเครื่องที่ทดสอบ ไฟล์นี้มีเสียง Kanya ใช้ดูส่วนตัวเท่านั้น ห้ามเผยแพร่ อัปโหลด หรือใช้เชิงพาณิชย์

คำสั่ง `npm run render:demo` สร้างเดโมใหม่แต่ละครั้งลง .tts-private/render-*/rain.mp4 ไม่รับ Job ID หรือพาธจากผู้ใช้ ใช้คลิป 180672367 รุ่นที่ตรวจ hash แล้วพร้อม JSON จาก Step 7 และ WAV ทั้งสามของ Step 6 บนระบบเดิม ตรวจฟอนต์ Thonburi และใช้ดนตรีสังเคราะห์ในเครื่อง ไม่มีการเรียก Google หรือสร้างเสียงพูดใหม่ jobs:render ยังรับเฉพาะ --dry-run

เครื่องนี้ติดตั้ง .tools/ffmpeg และ .tools/ffprobe แบบ local แล้ว ไม่เข้า Git สำหรับเครื่อง Intel ใหม่ใช้ [Evermeet](https://evermeet.cx/ffmpeg/) รุ่น release 9.1 ตรวจลายเซ็น ZIP ก่อนแตกไฟล์และเทียบ SHA-256 ด้วย `shasum -a 256 .tools/ffmpeg .tools/ffprobe` จากนั้นให้สิทธิ์รันเฉพาะเจ้าของด้วย `chmod 700 .tools/ffmpeg .tools/ffprobe` ไม่ต้องแก้ PATH

| ไฟล์หลังแตก ZIP | SHA-256 ที่ตรวจแล้ว |
|---|---|
| ffmpeg | `1e3026f19f8b8d67c5fa0987aa3bac376d45c7b0e0485dc22515fc011546f8c2` |
| ffprobe | `272759075855b9d34a37b60dfef2274f599f12fe97735019aa5c763a2bf89e75` |

รหัส 10 หมายถึงการตรวจไฟล์ เครื่องมือ หรือเดโมไม่ผ่าน ไฟล์ .partial.mp4 ยังไม่ผ่านการตรวจ ห้ามใช้เป็นผลสำเร็จ หากมี render.lock ค้างให้ตรวจว่าไม่มีคำสั่งเดโมกำลังทำงานก่อนจัดการ lock
