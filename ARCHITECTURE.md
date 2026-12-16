# สถาปัตยกรรม Step 4

แต่ละคำสั่งทำงานใน process เดียวแล้วจบ ไม่มีตัวเฝ้าคิว การตั้งเวลา หรือการเผยแพร่

1. src/main.ts ส่ง arguments เข้า src/cli.ts ซึ่งตรวจคำสั่งและ ID ด้วย Commander และ Zod ก่อนเปิด .env จึงดู help/version และปฏิเสธ render จริงได้แบบออฟไลน์
2. src/config.ts ตรวจเป้าหมาย ชื่อแท็บ path และ flags แบบข้อความจาก environment ส่วน src/google/auth.ts ตรวจ Desktop credentials และ authorized_user ที่มี client ID ตรงกัน แล้วใช้ OAuth2Client กับ refresh token เฉพาะ auth:login ที่ผู้ใช้เรียกเองจึงเปิด callback ผ่าน src/google/loopback.ts
3. src/google/read.ts เปิดเฉพาะการอ่าน metadata, values และ Drive files.list แก่ src/jobs.ts ข้อมูล Sheets ใช้ UNFORMATTED_VALUE จึงต้องได้ boolean และตัวเลขจริง
4. src/domain.ts ตรวจหัวตาราง ตำแหน่งแถว ID ซ้ำและข้อมูลสรุปทั้งคิว แล้วตรวจรายละเอียดของงานที่เลือก รวมถึง JSON และผลรวมเวลา งานอื่นที่มีข้อมูลสรุปผิดอาจทำให้การอ่านทั้งคิวหยุด
5. src/pipeline.ts รับงานที่ผ่าน validation และ Settings ที่อ่านครั้งเดียวเพื่อสร้างแผนในหน่วยความจำ ต้องเป็น PENDING และ Output_URL ว่าง ส่วน TTS, Assets, Subtitles, Renderer, Storage เป็นเพียง interfaces
6. ส่งผลเป็น JSON ทาง stdout และข้อผิดพลาดที่กรองผ่าน src/errors.ts ทาง stderr ห้ามส่ง raw API errors เข้า logger รายละเอียดงานจาก jobs:get อาจมีข้อมูลภายใน

## ขอบเขตการป้องกันงานซ้ำ

ปัจจุบันตรวจ ID ซ้ำและผลลัพธ์เดิมในข้อมูลที่อ่านมา การอ่านหลายครั้งไม่ใช่ transaction และยังไม่มี distributed lock ก่อนผลิตจริงต้องเสนอทางเลือกระหว่าง lock เฉพาะเครื่องกับที่เก็บข้อมูลที่รองรับธุรกรรมข้ามเครื่อง พร้อมต้นทุนและข้อจำกัดให้เจ้าของอนุมัติ ต้องตรวจสิทธิ์อนุมัติงานและผลลัพธ์อีกครั้งหลังได้ lock รวมถึงป้องกัน upload ซ้ำเมื่อคำสั่งก่อนหน้าหยุดกลางทาง
