# ประวัติการพัฒนา

## Step 16 · ผลิต `CT-007` v1 (1080p 24 ฉาก, Local Verified MP4) · 22 ธันวาคม 2026

- ขยาย FFmpeg timeout/buffer ใน `src/render/story.ts` (`timeout: 1_200_000`, `maxBuffer: 16 MB`) เพื่อรองรับการเรนเดอร์ 24 ฉาก 1080p
- พากย์เสียง **`Aoede`** (`BEDTIME_AOEDE_NATURAL_V1`, `gemini-2.5-flash-preview-tts`) ต่อเนื่อง 4 ช่วง × 6 ฉาก (`raw-pass-1..4.wav`, ไม่มี `headerWarnings`) แล้วตัดแบ่งลง `manual/audio/scene-1..24.wav` (`459.279s` / `7.65 นาที`, `cps 7.74–10.87`, auto gain `-4.27` ถึง `+4.15 dB`) และบีบช่องว่างเงียบ >5s ใน S01/S06 เหลือ `0.85s`
- สร้างภาพประกอบ 16:9 (`gemini-2.5-flash-image`, `1344×768`) ครบ 24/24 ฉากล็อกชุดจาก `01-jaopui-girl-ref.png`, prepare/validate `manifest-master.json`, เรนเดอร์ `outputs/CT-007/CT-007-master-story_bedtime.mp4` (`59,907,896` ไบต์, `1920×1080`, `30 fps`, `13,779` เฟรม, `459.3s`, `-17.2 LUFS`, `LRA 3.2 LU`, True Peak `-0.5 dBFS`, SHA-256 `d7aa018fcc6e1437f7f934995ff5261ac81427424b606e85c4ebd7085c0a91ff`) และ verify ออฟไลน์ผ่าน (`verified: true`, `receiptMatched: true`) — ยังไม่ส่งมอบ (`PENDING`, 48 ไฟล์ `PENDING_REVIEW`, ยังไม่ commit/push); ตรวจพบข้อสังเกตภาพ S24 (มีเด็กมนุษย์), S15/S17/S19 (ห้องนอนแทนริมบ่อ), S1/S2/S12 (ขอบขาว) รอเจ้าของรีวิว

## Step 16 · ยกเลิกและลบงานเก่า `CT-001`–`CT-005` · 22 ธันวาคม 2026

- ลบไฟล์ในเครื่อง: `outputs/CT-004/` (~299 MB) และ `.delivery-private/{CT-004.json,004.claim,send004.mjs}` (ไม่มีไฟล์ `CT-005`; คง `.delivery-private/folder.id`, `.delivery-private/CT-006.json`, `outputs/CT-006/` ไว้ครบ)
- ย้าย `CT-004-Sunrise.mp4` (`1Tf1MUOQPT6miQRoRUv6ahc97JcMv5TxV`) บน Google Drive ลงถังขยะ (`trashed: true`; คง `CT-006-short-01-story_short.mp4` และ `step9-colorbars.mp4`)
- ลบแถว `CT-001`–`CT-004` และ `CT-005` (แถว 2, ไม่มี `Logs`) ออกจาก `Content Queue` และ `CT-001`, `CT-002`, `CT-004` ออกจาก `Logs`; ตรวจ `Dashboard` formulas ปกติ (`งานทั้งหมด=2`, `DRAFT=0`, `PENDING=1`, `COMPLETED=1`) และ `jobs:list` แสดงเฉพาะ `CT-006` (`COMPLETED`) และ `CT-007` (`PENDING`) (ไม่แก้ `src/` หรือ `tests/`; commit และ push เอกสารขึ้น `origin/main` แล้ว)

## Step 16 · ส่งมอบ `CT-006` v6 ขึ้น Google Drive แบบ private (`COMPLETED`) · 22 ธันวาคม 2026

