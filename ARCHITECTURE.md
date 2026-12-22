# สถาปัตยกรรม AI Story Factory (Step 16 · Pilot `CT-006` Local Verified)

แต่ละคำสั่งทำงานใน process เดียวแล้วจบ ไม่มีตัวเฝ้าคิว การตั้งเวลา หรือการเผยแพร่

## คำสั่งเปลี่ยนสถานะแบบควบคุม (`jobs:set-status` — `src/google/status.ts`)

เพิ่มคำสั่ง `jobs:set-status <Job_ID> --status PENDING|DRAFT [--dry-run|--execute]` เพื่อให้เจ้าของสลับสถานะงาน `DRAFT ↔ PENDING` ได้โดยไม่ต้องเปิด Google Sheets เอง:

1. **Dry-run เป็นค่าเริ่มต้น:** เมื่อไม่ใส่ `--execute` จะอ่านอย่างเดียวและคืน `readOnly: true, updated: false`
2. **Strict guards:** ใช้ `manualJobStatusSchema` (`DRAFT` | `PENDING` เท่านั้น; ปฏิเสธ `COMPLETED`/`APPROVED`/`PUBLISHED` ก่อนอ่าน `.env`), บังคับสถานะเดิมเป็น `DRAFT`/`PENDING` และ `Output_URL`/`Error_Message` ว่าง (ปกป้อง `CT-004`/`COMPLETED`/งานที่ผลิตแล้ว), ใช้ `batchUpdate` เดียว (`retry: false`) เขียนเฉพาะคอลัมน์ `Status` และ `Updated_At` (`+07:00`) และตรวจ readback หลังเขียน
3. **ไม่เขียน `Logs`:** `src/google/deliver.ts` และ `src/receipt.ts` ตรวจ `matchingLogs === 0` ก่อนบันทึกใบเสร็จส่งมอบ ดังนั้น `jobs:set-status` (และ `updateJobContent` สำหรับแก้ `Hook`/`Script`/`Scenes_JSON`/`Updated_At` เฉพาะแถว `DRAFT`/`PENDING` ที่ยังไม่มี `Output_URL`/`Error_Message`) จะไม่เพิ่มแถวใน `Logs` เพื่อป้องกัน `RECEIPT_CONFLICT`
4. **ตัวเลือกควบคุมการผลิต (Step 16 Revisions):** `story:audio` และ `story:prepare` รองรับ `--style-prompt` เพื่อกำหนดสำเนียง/การออกเสียงให้ตรง cache key เดียวกัน, `story:prepare` รองรับ `--motion` (`STATIC`, `SLOW_ZOOM_IN`, ...) เพื่อปิดการสั่นของภาพด้วย `STATIC`, และ `story:prepare`/`story:preview`/`story:render` รองรับ `--no-ai-badge` เพื่อซ่อนป้าย `ภาพจำลอง AI` บนเฟรมวิดีโอโดยยังเก็บ provenance จริงไว้ใน `manifest.assetProvenance`
5. **ปรับระดับความดังเสียงต่อฉากอัตโนมัติ (Per-Scene Active-Speech RMS Leveling):** `src/audio/wav.ts` (`measureActiveSpeechRmsDbfs`, `computeSceneGainDb`) วัดค่า RMS เฉพาะช่วงพูดจริงของแต่ละฉากและคำนวณ gain ไปยังเป้าหมาย `-16.0 dBFS` (deadband `±0.25 dB`, clamp `[-6, +6] dB`) แล้ว `src/render/story.ts` + `src/render/graph.ts` แทรก `,volume=X.XXdB` ก่อน `concat` และ `alimiter` เมื่อ `audioMode === "PER_SCENE_WAV"` และมีตั้งแต่ 2 ฉากขึ้นไป เพื่อไม่ให้ประโยคใดเบาหรือโดดกว่าฉากอื่น

## Google AI Pro Hybrid Workflow (Whisk + Flow + AI Studio)

ขยาย pipeline Step 13–14 ให้รองรับโควตาฟรี 3 ก้อนของแพ็ก Google AI Pro แบบ **MANUAL / ON-DEMAND** โดยไม่เพิ่ม dependency ภายนอกและคง rights gate เดิมทั้งหมด:

