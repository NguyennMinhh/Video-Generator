# F05 — Âm thanh và giọng đọc (FD)

## Mục tiêu và người dùng

Người tạo video thêm nhạc nền, hiệu ứng âm thanh và giọng đọc vào video.

## Luồng chính

1. Tải nhạc nền lên, chỉnh âm lượng.
2. Tải một hoặc nhiều hiệu ứng âm thanh, đặt thời điểm bắt đầu và âm lượng từng hiệu ứng.
3. Tải file giọng đọc hoặc nhập văn bản để tạo giọng đọc qua provider đã cấu hình. API có endpoint liệt kê voice; UI hiện dùng voice mặc định.
4. Nghe thử trong preview và xuất video. Auto-build có thể tạo giọng đọc cùng lúc với phụ đề nháp.

## Đầu vào/đầu ra và ngoại lệ

- Backend nhận MP3, WAV, OGG, M4A cho upload. TTS cần key của ElevenLabs, OpenAI hoặc Google TTS.
- File giọng đọc tạo ra được lưu cục bộ, trả URL, đường dẫn và thời lượng để có thể canh video.
- BGM được lặp khi render tới hết thời lượng video; SFX vào mốc `start_at`; voice bắt đầu từ đầu video.
- Nếu provider lỗi hoặc không có key, UI hiển thị lỗi và vẫn có thể dùng file voice tải lên.

## Tiêu chí chấp nhận

- BGM, SFX và voice đã chọn được trộn trong MP4 theo âm lượng và thời điểm tương ứng.
- Dự án lưu được tham chiếu file âm thanh và cấu hình, mở lại không mất lựa chọn.
