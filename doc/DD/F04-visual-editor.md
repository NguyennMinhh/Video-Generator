# F04 — Chỉnh ảnh, tiêu đề và hiệu ứng (DD)

## Thành phần và dữ liệu

`frontend/src/components/editor/tabs/ImagesTab.jsx` quản lý ảnh, motion, filter, transition và overlay; `TitleTab.jsx` quản lý `title`. `editorStore.js` lưu `images[]`, `transition`, `transition_duration`, `title`, `overlay_effects` vào `spec_json`. Store có `reorderImages()` để luồng Auto-build/import thay danh sách, nhưng Images tab chưa có điều khiển đổi thứ tự thủ công.

Ảnh có dạng `{id,file_id,url,path,filename,duration_seconds,motion_effect,filter_effect,scene_id?,source?}`. `source` tồn tại với ảnh Pixabay; ảnh upload thường không có. Title có `{text,start,end,style,position}`.

## API và render

- `POST /api/media/image`: `backend/routers/media.py` kiểm tra phần mở rộng, tạo UUID filename và ghi vào `uploads/images/`.
- `DELETE /api/media/images/{filename}` có thể xóa file, nhưng thao tác remove trong Images tab chỉ xóa phần tử store.
- `backend/services/export.py` dùng FFmpeg scale/crop ảnh theo orientation, áp motion/filter, ghép ảnh bằng cut hoặc transition; sau mix audio thì vẽ title và áp overlay.
- Độ phân giải render: vertical 1080×1920, horizontal 1920×1080. Home tạo vertical mặc định; template có thể mang orientation khác.

## Ràng buộc và giới hạn

Transition là thiết lập chung cho toàn timeline, không phải từng cặp ảnh. `transition_duration` có trong spec và renderer nhưng UI Images hiện chỉ chọn loại transition. Preview canvas mô phỏng hình ảnh; đánh giá pixel cuối cùng cần xem file MP4. Backend kiểm tra loại upload theo đuôi file, không kiểm tra nội dung ảnh như luồng Pixabay.
