# F04 — Chỉnh ảnh, tiêu đề và hiệu ứng (FD)

## Mục tiêu và người dùng

Người tạo video sắp xếp hình ảnh và chọn cách video hiển thị từng cảnh, dòng tiêu đề và lớp hiệu ứng.

## Luồng chính

1. Trong Images, kéo thả hoặc chọn nhiều ảnh từ máy; có thể dùng ảnh đã nhập từ F03.
2. Ảnh xuất hiện theo thứ tự upload hoặc import; xóa ảnh khỏi timeline, đặt thời lượng mỗi ảnh, motion effect và màu/filter.
3. Chọn transition áp dụng giữa các ảnh và bật/tắt vignette, film grain, light leak.
4. Trong Title, nhập chữ, thời gian bắt đầu/kết thúc, kiểu và vị trí.
5. Xem trước, lưu project, sau đó xuất MP4.

## Đầu vào/đầu ra và ngoại lệ

- Ảnh upload hỗ trợ JPG/JPEG, PNG, WebP, GIF theo backend; UI gợi ý JPG/PNG/WebP. Ảnh được giữ trong thư mục uploads và timeline lưu đường dẫn tham chiếu.
- Mỗi ảnh có thời lượng mặc định 5 giây; render ép tối thiểu 0,5 giây. Transition: cut, fade, slide left, slide up, zoom blend.
- Tựa đề chỉ hiện khi có văn bản. Không có ảnh thì export thất bại.
- Xóa ảnh khỏi timeline không đồng nghĩa xóa file upload khỏi ổ đĩa.
- Images tab hiện chưa có thao tác kéo thả để đổi thứ tự ảnh đã thêm; thứ tự có thể được thay qua luồng import cảnh hoặc cập nhật state/API.

## Tiêu chí chấp nhận

- Thứ tự và thời lượng ảnh lưu lại khi mở project.
- Ảnh, title, transition và overlay đã chọn được phản ánh trong video xuất.
- Ảnh nhập từ Pixabay tiếp tục hiển thị link nguồn và tác giả.
