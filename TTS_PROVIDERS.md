# ตัวเลือกเสียงไทย (อัปเดต Step 16 · บันทึกพรีเซ็ตหลัก `BEDTIME_AOEDE_NATURAL_V1`)

## พรีเซ็ตเสียงหลักที่เจ้าของอนุมัติ · `BEDTIME_AOEDE_NATURAL_V1` (22 ธันวาคม 2026)

บันทึกไว้ในโค้ดที่ [src/presets/storybook.ts](src/presets/storybook.ts) (`BEDTIME_VOICE_PRESET` และ `buildBedtimeVoiceStylePrompt`) และผูกเป็นค่าเริ่มต้นของ `STORY_BEDTIME`/`STORY_SHORT`, `GEMINI_DEFAULT_TTS_VOICE` ([src/config.ts](src/config.ts)), [.env.example](.env.example) และ `story:audio`/`story:prepare` ([src/cli.ts](src/cli.ts)) เพื่อไม่ต้องตั้งค่าหรือแก้โทนเสียงใหม่ทุกตอน

- **ต้นแบบอ้างอิง:** `CT-006` v5 (`STORY_SHORT`, 7 ฉาก) — เจ้าของฟังยืนยันผ่านแล้ว
- **Provider / Model / Voice / Language:** `google-ai-studio` · `gemini-2.5-flash-preview-tts` · **`Aoede`** · `th-TH`
- **รูปแบบการผลิตที่แนะนำ (`deliveryMode`):** `CONTINUOUS_PASS_SLICED` — พากย์ต่อเนื่องรวดเดียว (หรือแบ่งเป็นช่วง/บทสำหรับ `STORY_BEDTIME` 24 ฉาก) โดยคั่นระหว่างฉากด้วย `\n\n\n` แล้วตัดช่วงเงียบด้วย FFmpeg `atrim` + `asetpts=PTS-STARTPTS` + fade `15 ms` ลง `.stories-private/<Job_ID>/manual/audio/scene-<N>.wav`
- **หมายเหตุไฟล์ `.env`:** หากไฟล์ `.env` ในเครื่องยังระบุ `GEMINI_TTS_VOICE=Kore` ไว้ชัดเจน ให้เปลี่ยนเป็น `GEMINI_TTS_VOICE=Aoede` (หรือลบบรรทัดนั้นออก) เพื่อไม่ให้ทับค่าเริ่มต้นใหม่

### Style Prompt มาตรฐาน (ใช้งานผ่าน `buildBedtimeVoiceStylePrompt`)

- **โหมดพากย์ต่อเนื่อง (`continuous: true` — ค่าเริ่มต้นของ `BEDTIME_VOICE_PRESET.stylePrompt`):**
  > Speak in natural, warm, gentle, and softly bright Central Thai like a caring storyteller reading a bedtime picture book to a child sitting beside you. Keep one natural, flowing, unhurried conversational rhythm throughout the entire story (never stiff, never rushed, never dragging or overly dramatic). Breathe naturally, keep a gentle smiling warmth, and leave a clear calm pause of about 1 second of silence at every blank line between paragraphs without reading any symbols aloud:
- **โหมดรายฉาก (`continuous: false` — ค่าเริ่มต้นของ `story:audio`/`story:prepare` เมื่อไม่ส่ง `--style-prompt`):**
  > Speak in natural, warm, gentle, and softly bright Central Thai like a caring storyteller reading a bedtime picture book to a child sitting beside you. Keep one natural, flowing, unhurried conversational rhythm (never stiff, never rushed, never dragging or overly dramatic), breathe naturally, and keep a gentle smiling warmth without reading any symbols aloud:
- หากมีคำอ่านเฉพาะของตอน (เช่น `เจ้าปุย = ปุย เสียงสามัญ`) ให้ส่ง `pronunciationNotes` เข้า `buildBedtimeVoiceStylePrompt({ pronunciationNotes })` ระบบจะแทรก `Pronunciation: ...` ก่อนเครื่องหมาย `:` อัตโนมัติ (CLI `--style-prompt` ขยายความยาวสูงสุดเป็น `800` ตัวอักษร)

