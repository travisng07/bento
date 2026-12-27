window.Bento = window.Bento || {};

(function () {
  function isoOffset(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  window.Bento.FRAMEWORKS = [
    {
      id: 'cornell',
      name: 'Cornell Note',
      scope: 'general',
      category: 'Mẫu chung',
      description: 'Chia cột Từ khóa, Nội dung chính, Tóm tắt và Hành động.',
      kind: 'grid',
      cells: [
        { label: 'Cues / Từ khóa & Câu hỏi', placeholder: 'Các khái niệm trọng tâm, câu hỏi ôn tập...' },
        { label: 'Notes / Nội dung bài giảng', placeholder: 'Ý chính, ví dụ minh họa, sơ đồ lập luận...' },
        { label: 'Summary / Tóm tắt cốt lõi', placeholder: 'Đúc kết 2-3 câu quan trọng nhất sau buổi học...' },
        { label: 'Action / Việc cần xem lại', placeholder: 'Tài liệu đọc thêm, bài tập liên quan...' }
      ]
    },
    {
      id: 'lecture',
      name: 'Ghi chú bài giảng',
      scope: 'general',
      category: 'Mẫu chung',
      description: 'Cấu trúc chuẩn cho buổi học: Mục tiêu, Nội dung chính và Câu hỏi.',
      kind: 'blocks',
      blocks: [
        { type: 'h2', text: 'Mục tiêu buổi học' },
        { type: 'bullet', text: 'Khái niệm trọng tâm 1...' },
        { type: 'h2', text: 'Nội dung chính' },
        { type: 'p', text: 'Ghi chép lập luận, ví dụ từ giảng viên...' },
        { type: 'callout', text: 'Điểm cần nhớ / Câu hỏi ôn tập cuối giờ' }
      ]
    },
    {
      id: 'checklist',
      name: 'Checklist công việc',
      scope: 'general',
      category: 'Mẫu chung',
      description: 'Danh sách đầu việc có ô tick hoàn thành cho bài tập hoặc dự án.',
      kind: 'blocks',
      blocks: [
        { type: 'h2', text: 'Danh sách đầu việc' },
        { type: 'todo', checked: false, text: 'Nghiên cứu tài liệu nền tảng' },
        { type: 'todo', checked: false, text: 'Lập dàn ý chi tiết' },
        { type: 'todo', checked: false, text: 'Rà soát & hoàn thiện bản nộp' }
      ]
    },
    {
      id: 'swot',
      name: 'SWOT Analysis',
      scope: 'pr',
      category: 'PR & Chiến lược',
      description: 'Phân tích Điểm mạnh, Điểm yếu, Cơ hội và Thách thức.',
      kind: 'grid',
      cells: [
        { label: 'Strengths (Điểm mạnh)', placeholder: 'Lợi thế nội tại, uy tín thương hiệu, nguồn lực...' },
        { label: 'Weaknesses (Điểm yếu)', placeholder: 'Hạn chế nguồn lực, lỗ hổng truyền thông...' },
        { label: 'Opportunities (Cơ hội)', placeholder: 'Xu hướng thị trường, tệp công chúng mới...' },
        { label: 'Threats (Thách thức)', placeholder: 'Đối thủ, rủi ro khủng hoảng, thay đổi chính sách...' }
      ]
    },
    {
      id: 'rpie',
      name: 'RPIE Model',
      scope: 'pr',
      category: 'PR Campaign',
      description: 'Quy trình 4 bước lập kế hoạch PR: Research, Planning, Implementation, Evaluation.',
      kind: 'grid',
      cells: [
        { label: 'Research (Nghiên cứu)', placeholder: 'Vấn đề truyền thông, insight công chúng mục tiêu...' },
        { label: 'Planning (Lập kế hoạch)', placeholder: 'Mục tiêu SMART, thông điệp chủ đạo, ngân sách...' },
        { label: 'Implementation (Thực thi)', placeholder: 'Kênh triển khai, timeline, thông cáo báo chí, sự kiện...' },
        { label: 'Evaluation (Đánh giá)', placeholder: 'Chỉ số đo lường KPI, SOV, sentiment, ROI...' }
      ]
    },
    {
      id: 'peso',
      name: 'PESO Model',
      scope: 'pr',
      category: 'Media Strategy',
      description: 'Phân bổ kênh truyền thông tích hợp: Paid, Earned, Shared và Owned Media.',
      kind: 'grid',
      cells: [
        { label: 'Paid Media (Trả phí)', placeholder: 'KOL/KOC booking, Social Ads, PR bài báo trả phí...' },
        { label: 'Earned Media (Lan truyền)', placeholder: 'Báo chí tự nhiên, phỏng vấn, word-of-mouth...' },
        { label: 'Shared Media (Chia sẻ)', placeholder: 'Mạng xã hội, cộng đồng, UGC từ người dùng...' },
        { label: 'Owned Media (Sở hữu)', placeholder: 'Website, Fanpage, Newsletter, Blog chính thức...' }
      ]
    },
    {
      id: 'scct',
      name: 'SCCT (Crisis)',
      scope: 'pr',
      category: 'Quản trị Khủng hoảng',
      description: 'Phân loại khủng hoảng & chiến lược phản hồi theo Situational Crisis Communication Theory.',
      kind: 'grid',
      cells: [
        { label: 'Nhóm khủng hoảng', placeholder: 'Victim (Nạn nhân) / Accidental (Sự cố) / Preventable (Có thể phòng tránh)...' },
        { label: 'Lịch sử & Danh tiếng', placeholder: 'Tiền sử khủng hoảng trước đó và mức độ thiện cảm hiện tại...' },
        { label: 'Chiến lược phản hồi', placeholder: 'Deny / Diminish / Rebuild (Xin lỗi, bồi thường) / Bolstering...' },
        { label: 'Hành động khẩn cấp', placeholder: 'Thông cáo báo chí, người phát ngôn, kênh cập nhật chính thức...' }
      ]
    }
  ];

  window.Bento.MAJOR_COLORS = [
    '#790B13', // Deep Burgundy (Default)
    '#1D4ED8', // Editorial Cobalt
    '#0F766E', // Matcha / Teal
    '#B45309', // Warm Amber
    '#6D28D9', // Plum Violet
    '#374151'  // Charcoal Slate
  ];

  window.Bento.MAJOR_ICONS = ['📣', '⚖️', '💻', '📊', '🎨', '🧬', '🏛️', '📚'];

  // Khung giờ chuẩn Đại học Văn Lang (dễ chỉnh sửa)
  window.Bento.VLU_PERIODS = {
    1:  { start: '07:00', end: '07:45', shift: 'Ca 1', session: 'Sáng' },
    2:  { start: '07:50', end: '08:35', shift: 'Ca 1', session: 'Sáng' },
    3:  { start: '08:40', end: '09:25', shift: 'Ca 1', session: 'Sáng' },
    4:  { start: '09:35', end: '10:20', shift: 'Ca 2', session: 'Sáng' },
    5:  { start: '10:25', end: '11:10', shift: 'Ca 2', session: 'Sáng' },
    6:  { start: '11:15', end: '12:00', shift: 'Ca 2', session: 'Sáng' },
    7:  { start: '13:00', end: '13:45', shift: 'Ca 3', session: 'Chiều' },
    8:  { start: '13:50', end: '14:35', shift: 'Ca 3', session: 'Chiều' },
    9:  { start: '14:40', end: '15:25', shift: 'Ca 3', session: 'Chiều' },
    10: { start: '15:35', end: '16:20', shift: 'Ca 4', session: 'Chiều' },
    11: { start: '16:25', end: '17:10', shift: 'Ca 4', session: 'Chiều' },
    12: { start: '17:15', end: '18:00', shift: 'Ca 4', session: 'Chiều' },
    13: { start: '18:05', end: '18:50', shift: 'Ca 5', session: 'Tối' },
    14: { start: '18:50', end: '19:35', shift: 'Ca 5', session: 'Tối' },
    15: { start: '19:35', end: '20:20', shift: 'Ca 5', session: 'Tối' },
    16: { start: '20:25', end: '21:10', shift: 'Ca 5', session: 'Tối' }
  };

  window.Bento.VLU_SHIFTS = [
    { id: 'ca1', label: 'Ca 1', sub: 'Sáng', start: 1, end: 3 },
    { id: 'ca2', label: 'Ca 2', sub: 'Sáng', start: 4, end: 6 },
    { id: 'ca3', label: 'Ca 3', sub: 'Chiều', start: 7, end: 9 },
    { id: 'ca4', label: 'Ca 4', sub: 'Chiều', start: 10, end: 12 },
    { id: 'ca5', label: 'Ca 5', sub: 'Tối', start: 13, end: 16 }
  ];

  window.Bento.createDefaultData = function () {
    return {
      theme: 'light',
      leftCollapsed: false,
      showSunday: false,
      activeView: 'dashboard',
      activeMajorId: 'major-pr',
      activeNoteId: null,

      majors: [
        {
          id: 'major-pr',
          name: 'Quan hệ công chúng (PR)',
          icon: '📣',
          color: '#790B13'
        }
      ],

      courses: [],
      notes: [],
      tasks: [],

      caseStudies: [
        {
          id: 'cs-1',
          majorId: 'major-pr',
          title: 'Vinamilk Rebrand 2023 — "Táo bạo, quyết tâm, luôn là chính mình"',
          brand: 'Vinamilk',
          industry: 'FMCG',
          status: 'Đã hoàn thành',
          gradient: 'linear-gradient(135deg, #0F3D8A 0%, #1D4ED8 100%)',
          summary: 'Cuộc lột xác nhận diện thương hiệu gây bão mạng xã hội, kết hợp Shared Media (tạo avatar tên riêng) và Earned Media cực mạnh.',
          takeaways: 'Tận dụng cá nhân hóa (UGC) để biến mỗi người dùng thành một kênh truyền thông tự nhiên, tạo độ phủ khổng lồ với chi phí tối ưu.'
        },
        {
          id: 'cs-2',
          majorId: 'major-pr',
          title: 'Biti’s Hunter — "Đi để trở về" (Seasonal PR & Music Marketing)',
          brand: 'Biti’s Hunter',
          industry: 'Thời trang / Bán lẻ',
          status: 'Đã hoàn thành',
          gradient: 'linear-gradient(135deg, #790B13 0%, #B91C1C 100%)',
          summary: 'Chuỗi chiến dịch Tết khai thác cuộc tranh luận "Đi hay Ở" của người trẻ, định vị lại thương hiệu Việt lâu đời.',
          takeaways: 'Tìm được tension xã hội (social tension) đúng thời điểm và chuyển hóa thành thông điệp văn hóa tích cực.'
        },
        {
          id: 'cs-3',
          majorId: 'major-pr',
          title: 'Pepsi & Kendall Jenner — Bài học về thông điệp nhạy cảm',
          brand: 'Pepsi',
          industry: 'Đồ uống',
          status: 'Đang phân tích',
          gradient: 'linear-gradient(135deg, #1E293B 0%, #475569 100%)',
          summary: 'TVC bị chỉ trích nặng nề vì tầm thường hóa phong trào biểu tình xã hội; Pepsi buộc phải rút quảng cáo và xin lỗi trong 24h.',
          takeaways: 'Kiểm duyệt đa chiều (cultural sensitivity check) trước khi phát hành và phản ứng thu hồi nhanh chóng khi khủng hoảng nổ ra.'
        },
        {
          id: 'cs-4',
          majorId: 'major-pr',
          title: 'Patagonia — "Don’t Buy This Jacket" & Brand Activism',
          brand: 'Patagonia',
          industry: 'Bền vững / Thời trang',
          status: 'Tham khảo',
          gradient: 'linear-gradient(135deg, #065F46 0%, #0D9488 100%)',
          summary: 'Chiến dịch Black Friday ngược dòng kêu gọi tiêu dùng có trách nhiệm, củng cố niềm tin tuyệt đối vào giá trị cốt lõi.',
          takeaways: 'PR bền vững chỉ hiệu quả khi hành động thực tế của doanh nghiệp nhất quán với tuyên ngôn thương hiệu.'
        }
      ],

      schedules: []
    };
  };
})();
