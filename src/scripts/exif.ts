// Читання і видалення метаданих фото прямо в браузері. Нічого не відправляється.
export type Meta = { make?: string; model?: string; software?: string; date?: string; lat?: number; lon?: number; orient: number; exif: boolean };

export function readJpeg(b: ArrayBuffer): Meta {
  const v = new DataView(b), m: Meta = { orient: 1, exif: false };
  if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return m;
  let off = 2;
  while (off + 4 < v.byteLength) {
    const mk = v.getUint16(off), len = v.getUint16(off + 2);
    if (mk === 0xffe1 && off + 10 < v.byteLength && v.getUint32(off + 4) === 0x45786966) { m.exif = true; parseTiff(v, off + 10, m); }
    if (mk === 0xffda) break;
    off += 2 + len;
  }
  return m;
}

function parseTiff(v: DataView, t: number, m: Meta) {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (o: number) => v.getUint16(o, le), u32 = (o: number) => v.getUint32(o, le);
  const str = (o: number, n: number) => { let s = ''; for (let i = 0; i < n && o + i < v.byteLength; i++) { const c = v.getUint8(o + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); };
  const val = (e: number) => { const type = u16(e + 2), n = u32(e + 4), size = type === 2 || type === 1 || type === 7 ? n : type === 3 ? n * 2 : type === 5 ? n * 8 : n * 4; return { type, n, at: size <= 4 ? e + 8 : t + u32(e + 8) }; };
  const rat = (o: number) => { const d = u32(o + 4); return d ? u32(o) / d : 0; };
  const ifd = (start: number, fn: (tag: number, e: number) => void) => {
    if (start + 2 > v.byteLength) return;
    const n = u16(start); for (let i = 0; i < n && start + 2 + i * 12 + 12 <= v.byteLength; i++) { const e = start + 2 + i * 12; fn(u16(e), e); }
  };
  let exifIfd = 0, gpsIfd = 0;
  ifd(t + u32(t + 4), (tag, e) => {
    const x = val(e);
    if (tag === 0x010f) m.make = str(x.at, x.n);
    else if (tag === 0x0110) m.model = str(x.at, x.n);
    else if (tag === 0x0131) m.software = str(x.at, x.n);
    else if (tag === 0x0132 && !m.date) m.date = str(x.at, x.n);
    else if (tag === 0x0112) m.orient = u16(e + 8);
    else if (tag === 0x8769) exifIfd = t + u32(e + 8);
    else if (tag === 0x8825) gpsIfd = t + u32(e + 8);
  });
  if (exifIfd) ifd(exifIfd, (tag, e) => { if (tag === 0x9003) { const x = val(e); m.date = str(x.at, x.n); } });
  if (gpsIfd) {
    let latRef = 'N', lonRef = 'E', lat: number | undefined, lon: number | undefined;
    const dms = (o: number) => rat(o) + rat(o + 8) / 60 + rat(o + 16) / 3600;
    ifd(gpsIfd, (tag, e) => {
      const x = val(e);
      if (tag === 1) latRef = str(x.at, 2); else if (tag === 3) lonRef = str(x.at, 2);
      else if (tag === 2 && x.n === 3) lat = dms(x.at); else if (tag === 4 && x.n === 3) lon = dms(x.at);
    });
    if (lat !== undefined && lon !== undefined && (lat || lon)) { m.lat = latRef === 'S' ? -lat : lat; m.lon = lonRef === 'W' ? -lon : lon; }
  }
}

// Без втрати якості: викидає блоки APP1 (EXIF, XMP) і APP13 (IPTC)
export function stripJpeg(b: ArrayBuffer): Blob {
  const v = new DataView(b), parts: BlobPart[] = [b.slice(0, 2)]; let off = 2;
  while (off + 4 < v.byteLength) {
    const mk = v.getUint16(off);
    if (mk === 0xffda) { parts.push(b.slice(off)); break; }
    const len = v.getUint16(off + 2);
    if (mk !== 0xffe1 && mk !== 0xffed) parts.push(b.slice(off, off + 2 + len));
    off += 2 + len;
  }
  return new Blob(parts, { type: 'image/jpeg' });
}