### ค่าพารามิเตอร์ตัดแบ่ง & ปรับความดังมาตรฐาน

- **การตรวจช่วงเงียบและตัดแบ่ง (`slicingDefaults`):** `silencedetect=noise=-38dB:d=0.25`, เผื่อหัว `0.18s` / ท้าย `0.25s`, `afade` `0.015s` ทั้งหัวและท้าย, `pcm_s16le` `24000 Hz` mono (`-ar 24000 -ac 1`) — ใช้ `atrim=start=<S>:end=<E>,asetpts=PTS-STARTPTS` เสมอ (ห้ามวาง `-ss` หลัง `-i` คู่กับ `afade` เพราะจะทำให้ PTS ไม่เริ่มที่ `0`)
- **การปรับความดังต่อฉากอัตโนมัติ (`levelingDefaults`):** Active-Speech RMS เป้าหมาย `-16.0 dBFS`, deadband `±0.25 dB`, clamp `[-6, +6] dB`
- **ค่าที่วัดได้จริงใน `CT-006` v5:** จังหวะพูด `9.9–12.2 cps` (ส่วนต่างลดจาก `5.6` เหลือ `2.3 cps`), Integrated Loudness `-17.9 LUFS`, LRA `2.5 LU`, True Peak `-4.8 dBFS`
- **หมายเหตุโมเดล:** คง `gemini-2.5-flash-preview-tts` ไว้ตามการอนุมัติปัจจุบัน (พบคำเตือน deprecation ในเอกสาร Google AI — จะไม่เปลี่ยนโมเดลจนกว่าเจ้าของอนุมัติ)

---

> **อัปเดตก่อนหน้า 21 ธันวาคม 2026 (Step 13):** เพิ่มตัวเชื่อม **Google AI Studio — Gemini TTS API** (`src/audio/gemini-tts.ts`) พร้อม SHA-256 cache แยกฉาก และคำสั่ง CLI `npm run story:audio -- CT-xxx --preset STORY_BEDTIME|STORY_SHORT [--execute --scene N]` โดยใช้ `GEMINI_API_KEY` จาก `.env` ในเครื่อง (ค่าเริ่มต้นปัจจุบัน `GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts`, `GEMINI_TTS_VOICE=Aoede`, และยังคงโหมดนำเข้า WAV แบบ manual ใน `src/audio/import.ts` เป็นตัวสำรอง)

เจ้าของเลือก **Moonlight Thai A — Tova Original** เป็นเสียงบรรยายหลัก (Gemini 3.8 Flash TTS, Temperature 1) เก็บ Soft และ Natural เป็นทางเลือก ยังขาด Style เดิมฉบับเต็มสำหรับสร้างซ้ำ ยังไม่เชื่อม TTS เข้ากับ CLI

17 ธันวาคม 2026 · เก็บ Tova เดิมและเตรียม Style สองแบบสำหรับเสียงพูด A ใน TTS_PROVIDERS.md ตามตัวเลือก B นุ่มขึ้น และ C เป็นธรรมชาติขึ้น พักการทดลอง ยังไม่มี WAV ใหม่ ไม่เปลี่ยนโหมดร้องหรือผสม Step 9 รออนุมัติ

### Moonlight Thai A · Tova

สำเนาส่วนตัว `.tts-private/Tova-VAbofJ/Tova-original.wav` ใช้ฟังเทียบ เก็บ Gemini 3.8 Flash TTS, Tova, Temperature 1 และบทเดิมทุกครั้ง เปลี่ยนเฉพาะ Style ยังไม่ทราบ Style เดิมฉบับเต็ม

**B · Tova Soft**

> Speak in natural Central Thai, softly and warmly, as if sharing a memory with a close friend. Let a little air soften the vowels while keeping every word clear. Ease gently into “คิดถึง” and soften the last question. Keep breaths quiet and the rhythm conversational. No whispering or singing.

**C · Tova Natural**

> Speak in everyday Central Thai to one close friend. Ask “เคยไหม” as a real question, then continue in one flowing thought. Vary the pace slightly. Keep “เรากลับคิดถึงใครบางคน” together. Take a short, quiet breath after “เหลือเกิน”. End with genuine curiosity, without a dramatic pause or a rehearsed cadence.