1. **`src/media/local-video.ts` (`importLocalVideo`, `probeLocalVideo`):** ตรวจสอบไฟล์ MP4 ของ Google Flow/Veo (`ftyp` header, ขนาดไม่เกิน `150 MB`, กัน path traversal/symlink, คำนวณ SHA-256 และ probe ด้วย `.tools/ffprobe` ผ่าน `execFile` แบบไม่ใช้ shell)
2. **`src/story/schema.ts` (`assetKindSchema`):** เพิ่ม `"video"` เพื่อให้ `assetProvenance` บันทึกไฟล์คลิปวิดีโอและถูก `collectDeliveryBlockers()` บังคับตรวจ `rightsStatus === "VERIFIED"` และ `humanReviewed === true` เช่นเดียวกับภาพและเสียง
3. **`src/media/gemini-image.ts` (`discoverReferenceImages`):** ค้นหาภาพอ้างอิงตัวละคร/สไตล์จาก Google Whisk ใน `manual/references/` (สูงสุด 6 ภาพ) หรือรับผ่าน `--ref` แบบ repeatable, ปฏิเสธ symlink/traversal/ขนาดผิด และคืน sorted `referenceHashes` เพื่อใช้ร่วมกันระหว่าง `story:assets` กับ `story:prepare`
4. **`src/story/media-service.ts` (`runStoryAssets`):** ข้ามฉากที่มี `manual/videos/scene-<N>.mp4` หรือ `manual/images/scene-<N>.png|jpg` อัตโนมัติ (ไม่เรียก Gemini Image API และไม่นับใน `estimatedCostUsd`) และส่ง `inlineData` ภาพอ้างอิงไปยัง Gemini Image API เฉพาะฉากที่ต้องสร้าง
5. **`src/render/graph.ts` & `src/render/story.ts` (Hybrid Video + Image):** รองรับ `videoFile` ต่อฉากด้วย `-stream_loop -1 -i` (ไม่ดึง audio stream ของคลิป Flow เข้า filtergraph เพื่อไม่รบกวนเสียงเล่าและ BGM), normalize `fps`, `scale`, `crop`, `trim`, `setpts`, `setsar=1`, `settb=1/${fps}`, `format=yuv420p` ให้ต่อ `xfade` กับภาพนิ่ง Ken Burns และซับ Style E ได้ต่อเนื่อง
6. **`src/story/production.ts` & `src/cli.ts` (`--ref`):** เรียงลำดับค้นหาสื่อต่อฉากเป็น `manual/videos/scene-<N>.mp4` → Gemini cache (ด้วย `referenceHashes` ตรงกัน) → `manual/images/scene-<N>.png|jpg`; คลิปวิดีโอถูกบันทึกเป็น `vid-<N>` (`kind: "video"`, `aiLabeled: true`, `rightsStatus: "PENDING_REVIEW"`, `humanReviewed: false`)

## Step 15 · Verified Delivery (`story:deliver`)

เชื่อมระบบส่งมอบเข้า private Google Drive และบันทึกใบเสร็จใน Google Sheets แบบ atomic โดยใช้ OAuth scopes เดิม (`spreadsheets`, `drive.file`) และ reuse โมดูล `src/google/*`, `src/delivery.ts`, `src/receipt.ts`, `src/local-ledger.ts`

1. **`src/google/deliver.ts` (`createGoogleDeliveryGateway`):**
   - `preflight`: ตรวจ `Settings!A2:B` (รวม `test_data`), หัวตาราง `Logs!1:1`, และยืนยันโฟลเดอร์ปลายทางส่วนตัว (`ownedByMe=true`, `shared=false`, `canAddChildren=true`)
   - `readSnapshot`: อ่าน `Content Queue!A:Q` + `Logs!A:F` ผ่าน `batchGet`, ตรวจ header/duplicate ID และตรวจสอบความสอดคล้องของ Logs กับ `expectedFileId`
   - `listRemoteMatches`: ค้นไฟล์ซ้ำในโฟลเดอร์ปลายทาง (ปฏิเสธผลลัพธ์ไม่ครบ `nextPageToken`/`incompleteSearch`)
   - `uploadMp4`: อัปโหลดแบบ stream ด้วย `retry: false` โดยไม่แก้ ACL/sharing
   - `getRemoteFile`: ตรวจซ้ำ `ownedByMe=true`, `shared=false`, parent, MIME, size และ SHA-256
   - `commitReceipt`: เขียน `Status=COMPLETED`, `Progress=100`, `Output_URL`, `Updated_At` และ `Logs` ใน `batchUpdate` เดียว (`retry: false`)
2. **`src/story/delivery-service.ts` (`deliverStoryJob`):**
   - Dry-run เป็นค่าเริ่มต้น; เมื่อ `--execute` ต้องมี `--approve-delivery` และบล็อกทันทีหาก `test_data !== false`, ไม่ใช่ `PENDING`, มี `Output_URL`/`Error_Message`, สิทธิ์สื่อไม่ครบ (`DELIVERY_RIGHTS_BLOCKED`), `STORY_SHORT` ใช้ `Job_ID` เดียวกับตอนเต็ม (`SHORT_REQUIRES_SEPARATE_JOB_ID`), ขาด render receipt หรือพบไฟล์ซ้ำ
   - จอง `localLedger` (เฉพาะเครื่องนี้ — **Google Sheets อย่างเดียวไม่รับประกัน distributed lock**) → อ่าน snapshot ซ้ำกัน race → อัปโหลด 1 ครั้ง → ตรวจ SHA-256/size/privacy → commit `batchUpdate` เดียว → ตรวจ readback เป็น `alreadyRecorded`
   - โหมดกู้คืน `--reconcile`: **ไม่อัปโหลดซ้ำ** ใช้ตรวจสอบและกู้คืนเฉพาะรายการที่จองไว้แล้วใน `localLedger`

