# MASTER SPECIFICATION — AI Story Factory • Bedtime v2 (Google AI Pro Hybrid)

ใช้ฉบับนี้เป็นข้อกำหนดหลักล่าสุดของ **AI Story Factory • Bedtime v2** ปรับให้สอดคล้องกับแนวทางการใช้เครื่องมือและการเขียนนิทานแบบ **Google AI Pro 3-Pool Hybrid Workflow** ใน [STORY_PRODUCTION.md](STORY_PRODUCTION.md) และสถานะโค้ดจริงที่ผ่านการตรวจแบบออฟไลน์ถึง **Step 15 + Hybrid Workflow** เป้าหมายหลักคือ YouTube นิทานก่อนนอนภาษาไทยตอนละ 10 นาที (`STORY_BEDTIME`, 1920×1080) คู่กับคลิปสั้นโปรโมต 45 วินาที (`STORY_SHORT`, 1080×1920) ทดลอง 10 เรื่องแล้วจึงพิจารณาเปลี่ยนความยาว

ระบบมีสายการผลิตหลักเพียงสายเดียวคือนิทานไทยพร้อมภาพประกอบและคลิป AI แบบ Faceless On-Demand โดยคง Repository, Queue, OAuth, Drive และส่วนที่ทำงานได้เดิมทั้งหมด

ปัจจุบัน **Step 11–15 + Google AI Pro Hybrid Workflow** ดำเนินการเสร็จและผ่านชุดตรวจออฟไลน์แล้ว (**24 ไฟล์ / 289 tests**) ขณะนี้อยู่ที่ด่าน **Step 16 (Pilot Story)** เพื่อรออนุมัติจากเจ้าของก่อนเริ่มสร้างสื่อผ่าน Live API ผลิตงานจริง หรือส่งมอบขึ้นคลาวด์

## 1. Role

ทำหน้าที่ Senior TypeScript Engineer และ Video Production Engineer ใน VS Code แก้ไฟล์จริงใน working tree ที่เปิดอยู่ สื่อสารภาษาไทย

## 2. Project Context

สถานะปัจจุบันที่ตรวจยืนยันแล้วบน working tree:
- **Step 11–15 + Google AI Pro Hybrid Workflow เสร็จสมบูรณ์แบบออฟไลน์:** ผ่าน `typecheck`, `lint`, `test` (**24 ไฟล์ / 289 tests**), `build` และ `format:check` โดยไม่เรียก Live Google/Gemini API และไม่เขียนคลาวด์ระหว่างการตรวจ
- **ชื่อแพ็กเกจ:** `"name"` ใน `package.json` และ `package-lock.json` เปลี่ยนเป็น `ai-story-factory` แล้ว (ไม่เปลี่ยนชื่อโฟลเดอร์ Mac, Git remote, Spreadsheet ID/title, Drive folder หรือ Job ID)
- **Step 10 CT-004 Sunrise (Historical Reference):** ส่งมอบสำเร็จครั้งเดียวแบบ Manual แล้ว (`COMPLETED`, `100%`, `Output_URL` ตรวจแล้ว, 1 Drive file, 1 `DELIVERY_VERIFIED` log) ห้าม rerender, reupload หรือแก้ receipt เดิม
- **CLI ปัจจุบัน:** เปิดใช้งานคำสั่ง `story:plan`, `render:story-fixture`, `story:audio`, `story:assets`, `story:prepare`, `story:validate`, `story:preview`, `story:render`, `story:verify` และ `story:deliver` โดยคำสั่งผลิต/เรียก API/ส่งมอบทั้งหมดเป็น **dry-run เป็นค่าเริ่มต้น** ส่วน `jobs:render` ที่ไม่มี `--dry-run` ยังคง fail-closed ด้วย exit code `7` (`PIPELINE_NOT_IMPLEMENTED`)
- **ฐานระบบที่ยังคงเดิม:** `src/domain.ts` (Zod strict schema), `src/google/*`, `src/delivery.ts`, `src/receipt.ts`, `src/local-ledger.ts`, OAuth scopes (`spreadsheets`, `drive.file`) และ `render:demo` ยังทำงานได้ครบ

## 3. Repository Review

