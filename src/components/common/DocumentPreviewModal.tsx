import React, { useEffect, useState } from 'react';
import { Download, Edit3, Printer, Share2, X } from 'lucide-react';

interface DocumentPreviewModalProps {
  title: string;
  subtitle: string;
  generateImageBlob: () => Promise<Blob>;
  onClose: () => void;
  onEdit: () => void;
  onDownloadPdf: () => void;
  onPrint: () => void;
  onShare: () => Promise<unknown>;
}

/**
 * Reusable in-app document preview modal for Quotations, Purchase Orders, and Proforma Invoices.
 */
export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  title,
  subtitle,
  generateImageBlob,
  onClose,
  onEdit,
  onDownloadPdf,
  onPrint,
  onShare,
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    setImageUrl(null);
    setError(false);

    generateImageBlob()
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      })
      .catch((err) => {
        console.error('Preview generation failed:', err);
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [generateImageBlob]);

  return (
    <div className="fixed inset-0 z-50 bg-neutral-900/50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-xl max-h-[92vh] rounded-2xl border border-neutral-200 shadow-lg flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-2 bg-white">
          <div className="min-w-0">
            <span className="text-xs font-bold text-neutral-500 block">{title}</span>
            <h3 className="font-bold text-neutral-900 text-sm truncate">{subtitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center shrink-0 transition"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Preview Content */}
        <div className="flex-1 overflow-y-auto bg-[#F7F7F8] p-2.5 sm:p-4">
          {error ? (
            <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center text-xs text-neutral-600">
              Could not generate preview. Please use Download PDF or Print below.
            </div>
          ) : imageUrl ? (
            <div className="bg-white rounded-xl border border-neutral-200 p-1">
              <img
                src={imageUrl}
                alt={`${title} Preview`}
                className="w-full h-auto rounded-lg object-contain"
              />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center">
              <div className="w-7 h-7 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs font-medium text-neutral-600">Loading document preview...</p>
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="px-3 py-3 border-t border-neutral-200 bg-white grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onShare().catch(console.error)}
            className="py-2.5 px-2 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            className="py-2.5 px-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="py-2.5 px-2 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="py-2.5 px-2 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
        </div>
      </div>
    </div>
  );
};
