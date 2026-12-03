# F06 — Xem trước video (FD)

## Mục tiêu và người dùng

Người tạo video kiểm tra thứ tự ảnh, thời lượng, title, phụ đề và một phần âm thanh trước khi render.

## Luồng chính

1. Khi timeline có ảnh, preview hiển thị canvas theo orientation của project.
2. Bấm Play/Pause hoặc kéo thanh thời gian để xem từng mốc.
3. Ảnh đang hiện được xác định từ thời lượng tích lũy; title và phụ đề chỉ xuất hiện trong khoảng thời gian cấu hình.
4. Chỉnh sửa ở các tab sẽ cập nhật preview để rà lại bố cục.

## Đầu vào/đầu ra và ngoại lệ

- Dùng trực tiếp state editor hiện tại, kể cả thay đổi chưa lưu.
- Nếu chưa có ảnh, preview nhắc thêm ảnh.
- Preview là bản mô phỏng canvas ở kích thước nhỏ; motion, transition, overlay và audio có thể khác render FFmpeg. Quyết định cuối về chất lượng dựa trên MP4 đã xuất.

## Tiêu chí chấp nhận

- Play và seek đổi ảnh theo thời lượng timeline.
- Title/phụ đề xuất hiện đúng mốc thời gian và vị trí cơ bản.
- Orientation vertical/horizontal đổi tỷ lệ khung xem trước.