## Step 14 · Local Story Production

ประกอบวัตถุดิบจาก cache ของ Google AI Studio หรือไฟล์นำเข้าแบบ manual เข้ากับเอนจินตัดต่อ Step 12 เพื่อผลิต **verified local MP4** ใน `outputs/<Job_ID>/` โดยยังไม่เปิด `story:deliver` (Step 15)

1. **`src/render/story.ts` (`verifyRenderedMp4`):** ตรวจไฟล์ปกติ (กัน symlink), คำนวณ SHA-256, ตรวจ FFprobe ด้วย `checkOutput` ตาม preset และถอดรหัสเต็มไฟล์พร้อมตรวจ `peakDb`
2. **`src/story/production.ts`:**
   - `discoverStoryAssets`: ค้นหาเสียงและภาพต่อฉากจาก Gemini cache ก่อน แล้วจึงใช้ manual fallback (`manual/audio/scene-*.wav`, `manual/images/scene-*.png|jpg`, หรือ `manual/audio/narration.wav`)
   - `prepareStoryManifest` (`story:prepare`): dry-run เป็นค่าเริ่มต้น; `--execute` สร้าง Story Manifest v2.0 พร้อม provenance และ hash ทุกไฟล์ใน `.stories-private/<Job_ID>/manifest-<variantId>.json` (สิทธิ์ `0600`)
   - `validateLocalStory` (`story:validate`): อ่านอย่างเดียว ตรวจ manifest เทียบกับ Job + hash ไฟล์ทุกชิ้น + ระยะเวลาจริง vs แผน
   - `renderLocalStoryJob` (`story:preview`, `story:render`): dry-run เป็นค่าเริ่มต้น; `--execute` ตรวจ `AUDIO_OVERRUN_REQUIRES_APPROVAL` (ห้ามตัดเสียงอัตโนมัติ ต้องใส่ `--accept-actual-timing`), จอง lock เฉพาะเครื่อง (`.stories-private/render.lock`), เรนเดอร์แยก `-preview.mp4` กับ final `.mp4` และออก local render receipt (`0600`) พร้อม SHA-256
   - `verifyLocalStoryOutput` (`story:verify`): ทำงานออฟไลน์ล้วน (ไม่โหลด `.env` หรือ Google OAuth) ตรวจ FFprobe, full decode และเทียบ SHA-256/bytes/manifestFingerprint กับ receipt
3. **Multi-Profile (Option A):** ตรวจความปลอดภัย `Settings!A2:B` ครั้งเดียวต่อการเรียก (ไม่แก้ชีต) และรับ `--preset` / `--variant` แยก output file ไม่ให้ทับกัน

## Step 13 · Google AI Studio Integration (Gemini TTS + Gemini Image)

เพิ่มตัวเชื่อม Google AI Studio แบบ **MANUAL / ON-DEMAND** พร้อม per-scene SHA-256 cache และ provenance logging โดยคง Manual WAV (`src/audio/import.ts`) และ Local Image (`src/media/local-image.ts`) ไว้เป็นตัวสำรอง

