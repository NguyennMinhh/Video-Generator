# F07 — Xuất video MP4 (FD)

## Mục tiêu và người dùng

Người tạo video kết xuất trạng thái editor thành file MP4 có hình, chữ và âm thanh.

## Luồng chính

1. Trong editor, mở Export, nhập tên file và bấm Start Export.
2. Hệ thống tạo job, hiển thị tiến độ và chờ render nền.
3. Khi thành công, UI hiển thị đường dẫn file trong thư mục `exports/`; khi thất bại, hiển thị lỗi để thử lại.
4. API có endpoint download MP4 theo job ID, nhưng modal hiện chưa có nút tải file trực tiếp.

## Đầu vào/đầu ra và ngoại lệ

- Đầu vào: project ID, tên file, toàn bộ editor spec tại thời điểm bấm Export.
- Đầu ra: MP4 H.264 (thêm AAC khi có audio); video dọc 1080×1920 hoặc ngang 1920×1080.
- Cần ít nhất một ảnh và FFmpeg cài đặt hoặc chỉ rõ `FFMPEG_BINARY`. File media tham chiếu phải còn tồn tại. Lỗi FFmpeg làm job thành `failed` và trả thông báo.
- Export không tự lưu bản spec vào project trước khi render; thay đổi chưa lưu có thể xuất được nhưng không còn sau khi rời editor.

## Tiêu chí chấp nhận

- Job chuyển `pending/processing` đến `done` hoặc `failed` và có thể hỏi trạng thái.
- Video thành công phát được, dùng đúng thứ tự ảnh, title/phụ đề và track âm thanh được cấu hình.
- File đã hoàn thành có thể lấy qua endpoint download.
