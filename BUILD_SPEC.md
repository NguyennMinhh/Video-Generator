# Shorts Generator — Product Specification

Công cụ chạy local để tạo video kể chuyện ngắn từ ảnh nền, nội dung truyện, phụ đề AI, nhạc nền và hiệu ứng âm thanh. Người dùng nhập nội dung, chỉnh cấu hình một lần, lưu mẫu, và tạo lại video tương tự chỉ bằng cách thay ảnh và nội dung mới.

---

## Tư tưởng thiết kế

Công cụ này không phải video editor truyền thống. Nó là **video generator**: người dùng cung cấp nguyên liệu (ảnh + truyện), công cụ tự tổng hợp thành video hoàn chỉnh.

Ưu tiên hàng đầu: **tốc độ và sự đơn giản**. Mỗi thao tác phải rõ ràng, ít click nhất có thể. Người dùng không cần biết gì về kỹ thuật video.

---

## Luồng sử dụng tổng thể

```
Nhập nội dung truyện
    → Chọn ảnh nền + set giây cho từng ảnh
    → Cấu hình tiêu đề (kiểu, vị trí, thời gian hiển thị)
    → Cấu hình phụ đề (kiểu, khoảng thời gian bắt đầu/kết thúc)
    → Chọn nhạc nền (loop)
    → Thêm sound effect (nhập giây muốn xuất hiện)
    → Xem preview
    → Xuất video
    → (Tùy chọn) Lưu toàn bộ cấu hình thành mẫu
```

Lần sau chỉ cần: **Chọn mẫu → Thay ảnh + nội dung → Xuất video**

---

## Màn hình

### 1. Màn hình chính (Home)

- Nút lớn: **Tạo video mới**
- Danh sách các mẫu đã lưu (nếu có), hiển thị tên mẫu và thumbnail ảnh đầu tiên
- Nút: **Cài đặt API** (góc phải trên)
- Nút: **Mở project cũ** để tiếp tục chỉnh một video đang làm dở

---

### 2. Màn hình Editor

Chia làm hai cột:

```
┌──────────────────────┬───────────────────────────┐
│                      │                           │
│   Preview            │   Panel cấu hình          │
│   (video giả lập)    │   (các tab bên dưới)      │
│                      │                           │
│   ──────────────     │                           │
│   Nút Play/Pause     │                           │
│   Thanh thời gian    │                           │
│                      │                           │
└──────────────────────┴───────────────────────────┘
                  [ Xuất Video ]  [ Lưu Mẫu ]
```

**Panel cấu hình có các tab:**
1. Nội dung
2. Ảnh nền
3. Tiêu đề
4. Phụ đề
5. Âm thanh

---

## Tính năng chi tiết

---

### Tab 1 — Nội dung

Đây là tab đầu tiên và quan trọng nhất. Người dùng nhập nội dung câu chuyện vào đây.

**Ô nhập nội dung truyện**
- Textarea lớn, nhiều dòng
- Người dùng dán hoặc gõ nội dung câu chuyện bằng tiếng Anh (hoặc tiếng Việt)
- Không giới hạn độ dài văn bản

**Nguồn nội dung (chọn một)**

Người dùng có thể lấy nội dung từ 3 cách:

| Cách | Mô tả |
|------|-------|
| Nhập tay | Gõ hoặc dán trực tiếp vào ô |
| YouTube Transcript | Nhập URL video YouTube → hệ thống tự lấy transcript từ API |
| Upload file | Upload file `.txt` hoặc `.srt` |

Khi dùng YouTube Transcript:
- Người dùng dán URL YouTube vào một ô input
- Bấm "Lấy transcript"
- Transcript tự điền vào ô nội dung
- Người dùng có thể chỉnh sửa trước khi tiếp tục

**Xử lý nội dung bằng AI**

Sau khi có nội dung, người dùng bấm **"Xử lý bằng AI"** để:
- Dịch nội dung sang tiếng Việt (nếu nguồn là tiếng Anh)
- Chia nội dung thành các đoạn phụ đề ngắn, phù hợp để hiển thị trên màn hình
- Kết quả hiển thị bên dưới để người dùng xem và chỉnh sửa từng đoạn

Mỗi đoạn phụ đề sau khi chia có thể chỉnh sửa trực tiếp. Người dùng có thể:
- Sửa nội dung đoạn
- Gộp hai đoạn liền nhau
- Tách một đoạn thành hai
- Xóa một đoạn