1. **`src/config.ts` (`geminiConfig`, `geminiDefaults`):** แยก validation ของ `GEMINI_API_KEY` ออกจาก `config()` เดิม คำสั่ง dry-run และงานเก่าจึงไม่ต้องมีคีย์ API
2. **`src/google/gemini-http.ts` (`postGeminiJson`):** ยิง POST ไป `generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` ครั้งเดียว (ไม่ retry อัตโนมัติ, `redirect: "error"`), ส่งคีย์ผ่าน header `x-goog-api-key` เท่านั้น (ไม่ใส่ใน URL) และกรอง error ไม่ให้รั่วคีย์หรือ response body
3. **`src/audio/gemini-tts.ts`:** `createGeminiTts` (implements `TTS`), `wrapPcm16ToWav` (รองรับทั้ง `audio/wav` และ `audio/L16;codec=pcm;rate=24000`), ตรวจด้วย `inspectWav` (`allowInconsistentByteRate: true`), `synthesizeSceneAudioCached` (เขียน `.wav` + `.json` แบบ atomic สิทธิ์ `0600` พร้อม `rightsStatus: "PENDING_REVIEW"`, ตรวจ tamper `CACHE_CORRUPTED`) และ `estimateGeminiTtsCostUsd`
4. **`src/media/gemini-image.ts`:** `createGeminiImageProvider` (implements `AIImageProvider` + `generateWithReferences`), `aspectRatioForDimensions` (`16:9` / `9:16` / `1:1`), `buildCharacterConsistencyPrompt` (แยกคำบรรยายตัวละครคงที่ออกจาก scene staging), `loadVerifiedReferenceImage` (กัน traversal/symlink/hash mismatch), `generateSceneImageCached` (ตรวจ `inspectImageBuffer` + SHA-256 cache + provenance `humanReviewed: false`) และ `estimateGeminiImageCostUsd`
5. **`src/story/media-service.ts` & CLI (`story:audio`, `story:assets`):** ค่าเริ่มต้นเป็น **dry-run** (ไม่เรียก API, ไม่เขียนไฟล์, ไม่พิมพ์บทไทยเต็ม, ประมาณต้นทุน), ต้องระบุ `--execute` อย่างชัดเจนและงานต้องเป็น `PENDING` + `Output_URL` ว่างจึงจะเรียก API เฉพาะฉากที่ยังไม่แคช (รองรับ `--scene <id>` เพื่อทดสอบทีละฉาก)

## Step 12 · Local Story Rendering (Offline FFmpeg Engine)

เพิ่มเอนจินตัดต่อวิดีโอออฟไลน์ด้วย `.tools/ffmpeg` และ `.tools/ffprobe` ผ่าน `execFile` แบบ argument array (ไม่ใช้ shell) รองรับทั้ง `STORY_BEDTIME` (1920×1080) และ `STORY_SHORT` (1080×1920) โดยคง `render:demo` และฟังก์ชันเดิมทั้งหมดไว้ 100%

1. **`src/render/timeline.ts` (`storyTimeline`):** คำนวณขอบเขตเฟรมสะสมสำหรับ N ฉาก (1/3/6/10/20/24/30+), รองรับ `pauseAfterSeconds` โดยไม่ตัดเสียงเล่า, รองรับ `CUT`/`FADE`/`CROSSFADE` และรักษาสมการ `sum(shots.frameCount) - sum(transitions.overlapFrames) === totalFrames`
2. **`src/render/image-motion.ts` (`imageMotionFilter`):** สร้าง filter `scale` + focal `crop` + `zoompan` จาก enum 8 แบบ (`STATIC`, `SLOW_ZOOM_IN`, `SLOW_ZOOM_OUT`, `PAN_LEFT`, `PAN_RIGHT`, `PAN_UP`, `PAN_DOWN`, `KEN_BURNS`) เท่านั้น ปฏิเสธ raw FFmpeg filter
3. **`src/media/captions.ts` & `src/render/overlay.ts` (`storyOverlay`):** รองรับขนาดซับและ safe area ตาม preset (`1920×1080` max 34 graphemes / `1080×1920` max 22 graphemes), รองรับ `reviewedCues` ที่ตรวจ overflow/monotonic timing, รูปแบบ **Style E** (Sukhumvit Set ขาว/ทอง, layer 1 ป้าย `ภาพจำลอง AI`) และกัน ASS injection
4. **`src/render/music.ts` (`storyMusic`):** สร้างลูปเสียงเปียโน/แอมเบียนต์ 8 วินาทีตาม 6 moods (`WARM`, `HAPPY`, `SAD`, `MYSTERIOUS`, `ADVENTURE`, `EMOTIONAL`) แล้ววนให้ครบความยาวจริง (600s ใช้เวลา ~1.7s) พร้อม fade-in และ fade-out ลง 0
5. **`src/render/graph.ts` (`storyGraph`):** สร้าง filtergraph แบบไดนามิกสำหรับ N ภาพ, `xfade`/`concat`, รองรับ `PER_SCENE_WAV` และ `SINGLE_WAV`, ผสม BGM + SFX (`duration=first`), `alimiter` และตรวจชื่อไฟล์ `.ass`
6. **`src/render/story.ts` (`renderStoryLocal`, `renderStoryFixture`):** ใช้งาน lock เฉพาะเครื่อง (`.stories-private/render.lock`), เขียน `captions.ass`/`score.pcm` ชั่วคราวสิทธิ์ `0600`, ตรวจการเลือกฟอนต์ไทย (`Sukhumvit`/`Thonburi`), ตรวจ FFprobe ผ่าน `checkOutput` ตาม preset, ถอดรหัสเต็มไฟล์พร้อมตรวจ `peakDb` ก่อนเปลี่ยนชื่อไฟล์แบบ atomic และเปิดคำสั่งออฟไลน์ `render:story-fixture [--preset STORY_BEDTIME|STORY_SHORT]` โดยไม่โหลด `.env` หรือติดต่อ Google

