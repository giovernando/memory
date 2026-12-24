"use client";

const QR_SIZE = 25;
const FINDER_SIZE = 7;
const FINDER_ORIGINS = [
  [0, 0],
  [QR_SIZE - FINDER_SIZE, 0],
  [0, QR_SIZE - FINDER_SIZE],
] as const;

function isDarkModule(x: number, y: number) {
  for (const [originX, originY] of FINDER_ORIGINS) {
    const localX = x - originX;
    const localY = y - originY;
    if (localX >= 0 && localX < FINDER_SIZE && localY >= 0 && localY < FINDER_SIZE) {
      return localX === 0 || localX === 6 || localY === 0 || localY === 6 ||
        (localX >= 2 && localX <= 4 && localY >= 2 && localY <= 4);
    }
  }
  return (x * 7 + y * 13 + x * y * 3) % 17 < 8;
}

export function DemoQris() {
  const modules = Array.from({ length: QR_SIZE }, (_, y) =>
    Array.from({ length: QR_SIZE }, (_, x) => ({ x, y, isDark: isDarkModule(x, y) })),
  );

  return (
    <svg
      role="img"
      aria-label="QRIS demo, bukan kode pembayaran yang dapat dipindai"
      viewBox={`-1 -1 ${QR_SIZE + 2} ${QR_SIZE + 2}`}
      className="h-44 w-44 rounded-lg bg-white p-2"
      shapeRendering="crispEdges"
    >
      <rect x="-1" y="-1" width={QR_SIZE + 2} height={QR_SIZE + 2} fill="white" />
      {modules.flatMap((row) => row
        .filter((module) => module.isDark)
        .map((module) => (
          <rect
            key={`${module.x}-${module.y}`}
            x={module.x}
            y={module.y}
            width="1"
            height="1"
            fill="#1c2920"
          />
        )))}
    </svg>
  );
}
