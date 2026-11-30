// core/i18n.js
window.I18N = {
  vi: {
    appSubtitle: "HỆ THỐNG GIÁM SÁT BÁN LẺ",
    regionAll: "Toàn quốc",
    regionNorth: "Miền Bắc",
    regionCentral: "Miền Trung",
    regionSouth: "Miền Nam",
    // Menu
    menu_dashboard: "1. Tổng quan",
    menu_tasks: "2. Việc cần làm",
    menu_kpi: "3. Tiến độ KPI",
    menu_shops: "4. Quản lý cửa hàng",
    menu_sellout: "5. Phân tích Sell-out",
    menu_grading: "6. Phân loại cửa hàng",
    menu_improvement: "7. Kế hoạch cải thiện",
    menu_evidence: "Hiệu quả Giám sát",
    menu_elearning: "9. E-learning & Case Study",
    menu_reports: "10. Báo cáo",
    menu_accounts: "11. Quản lý tài khoản",
    menu_settings: "12. Cài đặt",
    // KPI Cards Dashboard
    kpi_total_shops: "Tổng số cửa hàng",
    kpi_monthly_so: "Tổng Sell-out tháng",
    kpi_mom: "Tăng trưởng MoM",
    kpi_yoy: "Tăng trưởng YoY",
    kpi_good_shops: "Số shop Tốt",
    kpi_avg_shops: "Số shop Trung bình",
    kpi_weak_shops: "Số shop Yếu",
    kpi_support_shops: "Shop cần hỗ trợ",
    kpi_sup_progress: "Tiến độ KPI Giám sát",
    kpi_overdue_tasks: "Công việc quá hạn",
    // Charts
    chart_so_12m: "Xu hướng S.O 12 tháng (Đơn vị: Xe)",
    chart_so_region: "Tỷ trọng S.O theo Khu vực (Bắc - Nam)",
    chart_shop_grade: "Phân bố xếp loại cửa hàng",
    chart_sup_kpi: "Tiến độ KPI từng Giám sát (%)",
    chart_top_growth: "Top Shop Tăng trưởng S.O",
    chart_top_decline: "Top Shop Suy giảm S.O",
    // Chung
    col_dvn: "Mã DVN",
    col_shop_name: "Tên cửa hàng",
    col_region: "Khu vực",
    col_supervisor: "Người phụ trách",
    col_grade: "Xếp loại",
    col_score: "Điểm đánh giá",
    col_action: "Thao tác",
    grade_good: "Tốt",
    grade_avg: "Trung bình",
    grade_weak: "Yếu",
    grade_nodata: "Chưa đủ dữ liệu",
    // Tasks Module
    tm_title: "Quản Trị Công Việc & Lịch Thị Trường",
    tm_subtitle: "Theo dõi giao việc, kế hoạch tuần của Giám sát, nhật ký thăm cửa hàng và đề xuất hỗ trợ từ S.O",
    tm_kpi_total: "Tổng nhiệm vụ",
    tm_kpi_in_progress: "Đang thực hiện",
    tm_kpi_completed: "Hoàn thành",
    tm_kpi_overdue: "Quá hạn",
    tm_kpi_pending: "Chờ phê duyệt",
    tm_kpi_visits: "Chuyến thăm cửa hàng",
    tm_tab_list: "1. Danh sách nhiệm vụ",
    tm_tab_kanban: "2. Kanban",
    tm_tab_plan: "3. Kế hoạch thị trường",
    tm_tab_visit: "4. Chuyến thăm cửa hàng",
    tm_tab_proposal: "5. Đề xuất từ S.O",
    tm_btn_assign: "Giao nhiệm vụ mới",
    tm_btn_self_task: "Tạo việc cá nhân",
    tm_btn_new_plan: "Lập kế hoạch tuần",
    tm_btn_new_visit: "Check-in thăm Shop",
    tm_st_not_started: "Chưa bắt đầu",
    tm_st_in_progress: "Đang thực hiện",
    tm_st_pending: "Chờ phê duyệt",
    tm_st_revision: "Yêu cầu bổ sung",
    tm_st_completed: "Hoàn thành",
    tm_st_cancelled: "Đã hủy",
    tm_pri_high: "Khẩn cấp / Cao",
    tm_pri_medium: "Trung bình",
    tm_pri_low: "Thông thường",
    tm_overdue_tag: "QUÁ HẠN",
    // Efficiency Module
    ef_title: "Phân Tích Hiệu Quả Công Việc Giám Sát",
    ef_subtitle: "Tổng hợp đa chiều từ Tasks, Kế hoạch tuần, Check-in cửa hàng, Xử lý vấn đề (Carry-over) và KPI",
    ef_mode_week: "Theo Tuần",
    ef_mode_month: "Theo Tháng",
    ef_mode_custom: "Khoảng thời gian",
    ef_card_due: "Tổng việc đến hạn",
    ef_card_ontime: "Tỷ lệ đúng hạn",
    ef_card_visits: "Lượt thăm / Số DVN",
    ef_card_issues: "Phát hiện / Đã xử lý",
    ef_card_backlog: "Tồn đọng (Lũy kế)",
    ef_card_weak_supported: "Shop yếu đã hỗ trợ",
    ef_col_sup: "1. Giám sát",
    ef_col_region: "2. Khu vực",
    ef_col_due: "3. Tổng CV đến hạn",
    ef_col_completed: "4. CV hoàn thành",
    ef_col_ontime: "5. Tỷ lệ đúng hạn",
    ef_col_visits: "6. Lượt thăm CH",
    ef_col_unique_dvn: "7. Số mã DVN đã thăm",
    ef_col_issues_found: "8. Vấn đề phát hiện",
    ef_col_issues_resolved: "9. Vấn đề đã xử lý",
    ef_col_issues_backlog: "10. Vấn đề tồn đọng",
    ef_col_weak_shops: "11. Shop yếu đã hỗ trợ",
    ef_col_kpi_eval: "12. Đánh giá KPI",
    ef_nodata: "Chưa đủ dữ liệu",
    ef_verified: "Đã xác minh",
    ef_proposed_only: "Mới đề xuất giải pháp",
    ef_carried_over: "Tồn đọng từ kỳ trước"
  },
  zh: {
    appSubtitle: "雅迪零售督导管理系统",
    regionAll: "全国",
    regionNorth: "北部区域",
    regionCentral: "中部区域",
    regionSouth: "南部区域",
    // Menu
    menu_dashboard: "1. 全局总览",
    menu_tasks: "2. 待办任务",
    menu_kpi: "3. KPI 进度",
    menu_shops: "4. 门店管理",
    menu_sellout: "5. Sell-out 销量分析",
    menu_grading: "6. 门店人员管理",
    menu_improvement: "7. 门店改善计划",
    menu_evidence: "监督绩效分析",
    menu_elearning: "9. E-learning 与案例",
    menu_reports: "10. 报表中心",
    menu_accounts: "11. 账号权限管理",
    menu_settings: "12. 系统设置",
    // KPI Cards Dashboard
    kpi_total_shops: "门店总数",
    kpi_monthly_so: "本月总 Sell-out",
    kpi_mom: "MoM 环比增长",
    kpi_yoy: "YoY 同比增长",
    kpi_good_shops: "优秀门店数",
    kpi_avg_shops: "中等门店数",
    kpi_weak_shops: "薄弱门店数",
    kpi_support_shops: "需帮扶门店",
    kpi_sup_progress: "督导 KPI 达成率",
    kpi_overdue_tasks: "逾期任务数",
    // Charts
    chart_so_12m: "12个月 S.O 销量趋势 (单位: 台)",
    chart_so_region: "北-南区域 S.O 占比",
    chart_shop_grade: "门店等级分布",
    chart_sup_kpi: "各督导 KPI 完成进度 (%)",
    chart_top_growth: "Top S.O 增长门店",
    chart_top_decline: "Top S.O 下滑门店",
    // Chung
    col_dvn: "DVN 编码",
    col_shop_name: "门店名称",
    col_region: "所属区域",
    col_supervisor: "负责督导",
    col_grade: "门店评级",
    col_score: "综合评分",
    col_action: "操作",
    grade_good: "优秀",
    grade_avg: "中等",
    grade_weak: "薄弱",
    grade_nodata: "数据不足",
    // Tasks Module
    tm_title: "督导任务与市场周计划管理",
    tm_subtitle: "任务派发、督导周工作计划、门店巡访记录及 S.O 帮扶建议",
    tm_kpi_total: "总任务数",
    tm_kpi_in_progress: "进行中",
    tm_kpi_completed: "已完成",
    tm_kpi_overdue: "已逾期",
    tm_kpi_pending: "待审批",
    tm_kpi_visits: "门店巡访数",
    tm_tab_list: "1. 任务列表",
    tm_tab_kanban: "2. 看板视图 (Kanban)",
    tm_tab_plan: "3. 市场周计划",
    tm_tab_visit: "4. 门店巡访打卡",
    tm_tab_proposal: "5. S.O 异常门店建议",
    tm_btn_assign: "派发新任务",
    tm_btn_self_task: "创建个人任务",
    tm_btn_new_plan: "填写周计划",
    tm_btn_new_visit: "提交巡店打卡",
    tm_st_not_started: "未开始",
    tm_st_in_progress: "进行中",
    tm_st_pending: "待审批",
    tm_st_revision: "需补充修改",
    tm_st_completed: "已完成",
    tm_st_cancelled: "已取消",
    tm_pri_high: "高优先级 / 紧急",
    tm_pri_medium: "中优先级",
    tm_pri_low: "常规",
    tm_overdue_tag: "已逾期",
    // Efficiency Module
    ef_title: "督导工作绩效深度分析",
    ef_subtitle: "多维汇总：待办任务、门店巡访、问题闭环追踪（含跨期遗留）与 KPI 达成",
    ef_mode_week: "按周统计",
    ef_mode_month: "按月统计",
    ef_mode_custom: "自定义周期",
    ef_card_due: "到期任务总数",
    ef_card_ontime: "按时完成率",
    ef_card_visits: "巡访次数 / 唯一 DVN",
    ef_card_issues: "发现问题 / 已解决",
    ef_card_backlog: "未闭环遗留问题",
    ef_card_weak_supported: "已帮扶薄弱门店",
    ef_col_sup: "1. 负责督导",
    ef_col_region: "2. 所属区域",
    ef_col_due: "3. 到期任务数",
    ef_col_completed: "4. 已完成任务",
    ef_col_ontime: "5. 按时完成率",
    ef_col_visits: "6. 门店巡访次数",
    ef_col_unique_dvn: "7. 覆盖唯一 DVN 数",
    ef_col_issues_found: "8. 发现问题数",
    ef_col_issues_resolved: "9. 已处理问题数",
    ef_col_issues_backlog: "10. 遗留未闭环数",
    ef_col_weak_shops: "11. 已帮扶薄弱店",
    ef_col_kpi_eval: "12. KPI 综合评估",
    ef_nodata: "数据不足",
    ef_verified: "已核实闭环",
    ef_proposed_only: "已提方案待验证",
    ef_carried_over: "上期遗留未结"
  }
};

