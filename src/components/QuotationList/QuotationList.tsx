import React, { useState, useCallback } from 'react';
import { CompanyDetails, Quotation, TemplateConfig } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadQuotationPDF, printQuotationPDF } from '../../services/pdfGenerator';
import { generateQuotationImageBlob } from '../../services/imageGenerator';
import { openSystemShareSheet } from '../../services/shareService';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';
import { db } from '../../db/db';
import { 
  Search, 
  FileText, 
  Edit3, 
  Trash2, 
  Download, 
  Printer, 
  Plus, 
  Calendar,
  Eye
} from 'lucide-react';

interface QuotationListProps {
  quotations: Quotation[];
  company: CompanyDetails;
  template: TemplateConfig;
  onEditQuotation: (quote: Quotation) => void;
  onCreateNew: () => void;
}

export const QuotationList: React.FC<QuotationListProps> = ({
  quotations,
  company,
  template,
  onEditQuotation,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null);
  const [viewingQuote, setViewingQuote] = useState<Quotation | null>(null);

  const generateViewingBlob = useCallback(() => {
    return generateQuotationImageBlob(viewingQuote!, company, 'image/jpeg');
  }, [viewingQuote, company]);

  const filtered = quotations.filter((q) => {
    const matchesSearch =
      q.quotationNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.refNo && q.refNo.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleDelete = async (quote: Quotation) => {
    if (confirm(`Delete Quotation ${quote.quotationNo} for ${quote.customerName}?`)) {
      if (quote.id) {
        await db.quotations.delete(quote.id);
        setSelectedQuote(null);
      }
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2">
      {/* Top Search & Filter Bar */}
      <div className="bg-white rounded-2xl p-3 border border-neutral-200 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by quote #, customer, or ref..."
            className="w-full pl-9 pr-4 py-2 bg-neutral-100 rounded-xl text-xs font-medium text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:bg-white border border-transparent focus:border-neutral-900 outline-none"
          />
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          {['ALL', 'Approved', 'Sent', 'Draft'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg font-semibold text-[11px] whitespace-nowrap transition active:scale-95 ${
                statusFilter === st
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {st === 'ALL' ? 'All Quotes' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Quotation List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-neutral-300">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-neutral-800">No quotations found</p>
            <p className="text-xs text-neutral-500 mb-4">
              {searchQuery ? 'Try another search query' : 'Create your first quotation in under 2 mins'}
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white font-semibold text-xs rounded-xl hover:bg-neutral-800 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Quote</span>
            </button>
          </div>
        ) : (
          filtered.map((quote) => (
            <div
              key={quote.id || quote.quotationNo}
              onClick={() => setSelectedQuote(quote)}
              className="bg-white rounded-2xl p-3.5 border border-neutral-200 hover:border-neutral-400 transition cursor-pointer active:scale-[0.99] space-y-2"
            >
              {/* Card Header: Q No & Date */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-neutral-900 tracking-tight">
                    {quote.quotationNo}
                  </span>
                  <span className="text-[10px] text-neutral-500 font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-neutral-400" />
                    {formatDate(quote.quotationDate)}
                  </span>
                </div>

                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                    quote.status === 'Approved'
                      ? 'bg-neutral-900 text-white border-neutral-900'
                      : quote.status === 'Sent'
                      ? 'bg-neutral-100 text-neutral-800 border-neutral-300'
                      : 'bg-white text-neutral-600 border-neutral-200'
                  }`}
                >
                  {quote.status || 'Draft'}
                </span>
              </div>

              {/* Customer Info */}
              <div>
                <h4 className="font-semibold text-neutral-900 text-sm leading-snug line-clamp-1">
                  {quote.customerName}
                </h4>
                <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                  {quote.customerAddress}
                </p>
              </div>

              {/* Card Footer: Items & Grand Total */}
              <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-xs">
                <span className="text-[11px] text-neutral-500 font-medium">
                  {quote.items?.length || 0} {quote.items?.length === 1 ? 'item' : 'items'}
                </span>

                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase">Total:</span>
                  <span className="text-sm font-bold text-neutral-900">
                    ₹{formatCurrency(quote.subtotal || quote.grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Floating Action Menu / Bottom Sheet for Selected Quote */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 flex items-end justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-4 space-y-4 border border-neutral-200 shadow-lg animate-in slide-in-from-bottom duration-200">
            {/* Sheet Header */}
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <span className="text-xs font-bold text-neutral-500 block">
                  {selectedQuote.quotationNo}
                </span>
                <h3 className="font-bold text-neutral-900 text-base line-clamp-1">
                  {selectedQuote.customerName}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedQuote(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Clean Action Buttons */}
            <div className="space-y-2.5">
              {/* 1. View & Edit Quotation */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setViewingQuote(selectedQuote);
                    setSelectedQuote(null);
                  }}
                  className="py-3.5 px-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Eye className="w-4 h-4 text-neutral-300" />
                  <span>View Quotation</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onEditQuotation(selectedQuote);
                    setSelectedQuote(null);
                  }}
                  className="py-3.5 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Edit3 className="w-4 h-4 text-neutral-700" />
                  <span>Edit Quotation</span>
                </button>
              </div>

              {/* 2. Download PDF & 3. Print PDF (Grid) */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Download PDF */}
                <button
                  type="button"
                  onClick={() => {
                    downloadQuotationPDF(selectedQuote, company, template, 'full');
                    setSelectedQuote(null);
                  }}
                  className="py-3 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Download className="w-4 h-4 text-neutral-700" />
                  <span>Download PDF</span>
                </button>

                {/* Print PDF */}
                <button
                  type="button"
                  onClick={() => {
                    printQuotationPDF(selectedQuote, company, template, 'full');
                    setSelectedQuote(null);
                  }}
                  className="py-3 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Printer className="w-4 h-4 text-neutral-700" />
                  <span>Print Document</span>
                </button>
              </div>

              {/* 4. Delete Quotation */}
              <div className="pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => handleDelete(selectedQuote)}
                  className="w-full py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Quotation</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* In-App Document Preview Modal */}
      {viewingQuote && (
        <DocumentPreviewModal
          title={viewingQuote.quotationNo}
          subtitle={viewingQuote.customerName}
          generateImageBlob={generateViewingBlob}
          onClose={() => setViewingQuote(null)}
          onEdit={() => {
            onEditQuotation(viewingQuote);
            setViewingQuote(null);
          }}
          onDownloadPdf={() => downloadQuotationPDF(viewingQuote, company, template, 'full')}
          onPrint={() => printQuotationPDF(viewingQuote, company, template, 'full')}
          onShare={() => openSystemShareSheet(viewingQuote, company, template)}
        />
      )}
    </div>
  );
};
