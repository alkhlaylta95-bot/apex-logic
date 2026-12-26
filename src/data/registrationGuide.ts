import type { RegistrationRule } from '../types';

export const REGISTRATION_RULES: RegistrationRule[] = [
  {
    id: 'R1',
    article: 'Article 4.1',
    titleEn: 'Prerequisite Passing Grade',
    titleAr: 'درجة النجاح في المتطلب السابق',
    summaryEn: 'Prerequisites must be passed with D or higher. F, W and I do not count.',
    summaryAr: 'يجب اجتياز المتطلبات السابقة بدرجة D أو أعلى. لا تُحتسب F أو W أو I.',
    detailsEn:
      'Before enrolling in any course, every listed prerequisite must appear on the student academic record with a final grade of D or better. Failing grades (F), withdrawals (W), incomplete grades (I), and courses currently in progress (unless exempted by department policy) do not satisfy prerequisites.',
    detailsAr:
      'قبل التسجيل في أي مادة، يجب أن يظهر كل متطلب سابق في السجل الأكاديمي بدرجة نهائية D أو أعلى. علامات الرسوب (F)، الانسحاب (W)، غير المكتمل (I) لا تحقق شرط المتطلب السابق.',
    exampleEn: 'To take Algorithms (CS301), Data Structures (CS201) must be passed with grade D or higher.',
    exampleAr: 'لتسجيل الخوارزميات (CS301)، يجب النجاح في تراكيب البيانات (CS201) بدرجة D أو أعلى.',
    keywords: ['prerequisite', 'grade', 'pass', 'F', 'W', 'I', 'D', 'متطلب سابق', 'رسوب', 'انسحاب'],
  },
  {
    id: 'R2',
    article: 'Article 4.2',
    titleEn: 'Corequisite Enrollment',
    titleAr: 'المتطلب المتزامن',
    summaryEn: 'Corequisites must already be passed or included in the same schedule.',
    summaryAr: 'يجب أن يكون المتطلب المتزامن مجتازاً مسبقاً أو مسجلاً في نفس الجدول.',
    detailsEn:
      'If a course declares a corequisite, the student must either have already passed that corequisite with D or higher, or enroll in both courses within the exact same semester schedule.',
    detailsAr:
      'إذا كان للمادة متطلب متزامن، يجب أن يكون الطالب قد اجتازه بدرجة D أو أعلى، أو أن يدرج المادتين معاً في جدول الفصل ذاته.',
    exampleEn: 'Operating Systems Lab (CS311) requires Operating Systems (CS310) to be passed or taken concurrently.',
    exampleAr: 'مختبر أنظمة التشغيل (CS311) يتطلب اجتياز أنظمة التشغيل (CS310) أو تسجيلها بالتزامن.',
    keywords: ['corequisite', 'concurrent', 'lab', 'same schedule', 'متطلب متزامن', 'مختبر'],
  },
  {
    id: 'R3',
    article: 'Article 5.1',
    titleEn: 'Zero Lecture Overlap',
    titleAr: 'عدم تعارض أوقات المحاضرات',
    summaryEn: 'No overlapping lectures, not even by one minute.',
    summaryAr: 'يُمنع أي تعارض في أوقات المحاضرات حتى لو بدقيقة واحدة.',
    detailsEn:
      'Every selected section in a semester schedule must have strictly non-overlapping meeting intervals on shared days. Back-to-back sections ending at 09:30 and starting at 09:30 are permitted, but 09:30 vs 09:29 is a hard conflict.',
    detailsAr:
      'يجب ألا تتداخل أوقات الشعب المختارة على الإطلاق في الأيام المشتركة. يُسمح بمحاضرات متتالية تنتهي 09:30 وتبدأ 09:30، بينما التداخل بدقيقة واحدة يُعد تعارضاً مرفوضاً.',
    exampleEn: 'Section 01 (Sun/Tue 09:30–11:00) conflicts with Section 02 (Tue 10:59–12:00).',
    exampleAr: 'الشعبة 01 (أحد/ثلاثاء 09:30–11:00) تتعارض مع الشعبة 02 (ثلاثاء 10:59–12:00).',
    keywords: ['conflict', 'overlap', 'time', 'minute', 'تعارض', 'وقت', 'دقيقة'],
  },
  {
    id: 'R4',
    article: 'Article 6.1',
    titleEn: 'Credit Hour Load Limits',
    titleAr: 'الحد الأدنى والأعلى للساعات المعتمدة',
    summaryEn:
      '12–18 credit hours. Probation students can take a maximum of 12. Above 18 and up to 21 requires advisor approval and GPA of at least 3.0.',
    summaryAr:
      'من 12 إلى 18 ساعة معتمدة. طلبة الإنذار الأكاديمي بحد أقصى 12 ساعة. أكثر من 18 وحتى 21 ساعة يتطلب موافقة المرشد ومعدل 3.0 على الأقل.',
    detailsEn:
      'Standard full-time load is strictly between 12 and 18 credit hours. Students on academic probation are capped at 12 credit hours. Overloading between 19 and 21 credit hours is only allowed with a cumulative GPA of 3.00 or higher and written advisor approval.',
    detailsAr:
      'العبء الدراسي الاعتيادي بين 12 و18 ساعة معتمدة. الطلبة تحت الإنذار الأكاديمي لا يتجاوزون 12 ساعة. تجاوز 18 ساعة (حتى 21) يتطلب معدلاً تراكمياً 3.00 فأعلى وموافقة خطية من المرشد الأكاديمي.',
    exampleEn: 'A student with a GPA of 3.00 or higher can request advisor approval for 19–21 credits.',
    exampleAr: 'يمكن للطالب ذي المعدل 3.00 فأعلى طلب موافقة المرشد لتسجيل 19–21 ساعة.',
    keywords: ['credit', 'hours', 'load', 'probation', 'overload', '18', '21', 'GPA', 'ساعات', 'إنذار', 'معدل'],
  },
  {
    id: 'R5',
    article: 'Article 7.2',
    titleEn: 'Available Section Seats',
    titleAr: 'توفر المقاعد الشاغرة',
    summaryEn: 'Sections must have available seats when seat information is provided.',
    summaryAr: 'يجب أن تتوفر مقاعد شاغرة في الشعبة عند توفر بيانات المقاعد.',
    detailsEn:
      'When the uploaded timetable includes seat availability data, any section with 0 remaining seats is excluded from suggested schedules. If seat data is unavailable (blank), the advisor clearly notes that seat capacity could not be verified.',
    detailsAr:
      'عندما يتضمن جدول الشعب بيانات المقاعد المتاحة، تُستبعد الشعب الممتلئة (0 مقاعد) تلقائياً. وإذا كانت بيانات المقاعد غير متوفرة، يُوضح النظام ذلك صراحة.',
    exampleEn: 'A section with 0 remaining seats is excluded; sections with open seats remain selectable.',
    exampleAr: 'الشعبة ذات 0 مقاعد متاحة تُستبعد، وتبقى الشعب المتاحة قابلة للاختيار.',
    keywords: ['seats', 'full', 'capacity', 'waitlist', 'مقاعد', 'شعبة', 'ممتلئ'],
  },
  {
    id: 'R6',
    article: 'Article 3.4',
    titleEn: 'Offered Courses Only',
    titleAr: 'طرح المادة في الفصل الحالي',
    summaryEn: 'Courses must be offered this semester.',
    summaryAr: 'يجب أن تكون المادة مطروحة في هذا الفصل الدراسي.',
    detailsEn:
      'Only courses listed as actively offered in the official semester catalog and timetable may be suggested. Courses not offered this semester remain visible in eligibility checks as ineligible with the reason clearly stated.',
    detailsAr:
      'لا يمكن اقتراح أي مادة غير مطروحة في دليل الفصل أو جدول الشعب المرفوع. تظهر المواد غير المطروحة في صفحة الأهلية كغير مؤهلة مع ذكر السبب.',
    exampleEn: 'A course offered only in Fall is marked ineligible during Spring advising.',
    exampleAr: 'المادة المطروحة في الفصل الأول فقط تظهر غير مؤهلة في الفصل الثاني.',
    keywords: ['offered', 'semester', 'catalog', 'مطروحة', 'فصل', 'دليل'],
  },
  {
    id: 'R7',
    article: 'Article 8.1',
    titleEn: 'Repeating Passed Courses',
    titleAr: 'إعادة المواد الناجح فيها',
    summaryEn: 'Passed courses cannot be repeated unless the grade is below C.',
    summaryAr: 'لا يجوز إعادة المادة الناجح فيها إلا إذا كانت درجتها أقل من C.',
    detailsEn:
      'Students who passed a course with C or higher cannot retake it. Courses passed with C-, D+, or D may be optionally repeated to improve GPA and satisfy major thresholds.',
    detailsAr:
      'لا يُسمح بإعادة أي مادة اجتازها الطالب بدرجة C أو أعلى. يمكن إعادة المواد المجتازة بدرجة C- أو D+ أو D لتحسين المعدل.',
    exampleEn: 'A course passed with D+ may be repeated; a course passed with A- cannot.',
    exampleAr: 'المادة المجتازة بدرجة D+ يمكن إعادتها، أما المجتازة بدرجة A- فلا يمكن إعادتها.',
    keywords: ['repeat', 'retake', 'grade', 'below C', 'إعادة', 'تحسين معدل'],
  },
  {
    id: 'R8',
    article: 'Article 5.3',
    titleEn: 'One Section Per Course',
    titleAr: 'شعبة واحدة لكل مادة',
    summaryEn: 'Only one section per course.',
    summaryAr: 'شعبة واحدة فقط لكل مادة دراسية.',
    detailsEn:
      'A valid schedule may never contain duplicate registrations for the same course code across two different sections. Lab components with separate course codes are treated as distinct courses linked by R2.',
    detailsAr:
      'لا يجوز أن يتضمن الجدول أكثر من شعبة واحدة للمادة نفسها. المختبرات ذات رمز المادة المنفصل تُعامل كمواد مستقلة مرتبطة بالقاعدة R2.',
    exampleEn: 'Selecting Section 01 of a course prevents adding Section 02 of the same course.',
    exampleAr: 'اختيار الشعبة 01 لمادة يمنع إضافة الشعبة 02 للمادة ذاتها.',
    keywords: ['section', 'duplicate', 'one section', 'شعبة', 'تكرار'],
  },
  {
    id: 'R9',
    article: 'Article 6.4',
    titleEn: 'Hard Course Balance Limit',
    titleAr: 'الحد الأعلى للمواد الصعبة',
    summaryEn: 'Maximum two hard courses (difficulty 4 or 5), and one hard course for probation students.',
    summaryAr: 'بحد أقصى مادتان صعبتان (مستوى صعوبة 4 أو 5)، ومادة واحدة فقط لطلبة الإنذار الأكاديمي.',
    detailsEn:
      'To protect student workload and academic performance, every generated schedule includes at most two courses rated difficulty 4 or 5. Students on academic probation are limited to at most one hard course per semester.',
    detailsAr:
      'لحماية العبء الدراسي ومستوى الأداء، يسمح الجدول بحد أقصى مادتين بمستوى صعوبة 4 أو 5. طلبة الإنذار الأكاديمي يُسمح لهم بمادة صعبة واحدة كحد أقصى.',
    exampleEn: 'Combining three courses rated difficulty 4 or 5 in one schedule violates R9.',
    exampleAr: 'جمع ثلاث مواد بمستوى صعوبة 4 أو 5 في جدول واحد يخالف القاعدة R9.',
    keywords: ['hard', 'difficulty', 'probation', 'balance', 'workload', 'صعبة', 'صعوبة', 'ضغط'],
  },
];
