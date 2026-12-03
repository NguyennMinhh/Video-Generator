# F03 — AI storyboard và ảnh Pixabay (DD)

## Thành phần và hợp đồng dữ liệu

`frontend/src/components/editor/tabs/ScenesTab.jsx` quản lý tạo cảnh, tìm ảnh, chọn/import. Store giữ `storyboard: [{id,text,keyword,selected_photo}]`; ảnh đã import mang `scene_id`, `source.page_url`, `source.creator`. `frontend/src/utils/sceneTimeline.js` phân bổ thời lượng theo số từ mỗi cảnh; có duration TTS thì lấy làm mốc, nếu không ước lượng theo số từ.

## API và luồng xử lý

| API | Xử lý |
| --- | --- |
| `POST /api/ai/storyboard` | Kiểm tra 4–8 cảnh, tối thiểu 20 từ; gọi AI. |
| `GET /api/media/stock/search?q=&orientation=` | Tìm Pixabay theo từ khóa và hướng ảnh. |
| `POST /api/media/stock/import` | Nhận `photo_id`, lấy ảnh gốc từ Pixabay, lưu vào uploads/images. |

`backend/services/storyboard.py` cắt chuyện thành các đơn vị theo từ/câu; AI chỉ trả ranh giới đơn vị và từ khóa. Backend xác nhận JSON hợp lệ, ranh giới tăng dần, đủ số cảnh, bao phủ toàn văn rồi ghép lại chính văn bản gốc. Thứ tự ưu tiên provider: Anthropic → Gemini → OpenAI.

`backend/services/stock.py` dùng Pixabay API với `image_type=photo`, `safesearch=true`, `per_page=6`, orientation tương ứng. Kết quả được cache 24 giờ theo tham số. Import tìm lại ảnh theo ID, chỉ chấp nhận HTTPS host thuộc `pixabay.com`, kiểm tra redirect, giới hạn 15 MB và xác thực chữ ký JPG/PNG/WebP trước khi ghi file cuối. Metadata nguồn đi cùng đối tượng ảnh trả về.

## Nhất quán và giới hạn

Các lần import chạy tuần tự. UI chỉ thay timeline sau khi tải đủ ảnh; khi lỗi trước bước này, UI thử xóa file vừa tải. Đây chưa phải transaction bền vững giữa filesystem và SQLite: nếu trình duyệt đóng giữa chừng vẫn có thể còn file rời. Search phụ thuộc API bên ngoài; không có xác nhận tự động rằng ảnh khớp chính xác nội dung cảnh.
