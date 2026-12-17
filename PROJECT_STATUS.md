# สถานะโครงการ ณ 17 ธันวาคม 2026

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