- อัปเดตสิทธิ์สื่อทั้ง 14 รายการ (`img-1..7`, `audio-scene-1..7`) ใน `.stories-private/CT-006/manifest-short-01.json` เป็น `rightsStatus: "VERIFIED"`, `humanReviewed: true` ตามการอนุมัติของเจ้าของ (หลัง `Settings!test_data=false`)
- เรนเดอร์ออฟไลน์ซ้ำ (`\$0.00` API cost) เพื่ออัปเดตใบเสร็จ `.stories-private/CT-006/render-short-01.json` (MP4 เหมือนเดิมทุกไบต์ `9,281,075` ไบต์, SHA-256 `2f86abebb6811960ac681f7de5a4b3b232bc59b8518c17d2e93712b618a2a44e`) และผ่าน `story:verify` (`verified: true`, `receiptMatched: true`, `deliveryBlockedReasons: []`) + dry-run (`blockers: []`, `remoteMatches: 0`)
- ส่งมอบผ่าน `story:deliver CT-006 --variant short-01 --approve-delivery --execute`: อัปโหลดขึ้นโฟลเดอร์ private `1XgYSUDGsTwiqHwnDEIiAxEu_X-ANVtFO` (`fileId: 1S8WCrSeKFMjEvQxogExz-8Z4tRCo1u8g`, `Output_URL: https://drive.google.com/file/d/1S8WCrSeKFMjEvQxogExz-8Z4tRCo1u8g/view`), อัปเดต `Content Queue` (`Status=COMPLETED`, `Progress=100`) และเพิ่ม `Logs` `DELIVERY_VERIFIED`, `readbackVerified: true` (private/ยังไม่เผยแพร่; ไม่แตะ `src/`, `CT-004`, หรือ `CT-007`)

## Step 16 · เตรียม `CT-007` กระต่ายเด็กหญิง & `PENDING` · 22 ธันวาคม 2026

- อัปเดต `CT-007` แถว 8 (24 ฉาก, 600s) ผ่าน `updateJobContent` (ไม่เขียน `Logs`, readback ผ่าน, `2026-12-22T13:37:32.178+07:00`) เป็นกระต่ายเด็กหญิง (`เธอ`/`หนู`/`แม่คะ`/`ค่ะ`/`นะคะ`, เว้นวรรค `เจ้าปุย `) และล็อกชุดในทุก `visualQuery` ให้ตรง `01-jaopui-girl-ref.png`
- เปลี่ยนสถานะ `CT-007` `DRAFT → PENDING` (`2026-12-22T13:38:04.856+07:00`), ตรวจ `jobs:validate CT-007` (`valid: true`), และคัดลอก `.stories-private/CT-007/manual/references/01-jaopui-girl-ref.png` — หยุดทันทีก่อนเรียก Gemini API ตามคำสั่งเจ้าของ

## Step 16 · อัปเกรดดนตรีกล่อมนอน (`storyMusic`) & `CT-006` v6 · 22 ธันวาคม 2026

