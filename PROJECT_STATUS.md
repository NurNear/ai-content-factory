# สถานะโครงการ ณ 22 ธันวาคม 2026

## Step 16 · ผลิต `CT-007` v1 (1080p 24 ฉาก, Local Verified MP4) · 22 ธันวาคม 2026

- **ขอบเขต:** ผลิต `CT-007` (`STORY_BEDTIME`, `variant: master`, 24 ฉาก) ในเครื่องครบตั้งแต่พากย์เสียงต่อเนื่อง 4 ช่วง + สร้างภาพ 16:9 ทั้ง 24 ฉาก + เรนเดอร์ MP4 + verify ออฟไลน์ + ตรวจคุณภาพเสียง/ภาพ โดย **หยุดก่อนอัปโหลดขึ้น Google Drive** เพื่อรอเจ้าของตรวจรีวิว (ไม่แตะ `CT-006`, ไม่ commit/push)
- **การแก้โค้ด (`src/render/story.ts`):** ขยาย timeout ของ `runTool` จาก `300_000` เป็น `1_200_000` ms (20 นาที) และ `maxBuffer` จาก `4 MB` เป็น `16 MB` เพื่อรองรับงาน 24 ฉาก 1080p
- **เสียง (`BEDTIME_AOEDE_NATURAL_V1`, `Aoede`, `gemini-2.5-flash-preview-tts`):**
  - พากย์ต่อเนื่อง 4 ช่วง × 6 ฉาก ลง `.stories-private/CT-007/manual/audio-raw/raw-pass-1..4.wav` (ไม่มี `headerWarnings` ทุกช่วง): Pass 1 `149.89s` (peak `-0.62 dB`), Pass 2 `107.25s` (peak `-0.35 dB`), Pass 3 `125.01s` (peak `-0.57 dB`), Pass 4 `136.85s` (peak `0.00 dB`)
  - ตัดแบ่งด้วย FFmpeg `atrim` + `asetpts=PTS-STARTPTS` + fade `15 ms` ลง `.stories-private/CT-007/manual/audio/scene-1..24.wav` (บีบช่องว่างเงียบผิดปกติ >5s ใน S01 [`7.752s→0.85s`] และ S06 [`5.944s`, `6.044s→0.85s`])
  - ความยาวรวม **`459.279s` (`7.65 นาที`)**, จังหวะพูด **`7.74–10.87 cps`** (ส่วนต่าง `3.13`), Raw RMS `-20.15` ถึง `-11.73 dBFS`, Auto Gain `-4.27` ถึง `+4.15 dB`
- **ภาพประกอบ (`gemini-2.5-flash-image`, 16:9):** สร้างครบ **24/24 ฉาก** (`1344×768`) ล็อกชุดจาก `manual/references/01-jaopui-girl-ref.png` (dry-run ประมาณการ `\$0.936`)
- **ผลเตรียม/เรนเดอร์/verify (`CT-007` v1):**
  - `story:prepare` (`--voice Aoede --motion STATIC --no-ai-badge --ref manual/references/01-jaopui-girl-ref.png`, ไม่ส่ง `--style-prompt`) + `story:validate`: `valid: true`, `manifestFingerprint: cdcdf756c5c6bfb59727ead061ac9f13507b4c440ff8295c04f95720c015ad3d`
  - `story:render`: สร้าง `outputs/CT-007/CT-007-master-story_bedtime.mp4` (`59,907,896` ไบต์, `1920×1080`, `30 fps`, `13,779` เฟรม, วิดีโอ `459.3s`, เสียง `459.279s`, peak `-1 dB`, `decoded: true`, SHA-256 `d7aa018fcc6e1437f7f934995ff5261ac81427424b606e85c4ebd7085c0a91ff`, ใบเสร็จ `.stories-private/CT-007/render-master.json`) ใช้เวลา 4 นาที 13 วินาที
  - `story:verify` (ออฟไลน์): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`
  - EBU R128: Integrated **`-17.2 LUFS`**, LRA **`3.2 LU`**, True Peak **`-0.5 dBFS`** *(สูงกว่าเป้า `-2 dBTP` เล็กน้อยเนื่องจาก Pass 4 S24 peak ดิบ `0 dB`)*
- **ผลตรวจภาพด้วยตา (contact sheet 6×4 + เฟรม `t=15s`/`t=180s`):**
  - ชุดตัวละครตรงกับ `01-jaopui-girl-ref.png` โทนสีน้ำละมุน ไม่มีข้อความ/ลายน้ำ ซับ Style E คมชัด ไม่มี badge `ภาพจำลอง AI`
  - **ข้อสังเกตที่ควรพิจารณาแก้เฉพาะจุด:** **S24** มีเด็กผู้หญิงมนุษย์นอนกอดกระต่ายติดมา; **S15, S17, S19** เปลี่ยนเป็นฉากในห้องนอนแทนริมบ่อ; **S1, S2, S12** มีขอบขาว/พื้นหลังขาว; **S20** อยู่ในเรือดอกมะลิ; **S22** ยืนบนใบบัว
- **ผลตรวจโค้ด & สถานะคลาวด์/Git:** `typecheck`, `lint`, `npm test` (**25 ไฟล์ / 303 tests passed** หลังรันซ้ำ 1 รอบจาก flake ของ `WARM` BGM), `build`, `format:check` ผ่านทั้งหมด; `CT-007` ยังเป็น `PENDING` (ยังไม่ส่งมอบ, 48 ไฟล์ `PENDING_REVIEW`); การแก้ไข `src/render/story.ts` และเอกสาร 4 ไฟล์ยังไม่ได้ commit/push
- **ขั้นถัดไป:** รอเจ้าของเปิดชม/ฟัง `CT-007` v1 เพื่อตัดสินใจว่าจะ (1) สั่ง gen แก้เฉพาะฉากที่มีข้อสังเกต (เช่น S24, S15/S17/S19, S1/S2/S12) และ/หรือปรับ True Peak ให้ ≤ `-2 dBTP`, หรือ (2) อนุมัติสิทธิ์และส่งมอบขึ้น Drive, และ (3) commit/push ครับ

## Step 16 · ยกเลิกและลบงานเก่า `CT-001`–`CT-005` · 22 ธันวาคม 2026

- **ขอบเขต:** ตามคำสั่งเจ้าของ (`CT-001`–`CT-004` จาก commit `8f9f074` และสั่งเพิ่ม "ลบ CT-005 ด้วย") โดยไม่แตะโค้ด `src/`/`tests/`, `CT-006`, หรือ `CT-007`
- **การดำเนินการและผลตรวจ readback ที่ยืนยันแล้ว:**
  - **ไฟล์ในเครื่อง:** ลบ `outputs/CT-004/` (~299 MB) และ `.delivery-private/{CT-004.json,004.claim,send004.mjs}` (ไม่มีไฟล์ `CT-005` ในเครื่อง; คง `.delivery-private/folder.id`, `.delivery-private/CT-006.json`, `outputs/CT-006/`, `.stories-private/{CT-006,CT-007}` ไว้ครบ)
  - **Google Drive:** ย้าย `CT-004-Sunrise.mp4` (`1Tf1MUOQPT6miQRoRUv6ahc97JcMv5TxV`) ลงถังขยะ (`trashed: true`) — คง `CT-006-short-01-story_short.mp4` (`1S8WCrSeKFMjEvQxogExz-8Z4tRCo1u8g`) และ `step9-colorbars.mp4` (`1QZwfJRCF9B8JB5g-mKZXRGIOeZk-jqlN`) ไว้ในโฟลเดอร์ `1XgYSUDGsTwiqHwnDEIiAxEu_X-ANVtFO`
  - **Google Sheets:** ลบแถว `CT-001`–`CT-004` และ `CT-005` ออกจาก `Content Queue` (`CT-005` ลบแถว 2 แบบ atomic `batchUpdate`, ไม่มีแถวใน `Logs`) และลบแถว `CT-001`, `CT-002`, `CT-004` ออกจาก `Logs`
  - **ตรวจ `Dashboard` & CLI:** สูตร `Dashboard` ยังสมบูรณ์ (`'Content Queue'!A2:A` / `'Content Queue'!L2:L`, ไม่มี `#REF!`, `งานทั้งหมด=2`, `DRAFT=0`, `PENDING=1`, `COMPLETED=1`), `Logs` เหลือเฉพาะ `CT-006` (`DELIVERY_VERIFIED`), และ `npm run jobs:list` แสดงเฉพาะ `CT-006` (`COMPLETED`, 100) และ `CT-007` (`PENDING`, 0)
  - **โค้ด/เทสต์ & Git:** ไม่ได้แก้ `src/` หรือ `tests/` (`"CT-004"` ใน `tests/` และ `SUNRISE_REFERENCE` ใช้เป็น mock ID/ค่าอ้างอิงออฟไลน์เท่านั้น); การอัปเดตเอกสารรอบลบ `CT-005` commit และ push ขึ้น `origin/main` แล้ว
- **ขั้นถัดไป:** รอเจ้าของสั่งเริ่มผลิต **`CT-007`** (`1920×1080`, 24 ฉาก, `BEDTIME_AOEDE_NATURAL_V1` + ดนตรีกล่อมนอน 6/8 + `--motion STATIC --no-ai-badge --ref manual/references/01-jaopui-girl-ref.png`, ประมาณการ ~`\$1.13`) ครับ

## Step 16 · ส่งมอบ `CT-006` v6 ขึ้น Google Drive แบบ private สำเร็จ (`COMPLETED`) · 22 ธันวาคม 2026

- **ขอบเขต:** เจ้าของตั้ง `Settings!test_data=false`, อนุมัติสิทธิ์สื่อทั้ง 14 รายการ (`img-1..7` + `audio-scene-1..7`) เป็น `VERIFIED` / `humanReviewed: true`, และอนุมัติ `--approve-delivery` สำหรับส่งมอบ `CT-006` (`STORY_SHORT`, `variant: short-01`) ขึ้น Google Drive แบบ private ไม่เผยแพร่สาธารณะ (ไม่แตะ `src/`, `CT-004`, หรือ `CT-007`)
- **การดำเนินการและผลตรวจที่ยืนยันแล้ว:**
  - อัปเดตสิทธิ์สื่อทั้ง 14 รายการใน `.stories-private/CT-006/manifest-short-01.json` เป็น `"rightsStatus": "VERIFIED"`, `"humanReviewed": true`
  - `story:render CT-006 --variant short-01 --no-ai-badge --accept-actual-timing --overwrite --execute` (`\$0.00` API cost, อัปเดตใบเสร็จ `.stories-private/CT-006/render-short-01.json`): ได้ไฟล์ MP4 เดิมทุกไบต์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,075` ไบต์, `1080×1920`, `30 fps`, `1,372` เฟรม, วิดีโอ `45.733s`, เสียง `45.731s`, peak `-4.6 dB`, `decoded: true`, `deliveryBlockedReasons: []`, SHA-256 `2f86abebb6811960ac681f7de5a4b3b232bc59b8518c17d2e93712b618a2a44e`)
  - `story:verify CT-006 --variant short-01` (ออฟไลน์): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`, `deliveryBlockedReasons: []`
  - `story:deliver CT-006 --variant short-01` (dry-run): `testData: false`, `ledgerReserved: false`, `remoteMatches: 0`, `blockers: []`, `deliveryBlockedReasons: []`
  - `story:deliver CT-006 --variant short-01 --approve-delivery --execute`: **`delivered: true`**, `action: "delivered"`, **`readbackVerified: true`**, `fileId: "1S8WCrSeKFMjEvQxogExz-8Z4tRCo1u8g"`, `Output_URL: https://drive.google.com/file/d/1S8WCrSeKFMjEvQxogExz-8Z4tRCo1u8g/view`, โฟลเดอร์ private `1XgYSUDGsTwiqHwnDEIiAxEu_X-ANVtFO` (`ownedByMe=true`, `shared=false`), อัปเดต `Status=COMPLETED`, `Progress=100`, `Output_URL` และเพิ่ม `Logs` `DELIVERY_VERIFIED` พร้อมจองบันทึกใน `.delivery-private/CT-006.json` (`SINGLE_MACHINE_LOCAL_LEDGER_ONLY`)
- **ข้อห้าม/สถานะคลาวด์:** `CT-006` เป็น private และยังไม่เผยแพร่สาธารณะ **ห้ามอัปโหลดซ้ำหรือเขียนใบเสร็จซ้ำ**; `CT-004` ไม่ได้แตะ; `CT-007` ยังเป็น `PENDING` รอเจ้าของสั่งผลิต
- **สถานะ Git:** เอกสารสรุปรอบส่งมอบ `CT-006` และการยกเลิก `CT-001`–`CT-004` รวม commit และ push ขึ้น `origin/main` ในรอบนี้แล้ว
- **ขั้นถัดไป:** รอเจ้าของสั่งเริ่มผลิต **`CT-007`** (`1920×1080`, 24 ฉาก, `BEDTIME_AOEDE_NATURAL_V1` 4 ช่วง × 6 ฉาก + ดนตรีกล่อมนอน 6/8 + `--motion STATIC --no-ai-badge --ref manual/references/01-jaopui-girl-ref.png`, ประมาณการ ~`\$1.13`) ครับ

## Step 16 · เตรียม `CT-007` เป็นกระต่ายเด็กหญิง + `PENDING` (หยุดก่อนผลิต) · 22 ธันวาคม 2026

