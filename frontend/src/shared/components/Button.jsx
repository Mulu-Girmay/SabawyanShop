const VARIANTS = {
  primary: 'bg-[#1F2F5C] text-white hover:bg-[#3B5B92] border border-[#1F2F5C]',
  secondary: 'bg-white text-[#1F2F5C] border border-[#1F2F5C] hover:bg-[#E3E9F4]',
  outline: 'bg-white text-[#1C2230] border border-[#DDD6C5] hover:bg-[#EDE5D4]',
  teal: 'bg-white text-[#134B52] border border-[#1F6F78] hover:bg-[#D6ECEE]',
  ochre: 'bg-[#F3E4C2] text-[#5E3C08] border border-[#8A5A12]/40 hover:bg-[#EDE5D4]',
  success: 'bg-[#2F7D6D] text-white border border-[#2F7D6D] hover:opacity-90',
  danger: 'bg-[#B3433F] text-white border border-[#B3433F] hover:opacity-90',
  ghost: 'bg-transparent text-[#1F2F5C] hover:bg-[#E3E9F4] border border-transparent',
};

export default function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const cls = VARIANTS[variant] || VARIANTS.primary;
  return (
    <button
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${cls} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
