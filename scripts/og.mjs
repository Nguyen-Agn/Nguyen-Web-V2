// Generates public/og-{en,vi}.png (1200x630): logo + name + role on the Apollo background. Run: npm run og
import sharp from 'sharp';
const card = {
  en: ['Thai Thanh Nguyen', 'Software Engineer', 'I build systems that are simple — and quietly artistic.'],
  vi: ['Thái Thành Nguyên', 'Kỹ sư phần mềm', 'Tôi xây dựng những hệ thống đơn giản và giàu tính nghệ thuật.'],
};
const logo = await sharp(new URL('../res/logo.png', import.meta.url).pathname).resize(300, 300, { fit: 'contain', background: '#0000' }).png().toBuffer();
for (const [l, [name, role, tag]] of Object.entries(card)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#090a14"/>
  <rect x="0" y="0" width="1200" height="630" fill="url(#g)"/>
  <defs><radialGradient id="g" cx="80%" cy="50%" r="55%"><stop offset="0" stop-color="#253a5e" stop-opacity=".7"/><stop offset="1" stop-color="#090a14" stop-opacity="0"/></radialGradient></defs>
  <g font-family="Inter, Noto Sans, DejaVu Sans, sans-serif" fill="#ebede9">
    <text x="80" y="250" font-size="34" fill="#73bed3">${role}</text>
    <text x="80" y="340" font-size="64" font-weight="700">${name}</text>
    <text x="80" y="420" font-size="24" fill="#819796">${tag}</text>
  </g></svg>`;
  await sharp(Buffer.from(svg)).composite([{ input: logo, left: 850, top: 165 }]).png({ compressionLevel: 9 }).toFile(new URL(`../public/og-${l}.png`, import.meta.url).pathname);
}