## Step 11 · AI Story Factory (Bedtime v2) Foundation

เปลี่ยนทิศทางเป็นสายการผลิตนิทานก่อนนอนภาษาไทยพร้อมภาพประกอบ AI เพียงสายเดียว โดยคงโครงสร้าง Google Sheets, OAuth2Client, `src/domain.ts`, `src/delivery.ts`, `src/receipt.ts`, `src/local-ledger.ts` และ `render:demo` เดิมทั้งหมด

1. **Presets (`src/presets/storybook.ts`):** กำหนด `STORY_BEDTIME` (1920×1080, 16:9, 30 fps, เป้าหมาย 600s, 20–30 ภาพ, โครงเรื่อง 7 ช่วง, ไม่มี CTA ดัง) และ `STORY_SHORT` (1080×1920, 9:16, 30 fps, เป้าหมาย 45s, hook ภายใน 3s, เก็บตอนจบไว้ฉบับเต็ม) รวมถึง `SUNRISE_REFERENCE` ที่เก็บไว้เป็นหลักฐานประวัติจาก CT-004 เท่านั้น ฟังก์ชัน `presetWarnings` ปรับคำเตือนตาม preset โดยไม่เดา preset จากความยาวหรือ Category
2. **Story Contracts (`src/story/`):**
   - `schema.ts`: enum แบบ strict สำหรับ `motion`, `transition`, `musicMood`, `rightsStatus`, `assetKind`, `timingStatus` และ `resolveContainedPath` กัน path traversal, symlink และอักขระสั่งการ shell/FFmpeg
   - `characters.ts`: Character Profile schema รองรับภาพอ้างอิงข้ามตอน แยกคำบรรยายรูปลักษณ์คงที่จาก `sceneVisualDirectionSchema` (action, camera, location, lighting, mood) พร้อมตรวจ ID ซ้ำและ ID ที่ไม่มีจริง
   - `storyboard.ts`: StoryScene schema และ `calculateFrameBudget` คำนวณขอบเขตเฟรมสะสมต่อเนื่อง (24×25s = 600s = 18,000 เฟรม, 45s = 1,350 เฟรม)
   - `manifest.ts`: Local Versioned Story Manifest (`schemaVersion: "2.0"`) ผูก `jobId` + deterministic SHA-256 fingerprint (`canonicalJson`), แยก `variantId` / `parentJobId` / `sourceExcerpt` และสร้าง output path แยกกัน, ตรวจความตรงกันกับ Job และ hash ของไฟล์, แยก `collectDeliveryBlockers` สำหรับสิทธิ์หรือการตรวจโดยคนที่ไม่ครบ
   - `service.ts`: `planStoryJob` วางแผนแบบอ่านอย่างเดียว คืน `readOnly: true`, `productionEnabled: false`, แยก `requestedProfile` vs `configuredProfile`, รายงาน `blockers` (`TEST_DATA`, `TEST_MODE_UNKNOWN`, `NOT_ELIGIBLE`, `EXISTING_OUTPUT`, `EXISTING_ERROR`, `PROFILE_MISMATCH`) และไม่พิมพ์บทเต็มหรือเสียงพากย์ลง stdout
3. **Media & Audio Contracts (ยังไม่มี Paid API / ยังไม่แก้ไขไฟล์ต้นฉบับ):**
   - `src/media/local-image.ts`: ตรวจ PNG/JPEG จาก magic bytes/header, ขนาด, SHA-256, กัน traversal/symlink และแยก `technical` ออกจาก `provenance`
   - `src/media/image-provider.ts`: ใช้ `AIImageProvider` interface เดิมจาก `src/pipeline.ts` เพิ่ม `imageCacheKey` แบบ deterministic และ `createMockImageProvider` สร้าง PNG ขั้นต่ำแบบออฟไลน์
   - `src/audio/wav.ts`: คง `measureWav` เดิมไว้ทุกประการ และเพิ่ม `inspectWav` รองรับ mono/stereo 16-bit PCM, `peakDbfs`, ช่วงเงียบต้น/ท้าย, อัตราส่วนเฟรมเงียบ และตัวเลือก `allowInconsistentByteRate` เพื่อจัดการ WAV Tova ที่มี `byteRate` ไม่ตรงโดยไม่แก้ไฟล์ต้นฉบับ
   - `src/audio/import.ts`: `importManualWav` อ่านอย่างเดียว ตรวจ hash และแยก `rights` ออกจากค่าที่วัดได้ พร้อม `compareAudioDurationToPlan` (`autoTrimAllowed: false`)