- **ขอบเขต:** ปรับบท `CT-007` แถว 8 (24 ฉาก, 600s) และคัดลอกภาพอ้างอิงตามที่เจ้าของอนุมัติ **แล้วหยุดทันทีก่อนเรียก Gemini API เพื่อประหยัด token** (ไม่มีการสร้างเสียง/ภาพ/เรนเดอร์/ส่งมอบในรอบนี้)
- **การดำเนินการที่ยืนยันแล้ว:**
  - `updateJobContent` แถว 8 (`2026-12-22T13:37:32.178+07:00`, ไม่เขียน `Logs`, readback ผ่าน): เปลี่ยนบททั้ง 24 ฉากเป็นกระต่ายเด็กหญิง (`เธอ`/`หนู`/`แม่คะ`/`ค่ะ`/`นะคะ`, เว้นวรรค `เจ้าปุย `, คง `เขา` เฉพาะตอนหมายถึงพระจันทร์) และเปลี่ยน `visualQuery` ทั้ง 24 ฉากให้ล็อกชุดตรง `01-jaopui-girl-ref.png`
  - `jobs:set-status CT-007 --status PENDING --execute` (`2026-12-22T13:38:04.856+07:00`): เปลี่ยน `DRAFT → PENDING`
  - `jobs:validate CT-007`: `valid: true`, `scenes: 24`, `duration: 600`, `sceneSeconds: 600`
  - คัดลอก `.stories-private/CT-007/manual/references/01-jaopui-girl-ref.png` (`mode 0600`)
- **สถานะ Git/คลาวด์:** เชื่อม GitHub CLI (`gh`) แล้ว; commit `ee05715`, `b26eec2` และบันทึกการเตรียม `CT-007` ซิงก์ขึ้น `origin/main` เรียบร้อย; `CT-006` v6 ยังไม่ส่งมอบ (`Settings!test_data=true`, 14 ไฟล์ `PENDING_REVIEW`)
- **ขั้นถัดไป (รอบใหม่):** ผลิต `CT-007` (`1920×1080`, 24 ฉาก, `BEDTIME_AOEDE_NATURAL_V1` พากย์ต่อเนื่อง 4 ช่วง × 6 ฉาก + ดนตรีกล่อมนอน 6/8 + `--motion STATIC --no-ai-badge --ref manual/references/01-jaopui-girl-ref.png`, ประมาณการ ~`\$1.13`) เมื่อเจ้าของสั่งเริ่มครับ

## Step 16 · อัปเกรดดนตรีกล่อมนอน (`storyMusic`) & `CT-006` v6 · 22 ธันวาคม 2026

- **ขอบเขต:** ปรับตามคำขอเจ้าของ ("เพิ่ม sound background แบบดนตรีกล่อมนอน") โดยอัปเกรด `storyMusic` ใน `src/render/music.ts` ให้เป็นเพลงกล่อมนอนต้นฉบับไร้ลิขสิทธิ์ 100% แบบ **6/8 ลูป 16 วินาทีไร้รอยต่อ** (คง `music()` เดิมและไม่เรียก API จริง) แล้วเรนเดอร์ `CT-006` v6 ใหม่โดยใช้เสียง `Aoede` v5 + ภาพแคชเดิมทั้ง 7 ฉาก (`\$0.00`)
- **องค์ประกอบดนตรีกล่อมนอน (`src/render/music.ts`):**
  1. Warm stereo breathing pad (4 บาร์ × 4s, raised-cosine overlap ไร้คลิก, detune `±0.18 Hz`, LFO 2 รอบต่อ 16s)
  2. Soft felt piano จังหวะโยกกล่อม 6/8 (`[root, fifth, third, high, third, fifth]`)
  3. Delicate music-box / celesta melody เหนือขึ้น 1 octave (ปรับตามทั้ง 6 `MusicMood`)
  4. Seamless circular stereo hall echo (2-tap cross-channel `+0.33s`/`+0.67s`) + soft `tanh` saturation ก่อน normalize peak `2800`
- **ผลวัดเสียงดนตรีดิบ (`WARM` 16s):** `peak: 2800` (`-21.37 dBFS`), `mean_volume: -29.8 dB` (อยู่ใต้เสียงพากย์ `-16 dBFS` ประมาณ `13.8 dB`), สร้างความยาว `600s` ได้ใน `2.42s`
- **ผลรันจริง `CT-006` v6 (`\$0.00` API cost):**
  - `story:render CT-006 --variant short-01 --no-ai-badge --accept-actual-timing --overwrite --execute`: สร้าง `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,075` ไบต์, `1080×1920`, `30 fps`, `1,372` เฟรม, วิดีโอ `45.733s`, เสียง `45.731s`, peak `-4.6 dB`, `decoded: true`, SHA-256 `2f86abebb6811960ac681f7de5a4b3b232bc59b8518c17d2e93712b618a2a44e`)
  - `story:verify --variant short-01` (ออฟไลน์): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`; `ebur128`: **`-17.8 LUFS`**, **`LRA 2.4 LU`**, True Peak **`-4.6 dBFS`**
- **เทสต์ & สถานะ Git/คลาวด์:** เพิ่มเทสต์ RMS และ loop wrap ใน `tests/story-render.test.ts` (31 tests); `CT-006` ยังไม่ส่งมอบ (`Settings!test_data=true`, 14 ไฟล์ `PENDING_REVIEW`); `CT-007` ยังเป็น `DRAFT`; Git commit `ee05715` อยู่ในเครื่อง (ยังไม่ได้ push และยังไม่ได้ commit รอบ v6 นี้)
- **ขั้นถัดไป:** รอเจ้าของฟัง `CT-006` v6 ยืนยันความดังและอารมณ์ดนตรีกล่อมนอนก่อนส่งมอบ `CT-006` หรือเริ่มผลิต `CT-007`

## Step 16 · บันทึกพรีเซ็ตเสียงหลัก `BEDTIME_AOEDE_NATURAL_V1` · 22 ธันวาคม 2026

- **ขอบเขต:** เจ้าของอนุมัติเสียง **`CT-006` v5** ("เสียงโอเคแล้ว บันทึกรูปแบบเสียงไว้ด้วย จะได้ไม่ต้องแก้บ่อยๆ") จึงบันทึกรูปแบบเสียงเป็นพรีเซ็ตกลางที่นำกลับมาใช้ซ้ำได้ทั้งในโค้ดและเอกสาร (ไม่มีการเรียก Live API, ไม่เขียนคลาวด์, ไม่แก้ `.env`/`secrets/`/`CT-004`/`CT-006` MP4/`CT-007`)
- **ไฟล์โค้ดและเทสต์ที่แก้:**
  - `src/presets/storybook.ts`: เพิ่ม `VoicePresetSpec`, `BEDTIME_VOICE_PRESET` (`id: "BEDTIME_AOEDE_NATURAL_V1"`, `status: "OWNER_APPROVED_DEFAULT"`, `voiceName: "Aoede"`, `deliveryMode: "CONTINUOUS_PASS_SLICED"`, prompt ต่อเนื่อง/รายฉาก, ค่าตัดแบ่ง FFmpeg, ค่า leveling `-16.0 dBFS`, ผลวัด `CT-006` v5), `buildBedtimeVoiceStylePrompt` และผูก `defaultVoicePreset` บน `STORY_BEDTIME` และ `STORY_SHORT`
  - `src/config.ts` & `.env.example`: เปลี่ยนค่าเริ่มต้น `GEMINI_DEFAULT_TTS_VOICE` / `GEMINI_TTS_VOICE` จาก `"Kore"` เป็น `"Aoede"` *(ไม่ได้แก้ `.env` จริง)*
  - `src/cli.ts`: `story:audio` และ `story:prepare` ใช้ `BEDTIME_VOICE_PRESET.perSceneStylePrompt` เป็นค่าเริ่มต้นเมื่อไม่ส่ง `--style-prompt`, และขยาย `--style-prompt` สูงสุดจาก `400` เป็น `800` ตัวอักษร (คง signature ฟังก์ชัน library เดิมให้เทสต์เก่าเข้ากันได้)
  - `tests/story-manifest.test.ts`, `tests/story-gemini.test.ts`, `tests/jobs-status.test.ts`: เพิ่มเทสต์ยืนยัน preset, `buildBedtimeVoiceStylePrompt`, default voice `"Aoede"`, และขอบเขต `--style-prompt` (`520` ผ่าน, `801` exit `2`)
- **เอกสารที่อัปเดต:** `TTS_PROVIDERS.md`, `STORY_PRODUCTION.md`, `README.md`, `AGENTS.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `CHANGELOG.md`
- **ข้อสังเกตสำหรับเจ้าของ:** หากไฟล์ `.env` ในเครื่องยังมีบรรทัด `GEMINI_TTS_VOICE=Kore` ให้เปลี่ยนเป็น `Aoede` หรือลบบรรทัดนั้นออก
- **ขั้นถัดไป:** รอเจ้าของอนุมัติเริ่มผลิต **`CT-007`** (10 นาที, 24 ฉาก, `DRAFT`) ด้วยพรีเซ็ตเสียง `BEDTIME_AOEDE_NATURAL_V1` หรือส่งมอบ `CT-006` หลังตั้ง `Settings!test_data=false` และตรวจสิทธิ์สื่อทั้ง 14 ไฟล์

## Step 16 Revision 4 · `CT-006` v5 (Single-Pass Continuous `Aoede` Narration) · 22 ธันวาคม 2026

- **ขอบเขต:** ปรับตามฟีดแบ็กเจ้าของ ("เสียงช่วงที่ 2 ฟังดูดีสุด ลองปรับเสียงที่เหลือให้เหมือนช่วงที่ 2 และให้ธรรมชาติกว่านี้"): พากย์ `Aoede` **รวดเดียวทั้งเรื่อง** (`gemini-2.5-flash-preview-tts`, ไฟล์ต้นฉบับ `/tmp/ct006-v5-continuous.wav` ยาว `82.291s`, SHA-256 `48d1ee9f5a03607645836de75f8160a68e3b30f096acbe155fa39ea9ca145038`) แล้วตัดช่วงเงียบระหว่างย่อหน้า (~`6.3–6.7s`) ด้วย FFmpeg `atrim` + `asetpts=PTS-STARTPTS` + fade-in/out `15 ms` ลง `.stories-private/CT-006/manual/audio/scene-1..7.wav` (ไม่มีการแก้โค้ด `src/`, ใช้ภาพแคชเดิม 7/7 \$0.00)
- **เปรียบเทียบจังหวะพูด (`cps`) v4 → v5:**
  - ฉาก 1: `8.9` → `10.1` · ฉาก 2 (ต้นแบบที่เจ้าของชอบ): `9.8` → `10.6` · ฉาก 3: `9.3` → `11.1` · ฉาก 4: `13.1` (เร่ง) → `12.2` · ฉาก 5: `7.5` (ยืด) → `9.9` · ฉาก 6: `9.2` → `10.2` · ฉาก 7: `11.9` (เร่ง) → `10.0`
  - **ส่วนต่างเร็วสุด–ช้าสุดลดจาก `5.6 cps` เหลือ `2.3 cps`**; ความยาวเสียงรวม `45.731s` (ใกล้เป้าหมาย `45s` ของ `STORY_SHORT` มากขึ้นจาก `50.157s` ใน v4)
  - Active-Speech RMS ดิบ `-17.70` ถึง `-14.12 dBFS` → ปรับ gain อัตโนมัติ `-1.88` ถึง `+1.70 dB` (ฉาก 4–5 อยู่ใน deadband `0 dB`)