- อัปเกรด `storyMusic` (`src/render/music.ts`) เป็นเพลงกล่อมนอนต้นฉบับจังหวะ 6/8 ลูป 16 วินาทีไร้รอยต่อ (warm stereo breathing pad + soft felt piano rocking + music-box/celesta melody ครบทั้ง 6 `MusicMood` + 2-tap circular stereo hall echo + soft `tanh` saturation, `peak: 2800` / `-21.37 dBFS`, `rms: -29.79 dBFS`, `600s` สร้างใน `2.42s`; คง `music()` เดิมไม่แตะ)
- เพิ่มเทสต์ sustained RMS และ seamless 16s loop wrap ใน `tests/story-render.test.ts` (31 tests)
- เรนเดอร์ `CT-006` v6 ใหม่ด้วยไฟล์เสียง `Aoede` v5 + ภาพแคชเดิมทั้ง 7 ฉาก (`\$0.00` API cost) และ verify ออฟไลน์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,075` ไบต์, `1,372` เฟรม, `45.733s`, `-17.8 LUFS`, `LRA 2.4 LU`, True Peak `-4.6 dBFS`, `verified: true`, `receiptMatched: true`, SHA-256 `2f86abebb6811960ac681f7de5a4b3b232bc59b8518c17d2e93712b618a2a44e`) — ยังไม่ส่งมอบขึ้น Drive (`test_data=true`) และยังไม่แตะ `CT-007`

## Step 16 · บันทึกพรีเซ็ตเสียงหลัก `BEDTIME_AOEDE_NATURAL_V1` · 22 ธันวาคม 2026

- เพิ่ม `VoicePresetSpec`, `BEDTIME_VOICE_PRESET` (`Aoede`, `gemini-2.5-flash-preview-tts`, `CONTINUOUS_PASS_SLICED`, ค่าตัดแบ่ง FFmpeg และค่า leveling `-16.0 dBFS`, อ้างอิงผลวัด `CT-006` v5), `buildBedtimeVoiceStylePrompt` และ `defaultVoicePreset` บน `STORY_BEDTIME`/`STORY_SHORT` ใน `src/presets/storybook.ts`
- เปลี่ยนค่าเริ่มต้น `GEMINI_DEFAULT_TTS_VOICE` (`src/config.ts`) และ `GEMINI_TTS_VOICE` (`.env.example`) จาก `"Kore"` เป็น `"Aoede"` (ไม่แก้ `.env` จริง)
- ปรับ `src/cli.ts` ให้ `story:audio` และ `story:prepare` ใช้ `BEDTIME_VOICE_PRESET.perSceneStylePrompt` อัตโนมัติเมื่อไม่ส่ง `--style-prompt` และขยายความยาว `--style-prompt` จาก `400` เป็น `800` ตัวอักษร (คง signature library เดิม)
- เพิ่มเทสต์ใน `tests/story-manifest.test.ts`, `tests/story-gemini.test.ts`, `tests/jobs-status.test.ts` และอัปเดตเอกสาร `TTS_PROVIDERS.md`, `STORY_PRODUCTION.md`, `README.md`, `AGENTS.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `CHANGELOG.md` (ออฟไลน์ล้วน — ไม่เรียก API จริง, ไม่เขียนคลาวด์)

## Step 16 Revision 4 · `CT-006` v5 (Single-Pass Continuous `Aoede` Narration) · 22 ธันวาคม 2026

- ไม่มีการแก้ซอร์สโค้ด `src/` (ใช้ระบบ leveling ต่อฉากจาก v4 และ `--motion STATIC --no-ai-badge`)
- พากย์เสียง **`Aoede`** แบบต่อเนื่องทั้งเรื่องรวดเดียว (`gemini-2.5-flash-preview-tts`, `82.291s` ดิบ) แล้วตัดแบ่งช่วงเงียบ ~`6.3–6.7s` ด้วย FFmpeg `atrim` + `asetpts=PTS-STARTPTS` + fade `15 ms` ลง `.stories-private/CT-006/manual/audio/scene-1..7.wav` (`45.731s` รวม; ส่วนต่างจังหวะพูดลดจาก `5.6 cps` เหลือ `2.3 cps`, RMS ดิบ `-17.70` ถึง `-14.12 dBFS`, gain `-1.88` ถึง `+1.70 dB`, ตรวจถอดข้อความทั้ง 7 ไฟล์ครบไม่ขาดคำ)
- ประกอบ manifest (โหลด `MANUAL_WAV` 7/7 + ภาพแคชเดิม 7/7 \$0.00), เรนเดอร์ `--no-ai-badge --accept-actual-timing` และ verify ออฟไลน์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,481` ไบต์, `1,372` เฟรม, `45.733s`, `-17.9 LUFS`, `LRA 2.5 LU`, True Peak `-4.8 dBFS`, `verified: true`, `receiptMatched: true`, SHA-256 `b0c0042c94fdb51d50919e43347eb7bd264d0bf08da0ef01d676b4be4da12865`) — ยังไม่ส่งมอบขึ้น Drive และยังไม่แตะ `CT-007`

## Step 16 Revision 3 · `CT-006` v4 (Steady `Aoede` & Per-Scene Loudness Leveling) · 22 ธันวาคม 2026

- เพิ่ม `measureActiveSpeechRmsDbfs` และ `computeSceneGainDb` (`src/audio/wav.ts`) และเชื่อมการปรับความดังต่อฉากอัตโนมัติใน `src/render/graph.ts` / `src/render/story.ts` (เป้าหมาย `-16.0 dBFS`, clamp `[-6, +6] dB`, validation `[-12, 12] dB`); เพิ่มเทสต์ใน `tests/story-render.test.ts` (30 tests; รวม **25 ไฟล์ / 301 tests passed**)
- สร้างเสียง `CT-006` ใหม่ด้วย **`Aoede`** พรอมป์คุมโทนสม่ำเสมอ (7/7 ฉาก, ภาพเดิมจากแคช \$0; ช่วงห่างความดังดิบลดจาก `5.2 dB` เหลือ `1.81 dB` และหลังปรับอยู่ที่ `-16.00` ถึง `-15.89 dBFS`), เรนเดอร์ `--motion STATIC --no-ai-badge --accept-actual-timing` และ verify ออฟไลน์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,841,357` ไบต์, `1,505` เฟรม, `50.167s`, `-17.6 LUFS`, `LRA 2.3 LU`, True Peak `-3.3 dBFS`, `verified: true`, `receiptMatched: true`) — ยังไม่ส่งมอบขึ้น Drive และยังไม่แตะ `CT-007`

