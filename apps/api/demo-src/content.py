"""Original Vietnamese editorial text and fictional locations for the opt-in demo database."""

# City, district, approximate district-level layout anchor, invented street.
AREAS = [
("Hà Nội","Cầu Giấy",21.039,105.793,"Lối Dạo Mộc Lan"),
("Hà Nội","Long Biên",21.049,105.900,"Đường Vườn Bấc"),
("Hồ Chí Minh","Thủ Đức",10.847,106.757,"Đường Bờ Kênh Mộc"),
("Hồ Chí Minh","Quận 7",10.736,106.721,"Đường Hiên Cọ"),
("Đà Nẵng","Sơn Trà",16.084,108.240,"Đường Gió Hạ"),
("Đà Nẵng","Hải Châu",16.059,108.215,"Phố Sân Gạch"),
("Hà Nội","Hà Đông",20.973,105.781,"Đường Mái Ngói"),
("Hà Nội","Tây Hồ",21.064,105.818,"Lối Đi Mộc Miên"),
("Hà Nội","Nam Từ Liêm",21.008,105.760,"Phố Dải Lụa"),
("Hà Nội","Hoàng Mai",20.972,105.853,"Đường Vườn Cam"),
("Hồ Chí Minh","Bình Thạnh",10.809,106.706,"Phố Lá Chắn"),
("Hồ Chí Minh","Tân Bình",10.802,106.649,"Đường Giếng Trời"),
("Hồ Chí Minh","Gò Vấp",10.841,106.667,"Phố Hạt Mưa"),
("Hồ Chí Minh","Quận 3",10.783,106.684,"Ngõ Dấu Son"),
("Đà Nẵng","Ngũ Hành Sơn",16.003,108.253,"Đường Vạt Nắng"),
]
PROJECTS=[
("Mộc Lan Courtyard","Xưởng Đô Thị Mộc Lam", "Các khối nhà thấp dần về phía vườn chung. Hành lang đón gió mở ra những khoảng nghỉ có bồn cây; lối đi bộ tách khỏi đường giao hàng.","Đã dựng không gian căn mẫu","Sân vườn|Ban công|Gần trường học"),
("Bờ Bấc Riverside","Nhóm Phát Triển Bờ Bấc","Dãy nhà gạch nâu ôm một sân xanh hình cung. Bên trong là hiên sâu và lối tản bộ; lớp cây phía ngoài tạo vùng đệm cho các phòng ở.","Đang hoàn thiện cảnh quan mẫu","Sân vườn|Gara|Gần công viên"),
("Kênh Mộc Garden","Đô Thị Kênh Nhỏ","Một tổ hợp ở có vườn mưa, quảng trường nhỏ và lối dạo men theo trục nước. Khối căn hộ được bố trí để sân chơi trung tâm luôn dễ quan sát.","Đã hoàn thiện khối nhà mô phỏng","Sân vườn|Hồ bơi|An ninh"),
("Hiên Cọ District","Kiến Tạo Hiên Cọ","Khối văn phòng cao hơn mở xuống dải cửa hàng mái hiên rộng. Khu dịch vụ có lối giao nhận riêng; phía trong là sân có bóng cây dành cho giờ nghỉ.","Đang triển khai phần thân giả lập","Thang máy|Bãi đỗ xe|Phòng gym"),
("Gió Hạ Terraces","Không Gian Gió Hạ","Những ban công bố trí so le tạo khoảng râm mát cho tầng dưới. Khu sinh hoạt chung hướng về khoảng vườn, với một lối tiếp cận không bậc.","Đã hoàn thiện bản thiết kế minh họa","Ban công|Hồ bơi|Sân vườn"),
("Sân Gạch Arcade","Phố Xanh Sân Gạch","Dãy nhà phố thương mại được nối bằng mái hiên liên tục quanh một sân lát gạch. Cửa hàng mở ra phố, khu ở phía trên có lối lên riêng.","Đang hoàn thiện khu phố mẫu","Gần chợ|Bãi đỗ xe|Sân thượng"),
]
# Deliberately non-identifying professional aliases; no live telephone/email for strangers.
AGENTS=[
("An Mộc","Chuyên viên căn hộ","Thường bắt đầu buổi xem bằng việc hỏi gia đình sử dụng bếp và ban công ra sao. Phụ trách nhóm căn hộ và khu thấp tầng phía bắc."),
("Bình Chi","Chuyên viên nhà phố","Phụ trách tuyến nhà có mặt tiền và lối đi riêng. Khi nhận yêu cầu, Bình Chi chuẩn bị sơ đồ tiếp cận và các điểm cần xem tại cả tầng trệt lẫn tầng trên."),
("Hạ Lam","Chuyên viên cho thuê","Theo dõi nhu cầu thuê để ở và thuê làm việc. Hạ Lam giúp đối chiếu nội thất được bàn giao với danh sách người thuê thực sự cần."),
("Minh Trúc","Chuyên viên dự án","Giới thiệu dự án qua sơ đồ tổng thể trước khi đi vào từng căn. Trọng tâm là lối di chuyển, mặt bằng và những tiện ích liên quan đến nhịp sinh hoạt."),
("Sơn Vũ","Chuyên viên mặt bằng","Phụ trách văn phòng và mặt bằng bán lẻ. Trong buổi xem, Sơn Vũ cùng khách đi thử luồng khách hàng và đường nhận hàng."),
]
# Each tuple: category, title, standfirst, three original editorial sections.
ARTICLES=[
("Cẩm nang xem nhà","Một vòng xem nhà bắt đầu từ ngưỡng cửa","Thử bước vào nhà như một ngày bình thường, thay vì nhìn ngay vào bộ sofa.",
"Vừa mở cửa, bạn sẽ đặt chìa khóa, túi đi làm hoặc đôi giày ướt ở đâu? Nếu đi cùng trẻ nhỏ hoặc dùng xe đẩy, hãy thử cả thao tác giữ cửa khi tay đang bận.","Đi tiếp đến bếp, sau đó quay lại lối ra. Có góc nào phải né nhau, hoặc khi mở tủ thì chặn lối đi không? Một lượt đi chậm thường cho biết nhiều hơn ảnh chụp góc rộng.","Trước khi về, ghi đúng ba điều: một điểm thuận tiện, một điểm vướng và một câu cần hỏi lại. Danh sách ngắn giúp bạn so sánh sau nhiều buổi xem."),
("Không gian sống","Ánh nắng ở căn hộ: nhìn vệt sáng, không chỉ nhìn hướng","Chiếc ghế bạn định ngồi có thể nhận ánh sáng khác hẳn khung cửa cạnh đó.",
"Để ý vệt nắng đổ tới đâu khi bạn xem nhà. Ban công sâu và hàng cây có thể khiến hai phòng cùng hướng sáng rất khác nhau.","Đứng ở vị trí bàn làm việc dự kiến rồi nhìn về phía màn hình tưởng tượng. Mặt kính đối diện có phản sáng không? Hãy thử kéo rèm, nếu được phép, để so sánh hai trạng thái.","Hỏi khung giờ nào phòng nóng hoặc tối nhất, rồi xin hẹn xem lại vào giờ đó. Một tấm ảnh buổi sáng không kể hết một ngày."),
("Cẩm nang cho thuê","Chiếc vali đầu tiên: lập danh mục bàn giao trước khi chuyển tới","Một bảng nhỏ có thể giúp hai bên nhớ cùng một phiên bản của căn phòng.",
"Chia tờ giấy thành ba cột: món đồ, tình trạng và ghi chú. Bắt đầu từ chìa khóa, điều khiển từ xa, thiết bị bếp và các kệ dễ tháo.","Đi cùng người bàn giao qua từng phòng. Nếu một cánh tủ đã kêu hoặc mặt bàn có vết xước, ghi rõ vị trí thay cho những từ chung như “cũ”. Chỉ chụp ảnh khi được đồng ý.","Cuối buổi, mỗi bên giữ cùng một bản đã đối chiếu. Nơi để đồ dự phòng hay cách liên lạc khi thiết bị hỏng cũng đáng ghi vào phần cuối."),
("Thiết kế","Ban công nhỏ dành cho người thích trồng cây","Thử bố trí theo nắng, nước và lối bước ra trước khi chọn màu chậu.",
"Quan sát ban công vào hai thời điểm. Xác định phần đón nắng, phần bị hắt mưa và vị trí thoát nước; đừng vội lấp cả sàn bằng kệ.","Dùng giấy đánh dấu kích cỡ chậu trên nền. Hãy để khoảng trống để mở cửa, tưới nước và quay người. Không đặt kệ dễ trèo sát lan can, đặc biệt khi nhà có trẻ nhỏ.","Nếu treo vật lên tường hoặc lan can, hỏi trước về quy định tòa nhà và tải trọng. Một góc cây có thể bắt đầu với một chậu đặt chắc chắn."),
("Cẩm nang xem nhà","Đo một phòng ngủ bằng những món đồ đã có","Đừng chỉ hỏi đủ mét vuông chưa; hãy thử mở cánh tủ trong căn phòng đó.",
"Đo giường, tủ và chiếc bàn bạn muốn mang theo. Khi tới căn hộ, phác nhanh hình phòng và đánh dấu cửa mở về phía nào.","Dùng thước dây xác định vị trí đặt hai cạnh giường. Kiểm tra xem sau khi đặt tủ, cửa tủ có mở hết và ổ cắm vẫn với tới được hay không.","Chụp hoặc ghi lại sơ đồ khi được phép. Hai căn có diện tích tương tự có thể phục vụ sinh hoạt khác nhau vì vị trí cột, cửa và cửa sổ."),
("Góc làm việc","Chọn văn phòng nhỏ theo một ngày làm việc thật","Buổi họp, bữa trưa và kiện hàng giao tới đều cần chỗ riêng.",
"Hình dung có khách đến đúng lúc nhóm đang gọi video. Người tiếp khách đứng ở đâu và tiếng trò chuyện sẽ vọng về khu làm việc như thế nào?","Thử đi từ cửa vào bàn họp rồi đến khu nước uống. Kiểm tra ánh sáng trên mặt bàn, vị trí ổ cắm và đường đi khi kéo ghế ra.","Ghi các nhu cầu thành hai nhóm: cần ngay và có thể bổ sung. Sau đó hỏi bên cho thuê về giới hạn cải tạo trước khi tính tới vách hoặc nội thất cố định."),
("Cẩm nang xem nhà","Đi xem khu phố sau giờ làm","Quãng đường từ cửa nhà đến điểm đón xe cũng là một phần của nơi ở.",
"Hãy chọn một điểm đến quen thuộc như trạm xe hoặc cửa hàng và đi bộ thử. Ghi lại đoạn thiếu bóng râm, đoạn phải băng qua đường và chỗ có thể dừng trú mưa.","Nếu thuận tiện, ghé lại khi trời tối và quan sát đèn đường, dòng xe, tiếng ồn. Tránh dựa vào một lần ghé để kết luận về cả khu vực.","So sánh bằng chính lịch sinh hoạt của mình. Một nơi phù hợp cho người làm giờ hành chính chưa chắc thuận cho người thường về muộn."),
("Không gian sống","Hai người cùng nấu: xem bếp theo đường di chuyển","Khoảng cách giữa tủ lạnh, chậu rửa và bếp nấu quyết định nhiều hơn màu cánh tủ.",
"Thử diễn lại một bữa cơm quen: lấy rau, rửa, thái và đặt lên bếp. Một người thứ hai vào lấy nước có phải đi xuyên qua chỗ đang nấu hay không?","Mở máy rửa bát hoặc cánh tủ mô phỏng nếu được phép. Để ý khoảng đứng còn lại và vị trí đặt các món đang nóng.","Ghi riêng những bất tiện có thể sửa bằng cách xếp lại đồ và những điểm cố định như vị trí đường nước. Điều đó giúp bạn cân nhắc thực tế hơn."),
("Mặt bằng kinh doanh","Một mặt tiền, hai luồng di chuyển","Thử đi theo lối của khách mua và lối giao hàng trước khi quyết định bố trí quầy.",
"Đứng bên kia đường để xem lối vào nổi bật ở đâu. Sau đó đi bộ đến cửa như một khách lần đầu, chú ý bậc cao và cách mở cửa.","Từ vị trí nhận hàng giả định, thử đường tới kho. Nếu hai luồng cắt nhau, hãy ghi thời điểm có thể xung đột và liệu có lối phụ hay không.","Hỏi rõ không gian nào thuộc phần thuê và giờ giao hàng được phép. Sơ đồ đơn giản sẽ có ích khi trao đổi với người vận hành."),
("Cẩm nang cho thuê","So sánh hai căn thuê bằng ba cột ghi chép","Tạo một bảng ngắn cho tiền thuê, khoản đi kèm và phần chưa rõ.",
"Ở cột đầu, ghi tiền thuê cùng đơn vị tháng. Ở cột hai, ghi những khoản đã biết như gửi xe, dịch vụ hoặc nội thất thuê thêm; ghi riêng khoản trả một lần.","Cột ba dành cho phần chưa được xác nhận. Không tự điền bằng số ước đoán chỉ để một căn trông rẻ hơn; hãy hỏi lại từng bên cùng một câu.","So sánh các căn trên cùng thời gian và cùng nhu cầu sử dụng. Kết quả là công cụ ghi nhớ, không thay cho việc xem những điều khoản thực tế."),
("Thiết kế","Hiên nhà có thật sự được sử dụng?","Đặt một chiếc ghế tưởng tượng để hiểu vì sao có hiên đẹp nhưng ít ai ngồi.",
"Hãy đứng ở vị trí định kê ghế và nhìn ra ngoài: người đi ngang thấy gì, bạn nghe gì, có bị hắt nắng trực diện không? Mái hiên rộng không có nghĩa lúc nào cũng mát.","Kiểm tra khoảng lùi cần cho cửa ra vào và lối bước xuống sân. Nếu nhà có cây lớn, hỏi ai chăm và làm sạch lá ở rãnh thoát nước.","Chọn cách dùng chính trước: đọc sách, để xe đẩy hay ăn sáng ngoài trời. Bắt đầu từ một nhu cầu rõ sẽ dễ bố trí hơn cố nhồi đủ mọi món."),
("Cẩm nang dự án","Phối cảnh đẹp và mặt bằng: mỗi thứ trả lời một câu hỏi","Dùng hình minh họa để hình dung không khí; dùng sơ đồ để hỏi về vị trí và kích thước.",
"Nhìn phối cảnh để hiểu ý tưởng tổng thể: màu vật liệu, khoảng cây xanh và tương quan các khối. Đừng lấy bóng đổ hoặc tầm nhìn trong hình làm cam kết cho một căn cụ thể.","Tìm ký hiệu tầng, hướng và vị trí căn trên sơ đồ. Hỏi cách đọc các kích thước và xin bản có ghi phiên bản để tránh so hai bản khác nhau.","Khi xem trực tiếp, ghi lại điểm nào đã nhìn thấy và điểm nào mới chỉ xuất hiện trong tài liệu. Hai danh sách này giúp buổi trao đổi sau rõ hơn."),
("Không gian sống","Nhà nhiều thế hệ: thử tuyến đi ngắn nhất","Một đoạn từ phòng ngủ đến nhà vệ sinh đôi khi quan trọng hơn phòng khách rộng.",
"Đi thử tuyến thường dùng vào buổi tối. Hãy nhìn vị trí công tắc, chỗ đổi cao độ, cách mở cửa và đoạn cần rẽ khi tay đang cầm đồ.","Hỏi từng người trong gia đình xem đoạn nào họ muốn yên tĩnh, đoạn nào cần gần nơi sinh hoạt chung. Tránh mặc định mọi người có cùng ưu tiên.","Ghi chú nhu cầu sử dụng thực tế rồi xem lại sơ đồ. Nếu cần thay đổi kết cấu hoặc tiếp cận đặc thù, nên hỏi người có chuyên môn trước khi quyết định."),
("Góc làm việc","Kiểm tra tiếng ồn khi tìm một góc làm việc tại nhà","Một phút im lặng trong từng phòng có thể hé lộ nhiều điều.",
"Đứng ở vị trí đặt bàn dự kiến, lắng nghe khi cửa sổ đang mở và khi đã đóng. Âm thanh từ sảnh hoặc khu bếp có thay đổi theo cửa phòng không?","Nếu được, thực hiện một cuộc gọi ngắn với tai nghe thường dùng. Chú ý cả phản sáng màn hình và vị trí đặt máy, không chỉ độ ồn.","Ghi giờ quan sát và điều kiện khi đó. Nếu cần không gian yên tĩnh cả ngày, hãy xin xem ở khung giờ khác trước khi kết luận."),
("Cẩm nang xem nhà","Biến album xem nhà thành một cuốn sổ dễ tìm","Ảnh hữu ích nhất là ảnh bạn còn biết nó thuộc căn nào khi mở lại.",
"Xin phép chụp trước, tránh đưa người khác và giấy tờ cá nhân vào khung hình. Tạo một thư mục theo mã căn hoặc tên tự đặt thay vì trộn mọi ảnh trong điện thoại.","Chụp theo trình tự cửa vào, phòng chung, phòng riêng và những chi tiết cần hỏi. Chèn một dòng ghi chú cho điểm khó nhìn lại, như cánh cửa chỉ mở một phần.","Cuối ngày chọn ba ảnh đại diện và ghi câu hỏi còn bỏ ngỏ. Album ngắn, có chú thích thường hữu dụng hơn hàng chục bức gần giống nhau."),
]