- **ตรวจตัดต่อรายฉาก:** ตรวจถอดข้อความแยกครบทั้ง 7 ไฟล์ `scene-1..7.wav` ไม่พบคำขาด/เสียงซ้อน และแสดง `"เจ้าปุย"` (ไม่มีไม้จัตวา) ครบทั้งฉาก 2, 5, 7 (ควรให้เจ้าของฟังยืนยันวรรณยุกต์ไทยละเอียดด้วยหูอีกครั้ง)
- **ผลรันจริง (`CT-006` v5):**
  - `story:prepare CT-006 --preset STORY_SHORT --voice Aoede --motion STATIC --no-ai-badge --ref manual/references/01-jaopui-girl-ref.png --overwrite --execute` (ไม่ใส่ `--style-prompt` เพื่อให้โหลด `MANUAL_WAV` แทนแคช v4) + `story:validate --variant short-01`: `valid: true`, `actualDurationSeconds: 45.730958` (ภาพแคชเดิม 7/7 \$0.00, `MANUAL_WAV` 7/7)
  - `story:render CT-006 --variant short-01 --no-ai-badge --accept-actual-timing --overwrite --execute`: สร้าง `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,481` ไบต์, `1080×1920`, `30 fps`, `1,372` เฟรม, วิดีโอ `45.733s`, เสียง `45.731s`, peak `-4.8 dB`, `decoded: true`, SHA-256 `b0c0042c94fdb51d50919e43347eb7bd264d0bf08da0ef01d676b4be4da12865`)
  - `story:verify --variant short-01` (ออฟไลน์): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`; `ebur128`: **`-17.9 LUFS`**, **`LRA 2.5 LU`**, True Peak **`-4.8 dBFS`**
  - **ยังไม่ส่งมอบขึ้น Drive (`test_data=true`, 14 ไฟล์ `PENDING_REVIEW`) / ยังไม่แตะ `CT-007` (`DRAFT`) หรือ `CT-004`**
- **หมายเหตุโมเดล:** พบคำเตือน deprecation ของ `gemini-2.5-flash-preview-tts` ในเอกสารทางการ Google AI (ยังไม่เปลี่ยนโมเดลจนกว่าเจ้าของอนุมัติ)
- **ขั้นถัดไป:** รอเจ้าของฟัง `CT-006` v5 ยืนยันความธรรมชาติและวรรณยุกต์ `ปุย`/`ปุ๋ย` แล้วอนุมัติเริ่มผลิต `CT-007` (แนะนำพิจารณาพากย์ต่อเนื่องแบ่งเป็นช่วง/บทสำหรับ 24 ฉาก)

## Step 16 Revision 3 · `CT-006` v4 (Steady `Aoede` Tone + Per-Scene Loudness Leveling) · 22 ธันวาคม 2026

- **ขอบเขต:** ปรับตามฟีดแบ็กเจ้าของ (ภาพโอเคแล้ว; บางประโยคเบาและหลุดโทน): (1) เพิ่มระบบปรับความดังเสียงพากย์ต่อฉากอัตโนมัติ (Active-Speech RMS leveling เป้าหมาย `-16.0 dBFS`, clamp `[-6, +6] dB`), (2) สร้างเสียง `Aoede` ใหม่ด้วยพรอมป์คุมโทนสม่ำเสมอไม่ดรอปเสียง/ไม่ดัดเสียงตัวละครเกินจริง (ภาพ 7 ฉากใช้แคชเดิม \$0.00)
- **โค้ดที่แก้:** `src/audio/wav.ts` (`measureActiveSpeechRmsDbfs`, `computeSceneGainDb`), `src/render/graph.ts` (`audioGainDb?: number`, `,volume=X.XXdB`), `src/render/story.ts` (leveling อัตโนมัติสำหรับ `PER_SCENE_WAV` >= 2 ฉาก), `tests/story-render.test.ts` (30 tests; รวม **25 ไฟล์ / 301 tests passed**)
- **ผลรันจริง (`CT-006` v4):**
  - `story:audio --voice Aoede --style-prompt ... --execute`: สร้างครบ **7/7 ฉาก** (รวม `50.157s`; ช่วงห่างความดังดิบลดจาก **5.2 dB** ใน v3 เหลือ **1.81 dB**, และหลัง leveling ทุกฉากอยู่ที่ **`-16.00` ถึง `-15.89 dBFS`**)
  - `story:prepare --voice Aoede --motion STATIC --no-ai-badge --style-prompt ... --ref ... --overwrite --execute` + `story:validate --variant short-01`: `valid: true` (ภาพแคชเดิม 7/7 \$0)
  - `story:render --variant short-01 --no-ai-badge --overwrite --accept-actual-timing --execute`: สร้าง `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,841,357` ไบต์, `1080×1920`, `30 fps`, `1,505` เฟรม, วิดีโอ `50.167s`, เสียง `50.157s`, peak `-3.3 dB`, `decoded: true`, SHA-256 `b44f8cdb57853e930e41a9dd36b3533e5ab0be90bc92fb6c4a6824e72b86bf52`)
  - `story:verify --variant short-01` (ออฟไลน์): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`; `ebur128`: **`-17.6 LUFS`**, **`LRA 2.3 LU`**, True Peak **`-3.3 dBFS`**
  - **ยังไม่ส่งมอบขึ้น Drive / ยังไม่แตะ `CT-007` (`DRAFT`)**
- **ขั้นถัดไป:** รอเจ้าของฟัง `CT-006` v4 ยืนยันความสม่ำเสมอของเสียง แล้วจึงอนุมัติผลิต `CT-007` (10 นาที, 24 ฉาก)

## Step 16 Revision 2 · `CT-006` v3 (`Aoede` โทนนุ่มนวล/อบอุ่น/สดใส + `--no-ai-badge`) · 22 ธันวาคม 2026

- **ขอบเขต:** ปรับตามฟีดแบ็กเจ้าของ: (1) เพิ่ม `--no-ai-badge` บน `story:prepare`/`story:preview`/`story:render` เพื่อเอาคำว่า `ภาพจำลอง AI` บนภาพออก (ยังเก็บ provenance ใน `manifest.assetProvenance` ครบ), (2) เปลี่ยนเสียงจาก `Kore` (เนือย, `54.717s`) เป็น **`Aoede`** พร้อม `--style-prompt` โทนนุ่มนวล อบอุ่น สดใส ไม่เนือย
- **โค้ดที่แก้:** `src/story/production.ts` (`showAiBadge?: boolean`), `src/cli.ts` (`--no-ai-badge`), `tests/jobs-status.test.ts` (เพิ่มเป็น 11 tests; รวม **25 ไฟล์ / 300 tests passed**)
- **ผลรันจริง (`CT-006` v3):**
  - `story:audio --voice Aoede --style-prompt ... --execute`: สร้างเสียง `Aoede` ครบ **7/7 ฉาก** (ไม่มี header warning; รวม `49.077s` — เร็วกว่า v2 ถึง `5.64s`) **ภาพทั้ง 7 ฉากใช้แคชเดิม \$0.00**
  - `story:prepare --voice Aoede --motion STATIC --no-ai-badge --style-prompt ... --ref ... --overwrite --execute` + `story:validate --variant short-01`: `valid: true`, `aiLabeled: false` ครบ 7 ฉาก
  - `story:render --variant short-01 --no-ai-badge --overwrite --accept-actual-timing --execute`: สร้าง `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,428,670` ไบต์, `1080×1920`, `30 fps`, `1,473` เฟรม, วิดีโอ `49.1s`, เสียง `49.077s`, peak `-3.9 dB`, `decoded: true`, SHA-256 `51c7a46d4b7cc16a7b0ce0c387b6fc92c0e51465654e767143192610329df4b9`)
  - `story:verify --variant short-01` (ออฟไลน์ใน sandbox): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`; แยกเฟรม `/tmp/ct006-v3-check.png` (`t=5s`) ตรวจด้วยตาแล้ว **ไม่มีคำว่า `ภาพจำลอง AI`**, ซับ Style E คมชัด
  - **ยังไม่ส่งมอบขึ้น Drive / ยังไม่แตะ `CT-007` (`DRAFT`)**
- **ขั้นถัดไป:** รอเจ้าของฟัง `CT-006` v3 ยืนยันโทนเสียง `Aoede` (หรือลอง `Leda`/`Zephyr` หากต้องการปรับเพิ่ม) ก่อนเริ่มผลิต `CT-007` (10 นาที, 24 ฉาก)

## Step 16 Revision · `CT-006` v2 (กระต่ายเด็กหญิง + ล็อกชุดด้วย `--ref` + `--motion STATIC` + แก้เสียง "เจ้าปุย") · 22 ธันวาคม 2026

- **ขอบเขต:** ปรับตามฟีดแบ็กเจ้าของสำหรับ `CT-006`: (1) ชุดตัวละครไม่ตรงกัน → สร้างภาพต้นแบบ `--ref` ล็อกชุด, (2) ออกเสียง "ปุย" เป็น "ปุ๋ย" → เว้นวรรค `เจ้าปุย ก้มมองบ่อน้ำ` + `--style-prompt`, (3) เปลี่ยนเป็นกระต่ายเด็กหญิงลงท้ายด้วย "คะ/ค่ะ", (4) ปิดภาพสั่นด้วย `--motion STATIC`, (5) ให้ลิงก์ตรวจเครดิต Google ทางการ
- **โค้ดที่แก้:** `src/story/production.ts` (`motion?: MotionEffect`), `src/cli.ts` (`--motion` บน `story:prepare`, `--style-prompt` บน `story:audio` & `story:prepare`), `src/google/status.ts` (`writeJobContent`, `updateJobContent`), `tests/jobs-status.test.ts` (เพิ่มเป็น 10 tests; รวม **25 ไฟล์ / 299 tests passed**)
- **ผลรันจริงที่เจ้าของอนุมัติ (`CT-006` v2):**
  - `updateJobContent` (แถว 7): ปรับ `Hook`/`Script`/`Scenes_JSON` เป็นกระต่ายเด็กหญิง "เจ้าปุย" (`เธอ`, `แม่คะ`, `ด้วยค่ะ`, `ฝันดีนะคะ`) และล็อกคำบรรยายชุดในทุก `visualQuery`, ตรวจอ่านกลับตรง (`2026-12-22T10:07:29.159+07:00`, ไม่เขียน `Logs`)
  - สร้างภาพต้นแบบ `.stories-private/CT-006/manual/references/01-jaopui-girl-ref.png` (`768×1344`, `1,461,722` ไบต์, SHA-256 `7206de4e3659757b943e6c878b3f94996e784dd415b8319bd860f417fb88dfcc`) — ตรวจด้วยตาแล้ว ชุดน้องกระต่ายเหลืองอ่อนคอปกบัวติดดาวทอง + แม่กระต่ายชุดครีมคลุมไหล่ลาเวนเดอร์ชัดเจน
  - `story:audio --style-prompt ... --execute`: สร้างเสียง `Kore` ครบ **7/7 ฉาก** (ไม่มี header warning, รวม `54.717s`; ตรวจถอดข้อความเบื้องต้นได้ `เจ้าปุย` ไม่มีไม้จัตวาและ `คะ/ค่ะ` ครบ — ให้เจ้าของฟังยืนยันวรรณยุกต์ตอนตรวจคลิปจริง)
  - `story:assets --ref manual/references/01-jaopui-girl-ref.png --execute`: สร้างภาพ 9:16 ครบ **7/7 ฉาก** — เปิดตรวจครบทุกภาพแล้ว ชุดตรงตามต้นแบบทั้ง 7 ฉาก (โบว์ชมพูมองไม่เห็นตามมุมหันหน้าในฉาก 1, 2, 7 และฉาก 2 ถือโคมไฟข้างบ่อ)
  - `story:prepare --motion STATIC --style-prompt ... --ref ... --overwrite --execute` + `story:validate --variant short-01`: `valid: true`, `actualDurationSeconds: 54.716708` (`OVERRUN_REQUIRES_APPROVAL`, อยู่ในช่วง `30–60s` ของ `STORY_SHORT`)
  - `story:render --variant short-01 --overwrite --accept-actual-timing --execute`: สร้าง `outputs/CT-006/CT-006-short-01-story_short.mp4` (`10,181,703` ไบต์, `1080×1920`, `30 fps`, `1,642` เฟรม, วิดีโอ `54.733s`, เสียง `54.717s`, peak `-1.8 dB`, `decoded: true`, SHA-256 `452e852be58c53d285a72a5a66a9e46c21e37da594150457905c6155e345bfe0`)
  - `story:verify --variant short-01` (ออฟไลน์ใน sandbox): `verified: true`, `receiptMatched: true`, `decoded: true`, `h264`/`aac`
  - **ยังไม่ส่งมอบขึ้น Drive / ยังไม่แก้ `CT-007` (`DRAFT`)**
- **ขั้นถัดไป:** รอเจ้าของตรวจคลิป `CT-006` v2 และยืนยันว่าจะนำชุดภาพต้นแบบ + `--motion STATIC` + บทกระต่ายเด็กหญิงไปใช้ผลิต `CT-007` (10 นาที, 24 ฉาก) หรือไม่

## Step 16 · Pilot Story (`CT-006` Local Verified MP4) & `jobs:set-status` CLI · 21 ธันวาคม 2026

- **ขอบเขต:** เจ้าของอนุมัติเริ่ม Step 16, เพิ่ม `GEMINI_API_KEY` ใน `.env` แล้ว และขอให้เปลี่ยนสถานะ Google Sheets ผ่านคำสั่งได้โดยไม่ต้องเข้าไปแก้ชีตเอง
- **โค้ดที่เพิ่ม/แก้ (`jobs:set-status`):**
  - เพิ่ม `src/google/status.ts` (`manualJobStatusSchema`, `formatBangkokIso`, `createGoogleStatusGateway`, `updateJobStatus`) — สลับได้เฉพาะ `DRAFT ↔ PENDING` เมื่อ `Output_URL`/`Error_Message` ว่าง, dry-run เป็นค่าเริ่มต้น, atomic `batchUpdate` (`retry: false`) เฉพาะ `Status` กับ `Updated_At` (`+07:00`), **ไม่เขียน `Logs`** (กัน `RECEIPT_CONFLICT` ตอน `story:deliver`), และตรวจ readback หลังเขียน
  - แก้ `src/cli.ts`, `package.json` (เพิ่ม `jobs:set-status`), `tests/import.test.ts` และเพิ่ม `tests/jobs-status.test.ts` (7 tests)
- **ผลตรวจออฟไลน์ (ใน sandbox):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**25 ไฟล์ / 296 tests passed**)
  - `npm run jobs:set-status -- CT-004 --status COMPLETED` — `USAGE` (`EXIT=2`)
  - `npm run jobs:set-status -- CT-006 --status PENDING --dry-run --execute` — `USAGE` (`EXIT=2`)
  - `npm run jobs:render -- CT-004` — `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`)
- **ผลรันจริงที่เจ้าของอนุมัติ (`CT-006`, `STORY_SHORT`, "เจ้าปุยกับพระจันทร์สองดวง"):**
  - `jobs:set-status CT-006 --status PENDING --execute` — แถว 7 เปลี่ยน `DRAFT → PENDING` และ readback ตรง (`2026-12-21T17:12:08.055+07:00`)
  - `story:audio CT-006 --preset STORY_SHORT --execute` — Gemini TTS (`gemini-2.5-flash-preview-tts`, เสียง `Kore`) สร้างครบ **7/7 ฉาก** (ไม่มี header warning; เวลารวมจริง `44.237s` เทียบแผน `45s`, ประมาณการ dry-run `\$0.0144`)
  - `story:assets CT-006 --preset STORY_SHORT --execute` — Gemini Image (`gemini-2.5-flash-image`, 9:16 `768×1344`) สร้างครบ **7/7 ฉาก** (ประมาณการ dry-run `\$0.273`)
  - `story:prepare` + `story:validate` (`--variant short-01`) — `manifest-short-01.json` ผ่าน (`valid: true`, `1,350` เฟรมตามแผน, `actualDurationSeconds: 44.236708`, `requiresTimelineApproval: false`)
  - `story:render CT-006 --variant short-01 --execute` — สร้าง `outputs/CT-006/CT-006-short-01-story_short.mp4` (`22,056,235` ไบต์, `1080×1920`, `30 fps`, `1,328` เฟรม, วิดีโอ `44.267s`, เสียง `44.237s`, peak `-3.9 dB`, `decoded: true`, SHA-256 `cd942e1aaa786e44921d4d42d8bd796dfe1e74a81ea2a2fefeb69199667a3a9e`)
  - `story:verify CT-006 --variant short-01` (ออฟไลน์ใน sandbox) — `verified: true`, `receiptMatched: true`, `decoded: true`, `video: "h264"`, `audio: "aac"`
  - **ยังไม่ส่งมอบขึ้น Drive / ยังไม่แก้ `COMPLETED` / ยังไม่แตะ `CT-007` (`DRAFT`):** รอเจ้าของเปิดตรวจคลิป `CT-006` (คุณภาพเสียง `Kore`, หน้าตา "เจ้าปุย", ซับ Style E และสิทธิ์สื่อทั้ง 14 ไฟล์ซึ่งยังเป็น `PENDING_REVIEW`)
- **ขั้นถัดไป:** รอเจ้าของตรวจ `CT-006` แล้วแจ้งอนุมัติผลิต `CT-007` (`STORY_BEDTIME` 10 นาที 24 ฉาก — ว่าจะใช้เสียง `Kore` เดิม / เปลี่ยนเสียง / เพิ่ม `--ref`) และตั้ง `Settings!test_data=false` ก่อนอนุมัติ `story:deliver`

## ปรับปรุง Master Spec `AI_STORY_FACTORY_BEDTIME_24.md` ให้ตรงกับ `STORY_PRODUCTION.md` (21 ธันวาคม 2026)

- **ขอบเขต:** อัปเดต [AI_STORY_FACTORY_BEDTIME_24.md](AI_STORY_FACTORY_BEDTIME_24.md) ทับฉบับเดิม (คงโครงสร้างครบ 24 ข้อและกฎไม่เปลี่ยน) ให้ตรงกับ **Google AI Pro 3-Pool Hybrid Workflow** และคู่มือ/Prompt Template การเขียนนิทานใน [STORY_PRODUCTION.md](STORY_PRODUCTION.md) รวมถึงสถานะจริงของโค้ด Step 11–15 + Hybrid Workflow (ไม่มีการแก้โค้ด `src/`, `tests/`, `.env`, `secrets/`, `package.json`, CT-004 หรือคลาวด์)
- **ไฟล์ที่แก้:** `AI_STORY_FACTORY_BEDTIME_24.md`, `STORY_PRODUCTION.md` (เก็บข้อความเก่า Step 11: Preset, Option A, `story:deliver` separate `Job_ID`), `README.md` (เก็บข้อความเก่าบรรทัด 88), `AGENTS.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`
- **ผลตรวจรอบนี้:** เอกสารล้วน — ไม่มีการเรียก Live Google/Gemini API, ไม่เขียนคลาวด์, ไม่ commit/push; ตรวจจริง `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่าน (**24 ไฟล์ / 289 tests passed**), `npm run jobs:render -- CT-004` ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`), `git grep` ไม่พบ secret จริงใน `*.md`, `git diff --check` ผ่าน (`EXIT=0`)
- **ขั้นถัดไป:** ยังคงหยุดรออนุมัติ **Step 16 (Pilot Story — นิทานนำร่อง 1 เรื่องแรก)**

## Google AI Pro Hybrid Workflow Integration (Whisk + Flow + AI Studio — Offline Verified) สำเร็จ 21 ธันวาคม 2026

- **ขอบเขต:** นำข้อสรุปโควตาฟรี 3 ก้อนของผู้ใช้ **Google AI Pro (Gemini Pro)** มาปรับใช้กับระบบโดยคงการทำงานแบบ **MANUAL / ON-DEMAND**, OAuth scopes เดิม (`spreadsheets`, `drive.file`), โครงสร้าง Google Sheets เดิม และ CT-004 Sunrise เดิมทุกประการ
- **ไฟล์ที่เพิ่ม:** `src/media/local-video.ts`, `tests/story-hybrid.test.ts`
- **ไฟล์ที่แก้:** `src/story/schema.ts` (`assetKindSchema` เพิ่ม `"video"`), `src/media/gemini-image.ts` (`discoverReferenceImages`, `MAX_REFERENCE_IMAGES = 6`), `src/story/media-service.ts` (รองรับ Whisk refs + ข้ามฉากที่มี `manual/videos/` หรือ `manual/images/` อัตโนมัติเพื่อประหยัดเครดิต API), `src/render/graph.ts` & `src/render/story.ts` (hybrid video + image FFmpeg normalization, mute เสียงคลิป Flow, `-stream_loop -1 -i`), `src/story/production.ts` (hybrid discovery & manifest `vid-<N>` / `aiLabeled: true` / `PENDING_REVIEW`), `src/cli.ts` (`--ref`), `tests/import.test.ts` และเอกสาร `STORY_PRODUCTION.md`, `README.md`, `ARCHITECTURE.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `CHANGELOG.md`, `AGENTS.md`
- **ผลการตรวจจริง (100% ออฟไลน์ — ZERO live API calls / ZERO cloud writes):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**24 test files, 289 tests passed**; เพิ่ม `tests/story-hybrid.test.ts` 3 suites รวม real FFmpeg hybrid 24fps Flow MP4 + 1080p PNG Ken Burns + Thai WAV + BGM + Style E E2E render) *(หมายเหตุ: รอบแรก `format:check` แจ้ง 2 ไฟล์ `src/story/production.ts`, `tests/story-hybrid.test.ts` จึงจัด format ด้วย `prettier --write` และตรวจ `npm run format:check` ซ้ำ)*
  - `npm run cli -- --help` — ผ่าน (`EXIT=0`)
  - `npm run story:assets -- CT-004 --preset STORY_BEDTIME --ref ../bad.png` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:prepare -- CT-004 --preset STORY_BEDTIME --ref ../bad.png` — ได้ `USAGE` (`EXIT=2`)
  - `npm run jobs:render -- CT-004` — ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`)
  - `git diff --check` — ผ่าน (`EXIT=0`)
