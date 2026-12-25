# AI Story Factory — Bedtime v2 Production Specification & Pilot Template

เอกสารนี้เป็นข้อกำหนดกลางสำหรับการผลิตนิทานก่อนนอนภาษาไทยพร้อมภาพประกอบและคลิป AI ตามแนวทาง [AI_STORY_FACTORY_BEDTIME_24.md](AI_STORY_FACTORY_BEDTIME_24.md) (Steps 11–15 + Google AI Pro Hybrid Workflow — ออฟไลน์ผ่านแล้ว, รออนุมัติ Step 16) โดยคงการทำงานแบบ **MANUAL / ON-DEMAND** เท่านั้น ไม่มี polling, cron, scheduler, worker, auto-retry, auto-production หรือ auto-publish

## 1. สายการผลิตหลัก (Single Story Pipeline)

ผลิตภัณฑ์เปลี่ยนทิศทางเป็น **AI Story Factory** โดยมีสายการผลิตหลักเพียงสายเดียวคือนิทานก่อนนอนภาษาไทยพร้อมภาพประกอบ AI (เก็บ CT-004 Sunrise และงานความรู้เดิมไว้เป็น Historical/Legacy Reference เท่านั้น ไม่สร้าง FACT Pipeline ใหม่)

- **Content หลัก (`STORY_BEDTIME`):** นิทานฉบับเต็มความยาวเป้าหมาย **10 นาที (600 วินาที)** สำหรับ YouTube แนวนอน `1920×1080` (16:9) 30 fps (`18,000` เฟรมสำหรับ 600 วินาที)
- **Content ประชาสัมพันธ์ (`STORY_SHORT`):** คลิปสั้นความยาวเป้าหมาย **45 วินาที** (ช่วงแนะนำ 30–60 วินาที) สำหรับ Shorts / Reels / TikTok แนวตั้ง `1080×1920` (9:16) 30 fps (`1,350` เฟรมสำหรับ 45 วินาที)
- **แผนทดลอง:** เริ่มทดลองผลิตนิทาน **1 เรื่องนำร่อง** ก่อน แล้วทยอยขยายอีก 9 เรื่องจนครบ **10 เรื่อง** พร้อมคลิปสั้นที่จับคู่กัน ก่อนวิเคราะห์ผลและพิจารณาปรับความยาวในอนาคต

## 2. รายละเอียด Preset (`STORY_BEDTIME` & `STORY_SHORT`)

กำหนดใน [src/presets/storybook.ts](src/presets/storybook.ts) ทั้งสองแบบอ้างอิงภาษา `th-TH`, `30 fps`, MP4 H.264 / AAC 48 kHz stereo และต่อยอดซับไตเติล Style E โดยคำสั่งเรนเดอร์ ผลิต และส่งมอบเปิดใช้งานแล้วแบบ dry-run-by-default และผ่านชุดตรวจออฟไลน์ (การผลิตจริงสำหรับตอนนำร่องยังรอเจ้าของอนุมัติ Step 16)

| หัวข้อ | `STORY_BEDTIME` (ฉบับเต็ม) | `STORY_SHORT` (คลิปสั้นโปรโมต) |
|---|---|---|
| บทบาท | Primary Full Episode | Promo Short Clip |
| ขนาด / อัตราส่วน | `1920×1080` (16:9) | `1080×1920` (9:16) |
| เป้าหมายความยาว | `600s` (แนะนำ 480–720s) | `45s` (แนะนำ 30–60s) |
| จำนวนเฟรมตามเป้าหมาย | `18,000` เฟรม | `1,350` เฟรม |
| จำนวนฉาก / ภาพ AI | 20–30 ภาพ (ตัวอย่าง 24 ภาพ × 25s) | 3–10 ภาพ (ตัวอย่าง 6 ภาพ × 7.5s) |
| Motion / Transition | `SLOW_ZOOM_IN` / `CROSSFADE` | `SLOW_ZOOM_IN` / `CROSSFADE` |
| เพลง / ความดังเป้าหมาย | Soft Piano / Ambient (`-17 LUFS`, peak `<= -2 dBTP`) | Soft Piano / Ambient (`-16.5 LUFS`, peak `<= -2 dBTP`) |
| ซับไตเติล (Style E) | `1920×1080`, max 2 บรรทัด, 34 graphemes/บรรทัด, safe margin X=120 / bottom=96 | `1080×1920`, max 2 บรรทัด, 22 graphemes/บรรทัด, safe margin X=56 / bottom=370 |
| กติกาเสียงปิดท้าย | กล่าวราตรีสวัสดิ์และค่อย ๆ ลดเสียง ไม่มี CTA ดัง | ปิดด้วยชื่อเรื่องและคำชวนฟังฉบับเต็มบน YouTube ห้ามสร้างลิงก์ปลอม |

