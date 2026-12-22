import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Devin Vögele - Developer & Creative Technologist'

/** A still of the real hero (assets/og.png), served from the URL that is already out there. */
export default async function OGImage() {
  const png = await readFile(join(process.cwd(), 'assets/og.png'))
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': contentType } })
}
