# แผนพัฒนา AI Story Factory (Bedtime v2)

## Step 16 · ผลิต `CT-007` v1 (1080p 24 ฉาก, Local Verified MP4) · 22 ธันวาคม 2026

ผลิต `CT-007` v1 (`STORY_BEDTIME`, `1920×1080`, 24 ฉาก) ครบในเครื่องแล้ว: เสียง `Aoede` 4 ช่วงต่อเนื่องตัดแบ่งเป็น `scene-1..24.wav` (`459.28s` / `7:39`, `cps 7.74–10.87`) + ภาพ 16:9 ทั้ง 24 ฉากล็อกชุดจาก `01-jaopui-girl-ref.png` + ดนตรีกล่อมนอน 6/8 + `--motion STATIC --no-ai-badge` ได้ `outputs/CT-007/CT-007-master-story_bedtime.mp4` (`59,907,896` ไบต์, `-17.2 LUFS`, `LRA 3.2 LU`, True Peak `-0.5 dBFS`, `verified: true`, `receiptMatched: true`) และผ่านเทสต์ออฟไลน์ครบ 25 ไฟล์ / 303 tests — ยังไม่ส่งมอบ (`PENDING`, 48 ไฟล์ `PENDING_REVIEW`) รอเจ้าของรีวิวก่อนแก้ภาพเฉพาะฉาก (โดยเฉพาะ S24) หรืออนุมัติส่งมอบครับ

## Step 16 · ยกเลิกและลบงานเก่า `CT-001`–`CT-005` · 22 ธันวาคม 2026

ลบงานเก่า `CT-001`–`CT-005` ออกจาก Google Sheets (`Content Queue` และ `Logs`), ย้าย `CT-004-Sunrise.mp4` บน Google Drive ลงถังขยะ (`trashed: true`) และลบไฟล์ `CT-004` ในเครื่อง (`outputs/CT-004/` ~299 MB และไฟล์ `CT-004` ใน `.delivery-private/`) เรียบร้อยแล้ว (`Dashboard` formulas ปกติ, `งานทั้งหมด=2`, `DRAFT=0`, `PENDING=1`, `COMPLETED=1`, `Content Queue` เหลือเฉพาะ `CT-006` `COMPLETED` และ `CT-007` `PENDING`) — เอกสารรอบลบ `CT-005` commit และ push ขึ้น `origin/main` แล้ว ขั้นถัดไปคือผลิต `CT-007` (`PENDING`, 24 ฉาก, 600s) เมื่อเจ้าของสั่งเริ่มครับ

## Step 16 · ส่งมอบ `CT-006` v6 สำเร็จ (`COMPLETED`, private Drive) · 22 ธันวาคม 2026

เจ้าของตั้ง `Settings!test_data=false`, อนุมัติสิทธิ์สื่อทั้ง 14 รายการเป็น `VERIFIED`/`humanReviewed: true` และสั่ง `story:deliver --approve-delivery --execute` เรียบร้อยแล้ว (`fileId: 1S8WCrSeKFMjEvQxogExz-8Z4tRCo1u8g`, `9,281,075` ไบต์, SHA-256 `2f86abebb6811960ac681f7de5a4b3b232bc59b8518c17d2e93712b618a2a44e`, `Status=COMPLETED`, `Progress=100`, `Logs: DELIVERY_VERIFIED`, `readbackVerified: true`, private/ยังไม่เผยแพร่สาธารณะ) — ห้ามส่งมอบซ้ำ ขั้นถัดไปคือผลิต `CT-007` (`PENDING`, 24 ฉาก, 600s) เมื่อเจ้าของสั่งเริ่มครับ

## Step 16 · เตรียม `CT-007` พร้อมผลิต (`PENDING`, หยุดก่อนเรียก API) · 22 ธันวาคม 2026

ปรับ `CT-007` (แถว 8, 24 ฉาก, 600s) เป็นกระต่ายเด็กหญิง (`เธอ`/`หนู`/`คะ`/`ค่ะ`, เว้นวรรค `เจ้าปุย `) พร้อมคำบรรยายชุดตรง `01-jaopui-girl-ref.png`, เปลี่ยนสถานะ `DRAFT → PENDING`, ผ่าน `jobs:validate CT-007` และคัดลอกภาพต้นแบบไว้ใน `.stories-private/CT-007/manual/references/` แล้ว **หยุดไว้ก่อนเริ่มเรียก Gemini API** รอเจ้าของสั่งผลิตในรอบถัดไป (คู่กับ `CT-006` v6 ที่ยังรอ `test_data=false` + ยืนยันสิทธิ์ 14 ไฟล์)