ก่อนเริ่มงานแต่ละรอบ ให้อ่านเอกสารและตรวจสถานะตามลำดับ:
1. `AGENTS.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, `README.md`, `STORY_PRODUCTION.md`, `TTS_PROVIDERS.md`
2. ซอร์สโค้ด ไฟล์ config และ `tests/` ที่เกี่ยวข้อง (ไม่พิมพ์ค่า secrets ใน `.env` หรือ `secrets/`)
3. รัน `git status` และตรวจ working tree จริง ไม่สมมติจากเอกสารเก่าหรือ ZIP เก่า
4. รายงานความแตกต่างและรักษาการแก้ไขของผู้ใช้ทุกจุดก่อนลงมือทำ

## 4. Objective

- ผลิตภัณฑ์คือ **AI Story Factory** (`ai-story-factory` ใน `package.json` / `package-lock.json`) สำหรับนิทานก่อนนอนภาษาไทยพร้อมภาพประกอบและคลิป AI
- ไม่เปลี่ยนชื่อโฟลเดอร์ใน Mac, Git remote, GitHub Repository, Spreadsheet title/ID, Drive folder หรือ Job ID โดยอัตโนมัติ การ rename ภายนอกต้องขออนุมัติแยก
- นิทานเป็นเส้นทางผลิตหลักเพียงเส้นทางเดียว เก็บคลิปความรู้เดิมไว้ในฐานะ Legacy/Historical ไม่สร้าง FACT Pipeline ใหม่ ไม่ลบ source, tests, presets, queue หรือ output ที่ยังมีประโยชน์
- ห้าม rerender, reupload หรือแก้ receipt ของ CT-004 เก็บผล Sunrise และหลักฐาน Step 1–10 ไว้ครบถ้วน
- รองรับนิทานสอนใจ แฟนตาซี สะท้อนชีวิต หักมุม ลึกลับ และเรื่องต่อเนื่อง

## 5. Workflow — Google AI Pro 3-Pool Hybrid Workflow

ใช้แนวทาง 3 ก้อนโควตาของ **Google AI Pro (Gemini Pro)** ตาม [STORY_PRODUCTION.md](STORY_PRODUCTION.md) §5.1 โดยคงการทำงานแบบ **MANUAL / ON-DEMAND**:

- **Pool 1 · วางโครง เขียนนิทาน และพื้นที่เก็บงาน (รวมในแพ็ก ไม่หักเครดิต API/Flow):**
  1. **NotebookLM (Pro):** จัดทำ **Story Bible** คุมโลกของนิทาน ตัวละครหลัก บรรยากาศกลางคืน คติอบอุ่น และระบุแหล่งที่มา/สถานะลิขสิทธิ์ของพล็อต (`Sources`)
  2. **Gemini App (Pro):** เขียนบทนิทาน 7 ช่วง (`STORY_BEDTIME` 10 นาที / `STORY_SHORT` 45s) และสร้าง `Scenes_JSON` (คง ChatGPT เป็นทางเลือกเสริมได้หากต้องการ)
  3. **Google Sheets `DRAFT` → Owner Approval `PENDING`:** วางข้อมูลลงแท็บ `Content Queue` ตรวจด้วยตนเองก่อนเปลี่ยนเป็น `PENDING`
  4. **Google Drive Storage (Pro):** เก็บไฟล์ส่งมอบส่วนตัว `STORY_BEDTIME` (1080p) และ `STORY_SHORT` (1080×1920)
- **Pool 2 · ภาพอ้างอิงตัวละครและ Hero Shots (1,000 Credits/เดือน + 50/วัน ไม่หัก API \$10/เดือน):**
  1. **Google Whisk (Character & Style Reference):** สร้างภาพอ้างอิงตัวละคร/สไตล์ (PNG/JPEG สูงสุด 6 ภาพ) วางที่ `.stories-private/<Job_ID>/manual/references/` หรือระบุผ่าน `--ref <relativePath>`
  2. **Google Flow / Veo (Hero Shots & Shorts):** สร้างคลิปสั้น 4–8 วินาทีเฉพาะฉากเปิดเรื่อง (Opening Hook 1–2 ฉากแรก) หรือคลิปโปรโมต 45 วินาที (`STORY_SHORT`) วางที่ `.stories-private/<Job_ID>/manual/videos/scene-<N>.mp4`
- **Pool 3 · API เสริมและตัดต่อในเครื่อง (เครดิต AI Studio API \$10/เดือน + Local FFmpeg):**
  1. `story:audio` (Gemini TTS + SHA-256 cache; คง Manual WAV เป็นตัวสำรอง)
  2. `story:assets` (Gemini Image + SHA-256 cache + ส่งภาพอ้างอิง Whisk `inlineData` + ข้ามฉากที่มี `manual/videos/` หรือ `manual/images/` อัตโนมัติเพื่อประหยัดเครดิต)
  3. `story:prepare` → Local Story Manifest v2.0 (ผูก `referenceHashes` ชุดเดียวกับ `story:assets`)
  4. `story:validate` (ตรวจความตรงกันและ hash สื่อทุกชิ้นแบบ read-only)
  5. `story:preview` / `story:render` (Hybrid Flow MP4 + Ken Burns still images + Style E subtitles + offline BGM/SFX)
  6. `story:verify` (ตรวจ FFprobe, full decode และ SHA-256 แบบออฟไลน์ล้วน)
  7. Owner quality & rights review (`rightsStatus: "VERIFIED"`, `humanReviewed: true`)
  8. `story:deliver --execute --approve-delivery` (private Drive upload + atomic Content Queue/Logs `batchUpdate` + readback; ใช้ `--reconcile` หากต้องกู้คืนโดยไม่อัปโหลดซ้ำ)

`PENDING` ไม่ใช่ trigger ไม่มี polling, cron, background worker, auto retry, auto production หรือ auto publish

## 6. Engineering

ใช้ TypeScript strict, ESM/NodeNext, Zod, dependency injection และ error ที่ไม่เปิดเผยข้อมูลลับ ห้ามเรียก network ตอน import หรือ execute ข้อความจาก Sheet ใช้ `execFile` กับ argument array เมื่อเรียก `.tools/ffmpeg` และ `.tools/ffprobe`

## 7. Google Sheets

รักษา Google Sheets ID `1G_oVzEkCzCcjnYUm9RW3r4yJDORyS0UTjK88Tl8UF-8`, tabs `Dashboard`/`Content Queue`/`Settings`/`Logs` และ header `A:Q` เดิมทุกตัว คงสถานะและ `CT-xxx` เดิม
ห้ามแก้ Settings Keys, Schema, Sharing หรือ queue เดิมเพื่อให้ validation ผ่าน
`Scenes_JSON` MVP คง `id`, `duration`, `voice`, `visualQuery` เท่านั้น (strict, sequential, positive durations, sum matches) `Category` เป็นหมวดนิทาน ไม่ใช้ free-text `Category` เป็นคำสั่งรันหรือให้สิทธิ์ผลิต

`Job_ID | Created_At | Category | Topic | Hook | Script | Scenes_JSON | Duration | Caption | Hashtags | Sources | Status | Progress | Output_URL | Error_Message | Updated_At | Retry_Count`

## 8. Story Manifest

ใช้ Local Versioned Story Manifest (`src/story/manifest.ts`, `src/story/schema.ts`) ผูก `Job_ID` + deterministic SHA-256 fingerprint (`canonicalJson`) ตรวจความตรงกันของ ID, scene IDs, script, file hash และ approved snapshot

โครงสร้างหลัก (`schemaVersion: "2.0"`):
- `schemaVersion`, `jobId`, `variantId`, `preset`, `parentJobId`, `sourceFingerprint`, `sourceExcerpt`, `title`, `artStyle`, `characters`, `scenes`, `plannedDuration`, `actualDuration`, `audio`, `music`, `sfx`, `assetProvenance`
- `Character`: `id`, `name`, `appearance`, `clothing`, `palette`, `personality`, `referenceImages`
- `Scene`: `id`, `voice`, `plannedDuration`, `imagePrompt`, `characterIds`, `assetReference`, `motion`, `transition`
- `assetKindSchema`: รองรับ `"image"`, `"video"`, `"audio"`, `"music"`, `"sfx"` (คลิปจาก Google Flow บันทึกเป็น `vid-<N>` พร้อม `kind: "video"` และ `aiLabeled: true`)
- `referenceHashes`: เก็บ hash ภาพอ้างอิงจาก Google Whisk ชุดเดียวกับ `story:assets` เพื่อป้องกันแคชไม่ตรงกัน

แยก `plannedDuration` จาก `actualDuration` เก็บ manifest/local assets ใน `.stories-private/<Job_ID>/` (gitignored, สิทธิ์ `0600`) และไม่ใช้ path จาก Sheets โดยตรง ตรวจ input path/size/MIME/decode/hash ป้องกัน traversal/symlink/overwrite จำกัด motion/transition ด้วย enum และตั้งค่าเริ่มต้นของไฟล์จาก Whisk/Flow/Gemini เป็น `rightsStatus: "PENDING_REVIEW"` และ `humanReviewed: false` เพื่อบล็อกการส่งมอบจนกว่าคนจะตรวจ

## 9. Character Consistency

- **ต้นน้ำ (NotebookLM Story Bible):** คุมชื่อ ลักษณะภายนอก ชุด โทนสี สถานที่/บรรยากาศกลางคืน คติอบอุ่น และ `Sources` ให้คงที่ตลอด 10 ตอนนำร่อง
- **ภาพอ้างอิง (Google Whisk):** บันทึก PNG/JPEG ลง `.stories-private/<Job_ID>/manual/references/` (สูงสุด **6 ภาพ**, `MAX_REFERENCE_IMAGES = 6`) หรือส่งแบบ repeatable ผ่าน `--ref <relativePath>` ทั้ง `story:assets` และ `story:prepare`
- **การเชื่อมในโค้ด:** `discoverReferenceImages` (`src/media/gemini-image.ts`) กัน symlink/traversal/ขนาดผิด, คำนวณ sorted `referenceHashes` ให้ตรงกันระหว่าง cache กับ manifest และส่ง `inlineData` เข้า Gemini Image API เฉพาะฉากที่ต้องสร้าง
- แยกคำบรรยายรูปลักษณ์คงที่จาก `action`, `camera`, `location`, `lighting` และ `mood` ของแต่ละฉาก (`src/story/characters.ts`) และ **ต้องตรวจภาพด้วยคนเสมอ** ไม่รับประกันความต่อเนื่องจาก prompt อย่างเดียว

## 10. AI Image & Hybrid Video Workflow

- **`src/media/gemini-image.ts`:** เชื่อม Google AI Studio Gemini Image API (ผ่าน `x-goog-api-key` header, ไม่ retry อัตโนมัติ), คำนวณ `aspectRatioForDimensions` (`16:9` / `9:16` / `1:1`), `buildCharacterConsistencyPrompt`, `loadVerifiedReferenceImage`, `generateSceneImageCached` (ตรวจ `inspectImageBuffer` + SHA-256 cache + `humanReviewed: false`) และ `estimateGeminiImageCostUsd`
- **`src/media/local-video.ts`:** ตรวจสอบคลิป MP4 จาก **Google Flow / Veo** (`hasMp4Header` `ftyp`, `MAX_VIDEO_BYTES = 150 * 1024 * 1024`, กัน path traversal/symlink, คำนวณ SHA-256 และ `probeLocalVideo` ด้วย `.tools/ffprobe` ผ่าน `execFile` แบบไม่ใช้ shell)
- **`src/story/media-service.ts` (`story:assets`):** dry-run เป็นค่าเริ่มต้น เมื่อ `--execute` ต้องเป็น `PENDING` + `Output_URL` ว่าง, รองรับ `--scene <id>` และ `--ref`, และ **ข้ามฉากที่มี `manual/videos/scene-<N>.mp4` หรือ `manual/images/scene-<N>.png|jpg` อัตโนมัติ** (ไม่เรียก Gemini Image API และไม่นับใน `estimatedCostUsd`)
- **`src/media/local-image.ts` & `src/media/image-provider.ts`:** คง Local PNG/JPEG import contract และ `MockImageProvider` ไว้สำหรับ manual fallback และชุดทดสอบออฟไลน์

## 11. Audio and Narration

- **`src/audio/gemini-tts.ts` (`story:audio`):** เชื่อม Google AI Studio Gemini TTS API (`createGeminiTts`, `wrapPcm16ToWav` รองรับ `audio/wav` และ `audio/L16;codec=pcm;rate=24000`, `synthesizeSceneAudioCached` เขียน `.wav` + `.json` แบบ atomic สิทธิ์ `0600` พร้อมตรวจ tamper `CACHE_CORRUPTED`, และ `estimateGeminiTtsCostUsd`)
- ใช้ `GEMINI_API_KEY` ใน `.env` ในเครื่องเท่านั้น (ห้ามส่งลงแชต/Git) และแนะนำให้ตั้ง **Budget Alert ใน Google Cloud Billing** เพื่อแจ้งเตือนก่อนเกินเครดิตฟรี \$10/เดือน
- **`src/audio/import.ts` & `src/audio/wav.ts`:** คง Manual WAV Tova import (`inspectWav` พร้อม `allowInconsistentByteRate: true` โดย **ห้ามแก้ WAV ต้นฉบับ**), วัด sample rate, channels, duration, peak และ silence แยกจากหลักฐานสิทธิ์
- คงข้อจำกัด macOS Kanya สำหรับ private demo เท่านั้น

## 12. Dynamic Timeline

- `src/render/timeline.ts` (`storyTimeline`) คำนวณขอบเขตเฟรมสะสมสำหรับ N ฉาก (ทดสอบ 1/3/6/10/20/24/30+), รองรับ `pauseAfterSeconds` และ `CUT`/`FADE`/`CROSSFADE` โดยรักษาสมการ `sum(shots.frameCount) - sum(transitions.overlapFrames) === totalFrames` และไม่ตัดความยาวเสียงเล่า
- `src/story/production.ts` บังคับ guard `AUDIO_OVERRUN_REQUIRES_APPROVAL` (`narrationTrimAllowed: false`) หากเสียงจริงยาวกว่าแผน ต้องให้เจ้าของตรวจแล้วระบุ `--accept-actual-timing` อย่างชัดเจน กรณี WAV เดียวต้องใช้ cue ที่ตรวจแล้วหรือระบุชัดว่าเป็นค่าประมาณ

## 13. Image Motion & Hybrid Video Rendering

- `src/render/image-motion.ts` (`imageMotionFilter`) ใช้ enum เท่านั้น (`STATIC`, `SLOW_ZOOM_IN`, `SLOW_ZOOM_OUT`, `PAN_LEFT`, `PAN_RIGHT`, `PAN_UP`, `PAN_DOWN`, `KEN_BURNS`) และ transition enum (`CUT`, `FADE`, `CROSSFADE`) ตรวจ focal crop และห้ามรับ raw FFmpeg filter
- `src/render/graph.ts` & `src/render/story.ts` รองรับการตัดต่อแบบ **Hybrid Video + Image**:
  - เรียงลำดับค้นหาสื่อต่อฉาก: `manual/videos/scene-<N>.mp4` → Gemini cache (ที่ `referenceHashes` ตรงกัน) → `manual/images/scene-<N>.png|jpg`
  - คลิปวิดีโอจาก Google Flow/Veo ใช้ `-stream_loop -1 -i` (ไม่ดึง audio stream เดิมของคลิป Flow เข้า filtergraph เพื่อไม่รบกวนเสียงเล่าและ BGM) และ normalize `fps`, `scale`, `crop`, `trim`, `setpts`, `setsar=1`, `settb=1/${fps}`, `format=yuv420p` เพื่อต่อ `xfade` กับฉากภาพนิ่ง Ken Burns และซับ Style E ได้ต่อเนื่อง
  - คลิป Flow ถูกบันทึกเป็น `vid-<N>` (`aiLabeled: true`, `rightsStatus: "PENDING_REVIEW"`, `humanReviewed: false`)
- คง `render:demo` เดิมไว้ครบทุกประการ

## 14. Storybook Preset & Story Writing Guide

กำหนดสอง preset ใน [src/presets/storybook.ts](src/presets/storybook.ts) ใช้ `th-TH`, `30 fps`, MP4 H.264/AAC 48 kHz stereo:
- **`STORY_BEDTIME`** (YouTube `1920×1080`, 16:9): เป้าหมาย `600s` (แนะนำ 480–720s), `18,000` เฟรม, 20–30 ภาพ (ตัวอย่าง 24 ภาพ × 25s), Slow Zoom/Pan + Crossfade, Soft Piano/Ambient (`-17 LUFS`, peak `<= -2 dBTP`), Style E (max 2 บรรทัด, 34 graphemes/บรรทัด, safe margin X=120 / bottom=96), โครงเรื่อง 7 ช่วง:
  1. `0–30s` Opening Hook: เปิดด้วยคำถามอ่อนโยนภายใน 3 วินาทีแรก
  2. `30–120s` Character Introduction: แนะนำตัวละครและบรรยากาศก่อนนอน
  3. `120–300s` Journey: ออกเดินทางอย่างนุ่มนวล
  4. `300–450s` Obstacle: พบอุปสรรคหรือปริศนาในจังหวะสงบ
  5. `450–540s` Resolution: คลี่คลายอย่างอบอุ่น
  6. `540–580s` Warm Ending: จบอย่างอบอุ่นและปลอดภัย
  7. `580–600s` Goodnight Fade: กล่าวราตรีสวัสดิ์และลดเสียงลง ไม่มี CTA ดังท้ายเรื่อง
- **`STORY_SHORT`** (Shorts/Reels/TikTok `1080×1920`, 9:16): เป้าหมาย `45s` (แนะนำ 30–60s), `1,350` เฟรม, 3–10 ภาพ (ตัวอย่าง 6 ภาพ × 7.5s), เริ่ม 1 คลิปสั้นต่อเรื่อง เปิดด้วย Hook ภายใน 3 วินาที เก็บตอนจบไว้ในฉบับเต็ม ปิดด้วยชื่อเรื่องและคำชวนฟังบน YouTube (ห้ามสร้างลิงก์ปลอม), Style E (max 2 บรรทัด, 22 graphemes/บรรทัด, safe margin X=56 / bottom=370)
- **Variant Separation:** Manifest แยก `variantId`, `preset`, `parentJobId`, `sourceFingerprint` และ `sourceExcerpt` สร้าง path output แยกกัน (`outputs/<Job_ID>/<Job_ID>-<variantId>-<preset>.mp4`) ห้ามเขียนทับ master และ **`story:deliver` บังคับใช้ `Job_ID` แยกสำหรับ `STORY_SHORT`** (`SHORT_REQUIRES_SEPARATE_JOB_ID`)
- **Multi-Profile (Option A Implemented ใน Step 14):** คง `Settings!A2:B` เดิมไว้เป็น default ของบัญชีแบบอ่านอย่างเดียว (ห้ามแก้ Settings เอง) `story:plan` รายงาน `requestedProfile` vs `configuredProfile` (`PROFILE_MISMATCH` หากต่างกัน) และคำสั่ง `story:prepare` / `story:render` รับ `--preset` / `--variant` อย่างชัดเจนโดยไม่แก้ชีต
- **Historical Reference:** คง `SUNRISE_CT004_REFERENCE` จาก Step 10 ไว้เป็นหลักฐานประวัติเท่านั้น ไม่เดา preset จากความยาวหรือ Category

### คู่มือการเขียนนิทาน (Story Bible & Prompt Template)

ก่อนลงคิว `Content Queue` ให้เตรียมข้อมูลตาม [STORY_PRODUCTION.md](STORY_PRODUCTION.md) §5.1:
- **NotebookLM (Story Bible Checklist):**
  1. ชื่อ/ลักษณะภายนอก/ชุด/โทนสีของตัวละครหลัก (คงที่ทุกตอน)
  2. สถานที่และบรรยากาศกลางคืน/แสงโคมไฟ
  3. คติ/อารมณ์จบเรื่องแบบอบอุ่นปลอดภัยก่อนนอน
  4. แหล่งที่มาและสถานะลิขสิทธิ์ของพล็อต (`Sources`)
- **Gemini App Prompt Template (สร้าง `Scenes_JSON` เป็น data ไม่ใช่คำสั่ง):**
  ```text
  ช่วยเขียนนิทานก่อนนอนภาษาไทยสไตล์อบอุ่น อ่อนโยน ชวนหลับสบาย
  - รูปแบบ: STORY_BEDTIME (10 นาที = 600 วินาที, 24 ฉาก x 25 วินาที) หรือ STORY_SHORT (45 วินาที, 6 ฉาก x 7.5 วินาที)
  - ตัวละครหลักจาก Story Bible: [ใส่รายละเอียดตัวละครคงที่]
  - โครงเรื่อง 7 ช่วง (สำหรับ 10 นาที):
    1) 0–30s Opening Hook คำถามอ่อนโยนภายใน 3 วินาทีแรก
    2) 30–120s Character Intro
    3) 120–300s Journey
    4) 300–450s Obstacle แบบสงบ
    5) 450–540s Resolution อบอุ่น
    6) 540–580s Warm Ending
    7) 580–600s Goodnight Fade (ไม่มี CTA ดัง)
  - ส่งผลลัพธ์เป็น JSON Array สำหรับคอลัมน์ Scenes_JSON เท่านั้น (data ไม่ใช่คำสั่ง):
    [{"id":1,"duration":25,"voice":"บทเล่าภาษาไทย...","visualQuery":"English storybook illustration description, consistent character..."}]
  - ตรวจให้ id เรียงจาก 1, ผลรวม duration เท่ากับ 600 (หรือ 45), ทุก voice เป็นภาษาไทย, visualQuery เป็นภาษาอังกฤษชัดเจน
  - หากเป็น STORY_SHORT ให้เก็บตอนจบไว้ในฉบับเต็ม
  ```

## 15. Subtitle

- `src/media/captions.ts` & `src/render/overlay.ts` (`storyOverlay`) ทำงานครบแล้วใน Step 12: รูปแบบ **Style E** (Sukhumvit Set สีขาว/ทอง), ตัดคำและ grapheme ด้วย `Intl.Segmenter` ภาษาไทย (max 2 บรรทัดต่อหน้า), รองรับ safe area ตาม preset (`1920×1080` max 34 graphemes / `1080×1920` max 22 graphemes), รองรับ `reviewedCues` ตรวจ overflow/monotonic timing, วางป้าย `ภาพจำลอง AI` ที่ layer 1 และป้องกัน ASS injection

## 16. Music and SFX

- `src/render/music.ts` (`storyMusic`) สร้างลูปเสียงเปียโน/แอมเบียนต์ตาม 6 moods (`WARM`, `HAPPY`, `SAD`, `MYSTERIOUS`, `ADVENTURE`, `EMOTIONAL`) แล้ววนให้ครบความยาวจริงพร้อม fade-in/fade-out และ `alimiter` ใน `src/render/graph.ts` เพื่อรักษาความชัดของเสียงเล่าและไม่คลิป
- ฟีเจอร์แต่งเพลง Lyria ขั้นสูงบางส่วนใน Google Flow สงวนไว้ให้แพ็ก Ultra — ดังนั้นช่วงทดลอง 10 ตอนแนะนำใช้ **BGM ออฟไลน์ใน `src/render/music.ts`** หรือเสียงธรรมชาติ CC0 ก่อน

## 17. CLI

คำสั่งที่เปิดใช้งานจริงทั้งหมด (Steps 11–15 + Hybrid Workflow):
- `npm run story:plan -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--dry-run]` (Read-Only; ไม่พิมพ์บทเต็ม, ไม่สร้างไฟล์, ไม่เขียน Google)
- `npm run render:story-fixture -- --preset STORY_BEDTIME|STORY_SHORT` (Offline Fixture MP4)
- `npm run story:audio -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--scene N] [--voice NAME] [--dry-run|--execute]` (dry-run เป็นค่าเริ่มต้น; Gemini TTS + SHA-256 cache)
- `npm run story:assets -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--scene N] [--art-style TEXT] [--ref REL_PATH] [--dry-run|--execute]` (dry-run เป็นค่าเริ่มต้น; Whisk refs สูงสุด 6 ภาพ, ข้ามฉากที่มี `manual/videos/` หรือ `manual/images/` อัตโนมัติ)
- `npm run story:prepare -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--variant ID] [--mood MOOD] [--ref REL_PATH] [--dry-run|--execute]` (สร้าง local manifest + `referenceHashes`)
- `npm run story:validate -- CT-xxx [--variant ID]` (Read-Only; ตรวจ hash สื่อทั้งหมดรวม MP4 ของ Flow)
- `npm run story:preview -- CT-xxx [--variant ID] [--max-scenes N] [--accept-actual-timing] [--dry-run|--execute]` (Hybrid preview MP4)
- `npm run story:render -- CT-xxx [--variant ID] [--accept-actual-timing] [--dry-run|--execute]` (Hybrid final local MP4)
- `npm run story:verify -- CT-xxx [--variant ID] [--preview]` (ออฟไลน์ล้วน; FFprobe + full decode + receipt SHA-256)
- `npm run story:deliver -- CT-xxx [--variant ID] [--dry-run|--execute --approve-delivery] [--reconcile]` (dry-run เป็นค่าเริ่มต้น; private Drive upload + atomic Sheets/Logs receipt + readback)
- `npm run jobs:set-status -- CT-xxx --status PENDING|DRAFT [--dry-run|--execute]` (dry-run เป็นค่าเริ่มต้น; สลับได้เฉพาะ `DRAFT ↔ PENDING` ที่ `Output_URL`/`Error_Message` ว่าง, ป้องกัน `COMPLETED`/CT-004, และไม่เขียน `Logs` เพื่อรักษาความเข้ากันได้กับ `story:deliver`)

ลำดับคำสั่งจริงต่อ 1 ตอน (หลังเจ้าของอนุมัติ Step 16):
```sh
npm run story:audio -- CT-xxx --preset STORY_BEDTIME
npm run story:assets -- CT-xxx --preset STORY_BEDTIME
npm run story:audio -- CT-xxx --preset STORY_BEDTIME --execute
npm run story:assets -- CT-xxx --preset STORY_BEDTIME --execute
npm run story:prepare -- CT-xxx --preset STORY_BEDTIME --execute
npm run story:validate -- CT-xxx
npm run story:render -- CT-xxx --execute
npm run story:verify -- CT-xxx
npm run story:deliver -- CT-xxx --execute --approve-delivery
```

legacy `npm run jobs:render -- CT-xxx` (ไม่มี `--dry-run`) ยังคง fail-closed ด้วย exit code `7` (`PIPELINE_NOT_IMPLEMENTED`)

## 18. Files

โครงสร้างไฟล์ปัจจุบันของสายการผลิตนิทาน:
- `src/story/`: `schema.ts`, `characters.ts`, `storyboard.ts`, `manifest.ts`, `service.ts`, `media-service.ts`, `production.ts`, `delivery-service.ts`
- `src/presets/`: `storybook.ts` (`STORY_BEDTIME`, `STORY_SHORT`, `SUNRISE_REFERENCE`)
- `src/media/`: `local-image.ts`, `local-video.ts`, `image-provider.ts`, `gemini-image.ts`, `captions.ts`
- `src/audio/`: `wav.ts`, `import.ts`, `gemini-tts.ts`
- `src/google/`: `gemini-http.ts`, `deliver.ts`, `status.ts` (และไฟล์เดิม `auth.ts`, `read.ts`, `preflight.ts`, `destination.ts`, `setup.ts`, `loopback.ts`)
- `src/render/`: `timeline.ts`, `image-motion.ts`, `overlay.ts`, `music.ts`, `graph.ts`, `story.ts`, `quality.ts` (คง `demo.ts`, `inputs.ts` เดิม)
- `src/domain.ts`, `src/pipeline.ts`, `src/jobs.ts`, `src/cli.ts`, `src/config.ts`, `src/delivery.ts`, `src/receipt.ts`, `src/local-ledger.ts`
- `tests/`: `story-manifest.test.ts`, `story-media.test.ts`, `story-plan.test.ts`, `story-render.test.ts`, `story-gemini.test.ts`, `story-production.test.ts`, `story-delivery.test.ts`, `story-hybrid.test.ts` (พร้อมชุดทดสอบเดิมและ `import.test.ts` รวม 24 ไฟล์)
- เอกสารคู่มือและผลทดลอง: `STORY_PRODUCTION.md` (3-Pool Playbook, Prompt Template, แบบฟอร์มบันทึกผล 10 ตอน)

## 19. Delivery

`src/google/deliver.ts` (`createGoogleDeliveryGateway`) และ `src/story/delivery-service.ts` (`deliverStoryJob`) ทำงานผ่าน `story:deliver` (Step 15 — offline verified) โดย reuse `src/google/*`, `src/delivery.ts`, `src/receipt.ts` และ `src/local-ledger.ts` (คง OAuth scopes `spreadsheets`, `drive.file`):
- Dry-run เป็นค่าเริ่มต้น เมื่อ `--execute` ต้องระบุ `--approve-delivery`
- บล็อกทันทีหาก `test_data !== false`, ไม่ใช่ `PENDING`, มี `Output_URL`/`Error_Message`, สิทธิ์สื่อไม่ครบ (`DELIVERY_RIGHTS_BLOCKED`), `STORY_SHORT` ใช้ `Job_ID` เดียวกับตอนเต็ม (`SHORT_REQUIRES_SEPARATE_JOB_ID`), ขาด render receipt หรือพบไฟล์ซ้ำบน Drive (ปฏิเสธผลค้นหาไม่ครบหน้า)
- จอง `localLedger` (**ป้องกันซ้ำเฉพาะเครื่องและสำเนาโปรเจกต์เดียว — Google Sheets อย่างเดียวไม่รับประกัน distributed lock**) → อ่าน snapshot ซ้ำ → อัปโหลด MP4 แบบ stream (`retry: false`) → ตรวจ `ownedByMe=true`, `shared=false`, parent, MIME, size และ SHA-256 → เขียน `COMPLETED`, `100%`, `Output_URL`, `Updated_At` และ `Logs` ใน `batchUpdate` เดียว (`retry: false`) → ตรวจ readback เป็น `alreadyRecorded`
- หากขาดตอนหลังอัปโหลดให้ใช้ `--reconcile` กู้คืนด้วยตนเองเท่านั้น (**ไม่อัปโหลดซ้ำ**)

## 20. Roadmap

| Step | ขอบเขต | สถานะ |
|---|---|---|
| 11 | Pivot & Story Foundation (`story:plan`, presets, manifest v2.0, local contracts, `STORY_PRODUCTION.md`) | เสร็จแล้ว (ออฟไลน์ 244/244) |
| 12 | Local Story Rendering (`storyTimeline`, `imageMotionFilter`, Style E, 6-mood BGM, `render:story-fixture`) | เสร็จแล้ว (ออฟไลน์ 273/273 + MP4 2 ไฟล์) |
| 13 | Google AI Studio (`story:audio` Gemini TTS, `story:assets` Gemini Image, SHA-256 cache, manual fallback) | เสร็จแล้ว (ออฟไลน์ 279/279) |
| 14 | Local Story Production (`story:prepare`, `story:validate`, `story:preview`, `story:render`, `story:verify`, Option A multi-profile) | เสร็จแล้ว (ออฟไลน์ 282/282 + E2E FFmpeg) |
| 15 | Verified Delivery (`story:deliver`, private Drive, atomic Sheets/Logs `batchUpdate`, `--reconcile`) | เสร็จแล้ว (ออฟไลน์ 286/286) |
| + | Google AI Pro Hybrid Workflow (NotebookLM Story Bible, Gemini App Template, Whisk refs, Flow/Veo MP4, credit-saving skip, hybrid FFmpeg) | เสร็จแล้ว (ออฟไลน์ **24 ไฟล์ / 289 tests**) |
| 16 | Pilot Story: เจ้าของเลือกและอนุมัตินิทานนำร่อง 1 เรื่องแรก (`CT-006` local MP4 verified แล้ว; รอตรวจคุณภาพ/สิทธิ์ และรออนุมัติ `CT-007` 10 นาที + `story:deliver`) | กำลังดำเนินการ (`CT-006` verified local MP4) |
| 17 | Manual Social Publishing: พิจารณาแยกหลังอนุมัติใหม่ | รอ Step 16 |

เกณฑ์วิเคราะห์แผนทดลอง 10 ตอน (บันทึกด้วยตนเองใน [STORY_PRODUCTION.md](STORY_PRODUCTION.md) §6):
- เปรียบเทียบช่วง 7 วันแรกหลังเผยแพร่ของแต่ละตอนเมื่อข้อมูลครบ ใส่ `N/A` เมื่อไม่มีข้อมูล
- ห้ามถือว่ายอดดู Short เท่ากับการเข้าชมตอนเต็ม แยกสถิติตามแพลตฟอร์มและรูปแบบ
- ใช้ค่ามัธยฐานและจุดที่คนหยุดดูประกอบการเสนอคง 10 นาที หรือทดลองสั้น/ยาวขึ้น หากคนออกช่วงเปิดให้ทดสอบแก้บทเปิดก่อน ห้ามตั้งงานเก็บข้อมูลอัตโนมัติ

## 21. Acceptance Tests

ชุดทดสอบออฟไลน์ปัจจุบันครอบคลุม **24 ไฟล์ / 289 tests** (รวม `tests/story-hybrid.test.ts` สำหรับ Whisk refs, Flow MP4 validation, credit-saving skip และ hybrid FFmpeg E2E) พร้อมกรณี legacy rows, strict JSON, manifest/hash mismatch, unknown characters, path traversal/symlink, duration/overrun guards, N-scene frame budget, Style E subtitles, mock providers, dry-run zero side effects, `test_data`/unknown, rights blocking, separate-short-`Job_ID` guard, duplicate delivery และ manual `--reconcile`

ไม่ใช้ live OAuth/Sheets/Drive/Gemini ใน unit tests ก่อน handoff ทุกครั้งต้องรัน:
- `npm run typecheck && npm run lint && npm test && npm run build && npm run format:check`
- `git diff --check`
- `npm run jobs:render -- CT-004` (ต้องได้ `PIPELINE_NOT_IMPLEMENTED` exit `7`)
- รายงานผลจริงและแยกสิ่งที่ไม่ได้รันอย่างชัดเจน

## 22. Documentation

ดูแลให้เอกสารทั้งหมดสอดคล้องกันเสมอ: `AGENTS.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, `README.md`, `STORY_PRODUCTION.md` และ `AI_STORY_FACTORY_BEDTIME_24.md`
รักษาหลักฐานก่อนหน้า, owner-approved gates, unrelated edits, secrets/`.env`/gitignored local assets ไม่ commit/push โดยอัตโนมัติ และระบุข้อจำกัด ขั้นถัดไป และคำสั่งตรวจซ้ำอย่างชัดเจน

## 23. Constraints

- **MANUAL / ON-DEMAND เท่านั้น** ห้าม polling, cron, scheduler, watcher, auto retry, auto publish หรือ background worker
- ห้ามแก้ secrets, OAuth scopes (`spreadsheets`, `drive.file`), test data, CT-004, Git remote หรือ commit/push อัตโนมัติ ห้าม reset งานผู้ใช้
- เก็บ `GEMINI_API_KEY` ไว้ใน `.env` ในเครื่องเท่านั้น (ห้ามส่งลงแชต/Git) และแนะนำให้ตั้ง **Budget Alert ใน Google Cloud Billing** สำหรับเครดิต API \$10/เดือน
- คง `jobs:render` ที่ไม่มี `--dry-run` ให้จบด้วย exit `7` (`PIPELINE_NOT_IMPLEMENTED`)
- ไฟล์จาก Whisk/Flow/Gemini มีสถานะเริ่มต้น `PENDING_REVIEW` / `humanReviewed: false` เสมอ ต้องผ่านการตรวจด้วยตนเองก่อนส่งมอบ

## 24. Execution Order

สถานะปัจจุบัน: ระบบพร้อมใช้งานแบบออฟไลน์ครบถึง **Step 15 + Google AI Pro Hybrid Workflow** และเอกสารหลักปรับให้สอดคล้องกับ [STORY_PRODUCTION.md](STORY_PRODUCTION.md) แล้ว
**หยุดอยู่ที่ด่าน Step 16 (Pilot Story)** รออนุมัติจากเจ้าของสำหรับนิทานนำร่องตอนที่ 1 (`STORY_BEDTIME` 10 นาที + `STORY_SHORT` 45s แยก `Job_ID`) ก่อนเริ่มเรียก Live Gemini API, รันคำสั่งผลิตจริง, หรือเขียน Google Sheets/Drive (ตรวจสอบ `test_data=false` ใน Settings และ `GEMINI_API_KEY` ใน `.env` ก่อนดำเนินการจริงทุกครั้ง)
