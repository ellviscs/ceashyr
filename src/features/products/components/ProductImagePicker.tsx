"use client";

import React, { useRef, useState } from "react";
import { CloseIcon, ImageIcon } from "@/components/layout/SidebarIcons";
import { processProductImageFile } from "@/lib/image-upload";

interface ProductImagePickerProps {
  imageUrl: string | null;
  error?: string;
  disabled?: boolean;
  onChange: (nextUrl: string | null) => void;
  onError?: (message: string | undefined) => void;
}

/**
 * Pemilih & kompresor foto produk (JPG, PNG, WebP) untuk form Tambah & Edit Produk.
 */
export function ProductImagePicker({
  imageUrl,
  error,
  disabled = false,
  onChange,
  onError,
}: ProductImagePickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsProcessing(true);
    onError?.(undefined);
    try {
      const result = await processProductImageFile(file);
      if (!result.ok) {
        onError?.(result.error);
        return;
      }
      onChange(result.dataUrl);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div>
      <span className="block text-xs font-medium text-ceashyr-ink mb-1.5">
        Foto produk (opsional)
      </span>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        disabled={disabled || isProcessing}
        className="hidden"
      />

      <div
        className={`rounded-lg border p-3 flex items-center gap-3.5 ${
          error
            ? "border-ceashyr-red bg-ceashyr-red-soft/30"
            : "border-ceashyr-border bg-ceashyr-field/60"
        }`}
      >
        <div className="w-16 h-16 rounded-lg bg-ceashyr-cream border border-ceashyr-border overflow-hidden flex items-center justify-center shrink-0 text-ceashyr-muted">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Pratinjau foto produk"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-5 h-5" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs text-ceashyr-secondary leading-snug">
            {isProcessing
              ? "Mengompresi foto..."
              : "JPG, PNG, atau WebP — otomatis dikompresi"}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={disabled || isProcessing}
              onClick={() => inputRef.current?.click()}
              className="h-8 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{imageUrl ? "Ganti foto" : "Pilih foto"}</span>
            </button>

            {imageUrl && (
              <button
                type="button"
                disabled={disabled || isProcessing}
                onClick={() => {
                  onError?.(undefined);
                  onChange(null);
                }}
                className="h-8 px-2.5 rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red text-xs font-medium hover:bg-ceashyr-red hover:text-white transition-colors duration-150 ease-ceashyr disabled:opacity-50 inline-flex items-center gap-1"
              >
                <CloseIcon className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-ceashyr-red">{error}</p>
      )}
    </div>
  );
}