## Step 16 · อัปเกรดดนตรีกล่อมนอน (`storyMusic`) & `CT-006` v6 · 22 ธันวาคม 2026

อัปเกรด `storyMusic` (`src/render/music.ts`) เป็นเพลงกล่อมนอน 6/8 ลูป 16 วินาทีไร้รอยต่อ (warm stereo pad + felt piano + music-box/celesta + hall echo, `-29.8 dBFS` RMS / `-21.37 dBFS` peak อยู่ใต้เสียงพากย์ ~`13.8 dB`) และเรนเดอร์ `CT-006` v6 (`\$0.00` API cost) ได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,075` ไบต์, `-17.8 LUFS`, `LRA 2.4 LU`, True Peak `-4.6 dBFS`, `verified: true`, `receiptMatched: true`) รอเจ้าของฟังยืนยันความดังดนตรีก่อนส่งมอบ `CT-006` (`test_data=false`) หรือผลิต `CT-007`

## Step 16 · บันทึกพรีเซ็ตเสียงหลัก `BEDTIME_AOEDE_NATURAL_V1` · 22 ธันวาคม 2026

เจ้าของอนุมัติเสียง **`CT-006` v5** แล้ว จึงบันทึกเป็น `BEDTIME_VOICE_PRESET` (`Aoede`, `CONTINUOUS_PASS_SLICED`, `-16.0 dBFS` leveling) ใน `src/presets/storybook.ts`, ตั้งเป็นค่าเริ่มต้นใน `src/config.ts`/`.env.example`/`src/cli.ts` (`--style-prompt` สูงสุด `800` ตัวอักษร) และบันทึกคู่มือเต็มใน `TTS_PROVIDERS.md`/`STORY_PRODUCTION.md` (ออฟไลน์เท่านั้น ไม่แก้ `.env` หรือคลาวด์) รอเจ้าของอนุมัติผลิต `CT-007` (10 นาที, 24 ฉาก) หรือส่งมอบ `CT-006` (`test_data=false`)

## Step 16 · Pilot Story (กำลังดำเนินการ — `CT-006` v5 Local Verified MP4) · 22 ธันวาคม 2026

พากย์ `CT-006` v5 ด้วย **`Aoede` แบบต่อเนื่องรวดเดียวทั้งเรื่อง** แล้วตัดแบ่งช่วงเงียบเป็น 7 ฉาก (`manual/audio/scene-1..7.wav`, ใช้ภาพแคชเดิม 7/7 \$0) ทำให้จังหวะพูด (`cps`) สม่ำเสมอขึ้นจากส่วนต่าง `5.6` เหลือ `2.3 cps` และความยาวลงตัวที่ `45.733s` ได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,481` ไบต์, `-17.9 LUFS`, `LRA 2.5 LU`, True Peak `-4.8 dBFS`, `verified: true`, `receiptMatched: true`) รอเจ้าของฟังยืนยันก่อนอนุมัติ `CT-007` (10 นาที; แนะนำพากย์ต่อเนื่องเป็นช่วง) และส่งมอบขึ้น Drive (`test_data=false`)

## Step 16 · Pilot Story (กำลังดำเนินการ — `CT-006` v4 Local Verified MP4) · 22 ธันวาคม 2026

เพิ่มระบบปรับความดังต่อฉากอัตโนมัติ (Active-Speech RMS leveling เป้าหมาย `-16.0 dBFS`; ผ่านออฟไลน์ **25 ไฟล์ / 301 tests**) และผลิต `CT-006` v4 ด้วย **`Aoede`** คุมโทนสม่ำเสมอ (ภาพจากแคชเดิม \$0) ได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,841,357` ไบต์, `50.167s`, `-17.6 LUFS`, `LRA 2.3 LU`, True Peak `-3.3 dBFS`, `verified: true`, `receiptMatched: true`) รอเจ้าของตรวจฟังก่อนอนุมัติ `CT-007` (10 นาที) และส่งมอบขึ้น Drive (`test_data=false`)

## Step 16 · Pilot Story (กำลังดำเนินการ — `CT-006` v3 Local Verified MP4) · 22 ธันวาคม 2026

เพิ่ม `--no-ai-badge` (`src/story/production.ts`, `src/cli.ts`; ผ่านออฟไลน์ **25 ไฟล์ / 300 tests**) และผลิต `CT-006` v3 ด้วยเสียง **`Aoede`** โทนนุ่มนวล อบอุ่น สดใส (ใช้ภาพจากแคชเดิม \$0) แบบ `--motion STATIC --no-ai-badge` ได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,428,670` ไบต์, `49.1s`, peak `-3.9 dB`, `verified: true`, `receiptMatched: true`) รอเจ้าของตรวจฟังเสียงก่อนอนุมัติ `CT-007` (10 นาที) และส่งมอบขึ้น Drive (`test_data=false`)

