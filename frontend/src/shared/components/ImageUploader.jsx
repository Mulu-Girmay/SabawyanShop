import { useState } from 'react';
import Button from './Button';

export default function ImageUploader({
  label = 'Images',
  images = [],
  onChange,
  max = 8,
  hint = 'Paste image URL or select files to attach.',
}) {
  const [urlInput, setUrlInput] = useState('');

  const addUrl = () => {
    const clean = urlInput.trim();
    if (!clean || images.length >= max) return;
    onChange([...images, clean]);
    setUrlInput('');
  };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []).slice(0, max - images.length);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onChange((prev) => (Array.isArray(prev) ? [...prev, reader.result] : [...images, reader.result]));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeAt = (idx) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-[#1C2230]">{label}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          aria-label={`${label} URL`}
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://..."
          className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-sm"
        />
        <Button variant="secondary" onClick={addUrl}>
          Add URL
        </Button>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-[#EDE5D4] px-4 text-xs font-semibold text-[#1C2230]">
          Choose File
          <input type="file" accept="image/*" multiple onChange={handleFiles} className="sr-only" />
        </label>
      </div>
      <p className="text-xs text-[#4A4F5B]">{hint}</p>

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {images.map((src, idx) => (
            <div key={idx} className="relative overflow-hidden rounded-[8px] border border-[#DDD6C5] bg-[#EDE5D4]">
              <img src={src} alt={`Upload ${idx + 1}`} loading="lazy" className="aspect-square w-full object-cover" />
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="min-h-[44px] w-full bg-white/95 text-xs font-semibold text-[#B3433F] hover:bg-[#FDF4F3]"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
