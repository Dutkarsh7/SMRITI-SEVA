import React, { useMemo } from 'react';
import qrcode from 'qrcode-generator';

interface Props {
  value: string;
  label?: string;
  className?: string;
}

export const QrCodeBox: React.FC<Props> = ({ value, label = 'QR Code', className = 'max-w-[230px]' }) => {
  const svgMarkup = useMemo(() => {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(value);
      qr.make();
      return qr.createSvgTag({ cellSize: 5, margin: 16, scalable: true });
    } catch {
      return '';
    }
  }, [value]);

  return (
    <div
      className={`${className} mx-auto bg-white rounded-[20px] overflow-hidden border-2 border-[var(--soft)] shadow-xs`}
      role="img"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};