## Step 16 · Pilot Story (กำลังดำเนินการ — `CT-006` v2 Local Verified MP4) · 22 ธันวาคม 2026

ปรับ `CT-006` ตามฟีดแบ็กเจ้าของ (กระต่ายเด็กหญิง + คะ/ค่ะ, `--style-prompt` แก้เสียง "เจ้าปุย", `--ref` ภาพต้นแบบล็อกชุดทั้ง 7 ฉาก, `--motion STATIC` ปิดภาพสั่น; เพิ่ม `updateJobContent` และ `--motion`/`--style-prompt` ผ่านออฟไลน์ **25 ไฟล์ / 299 tests**) ได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`10,181,703` ไบต์, `54.733s`, peak `-1.8 dB`, `verified: true`, `receiptMatched: true`) รอเจ้าของตรวจคลิปก่อนอนุมัติ `CT-007` (10 นาที) และส่งมอบขึ้น Drive (`test_data=false`)

## Step 16 · Pilot Story (กำลังดำเนินการ — `CT-006` Local Verified MP4) · 21 ธันวาคม 2026

เพิ่ม `jobs:set-status` (`src/google/status.ts`) เพื่อสลับสถานะ `DRAFT ↔ PENDING` แบบปลอดภัย (ผ่านออฟไลน์ **25 ไฟล์ / 296 tests**) และผลิตตอนนำร่อง **`CT-006`** (`STORY_SHORT`, 45s, 7 ฉาก) จนได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`22,056,235` ไบต์, `44.267s`, peak `-3.9 dB`, `verified: true`, `receiptMatched: true`) รอเจ้าของตรวจคลิปและสิทธิ์สื่อก่อนอนุมัติผลิต `CT-007` (10 นาที) และส่งมอบขึ้น Drive (`test_data=false`)

## ปรับปรุงเอกสาร Master Spec · 21 ธันวาคม 2026

ปรับ [AI_STORY_FACTORY_BEDTIME_24.md](AI_STORY_FACTORY_BEDTIME_24.md) ทับฉบับเดิม (คงครบ 24 ข้อ) ให้ตรงกับ **Google AI Pro 3-Pool Hybrid Workflow** และคู่มือเขียนนิทานใน [STORY_PRODUCTION.md](STORY_PRODUCTION.md) รวมถึงสถานะจริง Step 11–15 + Hybrid พร้อมเก็บข้อความเก่าจาก Step 11 ใน `STORY_PRODUCTION.md` และ `README.md` (ไม่มีการแก้โค้ดหรือคลาวด์) **ยังหยุดรออนุมัติ Step 16 (Pilot Story)**

## Google AI Pro Hybrid Workflow Integration สำเร็จ 21 ธันวาคม 2026

ปรับใช้โควตาฟรี 3 ก้อนของแพ็ก **Google AI Pro (Gemini Pro)** เข้ากับ pipeline โดยเพิ่ม `src/media/local-video.ts` (ตรวจ MP4 จาก Google Flow), `discoverReferenceImages` (ภาพอ้างอิงตัวละครจาก Google Whisk สูงสุด 6 ภาพผ่าน `manual/references/` หรือ `--ref`), การข้ามฉาก manual ใน `story:assets` เพื่อประหยัดเครดิต API \$10/เดือน, hybrid video+image rendering ใน FFmpeg (`src/render/graph.ts`, `src/render/story.ts`) และคู่มือ/Prompt Template ใน `STORY_PRODUCTION.md` ผ่าน **24 ไฟล์ / 289 tests** แบบออฟไลน์ 100% **ยังหยุดรออนุมัติ Step 16 (Pilot Story)**

