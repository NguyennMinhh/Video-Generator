# F03 — AI storyboard và ảnh Pixabay (FD)

## Mục tiêu và người dùng

Từ một kịch bản, hệ thống đề xuất ảnh phù hợp với từng cảnh, để người dùng duyệt trước khi đưa vào video.

## Luồng chính

1. Nhập kịch bản ít nhất 20 từ; ở tab Scenes chọn 4–8 cảnh và bấm tạo scene plan.
2. AI nhóm toàn bộ kịch bản thành các cảnh liền nhau theo thứ tự và tạo cụm từ khóa ảnh tiếng Anh cho mỗi cảnh.
3. Ứng dụng tìm tối đa 6 ảnh Pixabay cho từng từ khóa. Người dùng có thể sửa từ khóa, tìm lại và chọn một ảnh cho mỗi cảnh.
4. Khi đã chọn đủ, bấm Import. Ảnh được tải về máy, thay timeline ảnh hiện tại, gắn scene ID, phân bổ thời lượng và tạo phụ đề nháp. Project được lưu.
5. Trong tab Images có thể mở link nguồn và xem tên tác giả của ảnh đã nhập.

## Tình huống thay thế/lỗi

- Nếu đã có scene plan hoặc ảnh timeline, UI hỏi xác nhận trước khi thay.
- Nếu kịch bản đổi sau khi tạo cảnh, phải tạo lại cảnh trước khi import.
- Tìm ảnh lỗi ở một cảnh không xóa các kết quả khác; có thể retry riêng cảnh đó.
- Import thiếu ảnh đã chọn thì không chạy. Nếu lỗi trước khi thay timeline, UI cố xóa các ảnh vừa tải và giữ timeline cũ.
- Cần key AI và `PIXABAY_API_KEY`; ảnh có thể không phù hợp về ngữ nghĩa nên bước duyệt thủ công là bắt buộc.

## Tiêu chí chấp nhận

- Scene plan có đúng số cảnh yêu cầu, giữ nguyên thứ tự và bao phủ toàn bộ kịch bản.
- Mỗi cảnh có một từ khóa và một ảnh do người dùng chọn trước khi Import khả dụng.
- Sau Import, số ảnh bằng số cảnh; ảnh có metadata nguồn/tác giả; timeline và phụ đề có thời gian hợp lệ.
