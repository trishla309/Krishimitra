import Link from 'next/link';

export default function Button({
  children,
  href,
  variant = 'primary',
  size = 'default',
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed select-none';

  const variantStyles = {
    primary:
      'bg-[#245A3A] hover:bg-[#1a442b] text-white shadow-sm focus:ring-[#245A3A]',
    secondary:
      'bg-white hover:bg-[#FAF9F3] text-[#245A3A] border border-[#245A3A]/20 shadow-sm focus:ring-[#245A3A]',
    gold:
      'bg-[#D9A441] hover:bg-[#c49132] text-[#1F2A20] font-semibold shadow-sm focus:ring-[#D9A441]',
    outline:
      'bg-transparent hover:bg-black/5 text-[#1F2A20] border border-[#E0DDD0] focus:ring-[#245A3A]',
    ghost:
      'bg-transparent hover:bg-black/5 text-[#39473A] focus:ring-[#245A3A]',
  };

  const sizeStyles = {
    sm: 'text-sm px-3.5 py-2 min-h-[40px] rounded-md gap-1.5',
    default: 'text-base px-5 py-2.5 min-h-[46px] rounded-lg gap-2',
    lg: 'text-lg px-6 py-3 min-h-[52px] rounded-xl font-semibold gap-2.5',
  };

  const combinedStyles = `${baseStyles} ${variantStyles[variant] || variantStyles.primary} ${
    sizeStyles[size] || sizeStyles.default
  } ${className}`;

  if (href) {
    return (
      <Link href={href} className={combinedStyles} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} className={combinedStyles} {...props}>
      {children}
    </button>
  );
}