## Step 16 Revision 2 · `CT-006` v3 (`Aoede` Warm/Bright & `--no-ai-badge`) · 22 ธันวาคม 2026

- เพิ่ม `--no-ai-badge` บน `story:prepare`, `story:preview`, `story:render` (`src/story/production.ts`, `src/cli.ts`) โดยคง default แสดงป้ายเดิมและคง `assetProvenance` ใน manifest ครบถ้วน; เพิ่มเทสต์ใน `tests/jobs-status.test.ts` (11 tests; รวม **25 ไฟล์ / 300 tests passed**)
- สร้างเสียง `CT-006` ใหม่ด้วย **`Aoede`** โทนนุ่มนวล อบอุ่น สดใส (7/7 ฉาก, `49.077s` — เร็วกว่า v2 `5.64s`), ใช้ภาพ 9:16 จากแคชเดิม \$0, เรนเดอร์ `--motion STATIC --no-ai-badge --accept-actual-timing` และ verify ออฟไลน์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,428,670` ไบต์, `1,473` เฟรม, `49.1s`, peak `-3.9 dB`, `verified: true`, `receiptMatched: true`, ตรวจเฟรม t=5s ยืนยันไม่มีป้าย `ภาพจำลอง AI`) — ยังไม่ส่งมอบขึ้น Drive และยังไม่แตะ `CT-007`

## Step 16 Revision · `CT-006` v2 (Character Ref, Girl Bunny, Pronunciation, STATIC) · 22 ธันวาคม 2026

- เพิ่ม `--motion` บน `story:prepare` (`src/story/production.ts`, `src/cli.ts`), `--style-prompt` บน `story:audio` & `story:prepare`, และ `writeJobContent`/`updateJobContent` ใน `src/google/status.ts` (เฉพาะ `DRAFT`/`PENDING` ที่ `Output_URL`/`Error_Message` ว่าง, ไม่เขียน `Logs`, ตรวจ readback)
- เพิ่ม unit tests ใน `tests/jobs-status.test.ts` (10 tests; รวม **25 ไฟล์ / 299 tests passed**)
- ปรับ `CT-006` แถว 7 เป็นกระต่ายเด็กหญิง ("เจ้าปุย", ลงท้าย "คะ/ค่ะ"), สร้างภาพต้นแบบ `01-jaopui-girl-ref.png`, สร้างเสียง `Kore` + ภาพ 9:16 ใหม่ด้วย `--ref` และ `--style-prompt` ครบ 7/7 ฉาก, เรนเดอร์แบบ `--motion STATIC --accept-actual-timing` และ verify ออฟไลน์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`10,181,703` ไบต์, `54.733s`/`54.717s`, peak `-1.8 dB`, `verified: true`, `receiptMatched: true`) — ยังไม่ส่งมอบขึ้น Drive และยังไม่แตะ `CT-007`

## Step 16 · Pilot `CT-006` Local Verified MP4 & `jobs:set-status` CLI · 21 ธันวาคม 2026

- เพิ่ม `src/google/status.ts` และคำสั่ง CLI `jobs:set-status <Job_ID> --status PENDING|DRAFT [--dry-run|--execute]` (`src/cli.ts`, `package.json`) พร้อม strict guards (เฉพาะ `DRAFT ↔ PENDING`, `Output_URL`/`Error_Message` ว่าง, ป้องกัน CT-004/`COMPLETED`, atomic `batchUpdate` เฉพาะ `Status`/`Updated_At`, ไม่เขียน `Logs`, ตรวจ readback)
- เพิ่ม `tests/jobs-status.test.ts` (7 tests) และ import check ใน `tests/import.test.ts` รวมผ่าน **25 ไฟล์ / 296 tests** แบบออฟไลน์
- รันจริงสำหรับตอนนำร่อง **`CT-006`** (`STORY_SHORT`, "เจ้าปุยกับพระจันทร์สองดวง"): เปลี่ยนสถานะแถว 7 `DRAFT → PENDING`, สร้างเสียง Gemini TTS `Kore` (7/7 ฉาก) + ภาพ Gemini 9:16 (7/7 ฉาก), ประกอบ/ตรวจ manifest (`--variant short-01`), เรนเดอร์และ verify ออฟไลน์ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`22,056,235` ไบต์, `1080×1920`, `30 fps`, `1,328` เฟรม, `44.267s`/`44.237s`, peak `-3.9 dB`, `verified: true`, `receiptMatched: true`) — ยังไม่ส่งมอบขึ้น Drive และยังไม่ผลิต `CT-007`

## ปรับปรุง Master Spec `AI_STORY_FACTORY_BEDTIME_24.md` · 21 ธันวาคม 2026

- อัปเดต `AI_STORY_FACTORY_BEDTIME_24.md` ทับฉบับเดิม (คงครบ 24 หัวข้อและกฎบังคับเดิมทั้งหมด) ให้สอดคล้องกับ **Google AI Pro 3-Pool Hybrid Workflow** (NotebookLM Story Bible, Gemini App Prompt Template, Google Whisk refs, Google Flow/Veo MP4, Google AI Studio API, local FFmpeg hybrid render) ใน `STORY_PRODUCTION.md` และสถานะจริง Step 11–15 + Hybrid
- เก็บข้อความเก่าที่ค้างจาก Step 11 ใน `STORY_PRODUCTION.md` (หัวข้อ Preset, สถานะ Option A และ separate `Job_ID` ใน `story:deliver`) และ `README.md` (บรรทัด 88)
- อัปเดตเอกสารส่งต่อ `AGENTS.md`, `ROADMAP.md`, `PROJECT_STATUS.md` และ `CHANGELOG.md` (ไม่มีการแก้ซอร์สโค้ด `src/`, `tests/`, `.env`, `secrets/`, `package.json` หรือข้อมูลคลาวด์; Step 16 ยังคงรออนุมัติ)

## Google AI Pro Hybrid Workflow Integration · 21 ธันวาคม 2026

- เพิ่ม `src/media/local-video.ts` (`importLocalVideo`, `probeLocalVideo`, `hasMp4Header`, `MAX_VIDEO_BYTES = 150 MB`) สำหรับตรวจสอบคลิป MP4 จาก Google Flow/Veo อย่างปลอดภัย
- เพิ่ม `"video"` ใน `assetKindSchema` (`src/story/schema.ts`) โดยคง rights gate `PENDING_REVIEW` / `humanReviewed: false` ก่อนส่งมอบ
- เพิ่ม `discoverReferenceImages` (`MAX_REFERENCE_IMAGES = 6`) ใน `src/media/gemini-image.ts` และ flag `--ref <relativePath>` ใน `src/cli.ts` (`story:assets`, `story:prepare`) เพื่อให้ `referenceHashes` ตรงกัน
- ปรับ `src/story/media-service.ts` ให้ข้ามฉากที่มี `manual/videos/scene-<N>.mp4` หรือ `manual/images/scene-<N>.png|jpg` อัตโนมัติ (ประหยัดเครดิต AI Studio API)
- ปรับ `src/render/graph.ts`, `src/render/story.ts` และ `src/story/production.ts` รองรับ hybrid video + image rendering (normalize fps/resolution, `-stream_loop -1 -i`, mute เสียงเดิมของคลิป Flow, `vid-<N>`, `aiLabeled: true`)
- เพิ่มคู่มือ **Google AI Pro 3-Pool Production Playbook & Prompt Template** ใน `STORY_PRODUCTION.md` พร้อมอัปเดต `README.md`, `ARCHITECTURE.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `CHANGELOG.md`, `AGENTS.md`
- เพิ่ม `tests/story-hybrid.test.ts` และอัปเดต `tests/import.test.ts` ผ่าน **24 ไฟล์ / 289 tests** แบบออฟไลน์ 100% (0 live API calls, 0 cloud writes) และคง `jobs:render` ไม่มี `--dry-run` ที่ exit `7`