4. **Quality Profile Support (`src/render/quality.ts`):** ขยาย `checkOutput` ให้รับ `profile` (`width`, `height`, `fps`) แบบ backward-compatible โดยมีค่าเริ่มต้น `1080×1920@30` สำหรับงานเดิม
5. **CLI (`src/cli.ts`, `src/jobs.ts`):** เพิ่มเฉพาะ `story:plan <Job_ID> --preset STORY_BEDTIME|STORY_SHORT [--dry-run]` ตรวจ `Job_ID` และ `--preset` ก่อนโหลด `.env` หรือติดต่อ Google อ่าน `Settings!A2:B` ครั้งเดียวต่อ invocation และคง `jobs:render` ไม่มี `--dry-run` ให้จบด้วย exit `7`

## ฐานระบบเดิม (Step 4–10)

1. src/main.ts ส่ง arguments เข้า src/cli.ts ซึ่งตรวจคำสั่งและ ID ด้วย Commander และ Zod ก่อนเปิด .env จึงดู help/version และปฏิเสธ render จริงได้แบบออฟไลน์
2. src/config.ts ตรวจเป้าหมาย ชื่อแท็บ path และ flags แบบข้อความจาก environment ส่วน src/google/auth.ts ตรวจ Desktop credentials และ authorized_user ที่มี client ID ตรงกัน แล้วใช้ OAuth2Client กับ refresh token เฉพาะ auth:login ที่ผู้ใช้เรียกเองจึงเปิด callback ผ่าน src/google/loopback.ts
3. src/google/read.ts เปิดเฉพาะการอ่าน metadata, values และ Drive files.list แก่ src/jobs.ts ข้อมูล Sheets ใช้ UNFORMATTED_VALUE จึงต้องได้ boolean และตัวเลขจริง
4. src/domain.ts ตรวจหัวตาราง ตำแหน่งแถว ID ซ้ำและข้อมูลสรุปทั้งคิว แล้วตรวจรายละเอียดของงานที่เลือก รวมถึง JSON และผลรวมเวลา งานอื่นที่มีข้อมูลสรุปผิดอาจทำให้การอ่านทั้งคิวหยุด
5. src/pipeline.ts รับงานที่ผ่าน validation และ Settings ที่อ่านครั้งเดียวเพื่อสร้างแผนในหน่วยความจำ ต้องเป็น PENDING และ Output_URL ว่าง ส่วน TTS, Assets, Subtitles, Renderer, Storage เป็นเพียง interfaces
6. ส่งผลเป็น JSON ทาง stdout และข้อผิดพลาดที่กรองผ่าน src/errors.ts ทาง stderr ห้ามส่ง raw API errors เข้า logger รายละเอียดงานจาก jobs:get อาจมีข้อมูลภายใน

## ขอบเขตการป้องกันงานซ้ำ

ปัจจุบันตรวจ ID ซ้ำและผลลัพธ์เดิมในข้อมูลที่อ่านมา การอ่านหลายครั้งไม่ใช่ transaction และยังไม่มี distributed lock ก่อนผลิตจริงต้องเสนอทางเลือกระหว่าง lock เฉพาะเครื่องกับที่เก็บข้อมูลที่รองรับธุรกรรมข้ามเครื่อง พร้อมต้นทุนและข้อจำกัดให้เจ้าของอนุมัติ ต้องตรวจสิทธิ์อนุมัติงานและผลลัพธ์อีกครั้งหลังได้ lock รวมถึงป้องกัน upload ซ้ำเมื่อคำสั่งก่อนหน้าหยุดกลางทาง

## การอ่าน Settings ใน Step 5

ตรวจ schema แบบ strict สองชุด คือ 10 คีย์หลัก หรือ 10 คีย์หลักพร้อม metadata ครบ 6 คีย์ตาม README เซลล์ว่างท้ายแถว output_folder_id เท่านั้นที่แปลงเป็นสตริงว่าง ตัด metadata ทั้งหมดก่อนส่งเข้าแผน render_command ไม่ใช่คำสั่งของระบบ และ test_data ไม่ให้สิทธิ์ผลิตงาน ต้องตรวจแฟล็กนี้อีกครั้งก่อนออกแบบการผลิตจริง

## Step 6 · เส้นทางทดสอบเสียงส่วนตัว

tts:demo แยกออกจากเส้นทาง jobs และ auth ก่อนโหลด config รับเฉพาะบทจำลองคงที่ ผ่าน TTS.synthesize ที่คืน Buffer ใช้ execFile กับ /usr/bin/say ส่งข้อความทาง stdin ทีละฉาก ไม่ใช้ shell ไม่มีการ retry และไม่เชื่อม renderer ผู้ให้บริการ Kanya ตรวจรายการข้อความที่อนุญาตซ้ำ