## Step 15 · Verified Delivery สำเร็จ 21 ธันวาคม 2026

เพิ่ม `src/google/deliver.ts`, `src/story/delivery-service.ts` และคำสั่ง CLI `story:deliver` (dry-run เป็นค่าเริ่มต้น, บังคับ `--approve-delivery`, `test_data=false`, rights & separate-short-`Job_ID` guards, local ledger reservation, private Drive upload, SHA-256/size verification, atomic Sheets/Logs `batchUpdate`, readback และ manual `--reconcile`) ผ่าน **23 ไฟล์ / 286 tests** แบบออฟไลน์ 100% **หยุดรออนุมัติ Step 16 (Pilot Story)**

## Step 14 · Local Story Production สำเร็จ 21 ธันวาคม 2026

เพิ่ม `src/story/production.ts`, `verifyRenderedMp4` (`src/render/story.ts`) และคำสั่ง CLI `story:prepare`, `story:validate`, `story:preview`, `story:render`, `story:verify` (dry-run เป็นค่าเริ่มต้น, รองรับ cached Gemini + manual fallback, overrun approval guard, local render receipt) ผ่าน **22 ไฟล์ / 282 tests** รวมการทดสอบ FFmpeg/FFprobe end-to-end จริงทั้ง `1920×1080` และ `1080×1920` โดยไม่เรียก Live API หรือเขียนคลาวด์ **หยุดรออนุมัติ Step 15 (Verified Delivery)**

## Step 13 · Google AI Studio Integration สำเร็จ 21 ธันวาคม 2026

เชื่อม Google AI Studio (**Gemini TTS + Gemini Image**) พร้อม `x-goog-api-key` header, per-scene SHA-256 cache, character reference support, provenance logging, dry-run default (`story:audio`, `story:assets`) และคง Manual WAV / Local Image เป็นตัวสำรอง ตรวจออฟไลน์ผ่าน **21 ไฟล์ / 279 tests** (ไม่เรียก API จริงระหว่างทดสอบ) **หยุดรออนุมัติ Step 14 (Local Story Production)**

## Step 12 · Local Story Rendering สำเร็จ 21 ธันวาคม 2026

เพิ่มเอนจินตัดต่อออฟไลน์ FFmpeg สำหรับ N ฉาก (`storyTimeline`, `imageMotionFilter`, `storyOverlay` Style E, `storyMusic` 6 moods, `storyGraph`, `renderStoryLocal`/`renderStoryFixture` และ `render:story-fixture` CLI) ผ่าน `typecheck`, `lint`, `test` (**20 ไฟล์ / 273 tests**), `build`, `format:check` และเรนเดอร์ไฟล์จำลองจริงทั้ง `STORY_BEDTIME` (`1920×1080`, 180 เฟรม, 6s, `-14 dB`) และ `STORY_SHORT` (`1080×1920`, 180 เฟรม, 6s, `-14 dB`) โดยไม่เรียก Google หรือ Paid API **หยุดรออนุมัติ Step 13 (Google AI Studio: Gemini TTS + Gemini Image)**

## Step 11 · Pivot & Story Foundation สำเร็จ 21 ธันวาคม 2026

ดำเนินการ Step 11 ตามข้อกำหนดทั้งหมด 24 ข้อใน [AI_STORY_FACTORY_BEDTIME_24.md](AI_STORY_FACTORY_BEDTIME_24.md) โดยเปลี่ยนทิศทางเป็น **AI Story Factory** (สายการผลิตนิทานก่อนนอนภาษาไทยพร้อมภาพประกอบ AI เพียงสายเดียว) เพิ่ม preset `STORY_BEDTIME` (1920×1080, 600s, 20–30 ภาพ) และ `STORY_SHORT` (1080×1920, 45s) พร้อมเก็บ `SUNRISE_REFERENCE` จาก CT-004 เป็นหลักฐานประวัติ เพิ่ม local versioned story manifest, character profile, storyboard frame budget, local PNG/JPEG import contract, mock image provider, `inspectWav` / manual WAV import contract, profile-aware `checkOutput`, read-only `story:plan` CLI, เอกสาร `STORY_PRODUCTION.md` พร้อมแบบฟอร์มบันทึกผลทดลอง 10 เรื่องแบบ Manual