### โครงเรื่องตัวอย่างสำหรับ `STORY_BEDTIME` (600 วินาที)

1. `0–30s` — Opening Hook: เปิดด้วยคำถามอ่อนโยนภายใน 3 วินาทีแรก
2. `30–120s` — Character Introduction: แนะนำตัวละครและบรรยากาศก่อนนอน
3. `120–300s` — Journey: ออกเดินทางอย่างนุ่มนวล
4. `300–450s` — Obstacle: พบอุปสรรคหรือปริศนาในจังหวะสงบ
5. `450–540s` — Resolution: คลี่คลายอย่างอบอุ่น
6. `540–580s` — Warm Ending: จบอย่างประทับใจและปลอดภัย
7. `580–600s` — Goodnight Fade: กล่าวราตรีสวัสดิ์และลดเสียงลง ไม่มี CTA ดังท้ายเรื่อง

### กติกา `STORY_SHORT` และ Variant Separation

- เริ่มต้น **1 คลิปสั้นต่อ 1 เรื่องเต็ม** เปิดด้วย Hook ภายใน 3 วินาที และ **เก็บตอนจบไว้ในฉบับเต็ม**
- Manifest แยก `variantId`, `preset`, `parentJobId`, `sourceFingerprint` และ `sourceExcerpt` (`sourceSceneIds` หรือช่วง `audioStartSeconds`–`audioEndSeconds`)
- สร้าง path ของ output แยกกัน (`outputs/<Job_ID>/<Job_ID>-<variantId>-<preset>.mp4`) ห้ามเขียนทับไฟล์ master หรือส่งสองไฟล์ด้วย receipt เดียว
- เมื่อต้องการส่งมอบคลิปสั้นจริงใน Step 15 (`story:deliver`) ระบบจะบังคับใช้ **Job_ID แยก** (`SHORT_REQUIRES_SEPARATE_JOB_ID`) หลังเจ้าของอนุมัติ (ยังไม่สร้างแถวจริงใน Google Sheets)

## 3. อ้างอิงประวัติจาก Step 10 (`SUNRISE_CT004_REFERENCE`)

- CT-004 Sunrise (45s, 1080×1920, 30 fps, `-16.4 LUFS`, peak `-3.2 dBTP`, 96 BPM, Tova WAV, Style E) เก็บไว้เป็น **Historical Reference** เท่านั้น
- ห้าม rerender, reupload หรือแก้ไข receipt ของ CT-004

## 4. การรองรับหลาย Profile ใน Settings (Option A — ใช้งานแล้วใน Step 14)

ปัจจุบัน Google Sheets `Settings!A2:B` ถูกตรวจแบบ strict และเก็บค่า `width`/`height`/`fps` เพียงชุดเดียว (ค่าเดิมคือ `1080×1920` แนวตั้ง) ดังนั้นเมื่อรัน `story:plan` กับ `STORY_BEDTIME` (`1920×1080`) ระบบจะ **ไม่แก้ Settings เอง** และจะรายงาน `PROFILE_MISMATCH` พร้อมแยก `requestedProfile` กับ `configuredProfile`

