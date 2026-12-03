# Video Generator — feature documentation

Tài liệu này mô tả **chức năng đang có trong mã nguồn**. Mỗi feature có một bản Functional Design (FD: người dùng làm gì, kết quả và điều kiện chấp nhận) và một bản Detailed Design (DD: thành phần, API, dữ liệu, luồng xử lý). `BUILD_SPEC.md` là tài liệu định hướng ban đầu; không dùng nó làm bằng chứng rằng mọi ý tưởng đã được triển khai.

| ID | Feature | FD | DD |
| --- | --- | --- | --- |
| F01 | Project và tag | [FD](FD/F01-projects-tags.md) | [DD](DD/F01-projects-tags.md) |
| F02 | Nội dung, transcript, dịch và phụ đề | [FD](FD/F02-content-subtitles.md) | [DD](DD/F02-content-subtitles.md) |
| F03 | AI storyboard và ảnh Pixabay | [FD](FD/F03-storyboard-stock.md) | [DD](DD/F03-storyboard-stock.md) |
| F04 | Ảnh, tiêu đề và hiệu ứng | [FD](FD/F04-visual-editor.md) | [DD](DD/F04-visual-editor.md) |
| F05 | Âm thanh và giọng đọc | [FD](FD/F05-audio.md) | [DD](DD/F05-audio.md) |
| F06 | Xem trước | [FD](FD/F06-preview.md) | [DD](DD/F06-preview.md) |
| F07 | Xuất video | [FD](FD/F07-export.md) | [DD](DD/F07-export.md) |
| F08 | Template và cấu hình dịch vụ | [FD](FD/F08-templates-settings.md) | [DD](DD/F08-templates-settings.md) |

## Phạm vi và trạng thái

- Ứng dụng chạy cục bộ: React/Vite/Zustand ở frontend; FastAPI/SQLAlchemy/SQLite ở backend; FFmpeg để render MP4.
- Luồng chính: tạo project → nhập kịch bản hoặc transcript → chuẩn bị ảnh thủ công hoặc theo cảnh → chỉnh hình, chữ, âm thanh → xem trước → xuất video.
- Các dịch vụ AI, Pixabay và YouTube phụ thuộc key hoặc nội dung bên ngoài. Các giới hạn và điểm chưa nối với UI được ghi ngay trong feature tương ứng.
- Tài liệu được đối chiếu với mã nguồn trên nhánh `feature/auto-video-workflow` ngày 2026-12-03.

## Cách đọc và kiểm chứng

Đọc FD để hiểu hành vi người dùng, sau đó mở DD cùng ID để theo dấu code và API. Tính năng storyboard/stock có unit test tại `backend/tests/test_storyboard_stock.py`. Các API AI/Pixabay thật phụ thuộc key ngoài; không xem việc chạy test mock là bằng chứng cho kết nối live.
