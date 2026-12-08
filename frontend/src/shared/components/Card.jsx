export default function Card({ className = '', children }) {
  return (
    <div className={`rounded-[12px] border border-[#DDD6C5] bg-white p-5 ${className}`}>
      {children}
    </div>
  );
}