แนวทางที่เลือกใช้และทางเลือกเดิมที่บันทึกไว้:
1. **Option A (ใช้งานแล้วใน Step 14):** คง `Settings!A2:B` เดิมไว้เป็น default ของบัญชีแบบอ่านอย่างเดียว และให้ `story:prepare` / `story:render` รับ `--preset` (`STORY_BEDTIME` หรือ `STORY_SHORT`) และ `--variant` จากคำสั่ง Explicit ของเจ้าของโดยไม่แก้ชีต
2. **Option B (ทางเลือกเดิม ไม่ได้เลือกใช้):** เพิ่มคีย์ `allowed_profiles` ใน Settings (ต้องอัปเดต schema ใน `src/domain.ts` และให้เจ้าของแก้ชีตด้วยตนเอง)
3. **Option C (ทางเลือกเดิม ไม่ได้เลือกใช้):** คง single profile ใน Settings แล้วแยกชีต/การตั้งค่า (ไม่แนะนำ เพราะขัดกับข้อกำหนดใช้ Spreadsheet ID เดิม)

## 5. แยกคำสั่งที่ใช้งานได้จริง กับคำสั่งที่เสนอสำหรับอนาคต

### ใช้งานได้จริงใน Step 11–15 + Google AI Pro Hybrid Workflow
- `npm run story:plan -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--dry-run]` (Read-Only)
- `npm run render:story-fixture -- --preset STORY_BEDTIME|STORY_SHORT` (Offline Fixture MP4)
- `npm run story:audio -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--scene N] [--voice NAME] [--style-prompt TEXT] [--dry-run|--execute]` (Dry-run เป็นค่าเริ่มต้น; `--execute` เรียก Gemini TTS + SHA-256 cache)
- `npm run story:assets -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--scene N] [--art-style TEXT] [--ref REL_PATH] [--dry-run|--execute]` (Dry-run เป็นค่าเริ่มต้น; `--execute` เรียก Gemini Image + SHA-256 cache, โหลดภาพอ้างอิงจาก `manual/references/` หรือ `--ref` สูงสุด 6 ภาพ และ **ข้ามฉากที่มี `manual/videos/scene-N.mp4` หรือ `manual/images/scene-N.png|jpg|jpeg` อัตโนมัติ** เพื่อประหยัดเครดิต API)
- `npm run story:prepare -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--variant ID] [--motion MOTION] [--mood MOOD] [--style-prompt TEXT] [--no-ai-badge] [--ref REL_PATH] [--dry-run|--execute]` (สร้าง local manifest โดยเลือกลำดับสื่อภาพเป็น `manual/videos/` → `manual/images/` → Gemini `image-cache/` พร้อมผูก `referenceHashes` และ `stylePrompt` ให้ตรงกับ `story:audio`/`story:assets`; `--no-ai-badge` ซ่อนป้าย `ภาพจำลอง AI` บนภาพโดยยังเก็บ provenance ไว้ใน manifest)
- `npm run story:validate -- CT-xxx [--variant ID]` (Read-Only; ตรวจ hash สื่อทั้งหมดรวมไฟล์ MP4 ของ Flow)
- `npm run story:preview -- CT-xxx [--variant ID] [--max-scenes N] [--no-ai-badge] [--accept-actual-timing] [--dry-run|--execute]` (รองรับ hybrid video + image scenes)
- `npm run story:render -- CT-xxx [--variant ID] [--no-ai-badge] [--accept-actual-timing] [--dry-run|--execute]` (รองรับ hybrid video + image scenes; normalize fps/size และ mute เสียงจากคลิป Flow)
- `npm run story:verify -- CT-xxx [--variant ID] [--preview]` (ออฟไลน์ล้วน; FFprobe + full decode + receipt SHA-256)
- `npm run story:deliver -- CT-xxx [--variant ID] [--dry-run|--execute --approve-delivery] [--reconcile]` (Dry-run เป็นค่าเริ่มต้น; ตรวจ `test_data=false`, สิทธิ์สื่อ, local ledger, private Drive upload, atomic Sheets receipt + readback)
- คำสั่งอ่านคิวเดิมทั้งหมด (`auth:test`, `jobs:list`, `jobs:get`, `jobs:validate`, `jobs:review`, `jobs:status`, `jobs:render -- CT-xxx --dry-run`)
- `npm run jobs:set-status -- CT-xxx --status PENDING|DRAFT [--dry-run|--execute]` (Dry-run เป็นค่าเริ่มต้น; สลับได้เฉพาะ `DRAFT ↔ PENDING` ที่ `Output_URL` และ `Error_Message` ว่าง, ปกป้องงาน `COMPLETED`/CT-004, อัปเดตเฉพาะ `Status` กับ `Updated_At` และไม่เขียน `Logs` เพื่อกัน `RECEIPT_CONFLICT` ตอน `story:deliver`)
- `npm run jobs:render -- CT-xxx` (ไม่มี `--dry-run`) ยังคง fail-closed ด้วย exit code `7` (`PIPELINE_NOT_IMPLEMENTED`)