**บทเทียบ**

เคยไหม... บางคืนที่ฝนตกเบา ๆ เรากลับคิดถึงใครบางคน ทั้งที่ไม่ได้เจอกัน... มานานเหลือเกิน บางที ความคิดถึง ก็ไม่ได้ต้องการคำตอบอะไรเลย แค่อยากรู้ว่า... วันนี้เขาสบายดีหรือเปล่า

17 ธันวาคม 2026 · เจ้าของส่งตัวอย่าง Moonlight Thai A จาก AI Studio (Gemini 3.8 Flash TTS, Tova, Temperature 1 ตามภาพ) เสียงนุ่มใกล้ชิด พัก 1.53 วินาทีหลัง “เหลือเกิน” ฟังประเมินก่อนเลือกเป็นเสียงหลัก ยังไม่เริ่ม Step 9

เดิมอนุมัติเฉพาะ Kanya สำหรับบทจำลองส่วนตัวบน Mac เท่านั้น ไม่มีการส่งบทไปผู้ให้บริการภายนอก ไม่มีการเปิด billing หรือเพิ่ม OAuth scopes

| ตัวเลือก | คุณสมบัติและสิ่งที่ต้องฟัง | ค่าใช้จ่ายตัวอย่าง |
|---|---|---|
| macOS Kanya (th_TH) | เสียงระบบที่พบในเครื่อง ทดสอบการเว้นวรรค คำซ้ำ ตัวเลข และ AI ได้ในเครื่อง ห้ามนำไฟล์เดโมไปเผยแพร่หรือใช้เชิงพาณิชย์ตาม [macOS Tahoe §2F](https://www.apple.com/legal/sla/docs/macOSTahoe.pdf) | ไม่มีค่า API |
| Google Standard | [เสียงไทย Standard-A](https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types) เหมาะเป็นตัวเทียบต้นทุน ควรตรวจจังหวะท้ายประโยค | [4 ล้านอักขระแรกต่อเดือน จากนั้น $4 ต่อล้าน](https://cloud.google.com/text-to-speech/pricing) หรือ $0.002 ต่อ 500 อักขระหลังโควตา |
| Google Chirp 3 HD | [หลายเสียงไทยทั้งชายและหญิง](https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types) ให้เลือกโทน ควรฟังเทียบการเน้นคำกับ Standard | [1 ล้านอักขระแรกต่อเดือน จากนั้น $30 ต่อล้าน](https://cloud.google.com/text-to-speech/pricing) หรือ $0.015 ต่อ 500 อักขระหลังโควตา |
| Azure Speech | [เสียง Neural ไทย](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support) ควรทดสอบคำไทยสลับอังกฤษกับประโยคเดียวกัน | [F0 Neural 500,000 อักขระต่อเดือน](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/) ตรวจราคาภูมิภาคและรุ่นก่อนใช้แบบจ่ายเงิน |

500 อักขระเป็นสมมติฐานเปรียบเทียบราคา ไม่ใช่จำนวนอักขระคงที่ต่อคลิป 45 วินาที ค่าใช้จ่ายจริงขึ้นกับรุ่น หน่วยที่คิด โควตาคงเหลือ และการใช้ cache ต้องตรวจสิทธิ์เผยแพร่และขออนุมัติก่อนใช้บริการอื่น

## วิธีประเมินคุณภาพ

ทดสอบความยาวและความสมบูรณ์ของไฟล์ Kanya แล้ว ยังไม่มีคะแนนฟังเปรียบเทียบ ห้ามสรุปว่าเสียงใดเป็นธรรมชาติกว่าจากระยะเวลาหรือ sample rate ให้ผู้ฟังภาษาไทยประเมินคำซ้ำ “เบา ๆ” การอ่าน 12 และ AI ความชัดของพยางค์ การหยุดหายใจ และความเป็นธรรมชาติจาก 1 ถึง 5 ด้วยข้อความเดียวกัน แยกผลการฟังออกจากผลวัดไฟล์ เสียงที่เกินเวลาควรทบทวนบทหรือเวลาแต่ละฉากก่อนปรับความเร็ว

## Moonlight Thai

เจ้าของเลือก **A** สำหรับเตรียมบทและกำกับเสียงในปัจจุบัน เก็บ B และ C ไว้สำหรับอนาคต ทั้งสามแบบเป็นคำกำกับเสียงสำหรับใช้ซ้ำ CLI ยังไม่อ่านโปรไฟล์นี้

### A · เสียงบรรยาย

> พูดภาษาไทยด้วยเสียงผู้หญิงนุ่มอุ่น มีลมแผ่วเล็กน้อย เหมือนเล่าความทรงจำให้คนใกล้ตัวฟัง ออกเสียงชัด เน้นคำสำคัญเพียงเบา ๆ เว้นให้คนฟังคิดตาม แล้วผ่อนปลายประโยคโดยยังได้ยินคำสุดท้ายชัดเจน พูดตามธรรมชาติ ไม่เอื้อนเป็นทำนอง

ค่าเริ่มทดลองหากระบบรองรับคือความเร็ว 0.85 เท่า พักระหว่างความคิด 400–700 มิลลิวินาที ปรับตามความยาวฉากและฟังตรวจวรรณยุกต์ ค่านี้เป็นข้อเสนอ ยังไม่ได้วัดหรือทดสอบ

### B · เสียงร้อง

> ร้องภาษาไทยเสียงผู้หญิงโทนอุ่น โปร่งเบา ถ่ายทอดความคิดถึงอย่างสงบ หายใจตามวลีดนตรี เชื่อมโน้ตนุ่มนวล ทอดสระแล้วผ่อนเสียงท้ายวรรค รักษาความชัดของถ้อยคำและใช้ลูกเอื้อนแต่น้อย

### C · เสียงพูดสลับร้อง

> เปิดเรื่องด้วยเสียงพูดแบบ A เว้นจังหวะก่อนเข้าสู่ท่อนร้องแบบ B แล้วกลับมาปิดด้วยเสียงพูด รักษาน้ำเสียงอบอุ่นและระดับความดังให้ต่อเนื่อง ระบุ [พูด] และ [ร้อง] ในบทกำกับ แยกป้ายออกจากข้อความที่จะออกเสียง

## ทดลองแบบฟรีก่อนสำหรับเสียงบรรยาย A

เจ้าของฟัง Kanya แล้วเห็นว่าโทนต่างจากตัวอย่างและยังไม่เป็นธรรมชาติ ไม่ใช้เป็นเสียงหลัก อนุมัติ Google AI Studio แล้ว เฉพาะโควตาฟรีด้วยบทจำลอง ไม่มีการส่ง WAV หรือข้อมูลคิว โควตาฟรีอาจนำข้อมูลไปปรับปรุงผลิตภัณฑ์ หยุดเมื่อไม่มีโควตา ดู [ราคา](https://ai.google.dev/gemini-api/docs/pricing) และ [เสียง](https://ai.google.dev/gemini-api/docs/speech-generation)

ลอง Achernar แล้วเทียบ Vindemiatrix ด้วยบทเดียวกัน ฟังคำว่า “เคยไหม” ให้เหมือนถามคนใกล้ตัว และช่วงจบให้ได้ยินคำครบโดยไม่ลากเสียง

**คำกำกับ**

พูดภาษาไทยเหมือนเล่าเรื่องให้เพื่อนสนิทฟังในคืนฝนตก ใช้เสียงผู้หญิงอุ่นนุ่ม มีลมบาง ๆ ช่วงต้นคำ ถามเบา ๆ แล้วหยุดฟังนิดหนึ่ง ช่วงกลางพูดต่อเนื่องตามจังหวะสนทนา ผ่อนเสียงท้ายประโยคเหมือนเพิ่งนึกถึงใครคนหนึ่ง ไม่ร้องเพลง ไม่กระซิบ ไม่เว้นทุกคำ

**บท**

เคยไหม... บางคืนที่ฝนตกเบา ๆ เรากลับคิดถึงใครบางคน ทั้งที่ไม่ได้เจอกัน... มานานเหลือเกิน
