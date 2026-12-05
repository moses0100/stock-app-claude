const currency = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
});

const number = new Intl.NumberFormat("th-TH");

const dateTime = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

/** ฿1,234.50 */
export function formatCurrency(value: number) {
  return currency.format(value);
}

export function formatNumber(value: number) {
  return number.format(value);
}

/** 2 ธ.ค. 2569 14:30 */
export function formatDateTime(value: Date | string) {
  return dateTime.format(typeof value === "string" ? new Date(value) : value);
}

/** ตัวอักษรแรกของชื่อสำหรับ avatar — ข้ามสระหน้าภาษาไทย (เ แ โ ใ ไ) ให้ได้พยัญชนะ */
export function initialOf(name: string) {
  const chars = Array.from(name.trim()).filter((c) => !"เแโใไ".includes(c));
  return (chars[0] ?? "?").toUpperCase();
}