### สถานะ Step 16 (Pilot Story — กำลังดำเนินการ)
- **พรีเซ็ตเสียงหลักที่บันทึกถาวร (`BEDTIME_AOEDE_NATURAL_V1`):** เจ้าของอนุมัติเสียง **`CT-006` v5** แล้ว จึงบันทึกเป็น `BEDTIME_VOICE_PRESET` ใน [src/presets/storybook.ts](src/presets/storybook.ts) และผูกเป็นค่าเริ่มต้น (`GEMINI_DEFAULT_TTS_VOICE="Aoede"`, `defaultVoicePreset` ของ `STORY_BEDTIME`/`STORY_SHORT`, และ default `perSceneStylePrompt` ใน `story:audio`/`story:prepare`; รายละเอียดเต็มดู [TTS_PROVIDERS.md](TTS_PROVIDERS.md))
- **ดนตรีกล่อมนอนต้นฉบับ (`storyMusic` ใน [src/render/music.ts](src/render/music.ts)):** อัปเกรดเป็นเพลงกล่อมนอน 6/8 ลูป 16 วินาทีไร้รอยต่อ (warm stereo breathing pad + soft felt piano + music-box/celesta melody ครบทั้ง 6 `MusicMood` + circular stereo hall echo, `mean_volume: -29.8 dB` / `max_volume: -21.4 dB` อยู่ใต้เสียงพากย์ `-16 dBFS` ประมาณ `13.8 dB`, ไร้ลิขสิทธิ์ 100%)
- **`CT-006` v6 (`STORY_SHORT`, "เจ้าปุยกับพระจันทร์สองดวง", `Aoede` v5 + ดนตรีกล่อมนอนใหม่ + ไม่มีป้าย `ภาพจำลอง AI`):** เรนเดอร์ใหม่จากไฟล์เสียง `Aoede` v5 และภาพแคชเดิมทั้ง 7 ฉาก (`\$0.00` API cost) ได้ `outputs/CT-006/CT-006-short-01-story_short.mp4` (`9,281,075` ไบต์, `1080×1920`, `30 fps`, `1,372` เฟรม, `45.733s` / เสียง `45.731s`, `-17.8 LUFS`, `LRA 2.4 LU`, True Peak `-4.6 dBFS`, `decoded: true`, `receiptMatched: true`) ผ่านออฟไลน์แล้ว — **ยังไม่ส่งมอบขึ้น Drive** (รอเจ้าของฟังยืนยันดนตรีกล่อมนอน, ตรวจสิทธิ์ และเปลี่ยน `Settings!test_data` เป็น `false`)
- **สูตรเสียงมาตรฐานสำหรับตอนถัดไป (`STORY_SHORT` & `STORY_BEDTIME`):**
  1. สำหรับ `story:audio` / `story:prepare` แบบรายฉาก ระบบใช้เสียง **`Aoede`** + `BEDTIME_VOICE_PRESET.perSceneStylePrompt` อัตโนมัติ (ระบุ `--style-prompt` เฉพาะตอนต้องการใส่คำอ่านเฉพาะเพิ่มเติม รองรับสูงสุด `800` ตัวอักษร)
  2. เพื่อให้จังหวะพูดและโทนธรรมชาติสม่ำเสมอแบบ `CT-006` v5 ให้ใช้โหมด **`CONTINUOUS_PASS_SLICED`** (พากย์รวดเดียวสำหรับ `STORY_SHORT` หรือแบ่งเป็นช่วง/บทสำหรับ `STORY_BEDTIME` 24 ฉาก) โดยคั่นด้วย `\n\n\n` ใช้ `buildBedtimeVoiceStylePrompt({ pronunciationNotes })`, ตรวจช่วงเงียบ `silencedetect=noise=-38dB:d=0.25`, ตัดด้วย FFmpeg `atrim=start=...:end=...,asetpts=PTS-STARTPTS` + fade `15 ms` (`24000 Hz`, mono, `pcm_s16le`) ลง `manual/audio/scene-<N>.wav` และถ้าใช้ `manual/audio/` ให้ระบุ `--style-prompt` ที่ไม่ตรงกับแคชเก่า (หรือไม่มีแคชเดิมที่ตรงกัน) เพื่อไม่ให้ `audio-cache` ทับไฟล์ manual
  3. ตรวจสอบใน `.env` หากยังตั้ง `GEMINI_TTS_VOICE=Kore` ไว้ชัดเจน ให้เปลี่ยนเป็น `Aoede` หรือลบบรรทัดนั้นออก