อ่าน RIFF chunks เพื่อตรวจ PCM mono 16-bit วัดเวลาเป็นจำนวน samples หาร sample rate และปฏิเสธข้อมูลว่างหรือเงียบทั้งหมด cache key ใช้ SHA-256 ของรุ่นรูปแบบ เสียง รุ่นระบบ อัตราสุ่ม ภาษา และบท เก็บ checksum แยกเพื่อตรวจไฟล์ที่เปลี่ยน ใช้ lock เฉพาะโฟลเดอร์เดโมและ rename หลังตรวจเสียง ไม่มี distributed lock และไม่มีการให้สิทธิ์ผลิตงานจากคิว

## Step 7 · สื่อและซับสำหรับทดสอบ

CLI แยกจาก jobs:render และ OAuth โดยสิ้นเชิง ผู้ใช้ส่ง visualQuery จำลองเข้า assets:search ผ่าน Wikimedia REST จากนั้นตรวจ Imageinfo แบบกลุ่มด้วย ID เพื่อคัดเฉพาะ CC0 ผู้ใช้เลือก ID สำหรับ assets:get ซึ่งตรวจ metadata ใหม่ จำกัด host, MIME, ขนาด และปิด redirects ตรวจลายเซ็น EBML ขนาดและ SHA-1 ตามต้นทางก่อนเก็บด้วยชื่อ pageid และ hash พร้อม SHA-256 และเวลาเช็กสิทธิ์ใน JSON ไฟล์ cache ที่ผิดจะถูกปฏิเสธ ไม่มีการลองใหม่อัตโนมัติ ยังไม่ตรวจ decode เต็มคลิป AIImageProvider เป็น interface เท่านั้น

subs:demo ใช้ cachedNarration และ measureWav อ่านเวลาจริง ไม่เรียก synthesize คำนวณขอบเขตฉากจากผลรวมก่อนปัดมิลลิวินาที ตัดบรรทัดตามวลี คำและ grapheme ด้วย Intl.Segmenter ภาษาไทย เป้าหมาย 22 graphemes ต่อบรรทัดและไม่เกินสองบรรทัดต่อหน้า ไม่ใช่การวัดความกว้างฟอนต์จริง

## Step 8 · เรนเดอร์ส่วนตัว

render:demo แยกจากการรับงานจริงและ OAuth ตรวจ hash คลิปฝน CC0 และ WAV สามฉาก ล็อกเฉพาะเครื่อง สร้างโฟลเดอร์สิทธิ์ 0700 ใหม่ กำหนดรอยต่อ 8 เฟรมคร่อมขอบเขตเสียง สร้าง ASS จากคำบรรยายของ Step 7 และเวลา WAV จริง ใช้ libass กับ Thonburi ตัดเสียง stock และผสมเสียงพูดกับดนตรีที่สังเคราะห์จากโน้ตใน src/render/music.ts ใช้ execFile กับเครื่องมือ local โดยไม่ผ่าน shell

FFprobe ตรวจ H.264 1080×1920 30 fps พิกเซลจัตุรัส 4:2:0 จำนวนเฟรมและ AAC stereo 48 kHz เทียบเวลาทั้งสองสตรีมกับเสียงภายใน 50 ms ใช้ FFmpeg ถอดรหัสเต็มไฟล์และตรวจ peak ก่อนเปลี่ยนชื่อเป็น rain.mp4 ไม่มีการลองใหม่อัตโนมัติ เดโมนี้ไม่มีสิทธิ์ส่งออกสู่ Drive

## Step 9 · ตรวจปลายทาง

drive:check ตรวจ ID ก่อน authorize และส่งเฉพาะ files.get ให้ checkFolder ใน src/google/destination.ts ต้องได้ ID ตรง ชนิดโฟลเดอร์ trashed=false และ canAddChildren=true ไม่ใช้ files.list เป็นหลักฐานสิทธิ์ ไม่รับ shortcut ไม่อ่านหรือแก้ ACL

