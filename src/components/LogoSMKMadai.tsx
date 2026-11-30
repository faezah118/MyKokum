import React from 'react';
import logoSmkMadai from '../assets/logo_smkm.png';

interface LogoSMKMadaiProps {
  className?: string;
  size?: number | string;
  alt?: string;
  src?: string;
}

export const LogoSMKMadai: React.FC<LogoSMKMadaiProps> = ({
  className = 'w-full h-full object-contain',
  size,
  alt = 'Logo Rasmi Sekolah',
  src,
}) => {
  const style = size
    ? {
        width: typeof size === 'number' ? `${size}px` : size,
        height: typeof size === 'number' ? `${size}px` : size,
      }
    : undefined;

  return (
    <img
      src={src || logoSmkMadai || '/logo_smkm.png'}
      alt={alt}
      style={style}
      className={className}
      loading="eager"
    />
  );
};