- **ขั้นถัดไป:** ยังคงหยุดรออนุมัติ **Step 16 (Pilot Story — นิทานนำร่อง 1 เรื่องแรก)** ตามเดิม

## Step 15 · Verified Delivery (`story:deliver` — Offline Verified) สำเร็จ 21 ธันวาคม 2026

- **ขอบเขต:** ดำเนินการ Step 15 ตามที่เจ้าของอนุมัติ เชื่อมระบบส่งมอบเข้า private Drive + atomic Sheets/Logs receipt + readback + manual `--reconcile` recovery โดยคง OAuth scopes เดิม (`spreadsheets`, `drive.file`) และไม่แตะ CT-004
- **ไฟล์ที่เพิ่ม:** `src/google/deliver.ts`, `src/story/delivery-service.ts`, `tests/story-delivery.test.ts`
- **ไฟล์ที่แก้:** `src/cli.ts` (`story:deliver`), `package.json`, `tests/import.test.ts` และเอกสารที่เกี่ยวข้อง
- **ผลการตรวจจริงรอบนี้ (100% ออฟไลน์ — ZERO live Google API calls / ZERO cloud writes):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**23 test files, 286 tests passed**; เพิ่ม 4 test suites จาก Step 14)
  - `npm run cli -- --help` — ผ่าน (`EXIT=0`, แสดง `story:deliver`)
  - `npm run story:deliver -- bad` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:deliver -- CT-004 --dry-run --execute` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:deliver -- CT-004 --execute` — ได้ `DELIVERY_APPROVAL_REQUIRED` (`EXIT=4`)
  - `npm run jobs:render -- CT-004` — ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`)
  - `git diff --check` — ผ่าน (`EXIT=0`)
- **ข้อจำกัดสำคัญ:** `localLedger` ป้องกันการจองซ้ำได้เฉพาะเครื่องและสำเนาโปรเจกต์เดียว (**Google Sheets อย่างเดียวไม่รับประกัน distributed lock**); ยังไม่ได้ทดสอบ `story:deliver` กับคิวจริงเพราะ `test_data=true` และรอเจ้าของอนุมัติงานนำร่องใน Step 16
- **ขั้นถัดไป:** หยุดรออนุมัติ **Step 16 (Pilot Story — นิทานนำร่อง 1 เรื่องแรก)**

## Step 14 · Local Story Production (Offline End-to-End Verified) สำเร็จ 21 ธันวาคม 2026

- **ขอบเขต:** ดำเนินการ Step 14 ตามที่เจ้าของอนุมัติ เชื่อม cache ของ Google AI Studio และ manual fallback เข้ากับเอนจินตัดต่อ Step 12 เพื่อผลิต **verified local MP4** แบบ MANUAL / ON-DEMAND โดยยังไม่ส่งมอบขึ้น Drive (`story:deliver` ยังปิดอยู่)
- **ไฟล์ที่เพิ่ม:** `src/story/production.ts`, `tests/story-production.test.ts`
- **ไฟล์ที่แก้:** `src/render/story.ts` (`verifyRenderedMp4`), `src/cli.ts` (`story:prepare`, `story:validate`, `story:preview`, `story:render`, `story:verify`), `package.json`, `tests/import.test.ts`, `tests/story-gemini.test.ts` และเอกสารที่เกี่ยวข้อง
- **ผลการตรวจจริงรอบนี้ (100% ออฟไลน์ — ZERO live API calls / ZERO cloud writes):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**22 test files, 282 tests passed**; รวมการทดสอบ end-to-end FFmpeg จริงทั้ง `STORY_BEDTIME` 1920×1080 cached-Gemini flow และ `STORY_SHORT` 1080×1920 manual-fallback preview flow + overrun guard + receipt tamper check)
  - `npm run cli -- --help` — ผ่าน (`EXIT=0`, แสดงคำสั่ง `story:prepare`, `story:validate`, `story:preview`, `story:render`, `story:verify`)
  - `npm run story:prepare -- bad --preset STORY_BEDTIME` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:render -- CT-004 --dry-run --execute` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:verify -- bad` — ได้ `USAGE` (`EXIT=2`)
  - `npm run jobs:render -- CT-004` — ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`)
  - `git diff --check` — ผ่าน (`EXIT=0`)
- **ไม่ได้รัน:** Live Google Sheets/Drive, Live Gemini API, การอัปโหลด Drive (`story:deliver` ยังไม่เปิด)
- **ขั้นถัดไป:** หยุดรออนุมัติ **Step 15 (Verified Delivery)**

## Step 13 · Google AI Studio Integration (Offline Verified) สำเร็จ 21 ธันวาคม 2026

- **ขอบเขต:** เชื่อม **Google AI Studio (Gemini TTS + Gemini Image)** ตามที่เจ้าของอนุมัติ พร้อม per-scene SHA-256 cache, character reference support, provenance logging และคง Manual WAV / Local Image เป็นตัวสำรอง
- **ไฟล์ที่เพิ่ม:** `src/google/gemini-http.ts`, `src/audio/gemini-tts.ts`, `src/media/gemini-image.ts`, `src/story/media-service.ts`, `tests/story-gemini.test.ts`
- **ไฟล์ที่แก้:** `src/config.ts` (`geminiConfig`, `geminiDefaults`), `.env.example` (เพิ่มชื่อคีย์ว่าง), `src/cli.ts` (`story:audio`, `story:assets`), `package.json`, `tests/import.test.ts` และเอกสารที่เกี่ยวข้อง
- **ผลการตรวจจริงรอบนี้ (100% ออฟไลน์ — ZERO live API calls):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**21 test files, 279 tests passed**; เพิ่ม 6 tests จาก Step 12)
  - `npm run cli -- --help` — ผ่าน (แสดง `story:audio`, `story:assets`)
  - `npm run story:audio -- bad --preset STORY_BEDTIME` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:audio -- CT-004 --preset STORY_BEDTIME --dry-run --execute` — ได้ `USAGE` (`EXIT=2`)
  - `npm run story:assets -- CT-004 --preset FACT` — ได้ `USAGE` (`EXIT=2`)
  - `npm run jobs:render -- CT-004` — ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`)
  - `git diff --check` — ผ่าน (`EXIT=0`)
- **ไม่ได้รัน:** ไม่มีการเรียก Gemini API หรือ Google Sheets/Drive จริงในรอบนี้ (ยังไม่มี `GEMINI_API_KEY` ใน `.env`)
- **ขั้นถัดไป:** เจ้าของใส่ `GEMINI_API_KEY` ลงใน `.env` ในเครื่องด้วยตนเอง (ห้ามส่งลงแชต/Git) เพื่อลอง `--dry-run` แล้วค่อยทดสอบ `--execute --scene 1` และ **หยุดรออนุมัติ Step 14 (Local Story Production)**

## Step 12 · Local Story Rendering (Offline FFmpeg Engine) สำเร็จ 21 ธันวาคม 2026