checkStoredVideo แยกจาก CLI ทดสอบด้วย metadata จำลองเท่านั้น ตรวจ ID, parent เดียว, trashed=false, video/mp4, ขนาดและ SHA-256 ตรงกับหลักฐานก่อนสร้าง URL จาก ID ถ้า [Drive ไม่ให้ checksum](https://developers.google.com/workspace/drive/api/reference/rest/v3/files) ให้หยุด ไม่มีการบันทึกสถานะ การยืนยันไฟล์ไม่ยืนยันสิทธิ์เนื้อหา

ก่อนเขียนจริงต้องเลือกขอบเขต lock และบันทึกการกู้คืน ยืนยันปลายทางเทียบกับ Settings เมื่อมีค่า ตรวจโครงสร้าง Logs และสิทธิ์ส่งออก เมื่องานขาดตอนต้องตรวจไฟล์และข้อมูลเดิมก่อนทำต่อด้วยคำสั่งเจ้าของ ห้ามส่งซ้ำเมื่อยังพิสูจน์ผลครั้งแรกไม่ได้

เจ้าของเลือก Google Sheets เดิมเป็นฐานข้อมูล ไม่เพิ่มบริการฐานข้อมูลอื่น Content Queue เก็บสถานะและผลลัพธ์ Logs ใช้โครงสร้างเดิม Settings ควบคุมโหมดทำงาน ปลายทางปัจจุบันใช้ .delivery-private/folder.id ก่อน Clips เดิม คำสั่ง delivery:check ยอมให้ค่าโฟลเดอร์ของ env และ Settings ว่าง แต่ถ้ามีค่าต้องตรงกับปลายทาง อ่าน Settings ครั้งเดียวและตรวจ Logs!1:1 ก่อนอ่าน Drive

เจ้าของยืนยัน Sheets และ MANUAL โดยใช้แนวทางผู้เขียนเครื่องเดียวตามข้อเสนอ การสั่งเองยังเปิดสองคำสั่งพร้อมกันได้ src/local-ledger.ts รองรับ DeliveryLedger ภายในเครื่อง POSIX โดยเขียนบันทึกชั่วคราว 0600 ใน .delivery-private/ 0700 ตรวจชนิดและเจ้าของโฟลเดอร์ sync ไฟล์แล้วสร้าง hard link ชื่อ Job_ID.json แบบไม่แทนที่เดิม เก็บเฉพาะ Job_ID, folder, fileId, bytes, sha256 สำหรับจองและตรวจไฟล์ซ้ำ ไม่เก็บบทหรือข้อมูล OAuth

การจองคงอยู่หลังจบโปรเซส ไม่มีหมดอายุ ปลดล็อกหรือลองใหม่อัตโนมัติ ต้องตรวจหลักฐานก่อนกู้คืน หากไฟล์เสียให้หยุด ไม่รับประกันการป้องกันข้ามเครื่อง คนละสำเนาโปรเจกต์ หรือเมื่อบันทึกถูกลบ ยังไม่ต่อเข้าคำสั่งเขียนจริงและไม่ใช้ใน dry run

drive:setup เป็นคำสั่งเขียนเฉพาะโฟลเดอร์ที่เจ้าของอนุมัติ ใช้ drive.file เดิม จอง ID ผ่าน files.generateIds เก็บด้วย wx 0600 ก่อน files.create ที่ปิด retry อ่านกลับตรวจ ID ชนิด สถานะ สิทธิ์เพิ่มไฟล์ เจ้าของ การแชร์ และ appProperties เมื่อสั่งซ้ำตรวจ ID เดิมก่อน หากได้ 404 ขอสร้างเฉพาะ ID นั้น การมีไฟล์ ID อย่างเดียวไม่ยืนยันว่าตั้งค่าสำเร็จ ไม่มีการย้ายหรือแก้การแชร์ ไม่อัปโหลดสื่อ

previewReceipt ใน src/receipt.ts เป็นฟังก์ชันภายในสำหรับจำลองผลหลังตรวจไฟล์ ไม่มี CLI หรือเมธอดเขียน ตรวจข้อมูลตั้งต้น PENDING และการจอง ตรวจไฟล์ปลายทางผ่าน inspectDelivery แล้วอ่านสถานะงานกับจำนวน Logs ที่ตรงกันอีกครั้ง ถ้าข้อมูลเปลี่ยนหรือบันทึกไม่ครบให้หยุด หากผลตรงและมีรายการที่ตรงกันหนึ่งรายการให้คืน alreadyRecorded แผนตัวอย่างใช้ fileId เป็น Run_ID และเวลา +07:00 ยังไม่มีตัวอ่าน Logs สำหรับนับรายการจริง ต้องตรวจสิทธิ์สื่อและการอนุมัติแยกก่อนการส่งออก

## Step 10 · ตรวจความพร้อมและต้นแบบส่วนตัว

jobs:review ผ่าน jobs.ts เรียก reviewSettings ใน google/read.ts ตรวจข้อมูลด้วย guard และเก็บเฉพาะ flag test_data ที่ผ่าน schema แยกจากผล settings เดิม ใช้ captions ในหน่วยความจำโดยอิงระยะเวลาตามแผน ยังไม่วัด WAV จริงในคำสั่งนี้ ไม่อนุมัติงานหรือเริ่มผลิต ต้นแบบ Tova ทำแยกจากคิวโดยเจ้าของอนุมัติเฉพาะเครื่อง ยังไม่เชื่อม Gemini หรือส่วนเขียนจริง