**Text-to-Speech (tùy chọn)**
- Nút "Tạo giọng đọc" — gọi TTS API để tạo file audio từ nội dung
- Nếu dùng TTS, thời lượng video sẽ tự khớp với thời lượng audio
- Người dùng có thể chọn giọng đọc (danh sách lấy từ API đang được cấu hình)
- Nếu không dùng TTS, thời lượng video được tính từ tổng giây của các ảnh nền

---

### Tab 2 — Ảnh nền

Video này không dùng video gốc — nền là slideshow ảnh toàn màn hình.

**Thêm ảnh**
- Người dùng chọn nhiều ảnh cùng lúc (JPG, PNG, WebP)
- Ảnh hiển thị theo dạng danh sách có thể kéo để sắp xếp lại thứ tự

**Mỗi ảnh trong danh sách hiển thị:**
- Thumbnail ảnh
- Tên file
- Ô nhập **số giây hiển thị** (ví dụ: 10, 5, 7)
- Nút xóa

**Ví dụ cấu hình:**
```
[Ảnh 1]  beach.jpg       [10] giây
[Ảnh 2]  mountain.jpg    [ 5] giây
[Ảnh 3]  forest.jpg      [ 7] giây
```
→ Video sẽ dài 22 giây, ảnh đổi đúng theo thứ tự và thời gian đã set.

**Hiệu ứng chuyển ảnh**

Áp dụng cho toàn bộ video (chọn một):

| Kiểu | Mô tả |
|------|-------|
| Cắt thẳng | Không hiệu ứng, chuyển ngay lập tức |
| Mờ dần (Fade) | Ảnh cũ mờ dần, ảnh mới hiện ra — mặc định |
| Trượt ngang | Ảnh trượt sang trái khi chuyển |
| Trượt dọc | Ảnh trượt lên khi chuyển |
| Zoom blend | Zoom nhẹ vào ảnh cũ rồi chuyển sang ảnh mới |

---

**Effect cho từng ảnh**

Mỗi ảnh có thể được gán một effect riêng. Effect chạy trong suốt thời gian ảnh đó hiển thị.

Người dùng chọn effect qua dropdown trên từng ảnh trong danh sách. Mặc định: Không có effect.

Danh sách effect chia làm hai nhóm:

**Nhóm 1 — Motion (chuyển động)**

| Effect | Mô tả |
|--------|-------|
| None | Ảnh đứng yên |
| Ken Burns | Vừa pan vừa zoom chậm — tạo cảm giác sống động |
| Zoom In | Ảnh từ từ phóng to trong khi hiển thị |
| Zoom Out | Ảnh từ từ thu nhỏ lại |
| Pan Left | Ảnh dịch chuyển sang trái |
| Pan Right | Ảnh dịch chuyển sang phải |
| Pan Up | Ảnh dịch chuyển lên trên |
| Pulse | Ảnh phồng nhẹ theo nhịp, lặp lại |

**Nhóm 2 — Filter (bộ lọc màu)**

| Effect | Mô tả |
|--------|-------|
| Normal | Không chỉnh màu |
| Cinematic | Tăng contrast, giảm nhẹ saturation — phong cách phim |
| Noir | Chuyển sang trắng đen |
| Warm | Tông màu ấm, vàng nhẹ |
| Cool | Tông màu lạnh, xanh nhẹ |
| Dreamy | Sáng hơn, hơi mờ — cảm giác hư ảo |
| Vintage | Màu ngả vàng, thêm nhiễu nhẹ |
| Dramatic | Contrast cao, tối hơn — căng thẳng |

> Motion và Filter có thể kết hợp với nhau. Ví dụ: Ken Burns + Cinematic.

**Hiệu ứng overlay toàn khung (tùy chọn)**

Áp dụng lên toàn bộ video, không riêng từng ảnh:

| Effect | Mô tả |
|--------|-------|
| Vignette | Viền tối xung quanh, làm nổi bật trung tâm |
| Film grain | Hạt nhiễu nhẹ, tạo cảm giác phim cũ |
| Light leak | Vệt sáng chạy qua một lần ở đầu video |

Người dùng bật/tắt từng cái độc lập.

---

> **Ghi chú mở rộng:** Danh sách effect được thiết kế để dễ bổ sung về sau. Mỗi effect là một đơn vị độc lập — thêm effect mới không ảnh hưởng đến các effect hiện có.