## Step 15 · Verified Delivery (`story:deliver`) · 21 ธันวาคม 2026

- เพิ่ม `src/google/deliver.ts` (`DeliveryGateway`, `createGoogleDeliveryGateway`) ใช้ OAuth scopes เดิม (`spreadsheets`, `drive.file`), `retry: false`, ตรวจความเป็นส่วนตัวของโฟลเดอร์/ไฟล์, ค้นหาไฟล์ซ้ำแบบครบหน้า และเขียน `batchUpdate` เดียว
- เพิ่ม `src/story/delivery-service.ts` (`deliverStoryJob`) พร้อม approval gate, `test_data=false`, rights & separate-short-`Job_ID` guards, local ledger reservation, reread, verified upload, readback และโหมดกู้คืน `--reconcile` (ไม่อัปโหลดซ้ำ)
- เพิ่มคำสั่ง CLI `story:deliver` (`src/cli.ts`, `package.json`), เพิ่ม `tests/story-delivery.test.ts` และ import check ใน `tests/import.test.ts` รวมผ่าน **23 ไฟล์ / 286 tests** (0 live Google API calls, 0 cloud writes) และคง `jobs:render` ไม่มี `--dry-run` ที่ exit `7`

## Step 14 · Local Story Production · 21 ธันวาคม 2026