- **`CT-007` (`STORY_BEDTIME`, 600s, 24 ฉาก):** ยังคงสถานะ `DRAFT` รอเจ้าของอนุมัติเริ่มผลิตตอนเต็ม 10 นาทีด้วยพรีเซ็ตเสียง `BEDTIME_AOEDE_NATURAL_V1`

## 5.1 คู่มือ Google AI Pro (Gemini Pro) 3-Pool Production Playbook

แนวทางใช้โควตาฟรีของผู้ใช้แพ็ก **Google AI Pro** ร่วมกับ CLI แบบ **MANUAL / ON-DEMAND** โดยไม่ต้องตั้งระบบอัตโนมัติ:

### ก้อนที่ 1: แอปและพื้นที่ทำงาน (รวมในแพ็ก ไม่หักเครดิต API หรือ Flow)
- **NotebookLM (Pro):** ใช้ทำ **Story Bible** คุมโลกของนิทาน ตัวละครหลัก โทนภาษา และนิทานอ้างอิงตลอด 10 ตอนนำร่อง Checklist ก่อนลงคิว:
  - ชื่อ/ลักษณะภายนอก/ชุด/โทนสีของตัวละครหลัก (คงที่ทุกตอน)
  - สถานที่และบรรยากาศกลางคืน/แสงโคมไฟ
  - คติ/อารมณ์จบเรื่องแบบอบอุ่นปลอดภัยก่อนนอน
  - ระบุแหล่งที่มาและสถานะลิขสิทธิ์ของพล็อต (`Sources`)
- **Gemini App (Pro):** ใช้เขียนบทนิทาน 10 นาทีตามโครง 7 ช่วง (`Opening Hook` → `Goodnight Fade`) และสร้างข้อมูล `Scenes_JSON` สำหรับวางลง Google Sheets `Content Queue`
- **Google Drive Storage (Pro):** เก็บไฟล์ส่งมอบส่วนตัว `STORY_BEDTIME` (1080p) และ `STORY_SHORT` (1080×1920)

#### Prompt Template สำหรับ Gemini App (สร้าง `STORY_BEDTIME` / `STORY_SHORT`)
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

### ก้อนที่ 2: Google Whisk + Google Flow (1,000 Credits/เดือน + 50/วัน ไม่หักจาก API \$10/เดือน)
- **Google Whisk (Character & Style Reference):**
  1. สร้างภาพอ้างอิงตัวละครหลักและโทนสี (Subject + Scene + Style)
  2. บันทึกไฟล์ PNG/JPEG ลง `.stories-private/<Job_ID>/manual/references/` (สูงสุด **6 ภาพ**) หรือระบุผ่าน `--ref manual/references/<file>.png`
  3. เมื่อรัน `story:assets` และ `story:prepare` ระบบจะอ่านภาพอ้างอิงชุดเดียวกัน ส่ง `inlineData` เข้า Gemini Image API และผูก `referenceHashes` ลง cache key อัตโนมัติเพื่อให้หน้าตาตัวละครคงที่และ cache ตรงกัน
