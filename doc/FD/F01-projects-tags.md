# F01 — Quản lý project và tag (FD)

## Mục tiêu và người dùng

Người tạo video quản lý các bản dựng để có thể tiếp tục chỉnh sửa sau. Backend còn hỗ trợ gắn tag cho project.

## Luồng chính

1. Trang Home tải danh sách project theo thời gian cập nhật mới nhất.
2. Người dùng tạo project mới, đặt tên, mở editor và thay đổi nội dung.
3. Người dùng bấm Save/Ctrl+S hoặc chờ tự lưu sau 30 giây. Khi rời editor với thay đổi chưa lưu, ứng dụng yêu cầu xác nhận.
4. Mở lại project sẽ khôi phục các thông số editor đã lưu. Danh sách Home dùng ảnh đầu tiên làm thumbnail sau khi lưu.

## Đầu vào/đầu ra và ngoại lệ

- Đầu vào: tên project, orientation (`vertical` mặc định), cấu hình editor; API có thể nhận tối đa 10 tag mỗi lần cập nhật.
- Đầu ra: ID project, metadata, `spec_json`, thumbnail, tag và thời điểm tạo/cập nhật.
- ID không tồn tại trả 404. Không có cơ chế phiên bản hoặc phục hồi lịch sử.
- API có xóa project và gợi ý/tag phổ biến, nhưng giao diện hiện tại không có luồng quản lý tag hoàn chỉnh. Editor gửi `tags: []` mỗi khi Save, vì vậy tag đã gắn qua API có thể bị xóa khi lưu bằng UI.

## Tiêu chí chấp nhận

- Project mới xuất hiện ở Home; sau khi sửa và lưu, mở lại thấy nội dung đã lưu.
- Tự lưu chỉ chạy khi có thay đổi; Ctrl+S và Save dùng cùng một luồng lưu.
- API trả lỗi rõ ràng cho project không tồn tại.