- **ขอบเขต:** ดำเนินการ Step 12 ตามที่เจ้าของอนุมัติ (ตัวเลือก 1) เพื่อสร้างเอนจินตัดต่อ FFmpeg ออฟไลน์รองรับทั้ง `STORY_BEDTIME` (`1920×1080`) และ `STORY_SHORT` (`1080×1920`) บนไฟล์จำลองในเครื่อง โดยยังไม่เรียก Google หรือ Paid API
- **การตัดสินใจของเจ้าของสำหรับ Step 13:** ยืนยันใช้ **Google AI Studio (Gemini TTS + Gemini Image)** ด้วยเครดิต \$10/เดือนผ่าน `GEMINI_API_KEY` ใน `.env` (ทำ cache แยกฉากด้วย SHA-256 และคง Manual WAV / Local Image เป็นตัวสำรอง) — ยังไม่ได้เริ่มพัฒนา รออนุมัติ Step 13
- **ไฟล์ที่เพิ่ม:** `src/render/image-motion.ts`, `src/render/story.ts`, `tests/story-render.test.ts`
- **ไฟล์ที่แก้:** `src/render/timeline.ts` (`storyTimeline`), `src/media/captions.ts` (`reviewedCues`, profile width), `src/render/overlay.ts` (`storyOverlay` Style E + AI badge), `src/render/music.ts` (`storyMusic` 6 moods), `src/render/graph.ts` (`storyGraph`), `src/cli.ts` (`render:story-fixture`), `package.json`, `tests/import.test.ts` และเอกสารที่เกี่ยวข้อง
- **ผลการตรวจจริงรอบนี้ (100% ออฟไลน์):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**20 test files, 273 tests passed**; เพิ่ม 29 tests จาก Step 11)
  - `npm run render:story-fixture -- --preset STORY_BEDTIME` — ผ่าน (`.stories-private/fixture-02ZIdL/fixture-story_bedtime.mp4`, `273,430` ไบต์, `1920×1080`, `180` เฟรม, `30 fps`, H.264/AAC, `6s`/`6s`, `peakDb: -14`, `decoded: true`, ยืนยันฟอนต์ไทย)
  - `npm run render:story-fixture -- --preset STORY_SHORT` — ผ่าน (`.stories-private/fixture-7x0wbk/fixture-story_short.mp4`, `293,355` ไบต์, `1080×1920`, `180` เฟรม, `30 fps`, H.264/AAC, `6s`/`6s`, `peakDb: -14`, `decoded: true`, ยืนยันฟอนต์ไทย)
  - `npm run jobs:render -- CT-004` — ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`)
  - `npm run render:story-fixture -- --preset FACT` — ได้ `USAGE` (`EXIT=2`)
  - `git diff --check` — ผ่าน (`EXIT=0`)
- **ไม่ได้รัน:** Live Google API, Paid Gemini API, การอัปโหลด Drive, การเรนเดอร์คิวจริง
- **ขั้นถัดไป:** หยุดรออนุมัติ **Step 13 (Google AI Studio Integration — Gemini TTS + Gemini Image)**
- **คำสั่งตรวจซ้ำ:**
  ```sh
  export PATH="/Users/pornchaia/.nvm/versions/node/v22.23.4/bin:$PATH"
  npm run typecheck && npm run lint && npm test && npm run build && npm run format:check
  npm run render:story-fixture -- --preset STORY_BEDTIME
  npm run render:story-fixture -- --preset STORY_SHORT
  npm run jobs:render -- CT-004
  git diff --check
  ```

## Step 11 · AI Story Factory (Bedtime v2) Foundation สำเร็จ 21 ธันวาคม 2026

- **ขอบเขต:** เปลี่ยนทิศทางจาก `ai-content-factory` เป็น **AI Story Factory (Bedtime v2)** ตาม [AI_STORY_FACTORY_BEDTIME_24.md](AI_STORY_FACTORY_BEDTIME_24.md) (ครบ 24 ข้อ) โดยใช้นิทานก่อนนอนภาษาไทยฉบับเต็ม 10 นาที (`STORY_BEDTIME`, 1920×1080) เป็น Content หลัก คลิปสั้น 45 วินาที (`STORY_SHORT`, 1080×1920) เป็น Content ประชาสัมพันธ์ และวางแผนทดลอง 10 เรื่องแบบ Manual ใน [STORY_PRODUCTION.md](STORY_PRODUCTION.md)
- **Audit Baseline (ก่อนแก้):** Repository `/Users/pornchaia/ai-content-factory`, HEAD `6449ad1` (`main`), มีเพียง `AI_STORY_FACTORY_BEDTIME_24.md` ที่ untracked, Node `v22.23.4` (ที่ `/Users/pornchaia/.nvm/versions/node/v22.23.4/bin`), ยังไม่เคยเริ่ม Step 11, ผลตรวจเดิมผ่าน `typecheck`, `lint`, `test` (16 ไฟล์ / 201 tests), `build`, `format:check`
- **ไฟล์ที่เพิ่ม:**
  - `src/presets/storybook.ts` — `STORY_BEDTIME`, `STORY_SHORT`, `SUNRISE_REFERENCE`, `presetWarnings`
  - `src/story/schema.ts`, `src/story/characters.ts`, `src/story/storyboard.ts`, `src/story/manifest.ts`, `src/story/service.ts`
  - `src/media/local-image.ts`, `src/media/image-provider.ts`
  - `src/audio/import.ts`
  - `tests/story-manifest.test.ts`, `tests/story-media.test.ts`, `tests/story-plan.test.ts`
  - `STORY_PRODUCTION.md`
- **ไฟล์ที่แก้:**
  - `src/audio/wav.ts` (คง `measureWav` เดิม, เพิ่ม `inspectWav` แบบไม่แก้ต้นฉบับ รองรับ mono/stereo และ `allowInconsistentByteRate`)
  - `src/render/quality.ts` (รองรับ `profile` width/height/fps แบบ backward-compatible)
  - `src/jobs.ts`, `src/cli.ts`, `package.json`, `package-lock.json` (เปลี่ยน `"name"` เป็น `ai-story-factory` ตามที่เจ้าของอนุมัติ, อัปเดต description และเพิ่ม script `story:plan` โดยไม่เปลี่ยน dependencies หรือชื่อโฟลเดอร์/Git remote/Sheets/Drive/Job ID)
  - `.gitignore` (เพิ่ม `.stories-private/`)
  - `tests/import.test.ts` (เพิ่มการตรวจ zero side-effects ของโมดูล Step 11 ทั้งหมด)
  - `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, `README.md`
- **การตรวจออฟไลน์จริงรอบนี้ (ไม่ติดต่อ Google / ไม่ใช้ Paid API / ไม่เรนเดอร์จริง):**
  - `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` — ผ่านทั้งหมด (**19 test files, 244 tests passed**; เดิม 16 ไฟล์ 201 tests)
  - `git diff --check` — ผ่าน (`EXIT=0`)
  - `git check-ignore -v .stories-private/CT-001.json` — ผ่าน (`.gitignore:19:.stories-private/`)
  - `npm run cli -- --help` — ผ่าน (`EXIT=0`, แสดงคำอธิบาย AI Story Factory และคำสั่ง `story:plan`)
  - `npm run jobs:render -- CT-004` — ได้ `PIPELINE_NOT_IMPLEMENTED` (`EXIT=7`) ตามคาด
  - `npm run story:plan -- bad --preset STORY_BEDTIME` — ได้ `USAGE` (`EXIT=2`) ก่อนอ่าน `.env`/Google
  - `npm run story:plan -- CT-004 --preset FACT` — ได้ `USAGE` (`EXIT=2`) ก่อนอ่าน `.env`/Google
- **ไม่ได้รัน / ยังไม่เปิดใช้งาน:** ไม่มีการเรียก Google Sheets/Drive จริง, ไม่มีการเรียก Paid AI API, ไม่มีการสร้าง/เรนเดอร์วิดีโอจริง, ยังไม่เปิด `story:prepare`, `story:validate`, `story:assets`, `story:audio`, `story:preview`, `story:render`, `story:verify`, `story:deliver`
- **ข้อจำกัดและสิ่งที่รอเจ้าของตัดสินใจ:**
  1. Google Sheets `Settings!A2:B` เก็บ profile เดียว (`1080×1920@30`) ดังนั้น `story:plan --preset STORY_BEDTIME` จะรายงาน `PROFILE_MISMATCH` โดยไม่แก้ Settings — ดูทางเลือก multi-profile ใน `STORY_PRODUCTION.md`
  2. **CT-004 Sunrise (Step 10) คงเดิมทุกประการ** ห้าม rerender, reupload หรือแก้ receipt
  3. (ดำเนินการแล้วตามอนุมัติเจ้าของ) เปลี่ยน `"name"` ใน `package.json` และ `package-lock.json` เป็น `ai-story-factory` โดยไม่เปลี่ยนชื่อโฟลเดอร์, Git remote, GitHub repo, Spreadsheet ID/title, Drive folder หรือ Job ID
- **ขั้นถัดไป:** หยุดรออนุมัติ **Step 12 (Local Story Rendering)**
- **คำสั่งตรวจซ้ำ:**
  ```sh
  export PATH="/Users/pornchaia/.nvm/versions/node/v22.23.4/bin:$PATH"
  npm run typecheck && npm run lint && npm test && npm run build && npm run format:check
  git diff --check
  npm run story:plan -- bad --preset STORY_BEDTIME
  npm run story:plan -- CT-004 --preset FACT
  npm run jobs:render -- CT-004
  ```

## การปิดงานทุกครั้ง · 17 ธันวาคม 2026

เจ้าของกำหนดให้ตรวจและปรับทุกไฟล์ที่เกี่ยวข้องก่อนส่งมอบ รวมงานบางส่วนและงานที่ติดขัด บันทึกใน AGENTS.md, PROJECT_STATUS.md, CHANGELOG.md และ ROADMAP.md แล้ว รอบนี้เปลี่ยนเฉพาะเอกสาร Step 10 เสร็จแล้ว ยังรออนุมัติ Step 11 ตรวจด้วย `git diff --check` และ `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่านทุกขั้น รวม 201 tests

## หลัง Step 10 · 17 ธันวาคม 2026

ตรวจแล้วว่า commit `cf8c811` ขึ้น origin/main สำเร็จ รอบนี้ปรับเฉพาะ AGENTS.md, PROJECT_STATUS.md, ROADMAP.md และ CHANGELOG.md ให้ตรงกับผลส่งมอบ CT-004 ที่ตรวจแล้ว สื่อและสคริปต์ส่งมอบยังอยู่เฉพาะเครื่อง การอนุมัติเดิมสิ้นสุดที่ CT-004 รอเจ้าของอนุมัติ Step 11 เพื่อทำ preset จาก Sunrise ยังไม่เริ่มงานใหม่ ตรวจเอกสารด้วย `git diff --check` และ `git grep -n 'Step 11' -- AGENTS.md PROJECT_STATUS.md ROADMAP.md CHANGELOG.md` ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` รวม 201 tests ไม่มีการเขียน Sheets หรือ Drive ในรอบนี้

## Step 10 · ส่งมอบ CT-004 สำเร็จ 17 ธันวาคม 2026

เจ้าของอนุมัติส่งมอบเฉพาะ CT-004 Sunrise แบบ Manual จากเครื่องนี้ ตรวจคิวหลักตรงต้นฉบับ PENDING ไม่มีไฟล์หรือ Logs ซ้ำในขอบเขตสิทธิ์เดิม จอง ID ในเครื่อง ส่ง MP4 18,887,078 ไบต์ไป AI Content Factory - Clips ส่วนตัว ตรวจ parent, MIME, ขนาด และ SHA-256 ตรงก่อนเขียน Content Queue แถว 5 L:N และ P พร้อม Logs ใน batch เดียว ตรวจกลับจากโปรเซสใหม่ด้วย `node .delivery-private/send004.mjs` แบบไม่มีอาร์กิวเมนต์ ได้ alreadyRecorded, COMPLETED 100%, Output_URL ตรง ไฟล์ 1 และ DELIVERY_VERIFIED 1 ไม่เผยแพร่ ไม่เปลี่ยนสิทธิ์หรือ Settings

ไฟล์ที่แก้ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md และไฟล์เฉพาะเครื่องนอก Git .delivery-private/send004.mjs กับ .delivery-private/004.claim ไม่เปิด CLI ผลิตทั่วไป ไม่มี distributed lock การตรวจออฟไลน์ `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่าน 201 tests แยกจากผลจริงข้างต้น ปิดการทดลองนี้ รออนุมัติงานถัดไป เสนอเก็บค่ารูปแบบ Sunrise เป็น preset ใช้ซ้ำ ข้อมูลรอส่งด้านล่างเป็นประวัติก่อนหน้า

Step 10 · เจ้าของพอใจ CT-004 Sunrise แล้ว ตรวจไฟล์ด้วย `ls -l outputs/CT-004/CT-004-Sunrise.mp4` พบ 18,887,078 ไบต์ รอบนี้แก้เฉพาะ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md ไม่รันทดสอบโค้ดซ้ำ ไม่อ่านหรือเขียนคลาวด์ ขั้นถัดไปรอยืนยันส่งมอบเฉพาะ CT-004 ตรวจคิว สิทธิ์ ปลายทางและงานซ้ำก่อนอัปโหลด ตรวจไฟล์บน Drive ก่อนบันทึกผลและ Logs ห้ามเผยแพร่

CT-004 · Step 10 ฉบับตรวจในเครื่อง outputs/CT-004/CT-004-Sunrise.mp4 ใช้ WAV 16:44 ของเจ้าของ 43.69 วินาที หน่วง 350 ms ดนตรีใหม่ 96 BPM (sunrise.mjs) ปรับภาพและซับตามวลี (sunrise_cut.py) 45 วินาที 1350 เฟรม -16.4 LUFS peak -3.2 dBTP ตรวจภาพตัวอย่างและถอดรหัสผ่าน `.tools/ffmpeg -v error -xerror -i outputs/CT-004/CT-004-Sunrise.mp4 -f null -` ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 201 tests แก้ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md รอตรวจมิกซ์และจังหวะซับก่อนส่งออก ยังไม่ได้เขียนคลาวด์

CT-004 · Step 10 อนุมัติ Pexels ฟรี ฉาก 7 ใช้วิดีโอจริง Florian Delée #20466817 ช่วง 0.8–7.2 วินาที แทนท่าเดินจำลอง ฉาก 1 และ 6 คงป้าย AI ไฟล์ใน outputs/CT-004 ได้แก่ real_cut.py, motion/real.mp4, motion/sources-real.json และ CT-004-real-walk.mp4 ตรวจ 3 ภาพและผ่าน `.tools/ffmpeg -v error -xerror -i outputs/CT-004/CT-004-real-walk.mp4 -f null -` และ `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 201 tests แก้ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md รอ WAV Tova ก่อนซิงก์ ไม่มีการเขียนคลาวด์

