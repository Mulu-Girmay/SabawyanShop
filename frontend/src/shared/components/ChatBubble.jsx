export default function ChatBubble({ message, isMine = false, senderLabel = '', children }) {
  const attachments = message?.attachments || [];
  const cardType = message?.cardType;
  const cardData = message?.cardData;

  return (
    <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[85%] rounded-[12px] px-4 py-2.5 text-sm sm:max-w-[75%] ${
          isMine
            ? 'bg-[#1F2F5C] text-white'
            : 'bg-[#EDE5D4] text-[#1C2230]'
        }`}
      >
        {senderLabel && !isMine && (
          <p className="mb-1 text-[11px] font-semibold opacity-80">{senderLabel}</p>
        )}
        {message?.content && <p className="break-words whitespace-pre-wrap">{message.content}</p>}

        {attachments.length > 0 && (
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {attachments.map((att, idx) => {
              const url = typeof att === 'string' ? att : att.url;
              return (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden rounded-[8px] border border-[#DDD6C5] bg-[#E3E9F4]"
                >
                  <img src={url} alt={`Attachment ${idx + 1}`} loading="lazy" className="h-28 w-full object-cover" />
                </a>
              );
            })}
          </div>
        )}

        {cardType && cardData && (
          <div className="mt-2 rounded-[8px] border border-[#3B5B92] bg-white p-3 text-[#1C2230]">
            <p className="text-xs font-semibold uppercase text-[#1F2F5C]">
              {cardType.replace(/_/g, ' ')}
            </p>
            {cardData.summary && <p className="mt-1 text-xs text-[#4A4F5B]">{cardData.summary}</p>}
            {cardData.total !== undefined && (
              <p className="mt-1 text-sm font-semibold">{cardData.total} ETB</p>
            )}
          </div>
        )}

        {children}
      </div>

      {message?.createdAt && (
        <span className="mt-1 px-1 text-[11px] text-[#4A4F5B]">
          {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      )}
    </div>
  );
}
