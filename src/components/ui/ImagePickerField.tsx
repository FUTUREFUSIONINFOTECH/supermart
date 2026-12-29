
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link2, Upload } from 'lucide-react';

import { ProductPhoto } from './ProductPhoto';
import { STUDIO_GALLERY } from '../../data/seedData';
import type { ImageCrop } from '../../types/supermart';

interface ImagePickerFieldProps {
  value: string;
  crop?: ImageCrop;
  label: string;
  onChange: (url: string, crop?: ImageCrop) => void;
}

/**
 * Resolve local image paths for Vite and GitHub Pages.
 * External URLs, uploaded data URLs and blob URLs remain unchanged.
 */
const resolveImageSrc = (src?: string): string => {
  if (!src) return '';

  if (/^(https?:\/\/|data:|blob:)/i.test(src)) {
    return src;
  }

  const baseUrl = import.meta.env.BASE_URL || '/';

  return `${baseUrl.replace(/\/?$/, '/')}${src.replace(/^\/+/, '')}`;
};

export function ImagePickerField({
  value,
  crop,
  label,
  onChange,
}: ImagePickerFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setError('');

    // Validate image format.
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      e.target.value = '';
      return;
    }

    // Maximum upload size: 2.5 MB.
    if (file.size > 2.5 * 1024 * 1024) {
      setError('Image size must not exceed 2.5 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result, undefined);
        setError('');
      }
    };

    reader.onerror = () => {
      setError('Unable to read image. Please try again.');
    };

    reader.readAsDataURL(file);

    // Allow selecting the same image again.
    e.target.value = '';
  };

  const handleUrlChange = (url: string) => {
    setError('');
    onChange(url, undefined);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-start gap-3">
        <ProductPhoto
          src={resolveImageSrc(value)}
          crop={crop}
          alt={label}
          className="h-20 w-24 shrink-0 rounded-xl border border-neutral-200"
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-mart-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-mart-900"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Image
            </button>
          </div>

          <div className="relative">
            <Link2 className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />

            <input
              type="url"
              value={value.startsWith('data:') ? '' : value}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="Or paste image URL (https://...)"
              className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-mart-700"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Built-in Studio Photo Presets */}
      <div>
        <p className="mb-1.5 text-[11px] font-medium text-neutral-500">
          Or pick a studio photo
        </p>

        <div className="grid grid-cols-6 gap-1.5">
          {STUDIO_GALLERY.map((preset) => {
            const active = value === preset.url && !crop;

            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setError('');
                  onChange(preset.url, undefined);
                }}
                className={`overflow-hidden rounded-lg border-2 transition-all ${
                  active
                    ? 'border-mart-700 ring-1 ring-mart-700/40'
                    : 'border-transparent hover:border-neutral-300'
                }`}
                title={preset.label}
                aria-label={`Select ${preset.label}`}
                aria-pressed={active}
              >
                <img
                  src={resolveImageSrc(preset.url)}
                  alt={preset.label}
                  loading="lazy"
                  className="h-10 w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.visibility = 'hidden';
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
