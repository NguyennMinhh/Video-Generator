# F02 — Nội dung, transcript, dịch và phụ đề (FD)

## Mục tiêu và người dùng

Người tạo video biến kịch bản thành phụ đề có thời gian, tùy chọn dịch tiếng Anh sang tiếng Việt và dựng bản nháp khớp với ảnh.

## Luồng chính

1. Nhập/dán câu chuyện hoặc dán URL YouTube để lấy transcript có mốc thời gian.
2. Có thể tách nội dung thành các đoạn phụ đề. Tùy chọn dịch EN → VI qua dịch vụ AI đã cấu hình.
3. Nếu đã có ít nhất một ảnh, chọn Auto-build để chia lời thoại thành phụ đề và dàn thời lượng ảnh. Có thể bật dịch và tạo giọng đọc trước khi dựng bản nháp.
4. Trong tab Subtitles, chỉnh nội dung, thời điểm bắt đầu/kết thúc, kiểu chữ và vị trí; xem kết quả trong preview.

## Đầu vào/đầu ra và ngoại lệ

- Đầu vào: văn bản, URL YouTube, danh sách ảnh, tùy chọn dịch/giọng đọc.
- Đầu ra: `content_text`, các đoạn `{id,start,end,text}`, bản dịch và thời lượng ảnh; giọng đọc nếu đã bật.
- Thiếu ảnh hoặc kịch bản thì Auto-build không chạy. Dịch cần một key Anthropic, Gemini hoặc OpenAI. Video YouTube phải có transcript khả dụng.
- Backend có API chuyển âm thanh thành transcript bằng Whisper cục bộ hoặc OpenAI Whisper, nhưng hiện **chưa có nút điều khiển riêng trong UI** để dùng luồng đó.
- Phụ đề tự chia theo quy tắc câu/từ và thời lượng ước tính; người dùng cần rà lại thời gian trước export.

## Tiêu chí chấp nhận

- Tách/dựng bản nháp tạo phụ đề theo thứ tự và có thời điểm không giảm.
- Sau Auto-build, tổng thời lượng ảnh gần bằng thời lượng bản nháp; có thể sửa thủ công.
- Dịch xong, văn bản tiếng Việt xuất hiện trong phụ đề và bản gốc được giữ trong `source_text` khi dùng luồng dịch phụ đề.
