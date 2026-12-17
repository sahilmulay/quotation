import React, { useState, useCallback } from 'react';
import { CompanyDetails, ProformaInvoice } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadProformaInvoicePDF, printProformaInvoicePDF } from '../../services/proformaInvoicePdfGenerator';
import { generateProformaInvoiceImageBlob } from '../../services/imageGenerator';
import { openProformaInvoiceShareSheet } from '../../services/shareService';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';
import { db } from '../../db/db';
import { Search, FileText, Edit3, Trash2, Download, Printer, Plus, Calendar, Eye } from 'lucide-react';

interface ProformaListProps {
  proformaInvoices: ProformaInvoice[];
  company: CompanyDetails;
  onEditPi: (pi: ProformaInvoice) => void;
  onCreateNew: () => void;
}

export const ProformaList: React.FC<ProformaListProps> = ({
  proformaInvoices, company, onEditPi, onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPi, setSelectedPi] = useState<ProformaInvoice | null>(null);
  const [viewingPi, setViewingPi] = useState<ProformaInvoice | null>(null);

  const generateViewingBlob = useCallback(() => {
    return generateProformaInvoiceImageBlob(viewingPi!, company, 'image/jpeg');
  }, [viewingPi, company]);

  const filtered = proformaInvoices.filter(p =>
    p.piNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.refNo && p.refNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (p.poNo && p.poNo.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleDelete = async (pi: ProformaInvoice) => {
    if (confirm(`Delete Proforma Invoice ${pi.piNo} for ${pi.customerName}?`)) {
      if (pi.id) { await db.proformaInvoices.delete(pi.id); setSelectedPi(null); }
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2">
      <div className="bg-white rounded-2xl p-3 border border-neutral-200">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
          <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search PI #, customer..."
            className="w-full pl-9 pr-4 py-2 bg-neutral-100 rounded-xl text-xs font-medium text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:bg-white border border-transparent focus:border-neutral-900 outline-none" />
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-neutral-300">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-neutral-800">No proforma invoices found</p>
            <p className="text-xs text-neutral-500 mb-4">{searchQuery ? 'Try another search' : 'Create your first proforma invoice'}</p>
            <button onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white font-semibold text-xs rounded-xl hover:bg-neutral-800 active:scale-95 transition">
              <Plus className="w-4 h-4" /><span>New Proforma Invoice</span>
            </button>
          </div>
        ) : (
          filtered.map(pi => (
            <div key={pi.id || pi.piNo} onClick={() => setSelectedPi(pi)}
              className="bg-white rounded-2xl p-3.5 border border-neutral-200 hover:border-neutral-400 transition cursor-pointer active:scale-[0.99] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-neutral-900 tracking-tight">{pi.piNo}</span>
                  <span className="text-[10px] text-neutral-500 font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-neutral-400" />{formatDate(pi.piDate)}
                  </span>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                  pi.status === 'Approved' ? 'bg-neutral-900 text-white border-neutral-900' :
                  pi.status === 'Sent' ? 'bg-neutral-100 text-neutral-800 border-neutral-300' : 'bg-white text-neutral-600 border-neutral-200'}`}>
                  {pi.status || 'Draft'}
                </span>
              </div>
              <div>
                <h4 className="font-semibold text-neutral-900 text-sm leading-snug line-clamp-1">{pi.customerName}</h4>
                <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{pi.customerAddress}</p>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-xs">
                <span className="text-[11px] text-neutral-500 font-medium">
                  {pi.items?.length || 0} {pi.items?.length === 1 ? 'item' : 'items'}
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase">Total:</span>
                  <span className="text-sm font-bold text-neutral-900">₹{formatCurrency(pi.grandTotal || pi.subtotal)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedPi && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 flex items-end justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-4 space-y-4 border border-neutral-200 shadow-lg animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <span className="text-xs font-bold text-neutral-500 block">{selectedPi.piNo}</span>
                <h3 className="font-bold text-neutral-900 text-base line-clamp-1">{selectedPi.customerName}</h3>
              </div>
              <button onClick={() => setSelectedPi(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center font-bold text-sm">✕</button>
            </div>
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => { setViewingPi(selectedPi); setSelectedPi(null); }}
                  className="py-3.5 px-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition">
                  <Eye className="w-4 h-4 text-neutral-300" /><span>View Proforma</span>
                </button>
                <button onClick={() => { onEditPi(selectedPi); setSelectedPi(null); }}
                  className="py-3.5 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition">
                  <Edit3 className="w-4 h-4 text-neutral-700" /><span>Edit Proforma</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => { downloadProformaInvoicePDF(selectedPi, company); setSelectedPi(null); }}
                  className="py-3 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition">
                  <Download className="w-4 h-4 text-neutral-700" /><span>Download PDF</span>
                </button>
                <button onClick={() => { printProformaInvoicePDF(selectedPi, company); setSelectedPi(null); }}
                  className="py-3 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition">
                  <Printer className="w-4 h-4 text-neutral-700" /><span>Print Document</span>
                </button>
              </div>
              <div className="pt-2 border-t border-neutral-100">
                <button onClick={() => handleDelete(selectedPi)}
                  className="w-full py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95">
                  <Trash2 className="w-4 h-4" /><span>Delete Proforma Invoice</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingPi && (
        <DocumentPreviewModal
          title={viewingPi.piNo}
          subtitle={viewingPi.customerName}
          generateImageBlob={generateViewingBlob}
          onClose={() => setViewingPi(null)}
          onEdit={() => {
            onEditPi(viewingPi);
            setViewingPi(null);
          }}
          onDownloadPdf={() => downloadProformaInvoicePDF(viewingPi, company)}
          onPrint={() => printProformaInvoicePDF(viewingPi, company)}
          onShare={() => openProformaInvoiceShareSheet(viewingPi, company)}
        />
      )}
    </div>
  );
};
