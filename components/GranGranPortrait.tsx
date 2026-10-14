export default function GranGranPortrait({ size = 72 }: { size?: number }) {
  const pearls = [
    [44, 93], [48, 97], [54, 99.5], [60, 100.5], [66, 99.5], [72, 97], [76, 93],
  ];
  const curls = [
    [36, 44], [38, 34], [45, 27], [54, 24], [63, 24], [72, 27], [80, 34], [84, 44],
    [46, 36], [60, 33], [74, 36],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Illustration of Gran Gran, a smiling grandmother with silver curls and glasses"
    >
      <circle cx="60" cy="60" r="60" fill="#F4B63F" />
      <path d="M14 120c4-26 24-36 46-36s42 10 46 36z" fill="#5E3A67" />
      <rect x="51" y="74" width="18" height="16" rx="7" fill="#8A5A3C" />
      <ellipse cx="60" cy="56" rx="22" ry="26" fill="#9A6644" />
      {curls.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i < 8 ? 9 : 10} fill="#ECEAF2" />
      ))}
      <path d="M40 50c2-12 12-18 20-18s18 6 20 18c-6-6-12-9-20-9s-14 3-20 9z" fill="#ECEAF2" />
      <circle cx="51" cy="56" r="7" fill="none" stroke="#36213E" strokeWidth="1.8" />
      <circle cx="69" cy="56" r="7" fill="none" stroke="#36213E" strokeWidth="1.8" />
      <path d="M58 56h4" stroke="#36213E" strokeWidth="1.8" />
      <circle cx="51" cy="56" r="2" fill="#36213E" />
      <circle cx="69" cy="56" r="2" fill="#36213E" />
      <path d="M50 70c4 5 16 5 20 0" fill="none" stroke="#36213E" strokeWidth="2" strokeLinecap="round" />
      <circle cx="46" cy="66" r="3.5" fill="#C9805A" opacity="0.5" />
      <circle cx="74" cy="66" r="3.5" fill="#C9805A" opacity="0.5" />
      {pearls.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.2" fill="#FBEDEA" />
      ))}
    </svg>
  );
}