- เพิ่ม `verifyRenderedMp4` ใน `src/render/story.ts` (ตรวจ FFprobe, full decode, SHA-256 และ peak dB)
- เพิ่ม `src/story/production.ts` (`discoverStoryAssets`, `prepareStoryManifest`, `validateLocalStory`, `renderLocalStoryJob`, `verifyLocalStoryOutput`) รองรับทั้ง Gemini cache และ manual fallback พร้อม overrun approval guard และ local render receipt
- เพิ่มคำสั่ง CLI `story:prepare`, `story:validate`, `story:preview`, `story:render` (dry-run เป็นค่าเริ่มต้น) และ `story:verify` (ออฟไลน์ล้วน) ใน `src/cli.ts` และ `package.json`
- เพิ่ม `tests/story-production.test.ts` (3 tests รวม E2E FFmpeg/FFprobe จริง 16:9 และ 9:16), import check ใน `tests/import.test.ts` และอัปเดต `tests/story-gemini.test.ts` รวมผ่าน **22 ไฟล์ / 282 tests** (0 live API calls, 0 cloud writes) และคง `jobs:render` ไม่มี `--dry-run` ที่ exit `7`

## Step 13 · Google AI Studio Integration (Gemini TTS + Gemini Image) · 21 ธันวาคม 2026