---

**Lưu ý về kích thước**
- Nếu ảnh không phải tỉ lệ 9:16 (dọc) hoặc 16:9 (ngang), hệ thống tự scale và crop để vừa khung — không có viền đen
- Người dùng chọn hướng video khi tạo mới (dọc 9:16 hoặc ngang 16:9), không thể đổi sau khi tạo

---

### Tab 3 — Tiêu đề

**Cấu hình hiển thị**
- Nội dung tiêu đề: ô text (người dùng nhập tiêu đề video)
- Bắt đầu hiển thị từ giây: [số]
- Kết thúc hiển thị ở giây: [số]

Ví dụ: Tiêu đề hiển thị từ giây 0 đến giây 4.

**Vị trí**
- Chọn một trong: Trên cùng / Giữa màn hình / Dưới cùng

**Kiểu tiêu đề** — người dùng chọn một kiểu từ danh sách:

| Kiểu | Mô tả |
|------|-------|
| Simple | Chữ trắng, không nền, có đổ bóng nhẹ |
| Bold Dark | Chữ lớn, nền đen mờ phía sau |
| Elegant | Chữ mảnh, có đường kẻ ngang hai bên |
| Highlight | Chữ nền vàng hoặc đỏ nổi bật |
| Cinematic | Chữ hoa, tracking rộng, fade in |

Preview tiêu đề hiển thị ngay trong ô Preview khi chọn kiểu.

---

### Tab 4 — Phụ đề

**Cấu hình thời gian**
- Phụ đề bắt đầu hiển thị từ giây: [số] — mặc định bằng thời điểm tiêu đề kết thúc
- Phụ đề kết thúc ở giây: [số] — mặc định là giây cuối video

Ví dụ: Tiêu đề hết ở giây 4, nhập 4 vào "bắt đầu" để phụ đề không đè lên tiêu đề.

**Kiểu phụ đề** — người dùng chọn một kiểu:

| Kiểu | Mô tả |
|------|-------|
| Classic | Chữ trắng, viền đen, căn dưới |
| Netflix | Chữ trắng, nền đen nửa trong suốt |
| Bold Pop | Chữ vàng viền đen đậm |
| Minimal | Chữ trắng nhỏ, không viền, fade in/out |
| Karaoke | Từng từ sáng lên khi đọc đến (nếu dùng TTS) |

**Vị trí phụ đề**: Trên / Dưới (mặc định dưới)

**Phân bổ thời gian phụ đề**
- Nếu có TTS: thời gian từng đoạn phụ đề tự khớp với audio
- Nếu không có TTS: hệ thống chia đều thời gian còn lại (sau khi trừ phần tiêu đề) cho các đoạn phụ đề

Người dùng có thể xem danh sách từng đoạn với thời gian tương ứng và điều chỉnh thủ công nếu cần.

---

### Tab 5 — Âm thanh

**Nhạc nền**
- Người dùng upload một file nhạc (MP3, WAV)
- Nhạc tự loop xuyên suốt video
- Thanh chỉnh âm lượng: 0–100%
- Có thể set fade out ở cuối video (bật/tắt)
- Chỉ một nhạc nền tại một thời điểm

**Sound Effect**
- Người dùng upload file âm thanh (MP3, WAV)
- Nhập giây muốn SFX phát: [số]
- SFX phát một lần tại giây đó rồi dừng
- Có thể thêm nhiều SFX khác nhau
- Danh sách SFX:

```
[icon âm thanh]  whoosh.mp3    tại giây [  3  ]   [Xóa]
[icon âm thanh]  ding.mp3      tại giây [ 10  ]   [Xóa]
```

**Âm lượng TTS** (chỉ hiển thị nếu có TTS)
- Thanh chỉnh âm lượng giọng đọc riêng biệt

---

### Preview

- Hiển thị video giả lập trong trình duyệt với ảnh nền, tiêu đề, phụ đề, và âm thanh
- Nút Play/Pause
- Thanh thời gian có thể click để nhảy đến bất kỳ thời điểm nào
- Preview chạy đúng theo cấu hình — những gì thấy trong preview là những gì xuất ra
- Preview tự cập nhật khi người dùng thay đổi bất kỳ cấu hình nào (không cần nhấn "refresh")

---

### Xuất Video