- **Google Flow / Veo (Hero Shots & Shorts):**
  1. ใช้สร้างคลิปสั้น 4–8 วินาทีเฉพาะ **ฉากเปิดเรื่อง (Opening Hook 1–2 ฉากแรก)** หรือ **คลิปโปรโมต 45 วินาที (`STORY_SHORT`)** เพื่อประหยัดเครดิต
  2. บันทึกไฟล์ MP4 ลง `.stories-private/<Job_ID>/manual/videos/scene-<N>.mp4`
  3. `story:assets` จะ **ข้ามฉากที่มี `manual/videos/scene-<N>.mp4` (หรือ `manual/images/scene-<N>.png|jpg|jpeg`) อัตโนมัติ** ไม่เรียก Gemini Image API และไม่นับเข้าประมาณการต้นทุน
  4. `story:prepare` จะเลือกลำดับไฟล์ภาพเป็น **`manual/videos/scene-<N>.mp4` → `manual/images/scene-<N>.png|jpg|jpeg` → Gemini `image-cache/`** (ไฟล์จาก Google Flow ทั้งภาพนิ่งและคลิป MP4 จะทับแคชเดิมอัตโนมัติ) และ `story:render` จะผสมคลิปวิดีโอ Flow (normalize fps/ความละเอียด, mute เสียงเดิมของคลิป Flow, loop หากสั้นกว่าเวลาเสียงพากย์) เข้ากับฉากภาพนิ่ง Ken Burns, เสียงพากย์ไทย, BGM, ซับ Style E และเปิดป้าย `ภาพจำลอง AI` (`aiLabeled: true`) อัตโนมัติ

> **หมายเหตุด้านสิทธิ์:** ไฟล์ที่นำเข้าจาก Whisk หรือ Flow ยังถูกตั้งค่าเริ่มต้นเป็น `rightsStatus: "PENDING_REVIEW"` และ `humanReviewed: false` เสมอ — ต้องผ่านการตรวจด้วยตนเองก่อนส่งมอบ (`story:deliver`)

### ก้อนที่ 3: Google AI Studio API (\$10/เดือน สำหรับสมาชิก Google AI Pro)
- กดรับสิทธิ์เครดิตใน Google AI Studio / Google Developer Program ด้วยบัญชีเดียวกับแพ็ก Pro และใส่ `GEMINI_API_KEY` ใน `.env` ในเครื่องเท่านั้น (ห้ามส่งในแชตหรือ commit)
- **แนะนำให้ตั้ง Budget Alert ใน Google Cloud Billing** เพื่อแจ้งเตือนก่อนใช้งานเกินเครดิตฟรี \$10/เดือน
- ใช้รัน `story:audio` (เสียงพากย์ไทย Gemini TTS) และ `story:assets` (เฉพาะฉากที่ยังไม่มีไฟล์ Flow/manual) พร้อม SHA-256 cache กันเสียเครดิตซ้ำ
- ฟีเจอร์แต่งเพลง Lyria ขั้นสูงบางส่วนใน Flow สงวนไว้ให้แพ็ก Ultra — ช่วงทดลอง 10 ตอนแนะนำใช้ BGM ออฟไลน์ใน `src/render/music.ts` หรือเสียงธรรมชาติ CC0 ก่อน

