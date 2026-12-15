import type { L } from '../i18n';

// Short card line + problem -> solution -> result. Only facts from content.md / the project READMEs.
export const story: Record<string, { line: L; problem: L; solution: L; result: L }> = {
  anature: {
    line: { en: 'A programming language you write in natural Vietnamese.', vi: 'Ngôn ngữ lập trình viết bằng tiếng Việt tự nhiên.' },
    problem: { en: 'Programming languages come with fixed English keywords and a fixed grammar, so you cannot write code the way you would say it in Vietnamese.', vi: 'Các ngôn ngữ lập trình có sẵn từ khóa tiếng Anh và ngữ pháp cố định, nên bạn không thể viết mã theo đúng cách mình nói tiếng Việt.' },
    solution: { en: 'Vocabulary and grammar rules live in a config file instead of the translator, so you decide how your language reads. Programs are translated to Java and run; errors are reported against the Vietnamese lines you wrote, not the generated Java.', vi: 'Từ vựng và luật ngữ pháp nằm trong một file cấu hình thay vì trong trình dịch, nên bạn tự quyết định ngôn ngữ của mình đọc như thế nào. Chương trình được dịch sang Java rồi chạy; lỗi được báo theo mã tiếng Việt bạn viết, không theo mã Java sinh ra.' },
    result: { en: 'A working language written in Rust with a Java back end and a VS Code extension. The source is public on GitHub.', vi: 'Một ngôn ngữ chạy được, viết bằng Rust, dịch sang Java và có extension VS Code. Mã nguồn công khai trên GitHub.' },
  },
  'fcard-ide': {
    line: { en: 'A function-first Java editor with a project graph.', vi: 'Trình soạn thảo Java lấy hàm làm trung tâm, có đồ thị dự án.' },
    problem: { en: 'Editors are file-first: to change one function you look at the whole file, and finding your way around a project means walking a file tree.', vi: 'Trình soạn thảo thường lấy tệp làm trung tâm: muốn sửa một hàm bạn phải nhìn cả tệp, và định hướng trong dự án nghĩa là đi qua cây thư mục.' },
    solution: { en: 'Focus on the function you are writing, and navigate the project as a graph. Built in Rust on GPUI, with Java language support through jdtls (LSP).', vi: 'Chỉ nhìn hàm đang làm, và duyệt dự án bằng đồ thị. Viết bằng Rust trên GPUI, hỗ trợ ngôn ngữ Java qua jdtls (LSP).' },
    result: { en: 'A fast, minimal, "zen" editor with function-focus and graph views (screenshots below). The source is public on GitHub.', vi: 'Một trình soạn thảo nhanh, gọn, "zen" với chế độ tập trung vào hàm và đồ thị (ảnh bên dưới). Mã nguồn công khai trên GitHub.' },
  },
  visualall: {
    line: { en: 'Watch Java run, step by step, as graphics.', vi: 'Xem Java chạy từng bước dưới dạng đồ họa.' },
    problem: { en: 'Console output is dry: arrays, objects and pointers are hard to picture from lines of text.', vi: 'Console rất khô khan: mảng, đối tượng và con trỏ khó hình dung chỉ qua những dòng chữ.' },
    solution: { en: 'A desktop app that follows Java execution step by step through JDI and draws the data as graphics. Tauri (Rust) shell with a React and TypeScript interface.', vi: 'Ứng dụng desktop theo dõi quá trình chạy Java từng bước qua JDI và vẽ dữ liệu thành đồ họa. Vỏ Tauri (Rust) với giao diện React và TypeScript.' },
    result: { en: 'Arrays, objects and pointers come alive on screen; the demo above shows it running. The source is public on GitHub.', vi: 'Mảng, đối tượng, con trỏ hiện sống động trên màn hình; video demo phía trên cho thấy ứng dụng đang chạy. Mã nguồn công khai trên GitHub.' },
  },
  fishatch: {
    line: { en: 'A fishing game where every catch makes you stronger.', vi: 'Game câu cá và nâng cấp sức mạnh.' },
    problem: { en: 'A small game idea: make fishing itself the way you grow.', vi: 'Một ý tưởng game nhỏ: biến chính việc câu cá thành cách để mạnh lên.' },
    solution: { en: 'Fishing and power upgrades, built in GameMaker Studio 2.', vi: 'Câu cá và nâng cấp sức mạnh, làm bằng GameMaker Studio 2.' },
    result: { en: 'A playable game, published on itch.io.', vi: 'Một game chơi được, đã đăng trên itch.io.' },
  },
  'stranectera-2': {
    line: { en: 'A turn-based strategy board game.', vi: 'Game chiến thuật trên bàn cờ.' },
    problem: { en: 'A small game idea: strategy you can think through one turn at a time.', vi: 'Một ý tưởng game nhỏ: chiến thuật có thể suy nghĩ từng lượt.' },
    solution: { en: 'A turn-based strategy board game, built in GameMaker Studio 2.', vi: 'Game chiến thuật theo lượt trên bàn cờ, làm bằng GameMaker Studio 2.' },
    result: { en: 'A playable game, published on itch.io.', vi: 'Một game chơi được, đã đăng trên itch.io.' },
  },
};

// Excerpt of the Anature README's "Lớp Lời Chào" sample, plus a hand-written Java equivalent (illustration, not compiler output).
export const anature = `Lớp Lời Chào {
    Hàm gốc {
        nhập chữ tên với lời nhắc "Bạn tên gì? "
        nhập số nguyên tuổi với lời nhắc "Bao nhiêu tuổi? "

        nếu tuổi lớn hơn hoặc bằng 18 thì {
            in("Chào {tên}, bạn đã trưởng thành.")
        } không thì {
            in("Chào {tên}, còn {18 trừ tuổi} năm nữa.")
        }
    }
}`;
export const anatureJava = `public class LoiChao {
    public static void main(String[] a) {
        Scanner in = new Scanner(System.in);
        System.out.print("Bạn tên gì? ");
        String ten = in.nextLine();
        System.out.print("Bao nhiêu tuổi? ");
        int tuoi = in.nextInt();

        if (tuoi >= 18) {
            System.out.println("Chào " + ten + ", bạn đã trưởng thành.");
        } else {
            System.out.println("Chào " + ten + ", còn " + (18 - tuoi) + " năm nữa.");
        }
    }
}`;

// Short category label for the showcase panels.
export const kind: Record<string, L> = {
  anature: { en: 'Programming language', vi: 'Ngôn ngữ lập trình' },
  'fcard-ide': { en: 'Code editor', vi: 'Trình soạn thảo' },
  visualall: { en: 'Desktop app', vi: 'Ứng dụng desktop' },
  fishatch: { en: 'Game', vi: 'Game' },
  'stranectera-2': { en: 'Game', vi: 'Game' },
};
export const cta: L = { en: 'View case study', vi: 'Xem case study' };
