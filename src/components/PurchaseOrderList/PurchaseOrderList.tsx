import React, { useState, useCallback } from 'react';
import { CompanyDetails, PurchaseOrder } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadPurchaseOrderPDF, printPurchaseOrderPDF } from '../../services/purchaseOrderPdfGenerator';
import { generatePurchaseOrderImageBlob } from '../../services/imageGenerator';
import { openPurchaseOrderShareSheet } from '../../services/shareService';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';
import { db } from '../../db/db';
import { Search, FileText, Edit3, Trash2, Download, Printer, Plus, Calendar, Eye } from 'lucide-react';

interface PurchaseOrderListProps {
  purchaseOrders: PurchaseOrder[];
  company: CompanyDetails;
  onEditPo: (po: PurchaseOrder) => void;
  onCreateNew: () => void;
}

export const PurchaseOrderList: React.FC<PurchaseOrderListProps> = ({
  purchaseOrders, company, onEditPo, onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPo, setSelectedPo] = useState<PurchaseOrder | null>(null);
  const [viewingPo, setViewingPo] = useState<PurchaseOrder | null>(null);

  const generateViewingBlob = useCallback(() => {
    return generatePurchaseOrderImageBlob(viewingPo!, company, 'image/jpeg');
  }, [viewingPo, company]);

  const filtered = purchaseOrders.filter(p =>
    p.poNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.refNo && p.refNo.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleDelete = async (po: PurchaseOrder) => {
    if (confirm(`Delete Purchase Order ${po.poNo} for ${po.customerName}?`)) {
      if (po.id) { await db.purchaseOrders.delete(po.id); setSelectedPo(null); }
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2">
      <div className="bg-white rounded-2xl p-3 border border-neutral-200">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
          <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search PO #, customer..."
            className="w-full pl-9 pr-4 py-2 bg-neutral-100 rounded-xl text-xs font-medium text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:bg-white border border-transparent focus:border-neutral-900 outline-none" />
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-neutral-300">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-neutral-800">No purchase orders found</p>
            <p className="text-xs text-neutral-500 mb-4">{searchQuery ? 'Try another search' : 'Create your first purchase order'}</p>
            <button onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white font-semibold text-xs rounded-xl hover:bg-neutral-800 active:scale-95 transition">
              <Plus className="w-4 h-4" /><span>New Purchase Order</span>
            </button>
          </div>
        ) : (
          filtered.map(po => (
            <div key={po.id || po.poNo} onClick={() => setSelectedPo(po)}
              className="bg-white rounded-2xl p-3.5 border border-neutral-200 hover:border-neutral-400 transition cursor-pointer active:scale-[0.99] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-neutral-900 tracking-tight">{po.poNo}</span>
                  <span className="text-[10px] text-neutral-500 font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-neutral-400" />{formatDate(po.poDate)}
                  </span>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                  po.status === 'Approved' ? 'bg-neutral-900 text-white border-neutral-900' :
                  po.status === 'Sent' ? 'bg-neutral-100 text-neutral-800 border-neutral-300' : 'bg-white text-neutral-600 border-neutral-200'}`}>
                  {po.status || 'Draft'}
                </span>
              </div>
              <div>
                <h4 className="font-semibold text-neutral-900 text-sm leading-snug line-clamp-1">{po.customerName}</h4>
                <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{po.customerAddress}</p>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-xs">
                <span className="text-[11px] text-neutral-500 font-medium">
                  {po.items?.length || 0} {po.items?.length === 1 ? 'item' : 'items'}
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase">Total:</span>
                  <span className="text-sm font-bold text-neutral-900">₹{formatCurrency(po.subtotal || po.grandTotal)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedPo && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 flex items-end justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-4 space-y-4 border border-neutral-200 shadow-lg animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <span className="text-xs font-bold text-neutral-500 block">{selectedPo.poNo}</span>
                <h3 className="font-bold text-neutral-900 text-base line-clamp-1">{selectedPo.customerName}</h3>
              </div>
              <button onClick={() => setSelectedPo(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center font-bold text-sm">✕</button>
            </div>
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => { setViewingPo(selectedPo); setSelectedPo(null); }}
                  className="py-3.5 px-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition">
                  <Eye className="w-4 h-4 text-neutral-300" /><span>View PO</span>
                </button>
                <button onClick={() => { onEditPo(selectedPo); setSelectedPo(null); }}
                  className="py-3.5 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition">
                  <Edit3 className="w-4 h-4 text-neutral-700" /><span>Edit PO</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => { downloadPurchaseOrderPDF(selectedPo, company); setSelectedPo(null); }}
                  className="py-3 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition">
                  <Download className="w-4 h-4 text-neutral-700" /><span>Download PDF</span>
                </button>
                <button onClick={() => { printPurchaseOrderPDF(selectedPo, company); setSelectedPo(null); }}
                  className="py-3 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition">
                  <Printer className="w-4 h-4 text-neutral-700" /><span>Print Document</span>
                </button>
              </div>
              <div className="pt-2 border-t border-neutral-100">
                <button onClick={() => handleDelete(selectedPo)}
                  className="w-full py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95">
                  <Trash2 className="w-4 h-4" /><span>Delete Purchase Order</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingPo && (
        <DocumentPreviewModal
          title={viewingPo.poNo}
          subtitle={viewingPo.customerName}
          generateImageBlob={generateViewingBlob}
          onClose={() => setViewingPo(null)}
          onEdit={() => {
            onEditPo(viewingPo);
            setViewingPo(null);
          }}
          onDownloadPdf={() => downloadPurchaseOrderPDF(viewingPo, company)}
          onPrint={() => printPurchaseOrderPDF(viewingPo, company)}
          onShare={() => openPurchaseOrderShareSheet(viewingPo, company)}
        />
      )}
    </div>
  );
};
