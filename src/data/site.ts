import type { ImageMetadata } from 'astro';
import type { L } from '../i18n';
import logo from '../assets/logo.png';
import fcard1 from '../assets/fcard/screenshot.png';
import fcard2 from '../assets/fcard/func_focus.png';
import fcard3 from '../assets/fcard/graph_focus.png';
import vaIcon from '../assets/visualall/icon.png';
import fish1 from '../assets/fishatch/cover.png';
import fish2 from '../assets/fishatch/green.png';
import fish3 from '../assets/fishatch/black.png';
import fish4 from '../assets/fishatch/update.png';
import str1 from '../assets/stranectera/cover.png';
import str2 from '../assets/stranectera/ingame.png';
import str3 from '../assets/stranectera/ingame2.png';
import str4 from '../assets/stranectera/update.png';
import eiu from '../assets/eiu/eiu.png';
import mb1 from '../assets/eiu/Mb1.png';
import mb2 from '../assets/eiu/Mb2.png';
import mb3 from '../assets/eiu/Mb3.png';
import img1 from '../assets/img/img1.jpg';
import img2 from '../assets/img/img2.jpg';
import img3 from '../assets/img/img3.jpg';

export { logo };

export const site = {
  name: { en: 'Thai Thanh Nguyen', vi: 'Thái Thành Nguyên' } as L,
  role: { en: 'Software Engineer', vi: 'Kỹ sư phần mềm' } as L,
  tagline: { en: 'I build systems that are simple — and quietly artistic.', vi: 'Tôi xây dựng những hệ thống đơn giản và giàu tính nghệ thuật.' } as L,
  about: {
    en: "Hi, I'm Thanh Nguyen, a K13 student at Eastern International University (EIU). I'm on my way to becoming a software engineer who cares about the beauty of software — it shouldn't just work, it should feel good to use.",
    vi: 'Xin chào, tôi là Thành Nguyên, sinh viên Khóa 13 của Đại học Quốc tế Miền Đông (EIU). Tôi đang trên hành trình trở thành một kỹ sư phần mềm chú trọng vẻ đẹp của ứng dụng: không chỉ chạy đúng, mà còn phải dễ chịu khi dùng.',
  } as L,
  links: [
    { label: 'GitHub', url: 'https://github.com/Nguyen-Agn' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/thành-nguyên-861aba394' },
    { label: 'Hack The Box', url: 'https://profile.hackthebox.com/profile/019d4d8d-8f56-72eb-a66c-fa6a516bace0' },
  ],
};

export const accents = { hero: '#73bed3', journey: '#e8c170', projects: '#c65197', skills: '#75a743', hobbies: '#da863e', contact: '#ebede9' } as const;
export type Chapter = keyof typeof accents;

export const milestones = [
  { id: 'eiu-contest', date: '2024-07-13', shape: 'star5', title: { en: 'EIU Contest 2024', vi: 'EIU Contest 2024' } as L, text: { en: 'Honorable Mention, EIU Programming Contest 2024. The first time my code was put to the test.', vi: 'Giải Khuyến khích cuộc thi lập trình EIU Contest 2024. Lần đầu tiên code của tôi được đem ra thử sức.' } as L, when: { en: '13 July 2024', vi: '13/07/2024' } as L },
  { id: 'ielts', date: '2025-05', shape: 'at', title: { en: 'IELTS 6.0', vi: 'IELTS 6.0' } as L, text: { en: 'Achieved IELTS 6.0. A door opened to reading, learning and building with the world.', vi: 'Đạt IELTS 6.0. Mở ra cánh cửa đọc tài liệu và làm việc với thế giới.' } as L, when: { en: 'May 2025', vi: '05/2025' } as L },
  { id: 'olympic', date: '2026-12-11', shape: 'star6', title: { en: 'National IT Olympiad', vi: 'Olympic Tin học toàn quốc' } as L, text: { en: 'Third Prize, National Student Olympiad in Informatics, held in Da Nang.', vi: 'Giải Ba Olympic Tin học Sinh viên toàn quốc, tổ chức tại Đà Nẵng.' } as L, when: { en: '11 December 2026', vi: '11/12/2026' } as L },
];

type Shot = { src: ImageMetadata; alt: L };
export const projects: {
  slug: string; name: string; summary: L; stack: string[]; engine?: boolean; url: string; cover: ImageMetadata; shots: Shot[]; video?: boolean;
}[] = [
  { slug: 'anature', name: 'Anature', stack: ['Rust', 'Java', 'TypeScript (VS Code extension)'], url: 'https://github.com/Nguyen-Agn/nature_programing_language', cover: logo, shots: [],
    summary: { en: 'A programming language written in natural Vietnamese. Its vocabulary and grammar live in a config file, so you decide how your language speaks. Code compiles to Java, errors point back to the Vietnamese you wrote, and it ships with a VS Code extension.', vi: 'Ngôn ngữ lập trình viết bằng tiếng Việt tự nhiên. Từ vựng và ngữ pháp nằm trong file cấu hình nên bạn tự quyết định ngôn ngữ của mình "nói" như thế nào. Mã được dịch sang Java; lỗi được báo theo đúng dòng tiếng Việt bạn viết. Có extension VS Code.' } },
  { slug: 'fcard-ide', name: 'FCard IDE', stack: ['Rust', 'GPUI', 'jdtls (LSP)'], url: 'https://github.com/Nguyen-Agn/FCard-IDE', cover: fcard1,
    shots: [{ src: fcard1, alt: { en: 'FCard IDE main window', vi: 'Cửa sổ chính của FCard IDE' } }, { src: fcard2, alt: { en: 'Function focus view', vi: 'Chế độ tập trung vào hàm' } }, { src: fcard3, alt: { en: 'Project graph view', vi: 'Duyệt dự án bằng đồ thị' } }],
    summary: { en: "A function-first Java editor: focus on the function you're writing instead of the whole file, and navigate your project as a graph. Fast, minimal, zen.", vi: 'Trình soạn thảo Java lấy hàm làm trung tâm: chỉ nhìn hàm đang làm thay vì cả tệp, duyệt dự án bằng đồ thị. Nhanh, gọn, "zen".' } },
  { slug: 'visualall', name: 'VisualAll', stack: ['Java (JDI)', 'Rust (Tauri)', 'React', 'TypeScript'], url: 'https://github.com/Nguyen-Agn/VisualAll-java', cover: vaIcon, video: true, shots: [],
    summary: { en: 'A desktop app that visualizes Java execution step by step — arrays, objects and pointers come alive as graphics instead of dry console output.', vi: 'Ứng dụng desktop trực quan hóa quá trình chạy mã Java theo từng bước: mảng, đối tượng, con trỏ hiện thành đồ họa sống động thay vì những dòng console khô khan.' } },
  { slug: 'fishatch', name: 'Fishatch', stack: ['GameMaker Studio 2'], engine: true, url: 'https://agn-nguyen.itch.io/fishatch', cover: fish1,
    shots: [fish2, fish3, fish4].map((src, i) => ({ src, alt: { en: `Fishatch screenshot ${i + 1}`, vi: `Ảnh chụp Fishatch ${i + 1}` } })),
    summary: { en: 'A fishing game where every catch makes you stronger.', vi: 'Game câu cá và nâng cấp sức mạnh.' } },
  { slug: 'stranectera-2', name: 'Stranectera 2', stack: ['GameMaker Studio 2'], engine: true, url: 'https://agn-nguyen.itch.io/stranectera-2', cover: str1,
    shots: [str2, str3, str4].map((src, i) => ({ src, alt: { en: `Stranectera 2 screenshot ${i + 1}`, vi: `Ảnh chụp Stranectera 2 ${i + 1}` } })),
    summary: { en: 'A turn-based strategy board game.', vi: 'Game chiến thuật trên bàn cờ.' } },
];

export const skills = {
  enjoy: ['GameMaker', 'Rust', 'Obsidian', 'Markdown', 'Go'],
  know: ['Java', 'TypeScript', 'Tauri', 'Spring', 'React', 'Tailwind CSS', 'MySQL', 'MongoDB', 'Docker', 'Git', 'Linux'],
};

export const hobbies: { name: L; text: L }[] = [
  { name: { en: 'Drawing', vi: 'Vẽ' }, text: { en: 'Where I learned to see composition and color.', vi: 'Nơi tôi học cách nhìn bố cục và màu sắc.' } },
  { name: { en: 'Gaming', vi: 'Chơi game' }, text: { en: 'The reason I started writing code.', vi: 'Lý do tôi bắt đầu viết code.' } },
  { name: { en: 'Chess', vi: 'Cờ vua' }, text: { en: 'Thinking three moves ahead, like designing a system.', vi: 'Nghĩ trước ba nước, như khi thiết kế hệ thống.' } },
  { name: { en: 'Reading', vi: 'Đọc sách' }, text: { en: 'Recharging the imagination.', vi: 'Nạp lại năng lượng cho trí tưởng tượng.' } },
];

export const eiuLogo = { src: eiu, alt: { en: 'Eastern International University (EIU) logo', vi: 'Logo Đại học Quốc tế Miền Đông (EIU)' } as L };

export const campus: Shot[] = [
  { src: mb1, alt: { en: 'EIU campus moment 1', vi: 'Khoảnh khắc ở trường 1' } },
  { src: mb2, alt: { en: 'EIU campus moment 2', vi: 'Khoảnh khắc ở trường 2' } },
  { src: mb3, alt: { en: 'EIU campus moment 3', vi: 'Khoảnh khắc ở trường 3' } },
];

// Artistic pictures I like. alt = what is in the image; caption = a short, honest line about it.
export const favorites: (Shot & { caption: L })[] = [
  { src: img1, alt: { en: 'Looking up at a curving metal-clad building, its shingled walls sweeping toward a pale sky', vi: 'Nhìn lên một tòa nhà ốp kim loại uốn cong, những mảng vảy thép cuộn về phía bầu trời nhạt' },
    caption: { en: 'Steel that moves like fabric.', vi: 'Thép mà uốn như vải.' } },
  { src: img2, alt: { en: 'Plumeria flowers glowing yellow and red against a black background', vi: 'Những bông hoa sứ ánh vàng và đỏ nổi trên nền đen' },
    caption: { en: 'Plumeria, lit from within.', vi: 'Hoa sứ, như phát sáng từ bên trong.' } },
  { src: img3, alt: { en: 'A spiral of stained-glass panels seen from below, glowing in blue, red and green around a bright centre', vi: 'Vòng xoắn kính màu nhìn từ dưới lên, ánh xanh, đỏ, lục quanh một tâm sáng' },
    caption: { en: 'A spiral of colored glass.', vi: 'Một vòng xoắn kính màu.' } },
];

export const music = [
  { title: 'Fashion Beauty Abstract', by: 'BerryDeep', file: '/audio/berrydeep-fashion-beauty-abstract-649784.mp3', page: 'https://pixabay.com/music/fashion-beauty-abstract-649784/', user: 'https://pixabay.com/users/berrydeep-54750654/', role: 'main' },
  { title: 'Ambient Soft', by: 'AvelineMusic', file: '/audio/avelinemusic-ambient-soft-615314.mp3', page: 'https://pixabay.com/music/ambient-soft-615314/', user: 'https://pixabay.com/users/avelinemusic-57526868/', role: 'case-study' },
  { title: 'Tape Stop', by: 'AudioCopper', file: '/audio/audiocopper-tape-stop-639704.mp3', page: 'https://pixabay.com/sound-effects/tape-stop-639704/', user: 'https://pixabay.com/users/audiocopper-790745/', role: 'sfx' },
];