ตรวจออฟไลน์ผ่าน `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check` รวม **244 tests ใน 19 ไฟล์** (จากฐานเดิม 201 tests ใน 16 ไฟล์) เปลี่ยน `"name"` ใน `package.json` และ `package-lock.json` เป็น `ai-story-factory` ตามที่เจ้าของอนุมัติ ไม่มีการติดต่อ Google, ไม่เรียก Paid API, ไม่เรนเดอร์จริง, ไม่แก้ Settings/credentials/CT-004/ชื่อโฟลเดอร์/Git remote และไม่ commit/push

## แผนงาน Step 11–17 (Bedtime v2)

| Step | ขอบเขตและเกณฑ์ผ่าน | สถานะ |
|---|---|---|
| 11 | Pivot & Story Foundation: preset `STORY_BEDTIME`/`STORY_SHORT`, versioned manifest + character + storyboard, local import contracts, mock provider, read-only `story:plan`, `STORY_PRODUCTION.md` + template ทดลอง 10 ตอน | เสร็จแล้ว (ออฟไลน์ 244/244) |
| 12 | Local Story Rendering: dynamic N-scene timeline, still-image motion enum, subtitle Style E/BGM, render offline test fixture (`1920×1080` & `1080×1920`) | เสร็จแล้ว (ออฟไลน์ 273/273 + MP4 2 ไฟล์) |
| 13 | Google AI Studio (Gemini TTS + Gemini Image) + Character/Image Workflow: per-scene SHA-256 cache, character references, provenance, manual WAV/image fallback | เสร็จแล้ว (ออฟไลน์ 279/279) |
| 14 | Local Story Production: explicit approved job, narration/visuals, preview + verified MP4 local เท่านั้น | เสร็จแล้ว (ออฟไลน์ 282/282 + E2E FFmpeg) |
| 15 | Verified Delivery: explicit delivery approval, preflight `test_data=false`, local reservation, private upload, verified hash/size, safe receipt + readback | เสร็จแล้ว (ออฟไลน์ 286/286) |
| 16 | Pilot Story: ทดลอง 1 เรื่องแรก แล้วขยายจนครบ 10 ตอนเต็ม + คลิปสั้นจับคู่ ตรวจคุณภาพ/สิทธิ์/ต้นทุน/เวลา | กำลังดำเนินการ (`CT-006` verified local MP4) |
| 17 | Manual Social Publishing: พิจารณาแยกหลังอนุมัติใหม่ | รอ Step 16 |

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

## Step 10 · รอตรวจบทร่าง 45 วินาที

เจ้าของเลือกตรวจบทใหม่ในแชตก่อน ร่าง “ถึงห้องหรือยัง” แนวความคิดถึงแม่ 5 ช่วงตามรูปแบบ E เวลาเป็นค่าประมาณ รออนุมัติบทและตรวจสิทธิ์ก่อนสร้างสื่อ ยังไม่สร้างเสียง เรนเดอร์ อัปโหลด หรือแก้คิวจริง

## Step 10 · เจ้าของรับรองรูปแบบ E สำหรับช่อง