### ลำดับคำสั่งจริงต่อ 1 ตอน (Hybrid Workflow)
```sh
# 1) วางภาพอ้างอิงจาก Whisk (ถ้ามี) ใน .stories-private/CT-xxx/manual/references/
# 2) วางคลิป Flow (ถ้ามี) ใน .stories-private/CT-xxx/manual/videos/scene-1.mp4
# 3) เช็กแผนและประมาณการต้นทุน (dry-run — ไม่เสียเครดิต)
npm run story:audio -- CT-xxx --preset STORY_BEDTIME
npm run story:assets -- CT-xxx --preset STORY_BEDTIME
# 4) สร้างเฉพาะฉากที่ยังไม่แคชและไม่มีไฟล์ manual
npm run story:audio -- CT-xxx --preset STORY_BEDTIME --execute
npm run story:assets -- CT-xxx --preset STORY_BEDTIME --execute
# 5) ประกอบ manifest, เรนเดอร์ hybrid MP4 และตรวจแบบออฟไลน์
npm run story:prepare -- CT-xxx --preset STORY_BEDTIME --execute
npm run story:validate -- CT-xxx
npm run story:render -- CT-xxx --execute
npm run story:verify -- CT-xxx
# 6) ส่งมอบเมื่อผ่านตรวจสิทธิ์และ test_data=false (หลังเจ้าของอนุมัติ)
npm run story:deliver -- CT-xxx --execute --approve-delivery
```

## 6. แบบฟอร์มบันทึกผลทดลองนิทาน 10 เรื่อง (Manual Analytics Template)

> บันทึกด้วยตนเองหลังเจ้าของอนุมัติการผลิตและเผยแพร่แยกกัน **ห้ามตั้งงานเก็บข้อมูลอัตโนมัติ**
> - เปรียบเทียบข้อมูล **ช่วง 7 วันแรกหลังเผยแพร่** ของแต่ละตอนเมื่อข้อมูลครบ
> - ใส่ `N/A` เมื่อยังไม่มีข้อมูล
> - **ห้ามถือว่ายอดดูคลิปสั้น (Short Views) เท่ากับการเข้าชมตอนเต็ม** ให้บันทึกเฉพาะการเข้าชมฉบับเต็มที่ระบุแหล่งที่มาได้ (Attributed Full Views)
> - แยกสถิติตาม **แพลตฟอร์ม** และ **รูปแบบ (`STORY_BEDTIME` / `STORY_SHORT`)**
> - ใช้ **ค่ามัธยฐาน (Median)** และ **จุดที่คนออก (Drop-off Point)** ประกอบการตัดสินใจคง 10 นาที หรือทดลองสั้น/ยาวขึ้น หากผู้ชมออกช่วงเปิดให้ทดลองปรับบทเปิดก่อนเปลี่ยนความยาว

| Episode ID | Full Job_ID | Short Job_ID | Title | Publish Date | Platform | Format | Actual Duration | Views (7d) | Avg Watch Time | Avg % Viewed | Retention @30s | Retention @Mid | Retention @End | Drop-off Point | Short Views (7d) | Attributed Full Views | Cost (THB/USD) | Production Time | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| EP-01 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | Pilot episode #1 |
| EP-01 | TBD | TBD | N/A | N/A | YouTube Shorts | STORY_SHORT | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | Paired promo clip |
| EP-02 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-03 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-04 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-05 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-06 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-07 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-08 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-09 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| EP-10 | TBD | TBD | N/A | N/A | YouTube | STORY_BEDTIME | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |

### สรุปผลการทดลอง (กรอกเมื่อครบ 10 ตอน)
- ค่ามัธยฐานเวลาเฉลี่ยที่รับชม (`STORY_BEDTIME`): `N/A`
- ค่ามัธยฐาน % ดูเฉลี่ย (`STORY_BEDTIME`): `N/A`
- ค่ามัธยฐาน Retention @30s / @Mid / @End: `N/A`
- จุดที่ผู้ชมออกบ่อยที่สุด: `N/A`
- ยอดเข้าชมฉบับเต็มที่ระบุแหล่งจากคลิปสั้น (รวม 10 ตอน): `N/A`
- ข้อเสนอถัดไป (คง 10 นาที / ทดลองสั้นลง / ทดลองยาวขึ้น / ปรับบทเปิด): `N/A`
