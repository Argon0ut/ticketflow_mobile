import { SvgXml } from 'react-native-svg';

// Server SVGs (segno QR codes) set width/height but no viewBox. A browser <img>
// scales them to fit; react-native-svg would draw them unscaled and crop the
// code. Adding the viewBox makes the whole image fit `size`.
export function viewBoxOf(xml: string) {
  if (/<svg[^>]*\sviewBox=/i.test(xml)) return undefined;
  const w = /<svg[^>]*\swidth="([\d.]+)/i.exec(xml)?.[1];
  const h = /<svg[^>]*\sheight="([\d.]+)/i.exec(xml)?.[1];
  return w && h ? `0 0 ${w} ${h}` : undefined;
}

export function SvgImage({ xml, size }: { xml: string; size: number }) {
  return <SvgXml xml={xml} width={size} height={size} viewBox={viewBoxOf(xml)} />;
}
