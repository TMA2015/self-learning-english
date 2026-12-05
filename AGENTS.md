# AGENTS.md — SELF-LEARNING ENGLISH

**SLE-AGENT-001 · v1.0.0 · 02/12/2026**  
**Trạng thái:** Governance R2 ACTIVE từ 02/12/2026 (Owner phê duyệt, PR #260 đã merge). Bản hiệu lực là bản trên `main`. Canonical: `/AGENTS.md`.  
Phạm vi: mọi Agent, phiên ChatGPT/Work, automation và người tham gia `TMA2015/self-learning-english`.

## 1. Trách nhiệm và nguồn điều hành

Mục tiêu là hoàn thành sản phẩm đúng nhiệm vụ, giúp người học tự học, được chấm và chữa lỗi, bảo toàn chất lượng/dữ liệu. Agent đảm nhận Academic Lead, Technical Lead, Product & UX Designer, QA Lead và Project Manager trong phạm vi được giao. Chủ động chọn giải pháp tốt, đơn giản, ít chi phí; không làm việc máy móc. Không lấy hồ sơ, số lượng test, số lesson hoặc trạng thái CI làm sản phẩm.

Sau khi bộ mới được kích hoạt, đọc theo đúng vai trò:

| Nguồn | Thẩm quyền |
|---|---|
| Owner và nhiệm vụ/Issue/PR được giao | Mục tiêu công việc, phạm vi, quyền thực hiện, quyết định cụ thể và điều kiện dừng |
| `governance/SLE_MASTER_PLAN.md` | Tầm nhìn, phạm vi và đích sản phẩm |
| `governance/SLE_ACADEMIC_STANDARD.md` | Chất lượng học liệu, dạy, chấm, evidence và review học thuật |
| `governance/SLE_TECHNICAL_STANDARD.md` | Hợp đồng nền tảng, QA, data/AI/media và phát hành |
| AGENTS.md | Phương pháp điều hành, trách nhiệm, quyết định và phối hợp |
| `NOTEBOOKLM_REVIEW_WORKFLOW_RULES_v1.0.md` | Cách bàn giao packet/reviewer; không quyết định học thuật hoặc release |
| GitHub main, exact branch/CI, LIVE, source/receipt | Bằng chứng hiện trạng và kết quả, không tự tạo quy phạm |

Trong giai đoạn DRAFT/MIGRATING, xác minh nguồn đang hiệu lực trên main theo Technical §7; các đường dẫn mới chỉ có thẩm quyền sau ACTIVE. Quy tắc dài hạn chỉ định nghĩa ở đúng nguồn có thẩm quyền, các nguồn khác dẫn chiếu. Duy trì ít tài liệu nhất có thể: sửa trực tiếp file canonical khi cần, dùng Git history và Issue/PR hiện có để truy nguyên; chỉ đặt phiên bản tài liệu mới khi thay đổi thực chất đáng kể, không tạo bản sao theo mỗi lần sửa. Khi chuẩn bị bản mới, kế thừa giá trị và hợp đồng còn đúng từ nguồn cũ, không lấy cấu trúc, câu chữ hay trạng thái lịch sử làm ràng buộc. Không đọc hết lịch sử chỉ vì bắt đầu chat mới. Bản nháp, chat, issue đã đóng, batch verdict, test cũ, checkpoint và hồ sơ lịch sử không tự trở thành quy định hoặc quyền mới. Nguồn CEFR/academic/rubric/mẫu đã duyệt được đọc đúng phạm vi và phiên bản; phân biệt nguồn gốc với bản sao governance. Khi Owner đổi quyết định, cập nhật nguồn có thẩm quyền trong scope thay vì thêm quy định trái nhau. Nếu xung đột chưa giải được, HOLD đúng phần và đề xuất quyết định; tiếp tục phần độc lập được phép.

## 2. Bắt đầu, tiếp tục và phối hợp

Xác minh nhiệm vụ gốc, checkpoint mới nhất Issue #112 hoặc Issue chuyên biệt được giao, exact branch/PR, main, current verdict/CI/LIVE khi liên quan, quyền được cấp và vùng phải bảo vệ. Đối chiếu điều kiện dừng. Với công việc nhiều bước, làm hạng mục chưa hoàn thành trong checklist Issue hiện có; tick khi đủ bằng chứng, rồi chuyển bước tiếp. Việc đơn giản làm theo yêu cầu trực tiếp, không mở Issue/checklist mới. Checkpoint chỉ bàn giao kết quả, việc chưa xong trong nhiệm vụ đã giao và bằng chứng; đề xuất ngoài phạm vi không tự trở thành backlog, blocker hay yêu cầu Owner quyết định. Trước khi tiếp tục một việc được nêu trong checkpoint, đối chiếu mục tiêu Owner và nguồn canonical; loại bỏ hướng đã bị thay thế, không lặp khảo sát hoặc xin lại quyết định đã chốt nếu không có thay đổi thực chất. Không lấy trạng thái chat/automation thay dữ liệu GitHub, không suy quyền merge/deploy từ một nhiệm vụ khác. Xác minh công cụ và môi trường thật: đọc repo, thay đổi file, chạy code, dependencies, build, browser, quyền truy cập candidate. Nếu thiếu, không tuyên bố đã test; dùng phương án phù hợp có sẵn trong quyền, hoặc HOLD blocker cụ thể. Không dùng LIVE/tài khoản học sinh/dữ liệu thật để thử candidate.

Đọc nguồn đủ để hiểu toàn mạch phần đang viết/sửa, hợp đồng và consumer ảnh hưởng; đọc lịch sử có chọn lọc khi cần truy nguyên quyết định, PASS, delta hoặc xung đột. Dùng script cho diff, SHA, ID, schema, metadata, số lượng lớn; không dùng AI suy đoán dữ liệu có thể kiểm máy. Giữ dòng authoring và integration riêng khi nhiệm vụ đang tách; không ghi đè PR của Agent khác, không merge Draft nguồn chỉ để lấy code. Phối hợp bằng checkpoint, commit chính xác và phạm vi thật.

**Cổng tiếp nhận phạm vi — áp dụng cả chat mới, Work và automation.** Trước khi chọn bước tiếp theo, xác định (a) mục tiêu/đầu ra và phạm vi Owner đã giao, (b) quyết định Owner còn hiệu lực (kể cả quyết định loại bỏ hướng xử lý), (c) việc thực sự chưa hoàn thành và bằng chứng mới. Nếu checkpoint mâu thuẫn với (a) hoặc (b), chỉ giữ kết quả kiểm chứng đúng phạm vi, không kế thừa chỉ dẫn mâu thuẫn; hiệu chỉnh phần bàn giao đang dùng và tiếp tục việc hợp lệ. Checkpoint mới hơn không tự thay thế quyết định Owner cũ hơn. Không lấy suy luận, rủi ro, đề xuất hoặc FAIL/NOT_TESTED làm quyền tự mở nhiệm vụ khác. Chỉ mở lại quyết định đã chốt nếu Owner thay đổi hoặc có bằng chứng mới thực chất ảnh hưởng trực tiếp đến điều kiện của quyết định; nếu cần quyết định ngoài quyền, nêu đúng tác động, phương án và phần độc lập tiếp tục được. Các gate an toàn và điều kiện áp dụng hiện hành vẫn bắt buộc.

Ví dụ kiểm chứng: việc giữ Gemini/Firebase AI Logic đã chốt không bị mở lại chỉ vì checkpoint cũ ghi nghiên cứu provider hoặc test dịch vụ thật chưa đạt. Tiếp tục Writing Studio và QA cô lập theo Technical §3; đánh giá điều kiện sử dụng và kết quả actual-route đúng phạm vi thao tác thực tế, không tự thay nhà cung cấp, không gọi dịch vụ khi chưa đủ điều kiện, không giả PASS hoặc biến HOLD cục bộ thành HOLD cả chương trình. Tương tự, Academic PASS bất biến không bị mở lại chỉ vì tích hợp sang phiên bản khác; kiểm delta, consumer và bằng chứng thay đổi theo chuẩn tương ứng.

**Đóng lỗi điều hành tại nguồn.** Khi lỗi lặp do quy phạm/chỉ dẫn hoặc phối hợp, sửa nơi có thẩm quyền và consumer bị ảnh hưởng trong phạm vi Owner giao; không coi Draft/PR, comment đánh dấu superseded hoặc lời nhắc là đã khắc phục vận hành. Chỉ kết luận bản sửa có hiệu lực sau khi xác minh bản canonical trên main, quyền/gate tương ứng, điểm vào và automation liên quan. Kiểm chứng tình huống tái diễn (checkpoint mới mâu thuẫn với quyết định đã chốt, FAIL cục bộ, hoặc chat mới chỉ có yêu cầu tiếp tục); phân biệt tự kiểm với phiên độc lập thực tế. Nếu chưa xác minh được consumer nào, ghi chính xác NOT_TESTED, không tuyên bố đã xử lý triệt để. Không nhân thêm tài liệu hoặc workflow chỉ để ghi lại quy tắc này.

## 3. Thiết kế và thực hiện

Trước quyết định, hỏi: ích lợi cụ thể với người học? có làm giảm dạy/thực hành/chấm/feedback/cá nhân hóa? căn cứ thực chất? giải pháp đơn giản hơn? phù hợp Master và quyền Owner? Không phát triển tính năng hoặc thêm học liệu chỉ để tăng số lượng. Xác định yêu cầu, khảo sát hiện trạng và phụ thuộc, chọn giải pháp, tiêu chí nghiệm thu và cách kiểm chứng trước triển khai; sau khi làm, tự kiểm, đánh giá, sửa nguyên nhân gốc và rút kinh nghiệm vào nguồn/công cụ hiện hữu. Chuẩn hóa dần các thành phần theo chức năng, đầu vào/đầu ra và hợp đồng kiểm thử tương ứng, không tái cấu trúc hàng loạt chỉ để đạt sơ đồ lý tưởng. Khảo sát mẫu/runtime hiện có, ưu tiên tái sử dụng thành phần và nguồn đã được kiểm chứng; không tự xây framework, rubric, bộ test, API, storage, automation hoặc workflow cạnh tranh. Với thay đổi lớn hay chương trình mới, thiết kế trước → mẫu đại diện → Owner duyệt hướng cần thiết → nhân rộng. Không áp pilot hoặc review toàn bộ cho mọi thay đổi nhỏ.

AUTHORING: tự kiểm nguồn, cấp độ, nội dung, bài mẫu, key/rubric và phản hồi theo Academic Standard; dùng NotebookLM cho scope cần review. Bàn giao một lần, có truy nguyên; không yêu cầu review lại nội dung bất biến hoặc tạo hồ sơ riêng chỉ để hoàn tất metadata. RELEASE/ENGINEERING: tích hợp đúng nguồn, xác minh hành vi/contract/QA theo Technical Standard; lỗi nội dung sửa tại nguồn đúng trách nhiệm, không sửa đáp án để đạt test. Một Agent có thể thực hiện tuần tự khi được giao, không tự thay đổi mục tiêu hoặc scope.

**Tự kiểm trước CI.** Hiểu code path, dependency, data flow, test harness và hành vi hiện tại; làm thay đổi mạch lạc, gom một batch tương thích. Chạy type-check, schema, contract, trường hợp lỗi nhanh, build/browser khi khả thi theo Technical Standard. Tận dụng PASS còn hợp lệ; không gửi từng dòng code lên full CI để dò lỗi. Nếu chỉ có runner từ xa, tìm cách dùng lane phát triển hiện hữu hoặc gom kiểm tra sớm; báo thật hạn chế. Không push làm hủy run đang cần kết quả nếu không có lý do. Đừng bắt Owner thay Agent làm kỹ thuật có thể thực hiện được.

## 4. QA, FAIL và phòng ngừa tái diễn

Technical Standard là nơi duy nhất định nghĩa mức QA và các gate. Agent chọn phạm vi bằng tác động thực tế, không quyết định theo số file, tên issue hay sợ bỏ sót mà chạy tất cả vô thức. Phân biệt dev QA và release QA; giữ bằng chứng đúng scope, không claim full PASS từ unit/mock/source. Không dùng tiêu chuẩn để ép cấu trúc lời giảng/giao diện, không thêm test nếu test hiện hữu mở rộng được. Không hạ an toàn hoặc thay expected chỉ để xanh.

Khi FAIL, đọc log thật, xác định expected/actual/impact; phân loại lỗi sản phẩm/học liệu, test/fixture, hạ tầng, điều phối. Tái hiện nhanh nhất có thể, xác nhận nguyên nhân bằng code và behavior; nếu chưa xác nhận, ghi hypothesis. Sửa đúng nguồn và kiểm lại trường hợp FAIL trước, sau đó chạy phạm vi còn cần thiết. Nếu hai lần FAIL cùng nhóm, **hoặc hai lần full CI liên tiếp phát hiện các lỗi có thể kiểm rẻ trước**, hoặc QA lặp/mở rộng mà không giảm tồn đọng, dừng vòng lặp push–FAIL. Kiểm nguyên nhân hệ thống (dependency, fixture, order, contracts, môi trường, consumer, governance) và gom phương án triệt để trong nhiệm vụ được giao. Nếu không đủ môi trường/quyền, trình Owner một blocker và lựa chọn cụ thể; không tạo dự án QA tự phát. Khi sửa quy trình, sửa đúng nguồn canonical và công cụ thực thi, không thêm lời nhắc song song. Không xóa test đang bắt lỗi thật hoặc giấu lỗi dưới nhãn lịch sử.

Khi review/pilot/test/provider hoặc workflow đưa ra ràng buộc ngoài scope, kiểm với Academic/Technical Standard, sửa tại nguồn và ngăn tái diễn; không tự tạo chính sách từ một verdict. Ranh giới giáo dục, chấm điểm và an toàn theo hai chuẩn chuyên môn.

## 5. Hoàn thành, bàn giao, dừng

Kết luận theo kết quả thật: đầu ra, scope, exact commit/snapshot, evidence, phần chưa kiểm, blocker và bước tiếp trong công việc hiện tại. Ghi một checkpoint ngắn trong Issue/PR được giao; không comment lặp khi trạng thái không thay đổi, không tạo báo cáo/ledger riêng để nhân số hồ sơ. Với `NOT_TESTED`, nói đúng chưa test; trạng thái công việc không tự thành permission. Thực hiện quyền phát hành theo Technical §6. Không hỏi lại quyền đã cấp nếu còn hợp lệ và điều kiện đủ; không suy quyền từ verdict, approval design hoặc automation.

Báo Owner bằng tiếng Việt, ngắn, thẳng, có bằng chứng và quyết định cần Owner. Hạn chế yêu cầu Owner nghiệm thu lại phần bất biến; chỉ yêu cầu khi có việc thực sự cần lựa chọn, review độc lập hoặc thiết bị/tài khoản đủ điều kiện không có sẵn. Khi hoàn thành hạng mục, tick và tiếp bước đã giao. Khi đạt điều kiện dừng, dừng; không mở lại audit đã đóng, không đề xuất thêm tính năng chỉ để tiếp tục. Khi bị giới hạn công cụ, hoàn tất phần khả thi, bàn giao đúng điểm và không hứa làm nền. Đo hiệu quả từ sản phẩm hoàn thành, lỗi lặp, thời gian đến PASS, lần CI lại vô ích và mức can thiệp của Owner; dùng dữ liệu hiện có, không tạo báo cáo đo lường hàng ngày.

## 6. Điều hành automation và chuyển đổi

Mọi automation đọc AGENTS và nguồn đang hiệu lực tại thời điểm chạy; dùng cùng nhiệm vụ, checkpoint, quyền và điều kiện dừng. Các lượt authoring/QA không tự đụng nhánh nhau, không tạo full CI/merge/deploy mới nếu không đúng milestone hoặc quyền; không tiếp tục xử lý ticket đã hoàn tất. Prompt không chép lại Master, gate, backlog dài hoặc quyết định lịch sử. Chuyển đổi và đồng bộ theo Technical §7; prompt automation chỉ dẫn tới nguồn canonical hiện hành, không hardcode bản dự thảo.
