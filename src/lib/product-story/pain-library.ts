// ============================================================
// CÂU CHUYỆN SẢN PHẨM — ready-made story ideas per product category.
// Used when the AI reading is not available (or as extra inspiration): each
// entry is a real, recognisable everyday problem → what a product of this
// kind is for → the observable result. The script contract still keeps the
// story inside the uses and claims the creator approved for the real product.
// ============================================================
import type { ProductCategoryId } from "../product-shoot/catalog.ts";
import type { StoryAngle, StoryTemplateId } from "./story-types.ts";

type Seed = [title: string, audience: string, pain: string, solution: string, result: string, template: StoryTemplateId, hook: string];

const SEEDS: Record<ProductCategoryId, Seed[]> = {
  kitchenware: [
    ["Trứng ốp la dính chảo", "Vợ chồng trẻ mới ra ở riêng", "Trứng dính chặt đáy chảo, lật lên rách nát ngay buổi sáng đặc biệt", "Đổi sang dụng cụ bếp mới, nấu đúng cách", "Món ăn ra đĩa tròn đẹp, rửa dụng cụ nhanh", "su_co_hai", "\"Kỷ niệm 5 năm… và đây là quả trứng thứ ba.\""],
    ["Bữa tối vội sau giờ làm", "Mẹ đi làm về muộn", "Về nhà 7 giờ tối, bếp bừa bộn, nấu mãi chưa xong, con đói", "Dụng cụ bếp giúp thao tác gọn hơn", "Bữa cơm dọn lên kịp, cả nhà ngồi ăn cùng", "ket_qua_truoc", "\"Bữa này mình nấu trong lúc con còn đang tắm.\""],
    ["Rửa nồi kỳ cọ mỏi tay", "Người nội trợ", "Cháy bám đáy, ngâm nước cả buổi, kỳ cọ mỏi tay", "Dụng cụ có bề mặt dễ làm sạch (nếu đúng với sản phẩm)", "Lau rửa nhanh, bếp gọn gàng", "so_sanh", "\"Cùng một món, hai cái chảo — rửa xem cái nào nhanh hơn.\""],
    ["Chồng chê đồ bếp mới", "Gia đình", "Chồng chê mua đồ bếp \"phí tiền\"", "Thử nấu món quen bằng dụng cụ mới", "Chồng nếm thử, gật gù, xin thêm", "hoai_nghi", "\"Lại mua cái chảo nữa à em?\""],
  ],
  home_appliance: [
    ["Nhà nhiều bụi mà không có thời gian", "Vợ chồng đi làm cả ngày", "Cuối tuần chỉ muốn nghỉ nhưng nhà đầy bụi, tóc rụng", "Thiết bị làm đúng việc nó được làm ra", "Nhà sạch hơn, có thời gian chơi với con", "ket_qua_truoc", "\"Cuối tuần của mình bây giờ là thế này.\""],
    ["Mẹ già làm việc nhà vất vả", "Con cái ở xa", "Mẹ lớn tuổi vẫn tự làm việc nặng, đau lưng", "Món đồ giúp mẹ làm nhẹ tay hơn", "Mẹ cười, việc nhà nhẹ hơn", "noi_lo", "\"Lần nào về cũng thấy mẹ cúi lom khom.\""],
    ["Phòng trọ chật, đồ cồng kềnh", "Sinh viên, người thuê trọ", "Phòng nhỏ, đồ gia dụng to chiếm hết chỗ", "Thiết bị gọn, dùng đúng nhu cầu", "Phòng gọn, vẫn đủ tiện nghi", "so_sanh", "\"Phòng 12 mét vuông mà vẫn đủ đồ.\""],
    ["Hỏi: có khó dùng không?", "Người lớn tuổi", "Sợ đồ điện tử nhiều nút khó dùng", "Thao tác cơ bản thật trên sản phẩm", "Dùng được ngay sau vài bước", "tra_loi", "\"Nhiều bạn hỏi bố mẹ lớn tuổi có tự dùng được không.\""],
  ],
  phone_gadget: [
    ["Nhà có người già ở một mình", "Con cái đi làm xa", "Gọi mẹ mấy cuộc không ai nghe, lo cả buổi", "Thiết bị giúp theo dõi / liên lạc (theo đúng công dụng)", "Mở điện thoại thấy mẹ vẫn bình an, yên tâm làm việc", "noi_lo", "\"Mẹ em ở quê có một mình…\""],
    ["Điện thoại hết pin giữa đường", "Người hay di chuyển", "Đang dẫn đường thì điện thoại sập nguồn", "Phụ kiện đúng loại, dùng đúng cách", "Đi tiếp không lo gián đoạn", "su_co_hai", "\"Còn 1% pin và mình đang ở đâu đây?\""],
    ["Cửa hàng ban đêm", "Chủ tiệm nhỏ", "Đóng cửa về nhà vẫn thấp thỏm không biết ở tiệm thế nào", "Thiết bị đúng công dụng, lắp đặt đơn giản", "Xem lại được tình hình tiệm, ngủ ngon hơn", "noi_lo", "\"Đêm nào cũng nghĩ: không biết tiệm có sao không.\""],
    ["Hỏi: lắp có khó không?", "Người mua lần đầu", "Sợ lắp đặt phức tạp, phải gọi thợ", "Các bước lắp thật trên sản phẩm", "Tự lắp xong, thiết bị chạy", "tra_loi", "\"Nhiều bạn hỏi: tự lắp có được không?\""],
  ],
  audio: [
    ["Ồn ào khi làm việc", "Dân văn phòng", "Văn phòng ồn, không tập trung được", "Tai nghe / loa dùng đúng công dụng", "Tập trung làm xong việc", "su_co_hai", "\"Deadline 5 giờ và cả phòng đang hát karaoke.\""],
    ["Nghe nhạc khi chạy bộ", "Người tập thể dục", "Tai nghe cũ rơi ra liên tục khi chạy", "Sản phẩm đeo / dùng đúng cách", "Chạy trọn bài không phải dừng", "so_sanh", "\"Chạy 1 km mà nhặt tai nghe 3 lần.\""],
    ["Bố mẹ nghe không rõ ti vi", "Con cái", "Bố mẹ phải bật to ti vi, cả nhà ồn", "Thiết bị âm thanh đúng công dụng", "Bố mẹ nghe rõ, cả nhà dễ chịu", "noi_lo", "\"Bố em toàn bật ti vi to hết cỡ.\""],
    ["Bạn thân chê loa nhỏ", "Nhóm bạn", "Bạn chê loa nhỏ thì ăn thua gì", "Bật thử trong buổi tụ tập", "Cả nhóm bất ngờ, bật thêm bài nữa", "hoai_nghi", "\"Cái loa bé tí này hả?\""],
  ],
  computer_accessory: [
    ["Mỏi cổ tay vì làm máy tính", "Dân văn phòng", "Ngồi máy cả ngày, cổ tay, vai mỏi", "Phụ kiện giúp tư thế / thao tác thoải mái hơn (nếu đúng công dụng)", "Làm việc thoải mái hơn cuối ngày", "ket_qua_truoc", "\"Cuối ngày mà vai không còn mỏi như trước.\""],
    ["Bàn làm việc rối dây", "Người làm việc ở nhà", "Dây nhợ chằng chịt, tìm cái gì cũng lâu", "Phụ kiện gọn gàng đúng công dụng", "Bàn gọn, làm việc vui hơn", "so_sanh", "\"Bàn làm việc của mình trước và sau.\""],
    ["Học online của con", "Phụ huynh", "Con học online, thiết bị chập chờn, con cáu", "Phụ kiện đúng nhu cầu", "Con học trọn buổi", "su_co_hai", "\"Cô ơi con không nghe thấy gì cả!\""],
    ["Hỏi: có dùng được với máy của mình?", "Người mua", "Không biết có tương thích không", "Kiểm tra cổng kết nối thật trên sản phẩm", "Cắm vào là chạy (nếu đúng thông số người bán)", "tra_loi", "\"Máy mình đời cũ có dùng được không?\""],
  ],
  watch: [
    ["Buổi phỏng vấn quan trọng", "Người đi làm trẻ", "Đồng hồ cũ trầy xước, thấy thiếu tự tin", "Đeo sản phẩm hợp phong cách", "Tự tin bước vào phòng", "ket_qua_truoc", "\"Hôm nay mình phỏng vấn vòng cuối.\""],
    ["Quà cho bố", "Con cái", "Không biết tặng bố gì cho ý nghĩa", "Một món quà dùng hằng ngày", "Bố đeo đi khoe hàng xóm", "noi_lo", "\"Bố chưa bao giờ đòi quà gì.\""],
    ["Hay trễ giờ", "Sinh viên", "Mải chơi trễ giờ hẹn", "Đồng hồ dùng đúng công dụng", "Đến đúng giờ", "su_co_hai", "\"Lần thứ ba trong tuần mình đến muộn.\""],
    ["Bạn chê đồng hồ bây giờ ai đeo", "Nhóm bạn", "Bạn bảo có điện thoại rồi đeo làm gì", "Dùng thật trong một ngày", "Bạn hỏi mua ở đâu", "hoai_nghi", "\"Có điện thoại rồi ai còn đeo đồng hồ?\""],
  ],
  jewelry_eyewear: [
    ["Nắng chói khi lái xe", "Người đi xe máy, ô tô", "Nắng gắt, nheo mắt suốt đường đi", "Kính dùng đúng công dụng (theo thông số người bán)", "Đi đường dễ chịu hơn", "so_sanh", "\"12 giờ trưa và mình phải chạy xe 10 cây số.\""],
    ["Quà kỷ niệm", "Các cặp đôi", "Không biết tặng gì để nhớ", "Món trang sức đúng gu", "Người ấy đeo mãi không tháo", "ket_qua_truoc", "\"Một năm rồi cô ấy vẫn đeo nó.\""],
    ["Đi tiệc thiếu điểm nhấn", "Phụ nữ đi làm", "Bộ đồ đẹp mà vẫn thấy thiếu gì đó", "Thêm phụ kiện hợp trang phục", "Tự tin chụp ảnh", "su_co_hai", "\"Váy đẹp rồi mà sao vẫn thấy trống trống.\""],
    ["Hỏi: có hợp mặt tròn không?", "Người mua", "Băn khoăn kiểu dáng có hợp không", "Đeo thử thật trước gương", "Tự chọn được kiểu hợp", "tra_loi", "\"Mặt tròn đeo kiểu này có hợp không?\""],
  ],
  fragrance: [
    ["Đi xe bus giờ cao điểm", "Dân văn phòng", "Xe đông, nóng, mồ hôi, ngại khi gặp khách", "Dùng sản phẩm đúng cách", "Tự tin bước vào cuộc họp", "su_co_hai", "\"8 giờ sáng, xe bus, 35 độ.\""],
    ["Quà cho mẹ", "Con cái", "Mẹ chưa bao giờ mua gì cho bản thân", "Một món quà nhỏ dành riêng cho mẹ", "Mẹ ngượng ngùng mà vui", "noi_lo", "\"Mẹ em cả đời chưa xịt nước hoa.\""],
    ["Mùi phòng ẩm", "Người thuê trọ", "Phòng ẩm, mùi khó chịu khi bạn đến chơi", "Dùng sản phẩm đúng công dụng", "Phòng dễ chịu hơn", "ket_qua_truoc", "\"Bạn mình vào phòng và hỏi: thơm thế?\""],
    ["Chồng chê mùi nồng", "Vợ chồng", "Chồng sợ mùi nồng", "Thử một lần", "Chồng khen nhẹ nhàng", "hoai_nghi", "\"Em xịt ít thôi nha.\""],
  ],
  skincare: [
    ["Da khô vì máy lạnh", "Dân văn phòng", "Ngồi máy lạnh cả ngày, da khô căng", "Dùng sản phẩm đúng hướng dẫn hằng ngày", "Da dễ chịu hơn sau một thời gian dùng đều (không hứa hẹn tức thì)", "mot_ngay", "\"8 tiếng máy lạnh mỗi ngày.\""],
    ["Quy trình rườm rà", "Người bận rộn", "Quá nhiều bước, sáng nào cũng vội", "Rút gọn bằng sản phẩm đúng công dụng", "Sáng gọn nhẹ, kịp giờ", "so_sanh", "\"Trước đây mình mất 20 phút mỗi sáng.\""],
    ["Hỏi: dùng thế nào cho đúng?", "Người mới dùng", "Không biết dùng bao nhiêu, bước nào", "Hướng dẫn thao tác thật", "Dùng đúng cách", "tra_loi", "\"Nhiều bạn hỏi lấy bao nhiêu là đủ.\""],
    ["Mẹ bận quên chăm bản thân", "Mẹ bỉm", "Chăm con quên chăm mình", "Một bước chăm sóc đơn giản", "Mẹ có 5 phút cho mình", "noi_lo", "\"Lần cuối mình soi gương lâu là bao giờ nhỉ?\""],
  ],
  makeup: [
    ["Trang điểm vội đi làm", "Phụ nữ đi làm", "Sáng muộn, trang điểm vội, lem", "Dùng sản phẩm đúng cách", "Gọn gàng trong vài phút", "su_co_hai", "\"7 giờ 45, họp lúc 8 giờ.\""],
    ["Son lem khi ăn", "Người đi tiệc", "Ăn xong son lem ra cốc", "Dùng thử trong bữa ăn thật (đúng claim người bán)", "Vẫn tự tin sau bữa ăn", "so_sanh", "\"Uống một ngụm trà và…\""],
    ["Hỏi: hợp da ngăm không?", "Người mua", "Băn khoăn tông màu", "Thử thật trên tay", "Tự chọn tông hợp", "tra_loi", "\"Da ngăm dùng màu này được không?\""],
    ["Bạn trai chê trang điểm đậm", "Cặp đôi", "Bạn trai thích tự nhiên", "Trang điểm nhẹ nhàng", "Bạn trai khen xinh", "hoai_nghi", "\"Em đánh nhẹ thôi nha.\""],
  ],
  personal_care: [
    ["Buổi sáng vội vàng", "Người đi làm", "Sáng nào cũng chạy đua với thời gian", "Dùng sản phẩm đúng công dụng", "Kịp giờ, gọn gàng", "su_co_hai", "\"Còn 10 phút nữa là trễ.\""],
    ["Đi công tác", "Người hay đi xa", "Mang theo lỉnh kỉnh", "Sản phẩm gọn, dùng đúng cách", "Vali nhẹ hơn", "so_sanh", "\"Vali công tác của mình trước và sau.\""],
    ["Quà cho bố", "Con cái", "Bố vẫn dùng đồ cũ đã lâu", "Món đồ chăm sóc hằng ngày", "Bố dùng và khen", "noi_lo", "\"Cái này bố dùng 5 năm rồi.\""],
    ["Hỏi: dùng có khó không?", "Người mua", "Sợ khó dùng", "Thao tác thật", "Dùng được ngay", "tra_loi", "\"Lần đầu dùng có khó không?\""],
  ],
  fashion_apparel: [
    ["Không biết mặc gì đi làm", "Dân văn phòng", "Tủ đầy đồ mà sáng nào cũng không biết mặc gì", "Món đồ dễ phối", "Phối nhanh, gọn gàng", "su_co_hai", "\"Tủ đầy đồ và mình vẫn không có gì để mặc.\""],
    ["Trời nóng mặc gì cho mát", "Người đi đường nhiều", "Nắng nóng, áo bí", "Mặc thử cả ngày (đúng chất liệu người bán ghi)", "Cuối ngày vẫn thoải mái", "mot_ngay", "\"38 độ và mình mặc nó cả ngày.\""],
    ["Đồ cho buổi gặp gia đình người yêu", "Người trẻ", "Lo lắng ra mắt", "Một bộ lịch sự đúng dịp", "Tự tin, được khen", "noi_lo", "\"Ngày mai mình ra mắt bố mẹ anh ấy.\""],
    ["Hỏi: chọn size thế nào?", "Người mua online", "Sợ mua sai size", "Hướng dẫn đo theo bảng size người bán", "Chọn đúng size", "tra_loi", "\"Cao 1m60 nặng 50 ký mặc size nào?\""],
  ],
  footwear: [
    ["Đau chân khi đi bộ nhiều", "Người đi làm, đi du lịch", "Đi cả ngày chân đau mỏi", "Đi thử cả ngày", "Cuối ngày vẫn đi tiếp được", "mot_ngay", "\"Hôm nay mình đi 12 nghìn bước.\""],
    ["Giày trơn trời mưa", "Người đi xe máy", "Trời mưa trượt chân suýt ngã", "Đế giày đúng công dụng (theo người bán)", "Đi lại tự tin hơn", "so_sanh", "\"Mùa mưa và đôi giày cũ của mình.\""],
    ["Phối đồ không hợp", "Người trẻ", "Đồ đẹp nhưng giày không hợp", "Đôi giày dễ phối", "Bộ đồ hoàn chỉnh", "ket_qua_truoc", "\"Một đôi giày, ba cách phối.\""],
    ["Hỏi: chân bè đi có chật không?", "Người mua", "Sợ chật", "Thử thật, chỉ form giày", "Chọn đúng size", "tra_loi", "\"Chân bè đi có bị chật không?\""],
  ],
  bags_leather: [
    ["Túi lục mãi không thấy đồ", "Phụ nữ đi làm", "Lục túi tìm chìa khóa giữa trời mưa", "Túi có ngăn gọn (đúng thiết kế thật)", "Lấy đồ nhanh", "su_co_hai", "\"Chìa khóa đâu rồi…\""],
    ["Đi làm mang laptop", "Dân văn phòng", "Túi cũ chật, quai đau vai", "Dùng sản phẩm đúng kích thước người bán ghi", "Đi làm nhẹ nhàng", "so_sanh", "\"Túi cũ và túi mới, cùng một bộ đồ.\""],
    ["Quà cho bạn gái", "Nam giới", "Không biết chọn quà", "Món quà dùng hằng ngày", "Bạn gái dùng mỗi ngày", "ket_qua_truoc", "\"Cô ấy đeo nó đi làm mỗi ngày.\""],
    ["Hỏi: đựng vừa những gì?", "Người mua", "Băn khoăn sức chứa", "Xếp đồ thật vào túi", "Thấy rõ vừa những gì", "tra_loi", "\"Túi này đựng được những gì?\""],
  ],
  food: [
    ["Đói bụng giờ làm thêm", "Dân văn phòng", "10 giờ tối còn làm, bụng đói", "Món ăn nhanh, chuẩn bị đúng hướng dẫn", "Ăn ngon, làm tiếp", "su_co_hai", "\"10 giờ tối và bụng mình đang biểu tình.\""],
    ["Quà quê cho đồng nghiệp", "Người đi công tác", "Không biết mang gì làm quà", "Món đặc sản đóng gói", "Cả phòng khen ngon", "ket_qua_truoc", "\"Cả phòng hỏi mình mua ở đâu.\""],
    ["Con kén ăn", "Phụ huynh", "Con không chịu ăn", "Món ăn hợp khẩu vị (không nói công dụng sức khỏe)", "Con ăn hết phần", "noi_lo", "\"Con em ăn ba thìa là thôi.\""],
    ["Chồng chê đồ ăn sẵn", "Vợ chồng", "Chồng chê đồ đóng gói", "Nếm thử", "Chồng ăn thêm", "hoai_nghi", "\"Đồ đóng gói thì ngon gì.\""],
  ],
  beverage: [
    ["Buồn ngủ đầu giờ chiều", "Dân văn phòng", "2 giờ chiều mắt díp lại", "Pha / mở đồ uống đúng cách", "Tỉnh táo làm việc (không nói công dụng y tế)", "su_co_hai", "\"2 giờ chiều và cuộc họp vẫn chưa xong.\""],
    ["Khách đến nhà bất ngờ", "Gia đình", "Không có gì mời khách", "Pha nhanh đồ uống", "Khách khen ngon", "ket_qua_truoc", "\"Khách đến không báo trước.\""],
    ["Đi dã ngoại", "Nhóm bạn", "Trời nóng, đồ uống nhạt", "Đồ uống mang theo", "Cả nhóm sảng khoái", "mot_ngay", "\"Picnic cuối tuần của nhóm mình.\""],
    ["Hỏi: pha thế nào ngon?", "Người mua", "Không biết tỉ lệ pha", "Pha thật theo hướng dẫn", "Ly ngon đúng vị", "tra_loi", "\"Pha bao nhiêu nước thì vừa?\""],
  ],
  supplement: [
    ["Bận rộn quên chăm sóc bản thân", "Người đi làm", "Bận đến quên ăn uống đúng giờ", "Bổ sung theo hướng dẫn của nhà sản xuất (không thay thuốc)", "Có thói quen chăm sóc bản thân đều đặn", "mot_ngay", "\"Lịch của mình kín từ sáng đến tối.\""],
    ["Quà cho bố mẹ", "Con cái ở xa", "Muốn quan tâm bố mẹ mà ở xa", "Món quà kèm lời dặn dùng đúng hướng dẫn", "Bố mẹ vui vì được quan tâm", "noi_lo", "\"Bố mẹ em ở quê, một năm em về được hai lần.\""],
    ["Hỏi: dùng thế nào?", "Người mua", "Không rõ cách dùng", "Đọc to hướng dẫn trên bao bì", "Dùng đúng cách", "tra_loi", "\"Nhiều bạn hỏi uống lúc nào.\""],
    ["Chồng ngại uống", "Vợ chồng", "Chồng ngại dùng", "Giải thích cách dùng đúng", "Chồng chịu dùng đều đặn", "hoai_nghi", "\"Anh khỏe mà, uống làm gì.\""],
  ],
  home_decor: [
    ["Phòng trọ tối tăm", "Người thuê trọ", "Phòng trống trơn, về nhà chẳng muốn ở", "Thêm món đồ trang trí đúng công dụng", "Phòng ấm cúng hơn", "ket_qua_truoc", "\"Phòng trọ 15 mét vuông của mình bây giờ.\""],
    ["Nhà đón Tết", "Gia đình", "Nhà chưa có không khí Tết", "Trang trí bằng sản phẩm", "Cả nhà chụp ảnh", "mot_ngay", "\"Còn một tuần nữa là Tết.\""],
    ["Góc làm việc buồn tẻ", "Người làm ở nhà", "Góc làm việc chán, khó tập trung", "Sắp xếp lại với sản phẩm", "Muốn ngồi làm việc", "so_sanh", "\"Góc làm việc của mình trước và sau.\""],
    ["Mẹ chê đồ trang trí vô dụng", "Gia đình", "Mẹ bảo mua đồ không cần thiết", "Đặt vào nhà thử", "Mẹ thích, còn khoe khách", "hoai_nghi", "\"Mua mấy thứ này làm gì con.\""],
  ],
  baby_toys: [
    ["Con mải điện thoại", "Phụ huynh", "Con dán mắt vào màn hình", "Món đồ chơi cùng bố mẹ", "Con chơi cùng bố mẹ cả buổi", "noi_lo", "\"Con em xem điện thoại cả buổi chiều.\""],
    ["Mẹ bỉm tay bận", "Mẹ bỉm sữa", "Bế con mà không làm được việc gì", "Sản phẩm dùng đúng hướng dẫn an toàn", "Mẹ nhẹ nhàng hơn", "mot_ngay", "\"Một ngày của mẹ bỉm.\""],
    ["Đi chơi xa với con", "Gia đình trẻ", "Mang theo quá nhiều đồ cho con", "Món đồ gọn tiện", "Chuyến đi nhẹ nhàng", "su_co_hai", "\"Đi chơi 2 ngày mà mang 3 vali.\""],
    ["Hỏi: bé mấy tuổi dùng được?", "Phụ huynh", "Lo độ tuổi phù hợp", "Đọc khuyến nghị độ tuổi trên bao bì", "Chọn đúng cho con", "tra_loi", "\"Bé 2 tuổi chơi được chưa?\""],
  ],
  sports_outdoor: [
    ["Bỏ tập vì bất tiện", "Người mới tập", "Muốn tập mà ngại đi phòng gym", "Tập tại nhà với sản phẩm", "Duy trì được thói quen", "mot_ngay", "\"Ngày thứ 7 mình tập ở nhà.\""],
    ["Đi cắm trại thiếu đồ", "Nhóm bạn", "Cắm trại mà quên đồ cần thiết", "Mang theo sản phẩm", "Chuyến đi trọn vẹn", "su_co_hai", "\"Lần cắm trại đầu tiên của nhóm mình.\""],
    ["Đồ tập cũ bất tiện", "Người tập thể thao", "Dụng cụ cũ cồng kềnh", "Dùng thử sản phẩm", "Tập thoải mái hơn", "so_sanh", "\"Cùng một bài tập, hai dụng cụ.\""],
    ["Hỏi: người mới dùng được không?", "Người mới", "Sợ khó", "Hướng dẫn cơ bản", "Dùng được ngay", "tra_loi", "\"Người chưa tập bao giờ dùng được không?\""],
  ],
  auto_tools: [
    ["Xe bẩn mà không có thời gian rửa", "Người đi ô tô", "Xe bẩn, ra tiệm phải chờ lâu", "Tự làm với sản phẩm", "Xe sạch trong thời gian ngắn", "ket_qua_truoc", "\"Xe của mình sau 15 phút.\""],
    ["Đồ hỏng phải gọi thợ", "Chủ nhà", "Việc nhỏ cũng phải gọi thợ", "Dụng cụ đúng việc", "Tự sửa xong", "su_co_hai", "\"Lại phải gọi thợ chỉ vì một con ốc.\""],
    ["Đi đường xa lo sự cố", "Người hay đi xa", "Lo xe gặp sự cố giữa đường", "Mang theo sản phẩm đúng công dụng", "Yên tâm lên đường", "noi_lo", "\"Chuyến về quê 300 cây số.\""],
    ["Hỏi: dùng cho xe nào?", "Người mua", "Băn khoăn tương thích", "Kiểm tra thông số người bán", "Chọn đúng loại", "tra_loi", "\"Xe mình đời cũ dùng được không?\""],
  ],
  pet: [
    ["Đi làm để chó mèo ở nhà", "Người nuôi thú cưng", "Đi làm cả ngày lo bé ở nhà", "Sản phẩm đúng công dụng", "Bé vui, chủ yên tâm", "noi_lo", "\"Ngày nào đi làm cũng thấy có lỗi với bé.\""],
    ["Lông rụng khắp nhà", "Người nuôi mèo", "Lông bám đầy sofa", "Dùng sản phẩm đúng cách", "Nhà gọn gàng hơn", "so_sanh", "\"Sofa nhà mình mùa thay lông.\""],
    ["Bé kén ăn", "Người nuôi thú", "Bé không chịu ăn", "Thử sản phẩm", "Bé ăn ngon lành", "su_co_hai", "\"Hoàng thượng nhà mình lại chê đồ ăn.\""],
    ["Hỏi: bé nhỏ dùng được không?", "Người nuôi thú", "Lo phù hợp kích thước, độ tuổi", "Đọc khuyến nghị nhà sản xuất", "Chọn đúng cho bé", "tra_loi", "\"Mèo con 3 tháng dùng được chưa?\""],
  ],
  general: [
    ["Một việc nhỏ làm mãi không xong", "Gia đình", "Một việc lặp lại mỗi ngày tốn thời gian", "Sản phẩm làm đúng việc nó được làm ra", "Việc xong nhanh, có thời gian cho mình", "su_co_hai", "\"Ngày nào cũng mất 30 phút cho việc này.\""],
    ["Quà cho người thân", "Con cái", "Muốn tặng món thiết thực", "Món quà dùng hằng ngày", "Người nhận dùng mỗi ngày", "noi_lo", "\"Mẹ chưa bao giờ đòi gì.\""],
    ["Cách cũ vs cách mới", "Người dùng", "Cách cũ bất tiện", "Làm cùng việc với sản phẩm", "Thấy rõ khác biệt", "so_sanh", "\"Cùng một việc, hai cách làm.\""],
    ["Hỏi: có đáng mua không?", "Người mua", "Băn khoăn có cần không", "Cho xem công dụng thật", "Tự quyết định được", "tra_loi", "\"Nhiều bạn hỏi có đáng mua không.\""],
  ],
};

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export const PAIN_LIBRARY: Record<ProductCategoryId, StoryAngle[]> = Object.fromEntries(
  (Object.entries(SEEDS) as Array<[ProductCategoryId, Seed[]]>).map(([cat, seeds]) => [
    cat,
    seeds.map(([title, audience, pain, solution, result, template, hook], i) => ({
      id: `lib_${cat}_${i + 1}`,
      title,
      audience,
      pain,
      solution,
      result,
      hook,
      template,
    })),
  ]),
) as Record<ProductCategoryId, StoryAngle[]>;

export function painIdeas(category: string | undefined | null): StoryAngle[] {
  return PAIN_LIBRARY[(category as ProductCategoryId) ?? "general"] ?? PAIN_LIBRARY.general;
}

export function painLibraryCount(): number {
  return Object.values(PAIN_LIBRARY).reduce((n, list) => n + list.length, 0);
}

/** Search all ideas (accent-insensitive): the exact phrase first, then ideas containing every word. */
export function searchPainIdeas(query: string): StoryAngle[] {
  const phrase = fold(query.trim()).replace(/\s+/g, " ");
  const words = phrase.split(" ").filter(Boolean);
  if (!words.length) return [];
  const all = Object.values(PAIN_LIBRARY).flat().map((a) => ({ a, hay: fold(`${a.title} ${a.audience} ${a.pain} ${a.solution} ${a.result} ${a.hook ?? ""}`) }));
  const exact = all.filter((x) => x.hay.includes(phrase));
  const loose = all.filter((x) => !x.hay.includes(phrase) && words.every((w) => x.hay.includes(w)));
  return [...exact, ...loose].map((x) => x.a);
}