CT-004 Step 10 · ปรับจังหวะเท้ารับน้ำหนักและลดการไถลใน outputs/CT-004/motion/walk2.cpp และ motion_cut2.py เก็บรุ่นเดิม ตรวจ 8 ภาพและถอดรหัสครบ 1350 เฟรมด้วย `.tools/ffmpeg -v error -xerror -i outputs/CT-004/CT-004-motion-v2.mp4 -f null -` ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 201 tests แก้ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md รอตรวจท่าเดินจำลองที่ลำตัวยังเคลื่อนไหวน้อย และรอ WAV Tova ยังไม่ส่งออก

CT-004 · Step 10 ตัวอย่างในเครื่อง `outputs/CT-004/CT-004-motion-preview.mp4` จาก `motion_cut.py` และ `motion/walk.cpp` เพิ่มภาพจำลอง AI ฉาก 1, 6, 7 พร้อมเงาเดิน ซับและดนตรี เก็บฉบับเดิม ตรวจภาพ 16 ช่วงและถอดรหัส 1350 เฟรม 1080×1920 30 fps 45 วินาที ผ่าน `npm run typecheck && npm run lint && npm test && npm run build` (201 tests) ตรวจซ้ำด้วย `.tools/ffprobe -v error -show_streams outputs/CT-004/CT-004-motion-preview.mp4` รอเจ้าของส่ง WAV บทนี้ ใช้ Tova เท่านั้น แล้วซิงก์เสียงและตรวจสิทธิ์ก่อนส่งออก ยังไม่มีการเขียนคลาวด์ แก้ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md และไฟล์ส่วนตัวใน outputs/CT-004 เท่านั้น

## Step 10 · CT-004 รอเสียง Tova

อนุมัติยกเว้นงานทดสอบเฉพาะ CT-004 ผลิตทดลองแบบ Manual ห้ามเผยแพร่และใช้บริการเสียเงิน ยกเลิกการเตรียมบทใหม่สำหรับรอบนี้ อ่านแถว 5 PENDING ยังไม่มี Output_URL, test_data=true ไม่แก้ชีตหรืออัปโหลด ฉบับตรวจภาพ 8 ฉากใช้ภาพนิ่ง CC0 5 ภาพจัดกรอบใหม่ ซับ 16 ช่วงและดนตรีแต่งด้วยโค้ด ยังไม่มีเสียงพูด เพราะเบราว์เซอร์ AI Studio เข้าไม่ได้และไม่มีคีย์ Gemini รอ WAV จากเจ้าของก่อนปรับซับและตรวจผลจริง อ่านคิวซ้ำและตรวจงานซ้ำก่อนส่งออก ไม่อนุมัติงานอื่น

แก้ PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md เพิ่ม .delivery-private/CT-004.json และ outputs/CT-004/ นอก Git รวมบท Tova.html, CT-004-Tova.txt, Tova-style.txt, CT-004.srt, CT-004.ass, sources.json, ภาพ เพลง สคริปต์และภาพตรวจ ใช้ไฟล์ CT-004-Moonlight-E-preview.mp4 ที่แก้ช่วงสีแล้วเท่านั้น ตรวจผ่าน checkOutput 1080×1920 30 fps 1,350 เฟรม 45 วินาที -20 LUFS ตรวจภาพตัวอย่างครบ 16 ช่วง ตรวจซ้ำด้วย `.tools/ffmpeg -v error -xerror -i outputs/CT-004/CT-004-Moonlight-E-preview.mp4 -f null -` ตรวจเรื่องพื้นที่และเงาสะท้อนเทียบ NASA แล้ว ฉาก 7 ใช้ภาพสะท้อนแทนคนเดิน สิทธิ์สื่อยังต้องทบทวนก่อนส่งออก
ชุดออฟไลน์ `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่าน 201/201 ใน 16 ไฟล์ และ `git diff --check` ยังไม่เปลี่ยน CLI

## Step 10 · รอตรวจบทร่าง 45 วินาที

เจ้าของเลือกตรวจบทใหม่ในแชตก่อน ร่าง “ถึงห้องหรือยัง” แนวความคิดถึงแม่ 5 ช่วงตามรูปแบบ E เวลาเป็นค่าประมาณ รออนุมัติบทและตรวจสิทธิ์ก่อนสร้างสื่อ ยังไม่สร้างเสียง เรนเดอร์ อัปโหลด หรือแก้คิวจริง

แก้เฉพาะ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md ตรวจด้วย `git diff --check` ไม่ได้รันชุดทดสอบใหม่ พบ measureWav ปฏิเสธ WAV ตัวอย่าง Tova เดิม ตรวจด้วย `xxd -l 44 .tts-private/Tova-VAbofJ/Tova-original.wav` พบ byte rate 96000 ขณะที่ PCM mono 24000 Hz 16 bit ควรเป็น 48000 ไม่แก้ต้นฉบับ ยังไม่ดำเนินการปรับส่วนหัวในหน่วยความจำหรือเชื่อม CLI ระหว่างรอเลือกบท

## Step 10 · เจ้าของรับรองรูปแบบ E สำหรับช่อง

ใช้ [รูปแบบ E](README.md#moonlight-thai-e) อ้างอิงสำหรับคลิปถัดไป รอเลือกบทและยืนยันสิทธิ์สื่อสำหรับงานจริงก่อนทดสอบครบวงจร ยังไม่อนุมัติผลิต อัปโหลด หรือเผยแพร่ รอบนี้แก้เฉพาะ README.md, PROJECT_STATUS.md, ROADMAP.md และ CHANGELOG.md ตรวจขนาดต้นแบบด้วย `stat -f '%z' .tts-private/moonlight-step10/E/Moonlight-E.mp4` ตรง 23,354,972 ไบต์ และ `git diff --check` ผ่าน ไม่ได้รันชุดทดสอบใหม่

### หลักฐานต้นแบบ E ส่วนตัว

เจ้าของเลือก B+C+D เพิ่มดนตรีแต่งด้วยโค้ด ซับขาวทอง 9 ช่วง และตัดภาพฝน CC0 เดิมเป็น 5 มุมด้วยการครอปและละลายภาพ คงจังหวะ Tova เดิม เปิดด้วย `open .tts-private/moonlight-step10/E/Moonlight-E.mp4` เจ้าของรับรูปแบบแล้ว ไม่อนุมัติส่งออกหรือผลิตจริง ไม่มีการอัปโหลด แก้ชีต หรือเรียกบริการสร้างสื่อ

เพิ่ม .tts-private/moonlight-step10/E/ นอก Git (score.mjs, score.pcm, edit.py, render.sh, filters, E.ass, E.srt, Moonlight-E.mp4, guide.jpg, preview.jpg, listen.wav) แก้ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md เท่านั้นในเอกสาร ไม่มีการเปลี่ยน CLI ผ่าน checkOutput และถอดรหัสครบ 657 เฟรม H.264 1080×1920 30 fps 21.90 วินาที AAC stereo 48 kHz 21.89 วินาที 23,354,972 ไบต์ -17.4 LUFS peak -2.2 dB ตรวจภาพตัวอย่างครบเก้าช่วงและฟังเสียงจากไฟล์ที่แปลงเป็นโมโน ยังไม่ได้ตรวจทุกเฟรมด้วยตา

ตรวจซ้ำ `.tools/ffmpeg -nostdin -xerror -i .tts-private/moonlight-step10/E/Moonlight-E.mp4 -af ebur128=peak=true -f null -` ผ่าน ชุดออฟไลน์ `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่าน 201/201 ใน 16 ไฟล์ และ `git diff --check`

## Step 10 · ต้นแบบส่วนตัว 17 ธันวาคม 2026

เจ้าของอนุมัติเฉพาะต้นแบบในเครื่องด้วย Tova Original และภาพฝน CC0 ใช้ช่วงต้นฉบับ 4.4–16.9 วินาที ชะลอภาพและตัดเสียง stock ไม่มีเพลง ซับไทย 9 ช่วงตามเสียงแบบประมาณ เปิดด้วย `open .tts-private/moonlight-step10/Moonlight-Thai-A-Rain.mp4` รอเจ้าของตรวจเสียง จังหวะซับและภาพ ไม่อนุมัติส่งออกหรือผลิตจริง อ่านคิวผ่านตัวเชื่อมต่อพบ test_data=true ไม่แก้ชีต ไม่อัปโหลด ไม่มีค่า API สร้างเสียงใหม่

ตรวจ MP4 H.264 1080×1920 30 fps 657 เฟรม 21.90 วินาที AAC 48 kHz stereo 21.89 วินาที 30,622,736 ไบต์ peak -7.1 dBFS ผ่าน checkOutput และถอดรหัสครบ ตรวจตัวอย่าง 4 เฟรม ยังไม่ได้ฟังไฟล์ผสมสุดท้าย ไฟล์ร่าง Moonlight-Thai-A.mp4 มีรถผ่าน ให้ดูฉบับ Rain แทน ตรวจซ้ำด้วย `.tools/ffmpeg -v error -xerror -i .tts-private/moonlight-step10/Moonlight-Thai-A-Rain.mp4 -f null -`

แก้ src/google/read.ts, src/jobs.ts, src/cli.ts, tests/fixtures.ts, tests/integration.test.ts, package.json, README.md, ARCHITECTURE.md, PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md เพิ่มไฟล์ส่วนตัวใน .tts-private/moonlight-step10/ และ .tts-private/rain-source10.jpg นอก Git ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 201/201 ใน 16 ไฟล์ และ `git diff --check` ตรวจ CLI help แล้ว เจ้าของตรวจสดแยกด้วย `npm run jobs:review -- CT-004` ยังไม่ได้รัน CLI ใหม่กับ Google จริง

## Step 9 ผ่านการทดสอบแยก · 17 ธันวาคม 2026