- เพิ่ม `geminiConfig`/`geminiDefaults` (`src/config.ts`) และตัวอย่างชื่อคีย์ว่างใน `.env.example` (ไม่มีคีย์จริง)
- เพิ่ม `src/google/gemini-http.ts` (`postGeminiJson`, header `x-goog-api-key`, zero auto-retry, sanitized errors)
- เพิ่ม `src/audio/gemini-tts.ts` (`createGeminiTts`, `wrapPcm16ToWav`, `synthesizeSceneAudioCached`, `estimateGeminiTtsCostUsd`) และ `src/media/gemini-image.ts` (`createGeminiImageProvider`, `buildCharacterConsistencyPrompt`, `loadVerifiedReferenceImage`, `generateSceneImageCached`, `estimateGeminiImageCostUsd`)
- เพิ่ม `src/story/media-service.ts` และคำสั่ง CLI `story:audio` / `story:assets` (dry-run เป็นค่าเริ่มต้น, ต้องใส่ `--execute` อย่างชัดเจน, รองรับ `--scene <id>`) ใน `src/cli.ts` และ `package.json`
- เพิ่ม `tests/story-gemini.test.ts` (6 test suites) และ import check ใน `tests/import.test.ts` รวมผ่าน **21 ไฟล์ / 279 tests** (0 live API calls) และคง `jobs:render` ไม่มี `--dry-run` ที่ exit `7`

## Step 12 · Local Story Rendering (Offline FFmpeg Engine) · 21 ธันวาคม 2026

- เพิ่ม `storyTimeline` (dynamic N-scene, preserve pause, no narration trim) ใน `src/render/timeline.ts`
- เพิ่ม `imageMotionFilter` (8 enum motion effects, focal crop, no raw filter) ใน `src/render/image-motion.ts`
- ขยาย `src/media/captions.ts` รองรับ `maxGraphemesPerLine` และ `reviewedCues`, ขยาย `src/render/overlay.ts` (`storyOverlay` Style E + AI badge), ขยาย `src/render/music.ts` (`storyMusic` 6 moods, seamless loop-tiled), ขยาย `src/render/graph.ts` (`storyGraph` N ฉาก, `PER_SCENE_WAV`/`SINGLE_WAV`, SFX)
- เพิ่ม `src/render/story.ts` และคำสั่งออฟไลน์ `render:story-fixture [--preset STORY_BEDTIME|STORY_SHORT]` ใน `src/cli.ts`/`package.json`
- เพิ่ม `tests/story-render.test.ts` (29 tests) และ import check ใน `tests/import.test.ts` รวมผ่าน **20 ไฟล์ / 273 tests**
- ยืนยันเรนเดอร์ออฟไลน์จริงผ่านทั้ง `STORY_BEDTIME` (`1920×1080`, 180 เฟรม, 6s, `273,430` ไบต์, `-14 dB`, decoded) และ `STORY_SHORT` (`1080×1920`, 180 เฟรม, 6s, `293,355` ไบต์, `-14 dB`, decoded) และคง `jobs:render` ไม่มี `--dry-run` ที่ exit `7`

## Step 11 · AI Story Factory (Bedtime v2) Foundation · 21 ธันวาคม 2026