- Nút **Xuất Video** ở dưới cùng màn hình Editor
- Hỏi tên file output (mặc định: tên project)
- Thanh tiến trình hiển thị trong lúc render
- Khi xong: hiện đường dẫn file + nút **Mở thư mục**
- File output: MP4, độ phân giải 1080x1920 (dọc) hoặc 1920x1080 (ngang)

---

## Hệ thống Mẫu (Template)

Đây là tính năng giúp tiết kiệm thời gian khi tạo nhiều video cùng phong cách.

**Lưu mẫu**
- Sau khi cấu hình xong, người dùng bấm **Lưu Mẫu**
- Đặt tên mẫu (ví dụ: "Truyện ma - phong cách tối")
- Tất cả cấu hình được lưu:
  - Kiểu tiêu đề + vị trí
  - Kiểu phụ đề + vị trí + thời gian bắt đầu
  - Kiểu chuyển ảnh
  - File nhạc nền + âm lượng
  - Danh sách SFX và giây của chúng
  - Hướng video (dọc/ngang)

**Không lưu vào mẫu:**
  - Nội dung truyện (thay mỗi video)
  - Danh sách ảnh nền và số giây của chúng (thay mỗi video)
  - Tên tiêu đề (thay mỗi video)

**Dùng mẫu**
- Từ màn hình Home, người dùng chọn một mẫu
- Tạo project mới với toàn bộ cấu hình đã được điền sẵn
- Người dùng chỉ cần: nhập nội dung + chọn ảnh + đặt tên tiêu đề → Xuất

**Quản lý mẫu**
- Danh sách mẫu trên Home screen
- Xóa mẫu
- Đổi tên mẫu
- Không giới hạn số mẫu

---

## Cài đặt API

Truy cập từ nút **Cài đặt API** trên Home screen.

Người dùng nhập API key của mình vào các ô:

| Dịch vụ | Mô tả |
|---------|-------|
| AI API (Anthropic / OpenAI / Gemini) | Dùng cho dịch thuật và chia đoạn phụ đề |
| Text-to-Speech API | ElevenLabs, Google TTS, OpenAI TTS, hoặc bất kỳ |
| YouTube Transcript API | Để lấy transcript từ URL YouTube |

Mỗi dịch vụ có:
- Ô chọn nhà cung cấp (dropdown)
- Ô nhập API key
- Nút **Kiểm tra kết nối** — gọi thử API và hiện kết quả (thành công / lỗi)

Sau khi lưu, key được ghi vào file `.env` trên máy. Người dùng không cần biết gì về `.env`.

Nếu một tính năng cần API nhưng key chưa được nhập, hệ thống hiện thông báo: *"Tính năng này cần [tên API]. Vào Cài đặt API để cấu hình."*

---

## Trạng thái và xử lý lỗi

### Đang xử lý
- Lấy YouTube transcript: "Đang tải transcript..."
- Xử lý AI (dịch/chia đoạn): "AI đang xử lý nội dung..."
- Tạo TTS: "Đang tạo giọng đọc..."
- Xuất video: thanh tiến trình có phần trăm

### Trạng thái rỗng
- Chưa có mẫu: "Chưa có mẫu nào. Tạo video đầu tiên và lưu lại làm mẫu."
- Chưa có ảnh: "Chưa có ảnh nền. Thêm ít nhất 1 ảnh."
- Chưa có nội dung: "Nhập nội dung truyện hoặc lấy từ YouTube."

### Lỗi
- URL YouTube không hợp lệ: "Không tìm thấy transcript. Kiểm tra lại URL hoặc video có thể không có phụ đề."
- AI thất bại: "Không kết nối được AI. Kiểm tra API key trong Cài đặt."
- TTS thất bại: "Tạo giọng đọc thất bại. Kiểm tra API key TTS."
- Xuất video thất bại: "Xuất thất bại: [lý do]. Thử lại."
- Ảnh bị xóa khỏi máy: "Không tìm thấy file ảnh: [tên file]. Vui lòng chọn lại."

---

## Những gì công cụ này KHÔNG làm

- Không cho chỉnh sửa từng frame như video editor chuyên nghiệp
- Không hỗ trợ video nền (chỉ ảnh tĩnh)
- Không có animation hay motion graphics phức tạp
- Không đồng bộ đám mây
- Không đa người dùng
- Không tự động chọn ảnh hay âm nhạc — người dùng cung cấp hết
- Không xuất file SRT riêng (phụ đề được burn thẳng vào video)