window.t = function(key) {
  const lang = window.AppState?.lang || 'vi';
  return (window.I18N[lang] && window.I18N[lang][key]) ? window.I18N[lang][key] : key;
};

// =========================================================================
// BỘ DỊCH TỰ ĐỘNG TOÀN BỘ TIÊU ĐỀ & GIAO DIỆN SANG TIẾNG TRUNG (VN <-> 中文)
// Giữ nguyên các thuật ngữ: S.O, Sell-in, Sell-out, KPI, DVN, MoM, YoY
// =========================================================================
window.I18NAutoTranslator = {
  // Danh sách cụm từ Việt -> Trung (tự động sắp xếp từ dài đến ngắn khi chạy)
  phrases: [
    // 1. Sidebar & Header chung
    ["TỔNG QUAN & CÔNG VIỆC", "总览与工作"],
    ["KPI THÁNG", "月度 KPI"],
    ["SỐ LIỆU", "数据中心"],
    ["GIAO DIỆN ADMIN", "管理员界面"],
    ["Danh sách Shop", "门店列表"],
    ["Đăng Xuất Tài Khoản", "退出登录"],
    ["Quản Trị Viên", "管理员"],
    ["Admin (Toàn quốc)", "Admin (全国)"],
    ["Toàn bộ Shop (Toàn quốc)", "全部门店 (全国)"],
    ["Khu vực Miền Bắc", "北部区域"],
    ["Khu vực Miền Nam", "南部区域"],
    ["Giám đốc Khu vực", "区域总监"],
    ["Giám sát Bán lẻ", "零售督导"],
    ["Nhân viên Kinh doanh", "销售人员"],
    ["Bộ lọc", "筛选"],
    ["Đặt lại lọc", "重置筛选"],
    ["Đặt lại", "重置"],
    ["Xóa lọc", "清除筛选"],
    ["Toàn quốc", "全国"],
    ["Miền Bắc", "北部"],
    ["Miền Nam", "南部"],

    // 2. Module 8: Biểu đồ S.O & Biểu đồ Tròn Cơ cấu sản phẩm
    ["Biểu Đồ So Sánh Sản Lượng Sell-Out & Tăng Trưởng Cùng Kỳ (YoY)", "Sell-out 销量对比与同比增长 (YoY) 图表"],
    ["So sánh trực tiếp sản lượng Sell-out 12 tháng giữa", "12个月 Sell-out 销量直接对比"],
    ["BIỂU ĐỒ 3D SO SÁNH S.O 12 THÁNG", "12个月 S.O 3D 对比柱状图"],
    ["Bảng Số Liệu Chi Tiết 12 Tháng & Tổng S.O Các Năm", "12个月及各年度 S.O 详细数据表"],
    ["Biểu Đồ Tròn Cơ Cấu Sản Phẩm", "产品结构饼图"],
    ["Chi Tiết Cơ Cấu Dòng Xe Theo Từng Cửa Hàng", "各门店车型结构明细"],
    ["Bấm vào Mã DVN để xem riêng Biểu đồ Tròn của cửa hàng đó", "点击 DVN 编码查看该门店独立产品结构饼图"],
    ["Giữ nguyên tên phiên bản trước dấu ngoặc, tự động gộp không phân biệt hoa/thường", "保留括号前车型版本名称，自动忽略大小写合并"],
    ["Mỗi tháng hiển thị 2 cột 3D riêng biệt:", "每月显示2根独立3D柱子:"],
    ["kèm huy hiệu % YoY nổi rõ phía trên đường xu hướng", "并在趋势线上方标注 YoY 增长百分比"],
    ["Hiển thị đầy đủ các năm có dữ liệu thực tế, chênh lệch số xe (+/-) và tỷ lệ % tăng trưởng cùng kỳ (YoY)", "完整展示各年实际数据、销量差额 (+/-) 及 YoY 同比增长率"],
    ["Các năm có dữ liệu hệ thống:", "系统已有数据年份:"],
    ["Phóng To Trình Bày Đại Lý", "全屏演示 (代理商展示)"],
    ["CHẾ ĐỘ TRÌNH CHIẾU ĐẠI LÝ", "代理商演示模式"],
    ["Thu Nhỏ (Đóng)", "退出全屏"],
    ["CHÊNH LỆCH XE CÙNG KỲ", "同期销量差额"],
    ["TỶ LỆ TĂNG TRƯỞNG CÙNG KỲ (YoY)", "同比增长率 (YoY)"],
    ["Tính trên", "统计基于"],
    ["tháng có đủ dữ liệu cả 2 năm", "个月双年完整数据"],
    ["Lũy kế cùng kỳ:", "同期累计:"],
    ["Cùng kỳ", "同期"],
    ["tháng có đối chiếu:", "个月对比数据:"],
    ["TỔNG S.O NĂM", "年度总 S.O"],
    ["Cột Cam 3D", "3D 橙柱"],
    ["Cột Xanh 3D", "3D 蓝柱"],
    ["Đường xu hướng", "趋势线"],
    ["ĐƠN VỊ: XE", "单位: 台"],
    ["Chỉ Tiêu / Năm Dữ Liệu", "指标 / 数据年份"],
    ["Sản lượng S.O Năm", "年度 S.O 销量"],
    ["Tăng trưởng YoY", "YoY 同比增长"],
    ["Chênh lệch", "差额"],
    ["TỔNG NĂM", "年度总计"],
    ["TỔNG SẢN LƯỢNG", "总销量"],
    ["Thứ hạng & Tên sản phẩm (Rút gọn)", "排名与产品型号 (简称)"],
    ["Số lượng & Tỷ trọng (%)", "数量与占比 (%)"],
    ["Top 3 Dòng Xe Chủ Lực", "Top 3 主力车型"],
    ["Biểu đồ tỷ trọng", "占比图表"],
    ["phiên bản xe", "款车型版本"],
    ["Tổng Xe", "总台数"],
    ["Cả Năm", "全年"],
    ["Đồng bộ:", "同步时间:"],
    ["Phạm vi:", "范围:"],
    ["Đang xem:", "当前查看:"],
    ["Toàn bộ phạm vi", "全部范围"],
    ["Năm chính:", "主年份:"],
    ["Phóng to", "放大"],
    ["Khu Vực (区域)", "负责区域"],
    ["Giám Đốc Khu Vực", "区域总监"],
    ["Nhân Viên Sale", "销售人员 (Sale)"],
    ["Chọn Cửa Hàng", "选择门店"],
    ["Tìm Nhanh DVN / Tên", "快速搜索 DVN / 名称"],
    ["Tất cả Khu vực", "全部区域"],
    ["Tất cả Giám đốc", "全部总监"],
    ["Tất cả Sale", "全部销售"],
    ["Tất cả Shop trong nhóm", "组内全部门店"],
    ["Gõ mã DVN hoặc tên đại lý...", "输入 DVN 编码或门店名称..."],

    // 3. Module 9: Quản lý nhân sự (shops.module.js)
    ["Hệ Thống Quản Trị Cơ Cấu Nhân Sự Cửa Hàng Theo Tháng", "门店月度人员结构管理系统"],
    ["Quản lý nhân sự 3 nhóm tuổi (18–22, 23–27, ≥28 tuổi), biến động tuyển mới/nghỉ việc và đối chiếu năng suất Sell-out theo mã DVN", "按 DVN 编码管理门店3个年龄段人员结构 (18–22、23–27、≥28岁)、入离职变动及 Sell-out 人效对比"],
    ["Chỉ cho phép nhập số nguyên không âm. Dữ liệu mỗi tháng được lưu độc lập và ghi nhận đầy đủ lịch sử người chỉnh sửa.", "仅允许输入非负整数。每月数据独立保存并完整记录修改历史。"],
    ["Bảng Nhập Cơ Cấu Nhân Sự Cửa Hàng", "门店人员结构录入表"],
    ["Bảng Thống Kê Cơ Cấu Độ Tuổi & Biến Động Nhân Sự", "人员年龄结构与变动统计表"],
    ["Biểu Đồ Biến Động Tổng Nhân Sự & Cơ Cấu Độ Tuổi 12 Tháng", "12个月总人数变动与年龄结构图表"],
    ["Biểu Đồ Xu Hướng Tổng Nhân Sự & Sản Lượng S.O 12 Tháng", "12个月总人数与 S.O 销量趋势图"],
    ["Bảng Đối Chiếu Nhân Sự & Doanh Số S.O Theo 12 Tháng", "12个月人员与 S.O 销量对比表"],
    ["1. Nhập Nhân Sự Theo Tháng", "1. 按月录入人员"],
    ["2. Bảng Thống Kê Cơ Cấu Nhân Sự", "2. 人员结构统计表"],
    ["3. Biểu Đồ Biến Động 12 Tháng & Độ Tuổi", "3. 12个月变动与年龄图表"],
    ["4. Đối Chiếu Nhân Sự vs Doanh Số S.O", "4. 人员与 S.O 销量对比"],
    ["Sao Chép Dữ Liệu Tháng Trước", "复制上月数据"],
    ["Lưu Dữ Liệu Tháng", "保存本月数据"],
    ["Xuất Excel Mẫu", "导出 Excel 模板"],
    ["Import Excel", "导入 Excel"],
    ["Xuất Báo Cáo Lọc", "导出筛选报表"],
    ["TIẾN ĐỘ CẬP NHẬT", "更新进度"],
    ["TỔNG NHÂN SỰ HIỆN TẠI", "当前总人数"],
    ["CƠ CẤU 3 NHÓM TUỔI", "3个年龄段结构"],
    ["SO VỚI THÁNG TRƯỚC", "环比上月"],
    ["BIẾN ĐỘNG TRONG THÁNG", "本月人员变动"],
    ["NĂNG SUẤT S.O / NHÂN SỰ", "人效 (S.O / 人)"],
    ["Tuyển mới vào / Nghỉ việc", "新入职 / 离职"],
    ["Đối chiếu trên", "对比范围"],
    ["Tổng S.O lọc:", "筛选总 S.O:"],
    ["Đang hiển thị:", "当前显示:"],
    ["Khu Vực / Nhân Sự Phụ Trách", "区域 / 负责人员"],
    ["Cập Nhật / Lịch Sử", "更新 / 历史"],
    ["Trạng Thái Nhập", "录入状态"],
    ["Tìm Nhanh DVN/Tên", "快速搜索 DVN/名称"],
    ["Gõ mã DVN, tên shop...", "输入 DVN 编码、门店名..."],
    ["Sale Phụ Trách", "负责销售"],
    ["Giám Đốc KV", "区域总监"],
    ["Tất cả GĐKV", "全部区域总监"],
    ["Tất cả KV", "全部区域"],
    ["Tất cả GS", "全部督导"],
    ["Tất cả Shop", "全部门店"],
    ["Mọi trạng thái", "全部状态"],
    ["Đã cập nhật", "已更新"],
    ["Chưa cập nhật", "未更新"],
    ["Chưa CN", "未更新"],
    ["Chưa đủ DL", "数据不足"],
    ["Chưa đủ dữ liệu", "数据不足"],
    ["Tháng Trước", "上月"],
    ["18–22 Tuổi", "18–22岁"],
    ["23–27 Tuổi", "23–27岁"],
    ["≥ 28 Tuổi", "≥ 28岁"],
    ["TỔNG NS", "总人数"],
    ["Mới Vào (+)", "新入职 (+)"],
    ["Nghỉ Việc (-)", "离职 (-)"],

    // 4. Module 7 (Sell-out) & Module 12 (Admin Shops) & Dashboard
    ["Quản Trị Hệ Thống Cửa Hàng, Sell-Out & Cơ Cấu Sản Phẩm", "门店、Sell-out 与产品结构管理系统"],
    ["Báo Cáo Tổng Hợp Sell-Out", "Sell-out 综合分析报表"],
    ["Chi Tiết Sản Lượng Từng Cửa Hàng", "各门店销量明细"],
    ["Xuất Excel Phân Tích", "导出分析 Excel"],
    ["TỶ TRỌNG S.O THEO MIỀN (BẮC - NAM)", "北-南区域 S.O 占比"],
    ["SẢN LƯỢNG S.O THEO GIÁM SÁT", "各督导 S.O 销量排名"],
    ["Top 15 Shop Biến Động S.O", "Top 15 S.O 变动门店"],
    ["Top Tăng Trưởng", "增长榜"],
    ["Top Suy Giảm", "下滑榜"],
    ["Theo Khu vực", "按区域"],
    ["Theo GĐ Khu vực", "按区域总监"],
    ["Theo Giám sát", "按督导"],
    ["Theo Sale", "按销售"],
    ["Mã DVN", "DVN 编码"],
    ["Tên Đại Lý", "门店名称"],
    ["Tên Cửa Hàng", "门店名称"],
    ["Cửa Hàng", "门店"],
    ["cửa hàng", "家门店"],
    ["Giám Sát", "督导"],
    ["Khu Vực", "区域"],
    ["Trung bình:", "平均:"],
    ["Từ:", "从:"],
    ["Đến:", "至:"],
    ["Lưu", "保存"],
    ["KHÁC", "其他"]
  ],

  _sortedRegexes: null,

  getSortedRegexes() {
    if (this._sortedRegexes) return this._sortedRegexes;
    const sorted = [...this.phrases].sort((a, b) => b[0].length - a[0].length);
    this._sortedRegexes = sorted.map(([vi, zh]) => {
      const escaped = vi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return { regex: new RegExp(escaped, 'gi'), zh };
    });
    return this._sortedRegexes;
  },

  translateText(text) {
    if (!text || !text.trim()) return text;
    let out = text;

    // 1. Dịch định dạng Tháng/Năm tự nhiên sang tiếng Trung
    out = out.replace(/Tháng\s*(\d{1,2})\/(\d{4})/gi, '$2年$1月');
    out = out.replace(/Tháng\s*(\d{1,2})/gi, '$1月');
    out = out.replace(/Năm\s*(\d{4})/gi, '$1年');

    // 2. Dịch cụm từ theo từ điển (ưu tiên cụm dài trước)
    const list = this.getSortedRegexes();
    for (let i = 0; i < list.length; i++) {
      if (list[i].regex.test(out)) {
        list[i].regex.lastIndex = 0;
        out = out.replace(list[i].regex, list[i].zh);
      }
    }

    // 3. Dịch đơn vị ngắn (xe -> 台, người -> 人)
    out = out.replace(/(\d[\d.,]*)\s*xe\b/gi, '$1 台');
    out = out.replace(/\bxe\/shop\b/gi, '台/店');
    out = out.replace(/\bxe\/ng\b/gi, '台/人');
    out = out.replace(/\bng\/shop\b/gi, '人/店');
    out = out.replace(/(\d[\d.,]*)\s*người\b/gi, '$1 人');

    return out;
  },

  apply(rootEl = document.body) {
    if (!rootEl) return;
    const isZh = window.AppState?.lang === 'zh';

    // 1. Duyệt toàn bộ Text Nodes (bao gồm cả thẻ SVG text)
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parentTag = node.parentElement?.tagName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE') return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      nodes.push(current);
    }

    nodes.forEach(node => {
      if (isZh) {
        if (node._origViText === undefined) {
          node._origViText = node.nodeValue;
        }
        const translated = this.translateText(node._origViText);
        if (translated !== node.nodeValue) {
          node.nodeValue = translated;
        }
      } else if (node._origViText !== undefined) {
        if (node.nodeValue !== node._origViText) {
          node.nodeValue = node._origViText;
        }
      }
    });

    // 2. Dịch placeholder của các ô tìm kiếm Input
    rootEl.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      if (isZh) {
        if (el.dataset.origViPlaceholder === undefined) {
          el.dataset.origViPlaceholder = el.placeholder;
        }
        el.placeholder = this.translateText(el.dataset.origViPlaceholder);
      } else if (el.dataset.origViPlaceholder !== undefined) {
        el.placeholder = el.dataset.origViPlaceholder;
      }
    });
  },

  installAppHooks() {
    if (!window.App || window.App._hookedI18NAutoZh) return;

    const wrapMethod = (methodName) => {
      if (typeof window.App[methodName] !== 'function') return;
      const orig = window.App[methodName].bind(window.App);
      window.App[methodName] = (...args) => {
        const res = orig(...args);
        if (window.AppState?.lang === 'zh' || methodName === 'toggleLang') {
          setTimeout(() => window.I18NAutoTranslator.apply(document.body), 0);
        }
        return res;
      };
    };

    wrapMethod('renderCurrentModule');
    wrapMethod('renderSidebar');
    wrapMethod('toggleLang');
    wrapMethod('applyRoleAndRegionLock');

    window.App._hookedI18NAutoZh = true;
    if (window.AppState?.lang === 'zh') {
      setTimeout(() => window.I18NAutoTranslator.apply(document.body), 50);
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  window.I18NAutoTranslator.installAppHooks();
});