- เปลี่ยนทิศทางเอกสารและโครงสร้างเป็น **AI Story Factory** (Bedtime v2) ตาม [AI_STORY_FACTORY_BEDTIME_24.md](AI_STORY_FACTORY_BEDTIME_24.md) โดยคง CT-004 Sunrise และหลักฐาน Step 1–10 ไว้ครบถ้วน
- เพิ่ม `src/presets/storybook.ts` (`STORY_BEDTIME` 1920×1080 / 600s, `STORY_SHORT` 1080×1920 / 45s, `SUNRISE_REFERENCE`)
- เพิ่ม `src/story/{schema,characters,storyboard,manifest,service}.ts` รองรับ versioned manifest v2.0, deterministic SHA-256 fingerprint, character profile, frame budget, path containment และ read-only `planStoryJob`
- เพิ่ม `src/media/{local-image,image-provider}.ts`, `src/audio/import.ts` และขยาย `src/audio/wav.ts` (`inspectWav`) แบบไม่ทำลาย `measureWav` เดิม และขยาย `src/render/quality.ts` ให้รับ `profile`
- เพิ่มคำสั่ง read-only `story:plan` (`src/cli.ts`, `src/jobs.ts`, `package.json`), เพิ่ม `.stories-private/` ใน `.gitignore`, เพิ่ม `STORY_PRODUCTION.md` พร้อมแบบฟอร์มทดลอง 10 ตอนแบบ Manual และเพิ่ม offline tests 43 รายการ (รวม **19 ไฟล์ / 244 tests ผ่าน**)
- ไม่ติดต่อ Google, ไม่ใช้ Paid API, ไม่เรนเดอร์จริง, คง `jobs:render` ไม่มี `--dry-run` ที่ exit 7 และเปลี่ยน `"name"` ใน `package.json` และ `package-lock.json` เป็น `ai-story-factory` ตามที่เจ้าของอนุมัติ (ไม่เปลี่ยนชื่อโฟลเดอร์, Git remote, GitHub repo, Spreadsheet ID/title, Drive folder หรือ Job ID)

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

## 2026-12-16 · Step 8 เดโมส่วนตัวผ่านแล้ว

- สร้าง MP4 พร้อมซับไทย ดนตรีสังเคราะห์และเสียงเดิม ตรวจด้วย FFprobe และถอดรหัสผ่านครบ 351 เฟรม ดูผลทดสอบใน PROJECT_STATUS.md

## 2026-12-16 · Step 8 เตรียมตรวจ MP4

- เพิ่มการตรวจ SHA-256 ของคลิปตัวอย่าง สร้างซับ ASS และตรวจผล FFprobe ด้วยข้อมูลจำลอง ยังไม่มีผลตรวจ MP4 จริงในช่วงเตรียมนี้

## 2026-12-16 · Step 7 สื่อและซับไทย

- เพิ่มคำสั่งค้นหาและเก็บ WebM จาก Commons เฉพาะ CC0 พร้อมข้อมูลสิทธิ์ เพิ่ม AIImageProvider interface และซับ SRT/WebVTT จาก WAV เดิม ผ่าน 122 tests ดูคำสั่งใน README.md และข้อจำกัดใน PROJECT_STATUS.md

## 2026-12-16 · Step 6 เดโมเสียงส่วนตัว

- เพิ่ม tts:demo สำหรับ Kanya บน Mac บทจำลอง 3 ฉาก ตรวจ WAV และ cache ในเครื่องโดยไม่อ่านคิว ผลทดสอบ 100/100 ดูข้อจำกัดและผลวัดใน PROJECT_STATUS.md และ TTS_PROVIDERS.md

## 2026-12-16 · Step 5 Content Integration

- ตรวจ Google ผ่าน CLI ตามสิทธิ์ที่เจ้าของอนุมัติ พบ Settings ขยาย แก้ตัวอ่านโดยไม่เปลี่ยนชีต เพิ่มผลสรุป jobs:validate และ 17 integration tests แบบ mock ดูผลตรวจและข้อจำกัดใน PROJECT_STATUS.md

## 2026-12-16 · ตรวจไฟล์ก่อนส่ง GitHub

- คืนกฎละเว้นโฟลเดอร์ secrets ในเครื่องให้ตรงกับเวอร์ชันที่บันทึกไว้ ยืนยันว่า Git ไม่ติดตามไฟล์ลับ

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
