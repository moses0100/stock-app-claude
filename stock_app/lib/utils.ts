export { cn } from "cn";

/** แปลง route param เป็น id (จำนวนเต็มบวก) หรือ null */
export function parseId(value: string | undefined): number | null {
  if (!value || !/^\d{1,9}$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
}