ใช้ [รูปแบบ E](README.md#moonlight-thai-e) อ้างอิงสำหรับคลิปถัดไป รอเลือกบทและยืนยันสิทธิ์สื่อสำหรับงานจริงก่อนทดสอบครบวงจร ยังไม่อนุมัติผลิต อัปโหลด หรือเผยแพร่

### หลักฐานต้นแบบ E ส่วนตัว

เจ้าของเลือก B+C+D เพิ่มดนตรีแต่งด้วยโค้ด ซับขาวทอง 9 ช่วง และตัดภาพฝน CC0 เดิมเป็น 5 มุมด้วยการครอปและละลายภาพ คงจังหวะ Tova เดิม เปิดด้วย `open .tts-private/moonlight-step10/E/Moonlight-E.mp4` เจ้าของรับรูปแบบแล้ว ไม่อนุมัติส่งออกหรือผลิตจริง ไม่มีการอัปโหลด แก้ชีต หรือเรียกบริการสร้างสื่อ

## Step 10 · ต้นแบบส่วนตัว 17 ธันวาคม 2026

เจ้าของอนุมัติเฉพาะต้นแบบในเครื่องด้วย Tova Original และภาพฝน CC0 ใช้ช่วงต้นฉบับ 4.4–16.9 วินาที ชะลอภาพและตัดเสียง stock ไม่มีเพลง ซับไทย 9 ช่วงตามเสียงแบบประมาณ เปิดด้วย `open .tts-private/moonlight-step10/Moonlight-Thai-A-Rain.mp4` รอเจ้าของตรวจเสียง จังหวะซับและภาพ ไม่อนุมัติส่งออกหรือผลิตจริง อ่านคิวผ่านตัวเชื่อมต่อพบ test_data=true ไม่แก้ชีต ไม่อัปโหลด ไม่มีค่า API สร้างเสียงใหม่

## Step 9 ผ่านการทดสอบแยก · 17 ธันวาคม 2026

Step 9 ผ่านการทดสอบแยกตามที่อนุมัติ [ชีตทดสอบ](https://docs.google.com/spreadsheets/d/1UjUqXX2E-jdykGi4g0fid_xwVA9B3uLi4IsjvdR_IE8/edit) งานจำลอง CT-900001 ตรวจคลิปแถบสีเดิมแล้วบันทึก COMPLETED, 100, Output_URL, Updated_At และ Logs 1 รายการใน batch เดียว โปรเซสใหม่อ่านกลับได้ alreadyRecorded ไม่ส่งไฟล์หรือเขียนซ้ำ ไม่ได้จำลองตัดเครือข่ายจริง ไม่แตะคิวหลัก ยังไม่มีคำสั่งผลิตจริง รออนุมัติ Step 10 ก่อนเตรียมงานจริงและตรวจสิทธิ์สื่อ

### ก่อนทดสอบชีตแยก

เจ้าของอนุมัติให้อัปโหลดเฉพาะคลิปทดสอบแถบสีไร้เสียง 3 วินาที อัปโหลดสำเร็จหนึ่งไฟล์ในโฟลเดอร์ส่วนตัว ตรวจ metadata และดาวน์โหลดกลับตรงกันทุกไบต์ ยังไม่เปิดการส่งงานจริง ไม่ได้เขียน Sheets/Logs ขั้นต่อไปเสนอทดสอบการบันทึกและกู้คืนในชีตทดสอบแยกหลังอนุมัติเป้าหมายและสิทธิ์ ห้ามใช้คิวจริง

### ก่อนทดสอบอัปโหลด

เจ้าของรัน `npm run delivery:check` ผ่านจริงหลังตั้งค่าโฟลเดอร์ใหม่ readOnly, folderVerified, canAddChildren, logsVerified เป็น true ใช้ ID ในเครื่องเมื่อ settingsFolder เป็น blank และ uploadEnabled ยังเป็น false ทดสอบแผนบันทึกผลด้วยข้อมูลจำลองเท่านั้น รออนุมัติสร้างและอัปโหลด MP4 ทดสอบแถบสีไม่มีเสียงแยกจากคิว ห้ามใช้เดโม Step 8 ยังไม่เปิดเขียน Sheets หรือผลิตจริง

### ก่อนเจ้าของตรวจปลายทาง

เจ้าของเลือก B หลังพบ 404 สร้าง AI Content Factory - Clips ใน My Drive สำเร็จด้วย npm run drive:setup ผ่าน OAuth เดิม ตรวจกลับ folderVerified=true เป็นส่วนตัวและเพิ่มไฟล์ได้ บันทึก .delivery-private/folder.id 0600 นอก Git ไม่แตะ Clips เดิมหรือข้อมูลในชีต ยังปิดอัปโหลด รอเจ้าของตรวจแยกด้วย `npm run delivery:check` และยืนยันไฟล์ที่มีสิทธิ์ส่งออก

### ประวัติก่อนเลือก B

ผลก่อนหน้าจากเจ้าของ `npm run delivery:check` ผ่าน Settings และหัว Logs แล้วหยุดที่ DRIVE_FOLDER_HTTP_404 ภาพแสดง Clips ตรงกับ ID ในโค้ด ยังไม่ยืนยันบัญชี OAuth และสิทธิ์ drive.file ของแอป รอเลือก Google Picker เพื่อใช้โฟลเดอร์เดิม หรืออนุมัติให้ CLI สร้างโฟลเดอร์ใหม่ หลังแก้การเข้าถึงตรวจซ้ำด้วย `npm run delivery:check` ไม่เปลี่ยน scope หรือ sharing

เจ้าของรัน npm run delivery:check กับ Google แล้วพบ API_OR_RUNTIME_ERROR ยังไม่ทราบสาเหตุ เพิ่มข้อความแยกขั้น Settings, Logs และ Drive โดยกรองข้อมูลลับ รอเจ้าของรัน `npm run delivery:check` อีกครั้งและแจ้งเฉพาะ msg ยังไม่เปิดเขียนหรือเปลี่ยนสิทธิ์

เจ้าของยืนยันใช้ Google Sheets แบบ MANUAL ใช้แนวทาง Mac ผู้เขียนเครื่องเดียวและสำเนาเดียว เพิ่มโมดูลจอง Job_ID ในเครื่อง ทดสอบ Node สองโปรเซสด้วยข้อมูลจำลองในโฟลเดอร์ชั่วคราว จองสำเร็จหนึ่งครั้ง อีกครั้งถูกปฏิเสธ ไม่มี distributed lock ยังไม่เปิดอัปโหลดหรือเขียนชีต รอตรวจสิทธิ์ CLI และไฟล์ที่อนุญาตให้ส่งออก

เจ้าของเลือก Google Sheets เดิมเป็นฐานข้อมูล และโฟลเดอร์ Clips ตาม ID ที่ระบุ เพิ่ม npm run delivery:check แบบอ่านอย่างเดียว ตรวจผ่านตัวเชื่อมต่อพบโฟลเดอร์ตรง ID, Settings output_folder_id ว่าง และ Logs มี Timestamp, Job_ID, Level, Event, Message, Run_ID ยังไม่ยืนยันสิทธิ์ CLI ผ่าน drive.file ไม่มีการแก้ .env หรือข้อมูลคลาวด์ ต้องยืนยันสื่อที่ส่งออกได้ก่อนเปิดเขียน ห้ามส่งเดโม Step 8

## บันทึกก่อนเริ่ม Step 9

เจ้าของเลือก **Moonlight Thai A — Tova Original** เป็นเสียงบรรยายหลัก (Gemini 3.8 Flash TTS, Temperature 1) เก็บ Soft และ Natural เป็นทางเลือก ยังขาด Style เดิมฉบับเต็มสำหรับสร้างซ้ำ ยังไม่เชื่อม TTS เข้ากับ CLI

17 ธันวาคม 2026 · เก็บ Tova เดิมและเตรียม Style สองแบบสำหรับเสียงพูด A ใน TTS_PROVIDERS.md ตามตัวเลือก B นุ่มขึ้น และ C เป็นธรรมชาติขึ้น พักการทดลอง ยังไม่มี WAV ใหม่ ไม่เปลี่ยนโหมดร้องหรือผสม Step 9 รออนุมัติ

17 ธันวาคม 2026 · เจ้าของส่งตัวอย่าง Moonlight Thai A จาก AI Studio (Gemini 3.8 Flash TTS, Tova, Temperature 1 ตามภาพ) เสียงนุ่มใกล้ชิด พัก 1.53 วินาทีหลัง “เหลือเกิน” ฟังประเมินก่อนเลือกเป็นเสียงหลัก ยังไม่เริ่ม Step 9

17 ธันวาคม 2026 · เจ้าของเห็นว่า Kanya ยังไม่เป็นธรรมชาติ เลือกลองฟรีก่อนสำหรับ A เตรียมบทใน TTS_PROVIDERS.md อนุมัติ Google AI Studio แล้ว แต่ยังตรวจโควตาฟรีไม่ได้ เบราว์เซอร์เชื่อมต่อไม่ได้ ไม่พบคีย์ Gemini ใน environment หรือ .env รอเข้า AI Studio แบบฟรีเพื่อเทียบ Achernar กับ Vindemiatrix ขณะนั้นยังไม่ได้ส่งบทหรือสร้างเสียงใหม่ Step 9 รออนุมัติ

17 ธันวาคม 2026 · ทดลอง A ส่วนตัวด้วย Kanya จากแคชแล้ว รอฟังประเมิน ยังไม่เริ่ม Step 9

17 ธันวาคม 2026 · [Moonlight Thai](TTS_PROVIDERS.md#moonlight-thai) เลือก A บรรยาย เก็บ B ร้องและ C พูดสลับร้อง ยังไม่เปลี่ยน CLI รออนุมัติ Step 9

ตรวจซ้ำ 17 ธันวาคม 2026 · Step 8 ยังพบเดโมขนาดเดิม ผ่านออฟไลน์ 140/140 รออนุมัติ Step 9 และตรวจสิทธิ์ก่อนส่งออก

Step 8 สำเร็จสำหรับเดโมส่วนตัวเท่านั้น รออนุมัติ Step 9 ต้องแยกไฟล์ที่มีสิทธิ์ส่งออกก่อนทดสอบ Drive

อนุมัติทีละขั้น หยุดรายงานผลทุกครั้งก่อนเริ่มขั้นใหม่ ดูผลที่ตรวจได้ใน [PROJECT_STATUS.md](PROJECT_STATUS.md)

| Step | ขอบเขตและเกณฑ์ผ่าน | สถานะ |
|---|---|---|
| 1–3 | Google Sheets, ChatGPT Content Integration และ Google OAuth | ผ่านตามรายงานเจ้าของ |
| 4 | CLI และ adapters แบบอ่านอย่างเดียว ตรวจ schema, Settings, dry run และการปิด render จริง พร้อมชุดตรวจออฟไลน์ | ตรวจซ้ำแล้ว |
| 5 | ยืนยันว่าอ่านคิวจริงได้ ตรวจ ID, สถานะ, ฉาก, เวลารวม และแผนด้วยข้อมูลจริง ทดสอบกรณีผิดพลาดด้วยข้อมูลจำลอง | ผ่านแล้ว |
| 6 | เปรียบเทียบคุณภาพและต้นทุน TTS ภาษาไทย อนุมัติ provider ก่อนใช้บริการ สร้างเสียงแยกฉาก วัดเวลาจริงและทดสอบ cache | ผ่านเดโมส่วนตัว ยังไม่ได้ฟังเทียบหรือเลือกเสียงผลิตจริง |
| 7 | ค้นหาและดาวน์โหลด stock ที่มีสิทธิ์ บันทึกแหล่งที่มาและใบอนุญาต ออกแบบ AI image interface, cache และซับไทยตรงเสียง | ผ่านตามขอบเขตเดโม |
| 8 | FFmpeg MP4 แนวตั้ง 1080×1920 30 FPS ตรวจภาพ รอยต่อฉาก ซับ เสียงผสมและสิทธิ์เพลง ตรวจไฟล์ก่อนส่งออก | ผ่านเดโมส่วนตัว |
| 9 | ยืนยันโฟลเดอร์และสิทธิ์ก่อน upload ตรวจไฟล์ปลายทางก่อนเขียน Output_URL, Status, Progress และ Logs ทดสอบการกู้คืนด้วยคำสั่งเจ้าของโดยไม่สร้างงานซ้ำ | ผ่านสำหรับคลิปทดสอบและชีตแยก ยังไม่เปิดผลิตจริง |
| 10 | ทดสอบงานจริงที่อนุมัติ ตรวจเสียงไทย ภาพ ซับ ความยาว ต้นทุน MP4, Drive, สถานะและ Logs เทียบหลักฐานจริง | รับรูปแบบ E แล้ว รอทดสอบงานจริงที่อนุมัติ |

## วิธีตรวจซ้ำ Step 5

1. ให้เจ้าของรัน auth:test และ jobs:list ตาม README ตรวจชื่อแท็บ หัวตาราง ชนิดข้อมูล Settings และการเข้าถึง Drive โดยไม่เปลี่ยนข้อมูล
2. เลือก ID จากรายการล่าสุด ตรวจ jobs:get, jobs:validate และ jobs:status เปรียบเทียบจำนวนฉาก เวลารวม และสถานะกับคิว
3. ทดสอบ jobs:render พร้อม --dry-run สำหรับ PENDING ที่ไม่มีผลลัพธ์ ตรวจแผนและอ่านสถานะซ้ำ หากมี DRAFT ให้ตรวจว่าถูกปฏิเสธ หากไม่มีงานที่เข้าเกณฑ์ให้บันทึกข้อจำกัด ห้ามสร้างงานทดสอบในคิวจริง
4. ใช้ fixtures สำหรับ ID ซ้ำ, Output_URL เดิม, JSON เสีย, API ล้มเหลว และ Settings ผิด ตรวจ exit code และการปกปิดข้อมูลลับ
5. บันทึกผลแยก live กับ mock โดยไม่คัดลอกข้อมูลลับ หากพบความต่างของ schema ให้เสนอทางเลือกก่อนปรับ ตรวจชุดออฟไลน์อีกครั้งแล้วหยุด