Step 9 ผ่านการทดสอบแยกตามที่อนุมัติ [ชีตทดสอบ](https://docs.google.com/spreadsheets/d/1UjUqXX2E-jdykGi4g0fid_xwVA9B3uLi4IsjvdR_IE8/edit) งานจำลอง CT-900001 ตรวจคลิปแถบสีเดิมแล้วบันทึก COMPLETED, 100, Output_URL, Updated_At และ Logs 1 รายการใน batch เดียว โปรเซสใหม่อ่านกลับได้ alreadyRecorded ไม่ส่งไฟล์หรือเขียนซ้ำ ไม่ได้จำลองตัดเครือข่ายจริง ไม่แตะคิวหลัก ยังไม่มีคำสั่งผลิตจริง รออนุมัติ Step 10 ก่อนเตรียมงานจริงและตรวจสิทธิ์สื่อ

แก้ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md สคริปต์เฉพาะเครื่อง .delivery-private/sheet-test.mjs นอก Git ใช้ข้อมูลจองจำลองกับ Drive และ Sheets จริง ถอดส่วนเขียนออกหลังตรวจ ตรวจซ้ำด้วย `node .delivery-private/sheet-test.mjs` หลัง build ตรวจข้อมูลผ่าน API และตัวเชื่อมต่อ เบราว์เซอร์ไม่พร้อมจึงไม่ได้ตรวจหน้าตา ชุดออฟไลน์ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 197/197 ใน 16 ไฟล์ และ `git diff --check`

### ก่อนทดสอบชีตแยก

เจ้าของอนุมัติให้อัปโหลดเฉพาะคลิปทดสอบแถบสีไร้เสียง 3 วินาที อัปโหลดสำเร็จหนึ่งไฟล์ในโฟลเดอร์ส่วนตัว ตรวจ metadata และดาวน์โหลดกลับตรงกันทุกไบต์ ยังไม่เปิดการส่งงานจริง ไม่ได้เขียน Sheets/Logs ขั้นต่อไปเสนอทดสอบการบันทึกและกู้คืนในชีตทดสอบแยกหลังอนุมัติเป้าหมายและสิทธิ์ ห้ามใช้คิวจริง

ไฟล์ step9-colorbars.mp4 H.264 1080×1920 30 fps 90 เฟรม 10,173 ไบต์ SHA-256 5fb9b27ef4022a326a4a4d83804e5a9279ca68d33821b7574374720d856a8f89 ผ่านการถอดรหัส ตรวจ ID โฟลเดอร์ ชนิด ขนาด hash และ webViewLink จาก Drive ไม่ได้ทดสอบเล่นผ่านเว็บ รอบ sandbox หยุดที่ ENOTFOUND ก่อนเขียน จากนั้นเชื่อมต่อสำเร็จด้วยสิทธิ์เครือข่ายที่อนุมัติ

แก้ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md สร้าง .delivery-private/{step9-colorbars.mp4,bars.id,verify-bars.mjs} นอก Git เอาส่วนอัปโหลดครั้งเดียวออกแล้ว ตรวจซ้ำเฉพาะอ่านด้วย `node .delivery-private/verify-bars.mjs` บนเครื่องเดิมหลัง build ไม่เปลี่ยน CLI ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 197/197 ใน 16 ไฟล์ และ `git diff --check`


### ก่อนทดสอบอัปโหลด

เจ้าของรัน `npm run delivery:check` ผ่านจริงหลังตั้งค่าโฟลเดอร์ใหม่ readOnly, folderVerified, canAddChildren, logsVerified เป็น true ใช้ ID ในเครื่องเมื่อ settingsFolder เป็น blank และ uploadEnabled ยังเป็น false ทดสอบแผนบันทึกผลด้วยข้อมูลจำลองเท่านั้น รออนุมัติสร้างและอัปโหลด MP4 ทดสอบแถบสีไม่มีเสียงแยกจากคิว ห้ามใช้เดโม Step 8 ยังไม่เปิดเขียน Sheets หรือผลิตจริง

เพิ่ม src/receipt.ts และ tests/receipt.test.ts แก้ src/delivery.ts, ARCHITECTURE.md, PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 197/197 ใน 16 ไฟล์ และ `git diff --check` ไม่ได้ติดต่อ Google ในชุดทดสอบ ไม่มีการเปลี่ยนวิธีใช้ CLI

### ก่อนเจ้าของตรวจปลายทาง

เจ้าของเลือก B หลังพบ 404 สร้าง AI Content Factory - Clips ใน My Drive สำเร็จด้วย npm run drive:setup ผ่าน OAuth เดิม ตรวจกลับ folderVerified=true เป็นส่วนตัวและเพิ่มไฟล์ได้ บันทึก .delivery-private/folder.id 0600 นอก Git ไม่แตะ Clips เดิมหรือข้อมูลในชีต ยังปิดอัปโหลด รอเจ้าของตรวจแยกด้วย `npm run delivery:check` และยืนยันไฟล์ที่มีสิทธิ์ส่งออก

เพิ่ม src/google/setup.ts, tests/setup.test.ts แก้ src/google/preflight.ts, src/google/read.ts, src/cli.ts, package.json, README.md, ARCHITECTURE.md, ROADMAP.md, PROJECT_STATUS.md, CHANGELOG.md ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 188/188 ใน 15 ไฟล์ และ `git diff --check` รอบแรก sandbox ENOTFOUND ก่อนถึง Drive รอบที่ได้รับสิทธิ์เครือข่ายสำเร็จ ไม่มีการแก้ .env หรือขยาย scope

### ประวัติก่อนเลือก B

ผลก่อนหน้าจากเจ้าของ `npm run delivery:check` ผ่าน Settings และหัว Logs แล้วหยุดที่ DRIVE_FOLDER_HTTP_404 ภาพแสดง Clips ตรงกับ ID ในโค้ด ยังไม่ยืนยันบัญชี OAuth และสิทธิ์ drive.file ของแอป รอเลือก Google Picker เพื่อใช้โฟลเดอร์เดิม หรืออนุมัติให้ CLI สร้างโฟลเดอร์ใหม่ หลังแก้การเข้าถึงตรวจซ้ำด้วย `npm run delivery:check` ไม่เปลี่ยน scope หรือ sharing รอบนี้แก้เฉพาะ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md ตรวจด้วย `git diff --check` ไม่ได้รันชุดทดสอบใหม่

### ผลก่อนหน้า

เจ้าของรัน npm run delivery:check กับ Google แล้วพบ API_OR_RUNTIME_ERROR ยังไม่ทราบสาเหตุ เพิ่มข้อความแยกขั้น Settings, Logs และ Drive โดยกรองข้อมูลลับ รอเจ้าของรัน `npm run delivery:check` อีกครั้งและแจ้งเฉพาะ msg ยังไม่เปิดเขียนหรือเปลี่ยนสิทธิ์ แก้ src/google/preflight.ts, tests/preflight.test.ts, README.md, PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 184/184 ใน 14 ไฟล์ และ `git diff --check` ไม่ได้รัน CLI สดซ้ำในรอบแก้ไข

เจ้าของยืนยันใช้ Google Sheets แบบ MANUAL ใช้แนวทาง Mac ผู้เขียนเครื่องเดียวและสำเนาเดียว เพิ่มโมดูลจอง Job_ID ในเครื่อง ทดสอบ Node สองโปรเซสด้วยข้อมูลจำลองในโฟลเดอร์ชั่วคราว จองสำเร็จหนึ่งครั้ง อีกครั้งถูกปฏิเสธ ไม่มี distributed lock ยังไม่เปิดอัปโหลดหรือเขียนชีต รอตรวจสิทธิ์ CLI และไฟล์ที่อนุญาตให้ส่งออก

เพิ่ม src/local-ledger.ts และ tests/local-ledger.test.ts แก้ .gitignore, README.md, ARCHITECTURE.md, PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md ตรวจ git check-ignore .delivery-private/CT-001.json ผ่าน ไม่ได้เรียก Google รอบนี้

ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 178/178 ใน 14 ไฟล์ และ `git diff --check` เจ้าของตรวจสดแยกด้วย `npm run delivery:check`

### หลักฐานรอบก่อนหน้า

เจ้าของเลือก Google Sheets เดิมเป็นฐานข้อมูล และโฟลเดอร์ Clips ตาม ID ที่ระบุ เพิ่ม npm run delivery:check แบบอ่านอย่างเดียว ตรวจผ่านตัวเชื่อมต่อพบโฟลเดอร์ตรง ID, Settings output_folder_id ว่าง และ Logs มี Timestamp, Job_ID, Level, Event, Message, Run_ID ยังไม่ยืนยันสิทธิ์ CLI ผ่าน drive.file ไม่มีการแก้ .env หรือข้อมูลคลาวด์ ต้องยืนยันสื่อที่ส่งออกได้ก่อนเปิดเขียน ห้ามส่งเดโม Step 8

รอบนี้เพิ่ม src/google/preflight.ts และ tests/preflight.test.ts แก้ src/cli.ts, src/google/read.ts, package.json, README.md, ARCHITECTURE.md, PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md

Node 22.23.4 ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 174/174 ใน 13 ไฟล์ และ `git diff --check` ตรวจออฟไลน์ `GOOGLE_DRIVE_OUTPUT_FOLDER_ID=wrong npm run delivery:check` หยุดก่อน OAuth ด้วย exit 4 ตามคาด เจ้าของตรวจจริงแยกด้วย `npm run delivery:check` ยังไม่รัน CLI กับ Google จริง

### รอบก่อนหน้า · ทดสอบจำลอง ยังไม่ได้ใช้ฐานข้อมูลจริง

เพิ่ม src/google/destination.ts, src/delivery.ts, tests/destination.test.ts, tests/delivery.test.ts แก้ src/cli.ts, src/google/read.ts, tests/import.test.ts, package.json, README.md, ARCHITECTURE.md, ROADMAP.md, PROJECT_STATUS.md, CHANGELOG.md และ TTS_PROVIDERS.md

Node 22.23.4 ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` 169/169 ใน 12 ไฟล์ และ `git diff --check` ตรวจ `GOOGLE_DRIVE_OUTPUT_FOLDER_ID='' npm run drive:check` ได้ exit 2 ตามคาด เจ้าของตรวจสดแยกด้วย `npm run drive:check` เมื่อมี ID ยังไม่ทดสอบ Google จริงรอบนี้

## บันทึกก่อนเริ่ม Step 9

เจ้าของเลือก **Moonlight Thai A — Tova Original** เป็นเสียงบรรยายหลัก (Gemini 3.8 Flash TTS, Temperature 1) เก็บ Soft และ Natural เป็นทางเลือก ยังขาด Style เดิมฉบับเต็มสำหรับสร้างซ้ำ ยังไม่เชื่อม TTS เข้ากับ CLI แก้เฉพาะ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md และ TTS_PROVIDERS.md ตรวจผ่านด้วย `cmp "$HOME/Downloads/Generated Audio December 17, 2026 - 12_02PM.wav" .tts-private/Tova-VAbofJ/Tova-original.wav` และ `git diff --check` ไม่ได้รันชุดทดสอบใหม่

17 ธันวาคม 2026 · เก็บ Tova เดิมและเตรียม Style สองแบบสำหรับเสียงพูด A ใน TTS_PROVIDERS.md ตามตัวเลือก B นุ่มขึ้น และ C เป็นธรรมชาติขึ้น พักการทดลอง ยังไม่มี WAV ใหม่ ไม่เปลี่ยนโหมดร้องหรือผสม Step 9 รออนุมัติ แก้ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md, TTS_PROVIDERS.md ตรวจสำเนาผ่านด้วย `cmp "$HOME/Downloads/Generated Audio December 17, 2026 - 12_02PM.wav" .tts-private/Tova-VAbofJ/Tova-original.wav` สิทธิ์ 0600 ตรวจ git check-ignore ผ่าน ไม่แก้ CLI หรือรันชุดทดสอบใหม่

17 ธันวาคม 2026 · เจ้าของส่งตัวอย่าง Moonlight Thai A จาก AI Studio (Gemini 3.8 Flash TTS, Tova, Temperature 1 ตามภาพ) เสียงนุ่มใกล้ชิด พัก 1.53 วินาทีหลัง “เหลือเกิน” ฟังประเมินก่อนเลือกเป็นเสียงหลัก ยังไม่เริ่ม Step 9 ตรวจไฟล์ในเครื่องด้วย `.tools/ffmpeg -i "$HOME/Downloads/Generated Audio December 17, 2026 - 12_02PM.wav" -af silencedetect=n=-42dB:d=0.45,volumedetect -f null -` ได้ 21.89 วินาที peak -4.1 dB แก้เฉพาะ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md, TTS_PROVIDERS.md ไม่รันชุดทดสอบใหม่ ไม่เรียก API

17 ธันวาคม 2026 · เจ้าของเห็นว่า Kanya ยังไม่เป็นธรรมชาติ เลือกลองฟรีก่อนสำหรับ A เตรียมบทใน TTS_PROVIDERS.md อนุมัติ Google AI Studio แล้ว แต่ยังตรวจโควตาฟรีไม่ได้ เบราว์เซอร์เชื่อมต่อไม่ได้ ไม่พบคีย์ Gemini ใน environment หรือ .env รอเข้า AI Studio แบบฟรีเพื่อเทียบ Achernar กับ Vindemiatrix ขณะนั้นยังไม่ได้ส่งบทหรือสร้างเสียงใหม่ Step 9 รออนุมัติ แก้ TTS_PROVIDERS.md, PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md ตรวจด้วย `say -v "?" | grep th_TH` พบเพียง Kanya และ `git diff --check` ไม่มีการแก้โค้ดหรือรันชุดทดสอบใหม่

17 ธันวาคม 2026 · ทดลอง A ส่วนตัวด้วย Kanya จากแคชแล้ว รอฟังประเมิน ยังไม่เริ่ม Step 9 แก้ PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md เท่านั้นในส่วนเอกสาร say รอบใหม่ได้ไฟล์เพียง 4096 ไบต์ต่อไฟล์ จึงใช้ WAV เดิมที่ตรวจ SHA-256 แล้ว ปรับ 0.85x เพิ่มพัก 500/550 ms และ EQ ตรวจด้วย `.tools/ffmpeg -i .tts-private/moon-A-lcCjUa/Moonlight-A.wav -af volumedetect -f null -` ได้ 14.77 วินาที peak -6.1 dB ไม่ได้รันชุดทดสอบใหม่

17 ธันวาคม 2026 · [Moonlight Thai](TTS_PROVIDERS.md#moonlight-thai) เลือก A บรรยาย เก็บ B ร้องและ C พูดสลับร้อง ยังไม่เปลี่ยน CLI รออนุมัติ Step 9 แก้ TTS_PROVIDERS.md, PROJECT_STATUS.md, CHANGELOG.md และ ROADMAP.md ตรวจเอกสารด้วย `git diff --check` และตรวจหัวข้อ A/B/C ผลชุดออฟไลน์ข้างล่างเป็นรอบก่อนหน้า

ตรวจซ้ำ 17 ธันวาคม 2026 · Step 8 ยังพบเดโมขนาดเดิม ผ่านออฟไลน์ 140/140 รออนุมัติ Step 9 และตรวจสิทธิ์ก่อนส่งออก รอบนี้แก้เฉพาะ PROJECT_STATUS.md, CHANGELOG.md และ ROADMAP.md ไม่ได้ฟังเสียงหรือทดสอบ Google ตรวจซ้ำด้วย Node 22.23.4 และ `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่านทั้งหมด

## Step 8 ผ่านเดโมส่วนตัว · รออนุมัติ Step 9

เจ้าของเลือก 1A และ 2A ติดตั้ง Evermeet 9.1 เฉพาะ .tools/ ตรวจลายเซ็นทั้งสอง ZIP ด้วย OpenPGP และบันทึก SHA-256 ใน README ไม่เปลี่ยน PATH ใช้คลิปฝน CC0 เสียง Kanya เดิมและเพลงสร้างด้วยโค้ด ไม่มีการเรียก Google หรืออัปโหลด

- เปิดด้วย `open .tts-private/render-Y4uvpH/rain.mp4` ไฟล์ 25,095,670 ไบต์ H.264 1080×1920 30 fps 351 เฟรม 11.700 วินาที AAC 48 kHz stereo 11.694667 วินาที ถอดรหัสผ่าน วัด -17.3 LUFS และ peak -9.7 dBFS ตรวจภาพตัวอย่างสามฉาก ซับไทยอยู่ในกรอบ ยังไม่ได้ฟังประเมินคุณภาพด้วยคน
- เพิ่ม src/render/{inputs,overlay,quality,timeline,graph,music,demo}.ts และ tests/render.test.ts แก้ .gitignore, package.json, src/audio/demo.ts, src/cli.ts, tests/import.test.ts และเอกสาร README, ARCHITECTURE, CHANGELOG, PROJECT_STATUS, ROADMAP เพิ่มเวลาทดสอบ import จาก 5 เป็น 20 วินาทีหลังพบ timeout ตรวจเพิ่มโมดูลเดโม
- ทดสอบผ่าน 140/140 รายการ ตรวจซ้ำด้วย `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ใช้ `npm run render:demo` เมื่อต้องการสร้างเดโมใหม่เท่านั้น
- เครื่องมือและสื่อไม่เข้า Git ขอบเขตยังเป็นเดโมเครื่องเดียว ห้ามนำเสียงหรือ MP4 นี้ขึ้น Drive ต้องยืนยันสิทธิ์ของสื่อใหม่ก่อนส่งออก ยังไม่ได้ commit งาน Step 5–8 และไม่แตะ env.text

## ประวัติ Step 7

เจ้าของอนุมัติ Wikimedia Commons เฉพาะ CC0 และซับส่วนตัวตาม WAV เดิม ไม่อ่าน Google ไม่ส่งบทจริง ไม่สร้างเสียงใหม่ ไม่เรนเดอร์ ไม่เรียก AI API

- ทดลองค้นหา rain in Sonoma ด้วย REST แล้วตรวจสิทธิ์ผ่าน Imageinfo หลัง generator เดิมแจ้งระบบยุ่ง ดาวน์โหลด pageid 180672367 สำเร็จ 53,821,636 bytes ตรวจ hash ผ่าน รอบสอง cacheHit true ข้อมูลสิทธิ์อยู่ข้างไฟล์ใน assets/commons/
- วิดีโอแนวนอน 1920×1080 ยาว 19.483 วินาทีตาม metadata ยังต้องตรวจบุคคล แบรนด์ เสียงต้นฉบับและการจัดภาพแนวตั้งด้วยคน ยังไม่ได้ตรวจ decode หรืออนุมัติให้เผยแพร่
- สร้าง .tts-private/subtitles-EogsHh/demo.srt และ demo.vtt แบบส่วนตัว ขอบเขตสะสม 0 / 2732 / 6477 / 11695 ms ไม่มีการจับเวลารายคำ ตรวจ Git ignore แล้ว
- เพิ่ม src/media/{captions,commons,demo}.ts, tests/{captions,commons}.test.ts แก้ src/audio/demo.ts, src/cli.ts, src/pipeline.ts, package.json และเอกสาร README.md, ARCHITECTURE.md, PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md คงงานเก่าและไม่แตะ env.text
- ผ่าน typecheck, lint, 122/122 tests ใน 9 ไฟล์, build และ format:check ตรวจซ้ำด้วย `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ใช้ `npm run assets:search -- "rain in Sonoma"`, `npm run assets:get -- 180672367` และ `npm run subs:demo` ตาม README
- ขั้นต่อไปเสนอวิธีติดตั้ง FFmpeg และแนวทางตรวจครอป ภาพซับ และเสียงหลังอนุมัติ Step 8 ยังไม่พบ ffmpeg หรือ ffprobe ใน PATH

## ประวัติ Step 6

เจ้าของเลือก Kanya บน Mac สำหรับบทจำลองเท่านั้น ไม่มีการใช้ข้อมูลจาก Sheets หรือ API เสียเงิน ห้ามใช้เสียงนี้เผยแพร่หรือในเชิงพาณิชย์ รายละเอียดตัวเลือก ราคา และวิธีประเมินอยู่ใน TTS_PROVIDERS.md

- สร้าง WAV สามไฟล์แยกฉาก วัดได้ 2.732 / 3.744 / 5.218 วินาที ตรงกับ afinfo รวม 11.695 วินาที ฉากสามเกินกรอบ 5 วินาทีอยู่ 0.218 วินาที ไม่มีการตัดหรือปรับเสียง รอบสองและ CLI ที่ build แล้วอ่าน cache ได้ 3/3 ไฟล์ ตรวจสิทธิ์ 0700/0600 และ Git ignore แล้ว
- ข้อจำกัด พบว่า say ใน sandbox อาจได้ WAV ว่างแม้ exit 0 ตัวตรวจปฏิเสธไฟล์นี้ ทดสอบสำเร็จบน macOS โดยตรง ยังไม่มีการฟังให้คะแนนหรืออนุมัติ provider ที่ใช้ผลิตงานจริง ห้ามส่งต่อเดโมเป็นเสียงผลิตจริง
- เพิ่ม src/audio/{demo,kanya,wav}.ts, tests/{audio.test,tone,wav.test}.ts และ TTS_PROVIDERS.md แก้ src/cli.ts, src/pipeline.ts, package.json, .gitignore, README.md, ARCHITECTURE.md, ROADMAP.md, PROJECT_STATUS.md, CHANGELOG.md คงงาน Step 5 ที่ยังไม่ได้ commit และไม่แตะ env.text
- ตรวจผ่าน typecheck, lint, 100/100 tests (7 ไฟล์), build และ format ตรวจซ้ำด้วย `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` บน Node 22.23.4 ใช้ `npm run tts:demo` สองครั้งบน Mac แล้วตรวจ `node dist/main.js tts:demo`
- ถัดไปขออนุมัติ Step 7 ก่อนเลือกแหล่งภาพและแนวทางซับ แยกการเลือกเสียงเผยแพร่ออกจากเดโมนี้

## ประวัติ Step 5

เจ้าของอนุมัติให้รัน live tests แทนและรองรับ metadata ใน CLI โดยไม่แก้ชีต ใช้ OAuth เดิม ตรวจ 4 แท็บและ Drive list ผ่าน หลังแก้ UNSAFE_SETTINGS จากชุดขยาย 6 คีย์ตาม README ไม่มีการเรียกคำสั่งจากชีต

- jobs:list และ jobs:status พบ PENDING 2 งาน DRAFT 3 งาน jobs:get และ jobs:validate ผ่านทั้ง 5 งาน CT-001 ถึง CT-005 มี 3, 3, 3, 8, 6 ฉากตามลำดับ เวลารวมตรง 45 วินาทีทุกงาน ไม่มี Output_URL
- CT-004 dry run ผ่านที่ 1080×1920 30 FPS ส่วน CT-002 ได้ NOT_ELIGIBLE (exit 4) เปรียบเทียบ ID, Topic, Status, Progress ก่อนและหลังตรงกัน ไม่มีการเขียน Google หรือสร้างไฟล์สื่อ
- ออฟไลน์ผ่าน typecheck, lint, 82/82 tests ใน 5 ไฟล์, build และ format:check ทดสอบความผิดพลาดและงานซ้ำด้วย mocks เท่านั้น
- แก้ src/cli.ts, src/domain.ts, src/jobs.ts เพิ่ม tests/integration.test.ts อัปเดต README.md, ROADMAP.md, ARCHITECTURE.md, CHANGELOG.md และ PROJECT_STATUS.md ไฟล์ env.text ยัง untracked และไม่ได้เปิดอ่าน
- test_data เป็นจริงและ output_folder_id ว่าง อย่าใช้คิวนี้ผลิตจริงโดยอัตโนมัติ ยังไม่ได้วัดระยะเวลาเสียงหรือยืนยันสิทธิ์สื่อ ยังไม่มี lock ข้าม process ต่อไปเสนอเปรียบเทียบ TTS ไทยหลังอนุมัติ Step 6 เท่านั้น

### คำสั่งตรวจซ้ำ (อิง ID ณ วันตรวจ)

```sh
nvm use 22.23.4
npm run typecheck && npm run lint && npm test && npm run build && npm run format:check
npm run auth:test
npm run jobs:list -- --status PENDING
npm run jobs:status
npm run jobs:get -- CT-004
npm run jobs:validate -- CT-004
npm run jobs:render -- CT-004 --dry-run
npm run jobs:render -- CT-002 --dry-run
npm run jobs:list
```

## ประวัติก่อนอนุมัติ Step 5

## ตรวจไฟล์ก่อน commit · 16 ธันวาคม 2026

คืนกฎ secrets/ ใน .gitignore ให้ตรงกับ HEAD หลังพบว่าถูกลบในเครื่อง ตรวจด้วย `git check-ignore -v .env secrets/credentials.json secrets/token.json` ผ่านครบสามรายการ และ `git ls-files -- .env secrets` ไม่พบไฟล์ที่ Git ติดตาม รอบนี้แก้เฉพาะ PROJECT_STATUS.md, CHANGELOG.md และ ROADMAP.md ไม่มีการแก้โค้ดหรือรันชุดทดสอบแอปใหม่ ยังรออนุมัติ Step 5

## Git · 16 ธันวาคม 2026

สร้าง Git ในโครงการเดิม ใช้ main และ origin แบบ HTTPS ไปยัง NurNear/ai-content-factory ตั้งอีเมลเฉพาะ repository ตรวจ git ls-remote แล้วไม่พบ branch ปลายทาง ณ เวลาตั้งค่า ยังไม่ยืนยันสิทธิ์ push ตรวจ git check-ignore แล้วไฟล์ลับและ dependencies ถูกละเว้น อัปเดต PROJECT_STATUS.md, CHANGELOG.md และ ROADMAP.md เท่านั้นในรอบตั้งค่า ตรวจด้วย `git status -sb`, `git remote -v` และ `git log -1 --oneline` เจ้าของอนุมัติและส่ง e0e3858 ไป main สำเร็จแล้ว ใช้ macOS Keychain เฉพาะคำสั่งเพราะ path ของ gh เดิมหายไป ไม่แก้ Git config ส่วนกลาง ตรวจด้วย `git ls-remote origin refs/heads/main` เทียบ `git rev-parse HEAD` ไม่มีการเปลี่ยนโค้ดหรือทดสอบแอปเพิ่ม รออนุมัติ Step 5

**Step 4 ผ่านเกณฑ์ออฟไลน์แล้ว** หยุดรออนุมัติ Step 5 การเชื่อมต่อจริงจาก Step 3 เป็นผลที่เจ้าของรายงาน ยังไม่มีผลยืนยัน CLI รุ่นนี้กับ Google จริง

## งานที่เสร็จ

ตรวจ CLI, OAuth, Google readers, validation, guard และ dry run ตาม STEP4_MASTER_PROMPT.md ตรวจซ้ำชุดเดิมผ่าน 50 รายการ พบตัวกรองซ้ำสามารถกลบค่าผิด จึงปฏิเสธตั้งแต่ parsing และตรวจตัวกรองที่ service ก่อนอ่านข้อมูล เพิ่ม 15 tests ไม่เพิ่ม dependency หรือเปลี่ยนสิทธิ์

## ไฟล์รอบตรวจรับ

- แก้ src/cli.ts, src/jobs.ts, AGENTS.md และ README.md
- สร้าง tests/acceptance.test.ts, ROADMAP.md, PROJECT_STATUS.md, ARCHITECTURE.md และ CHANGELOG.md
- สร้าง dist/ ซ้ำด้วย TypeScript รายชื่อมาจากการแก้ไฟล์โดยตรง เพราะขณะตรวจรับยังไม่มี .git

## ผลตรวจและคำสั่งทำซ้ำ

Node 22.23.4 ผ่าน typecheck, lint, build และ format รวมถึง Vitest 65/65 ใน 4 ไฟล์ ตรวจ CLI ที่ build แล้วโดยไม่มี .env คำสั่ง help สำเร็จ ตัวกรองซ้ำได้รหัส 2 และ render จริงได้รหัส 7 ตามที่กำหนด

```sh
nvm use 22.23.4
npm run typecheck && npm run lint && npm test && npm run build && npm run format:check
node dist/main.js --help
node dist/main.js jobs:list --status BAD --status PENDING
node dist/main.js jobs:render CT-004
```

## ข้อจำกัดและขั้นต่อไป

- ยังไม่ยืนยัน OAuth จริง ชนิดเซลล์เวลา คีย์ Settings และสถานะงานล่าสุด ห้ามเปลี่ยนข้อมูลต้นทางเพื่อให้ผ่าน validation
- การตรวจ ID ซ้ำและ Output_URL ยังไม่ป้องกันการแข่งกันระหว่างหลาย process ไม่มีการผลิตจริง
- หลังอนุมัติ Step 5 ให้ดำเนินการตาม [แผนตรวจรับ](ROADMAP.md) และใช้คำสั่งใน [README](README.md) โดยเจ้าของเป็นผู้รัน live tests แยกจาก unit tests

## ส่งต่อบริบทข้าม Session · 16 ธันวาคม 2026

ใช้เอกสารในโครงการเป็นแหล่งอ้างอิงหลัก เพิ่มข้อกำหนดท้าย AGENTS.md และอัปเดต PROJECT_STATUS.md, CHANGELOG.md, ROADMAP.md ตรวจ checksum ของข้อความเดิมใน AGENTS.md แล้วตรงกัน ไม่มีการเปลี่ยนสถาปัตยกรรมหรือวิธีใช้ CLI

ตรวจซ้ำด้วย `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` ผ่านทั้งหมด 65/65 tests ใน 4 ไฟล์ ขณะนั้นยังไม่มี .git และไม่ได้ทดสอบ Google จริง งานถัดไปคือรออนุมัติ Step 5 ตาม ROADMAP.md

รอบตั้งค่า Git รัน typecheck, lint, npm test (65/65), build และ format:check ผ่านทั้งหมด
