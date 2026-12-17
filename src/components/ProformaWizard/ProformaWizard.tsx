import React, { useState, useEffect } from 'react';
import { Customer, CompanyDetails, ProformaInvoice, QuotationItem } from '../../types';
import { Step1Customer } from '../QuotationWizard/Step1Customer';
import { Step3LineItems } from '../QuotationWizard/Step3LineItems';
import { db, getNextSuggestedPiNo, incrementPiCounter, syncCustomerToBook } from '../../db/db';
import { downloadProformaInvoicePDF } from '../../services/proformaInvoicePdfGenerator';
import { downloadProformaInvoiceJPG, generateProformaInvoiceImageBlob } from '../../services/imageGenerator';
import { openProformaInvoiceShareSheet } from '../../services/shareService';
import { formatCurrency, numberToWordsIndian } from '../../utils/formatters';
import {
  ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, AlertTriangle,
  Hash, Calendar, FileCode, Clock, FileDown, Eye, Share2, FileCheck, Landmark, Check,
  Percent, Truck, Tag
} from 'lucide-react';

interface ProformaWizardProps {
  initialPi?: ProformaInvoice | null;
  company: CompanyDetails;
  savedCustomers: Customer[];
  onFinish: () => void;
}

export const ProformaWizard: React.FC<ProformaWizardProps> = ({
  initialPi,
  company,
  savedCustomers,
  onFinish,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;
  const [stepError, setStepError] = useState<string | null>(null);

  const [piId, setPiId] = useState<number | undefined>(initialPi?.id);
  const [customerName, setCustomerName] = useState(initialPi?.customerName || '');
  const [customerAddress, setCustomerAddress] = useState(initialPi?.customerAddress || '');
  const [piNo, setPiNo] = useState(initialPi?.piNo || '');
  const [piDate, setPiDate] = useState(initialPi?.piDate || new Date().toISOString().split('T')[0]);
  const [refNo, setRefNo] = useState(initialPi?.refNo || '');
  const [refDate, setRefDate] = useState(initialPi?.refDate || '');
  const [items, setItems] = useState<QuotationItem[]>(
    initialPi?.items || [{ id: 'item-1', srNo: 1, description: '', quantity: 1, unitRate: 0, amount: 0 }]
  );
  const [gstRate, setGstRate] = useState(initialPi?.gstRate ?? 18);

  // Financial adjustments as per official physical Proforma Invoice template
  const [packagingFreightAmount, setPackagingFreightAmount] = useState<number>(
    initialPi?.packagingFreightAmount ?? 0
  );
  const [discountPercent, setDiscountPercent] = useState<number>(
    initialPi?.discountPercent ?? 0
  );

  useEffect(() => {
    if (!initialPi && !piNo) {
      getNextSuggestedPiNo().then(setPiNo);
    }
  }, [initialPi]);

  // Financial Formulas:
  // 1. Line Items Total (Basic)
  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  // 2. Discount Amount calculated against items total based on user's percentage
  const discountAmount = Math.round((subtotal * (discountPercent || 0)) / 100);
  // 3. Balance Sub Total = Basic + Packaging/Freight - Discount
  const balanceSubTotal = Math.max(0, subtotal + (packagingFreightAmount || 0) - discountAmount);
  // 4. GST calculated on Balance Sub Total
  const gstAmount = Math.round((balanceSubTotal * (gstRate || 0)) / 100);
  // 5. Grand Total = Balance Sub Total + GST
  const grandTotal = balanceSubTotal + gstAmount;

  const currentPi: ProformaInvoice = {
    id: piId,
    piNo, piDate,
    refNo, refDate,
    poNo: refNo, poDate: refDate,
    customerName, customerAddress,
    items, gstRate, subtotal,
    packagingFreightAmount,
    discountPercent,
    discountAmount,
    balanceSubTotal,
    gstAmount,
    grandTotal,
    status: initialPi?.status || 'Draft',
    createdAt: initialPi?.createdAt || Date.now(),
    updatedAt: Date.now(),
  };

  const handleSave = async (): Promise<void> => {
    await syncCustomerToBook(customerName, customerAddress);
    if (piId) {
      await db.proformaInvoices.put({ ...currentPi, id: piId, updatedAt: Date.now() });
    } else {
      const newId = await db.proformaInvoices.add({ ...currentPi, createdAt: Date.now(), updatedAt: Date.now() });
      setPiId(Number(newId));
      await incrementPiCounter();
    }
  };

  const validateStep = (step: number): { valid: boolean; error?: string } => {
    if (step === 1) {
      if (!customerName.trim()) return { valid: false, error: 'Please enter Customer / Company Name.' };
      if (!customerAddress.trim()) return { valid: false, error: 'Please enter Customer Address.' };
    }
    if (step === 2) {
      if (!piNo.trim()) return { valid: false, error: 'Please enter Proforma Invoice Number.' };
    }
    if (step === 3) {
      if (!items.some(it => it.description.trim().length > 0))
        return { valid: false, error: 'Please add at least one line item.' };
      const missing = items.filter(it => it.description.trim() && (!it.unitRate || it.unitRate <= 0));
      if (missing.length > 0)
        return { valid: false, error: `Enter Unit Rate for item #${missing[0].srNo}.` };
    }
    return { valid: true };
  };

  const handleNext = async () => {
    const check = validateStep(currentStep);
    if (!check.valid) { setStepError(check.error || 'Please complete required fields.'); return; }
    setStepError(null);
    if (currentStep === 1) await syncCustomerToBook(customerName, customerAddress);
    if (currentStep === 4) await handleSave();
    setCurrentStep(prev => Math.min(prev + 1, totalSteps));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    setStepError(null);
    setCurrentStep(prev => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJump = async (step: number) => {
    if (step > currentStep) {
      for (let i = 1; i < step; i++) {
        const check = validateStep(i);
        if (!check.valid) { setStepError(check.error || `Please complete Step ${i} first.`); return; }
      }
      if (step === 5) await handleSave();
    }
    setStepError(null);
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    if (confirm('Reset Proforma Invoice form?')) {
      setPiId(undefined); setCustomerName(''); setCustomerAddress('');
      getNextSuggestedPiNo().then(setPiNo);
      setPiDate(new Date().toISOString().split('T')[0]);
      setRefNo(''); setRefDate('');
      setItems([{ id: 'item-1', srNo: 1, description: '', quantity: 1, unitRate: 0, amount: 0 }]);
      setCurrentStep(1); setStepError(null);
    }
  };

  const stepLabel = ['Customer', 'PI Info', 'Line Items', 'Financials & Tax', 'Generate & Share'][currentStep - 1];

  return (
    <div className="pb-28 pt-2">
      {/* Progress Bar */}
      <div className="bg-white rounded-2xl p-3 border border-neutral-200 mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-neutral-900">Step {currentStep} of {totalSteps}</span>
            <span className="text-xs text-neutral-500 font-medium">• {stepLabel}</span>
          </div>
          <button onClick={handleReset} className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900 flex items-center gap-1 active:scale-95">
            <RotateCcw className="w-3 h-3" /><span>Reset</span>
          </button>
        </div>
        <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden flex gap-1 p-0.5">
          {[1,2,3,4,5].map(step => (
            <button key={step} onClick={() => handleJump(step)}
              className={`flex-1 h-full rounded-full transition-all duration-300 ${step <= currentStep ? 'bg-neutral-900' : 'bg-neutral-200 hover:bg-neutral-300'}`}
            />
          ))}
        </div>
      </div>

      {stepError && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-900 p-3.5 rounded-2xl text-xs font-semibold flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1"><p className="font-bold">Warning</p><p className="mt-0.5">{stepError}</p></div>
          <button onClick={() => setStepError(null)} className="text-red-700 font-bold px-1.5">✕</button>
        </div>
      )}

      {currentStep === 1 && (
        <Step1Customer
          customerName={customerName} customerAddress={customerAddress}
          onUpdate={({ customerName, customerAddress }) => {
            setCustomerName(customerName); setCustomerAddress(customerAddress);
            if (stepError) setStepError(null);
          }}
          savedCustomers={savedCustomers}
        />
      )}

      {currentStep === 2 && (
        <div className="space-y-4">
          <div className="flex items-center space-x-2.5 bg-white border border-neutral-200 rounded-2xl p-3.5">
            <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">2</div>
            <div>
              <h3 className="font-bold text-neutral-900 text-sm">Proforma Invoice Info</h3>
              <p className="text-xs text-neutral-500">PI number, dates, and PO info</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-neutral-200 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5 text-neutral-500" /> PI Number <span className="text-red-500">*</span>
                </label>
                <input type="text" value={piNo} onChange={e => { setPiNo(e.target.value); if (stepError) setStepError(null); }}
                  placeholder="e.g. PI-101"
                  className="w-full text-base font-bold px-3.5 py-2.5 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none" />
                <span className="text-[11px] text-neutral-400 mt-1 block">Auto-incremented</span>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-neutral-500" /> PI Date <span className="text-red-500">*</span>
                </label>
                <input type="date" value={piDate} onChange={e => setPiDate(e.target.value)}
                  className="w-full text-sm font-semibold px-3.5 py-2.5 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none" />
              </div>
            </div>
            <div className="border-t border-neutral-100 pt-3"></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
                  <FileCode className="w-3.5 h-3.5 text-neutral-500" /> PO No.
                </label>
                <input type="text" value={refNo} onChange={e => setRefNo(e.target.value)}
                  placeholder="e.g. PO-101"
                  className="w-full text-sm font-medium px-3.5 py-2.5 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-neutral-500" /> PO Date
                </label>
                <input type="date" value={refDate} onChange={e => setRefDate(e.target.value)}
                  className="w-full text-sm font-medium px-3.5 py-2.5 rounded-xl border border-neutral-300 text-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 bg-white outline-none" />
              </div>
            </div>
          </div>

          {/* Bank Details Preview */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-3.5">
            <div className="flex items-center gap-2 mb-2">
              <Landmark className="w-4 h-4 text-neutral-600" />
              <span className="text-xs font-bold text-neutral-900">Company Bank Details (Included in Proforma)</span>
            </div>
            <div className="text-xs text-neutral-700 space-y-1">
              <div><span className="font-semibold">Bank:</span> {company.bankName || 'State Bank of India'}</div>
              <div><span className="font-semibold">Account No:</span> {company.accountNo || '-'}</div>
              <div><span className="font-semibold">IFSC:</span> {company.ifscCode || '-'}</div>
              <div><span className="font-semibold">Branch:</span> {company.branchName || '-'}</div>
            </div>
            <p className="text-[10px] text-neutral-500 mt-2">These details are shown in the official document & PDF. Update anytime in the Settings tab.</p>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <Step3LineItems items={items} onUpdateItems={newItems => { setItems(newItems); if (stepError) setStepError(null); }} />
      )}

      {currentStep === 4 && (
        <div className="space-y-4">
          {/* Banner */}
          <div className="flex items-center space-x-2.5 bg-white border border-neutral-200 rounded-2xl p-3.5">
            <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">
              4
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 text-sm">Financial Adjustments & Tax</h3>
              <p className="text-xs text-neutral-500">Packaging, Discount %, Balance Sub Total & GST</p>
            </div>
          </div>

          {/* Simple Clean White Financial Breakdown Card */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 space-y-4">
            {/* Row 1: Line Items Total */}
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 block">
                  1. Line Items Total (Basic)
                </span>
                <span className="text-[11px] text-neutral-400">Sum of all products added</span>
              </div>
              <span className="text-base font-bold text-neutral-900">
                ₹{formatCurrency(subtotal)}
              </span>
            </div>

            {/* Row 2: Add Packaging, Forwarding, Freight */}
            <div className="space-y-1.5 border-b border-neutral-100 pb-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-700 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-neutral-500" />
                  <span>2. Add : Packaging, Forwarding, Freight (₹)</span>
                </label>
                <span className="text-sm font-bold text-neutral-900">
                  + ₹{formatCurrency(packagingFreightAmount)}
                </span>
              </div>
              <input
                type="number"
                min="0"
                step="50"
                value={packagingFreightAmount || ''}
                onChange={(e) => setPackagingFreightAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                placeholder="e.g. 500"
                className="w-full text-sm font-semibold px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 outline-none transition"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[0, 250, 500, 1000, 1500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setPackagingFreightAmount(amt)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold border transition ${
                      packagingFreightAmount === amt
                        ? 'bg-neutral-900 border-neutral-900 text-white'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 3: Less Deductions / Discount in % */}
            <div className="space-y-1.5 border-b border-neutral-100 pb-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-neutral-500" />
                  <span>3. Less : Deductions / Discount (%)</span>
                </label>
                <div className="text-right">
                  <span className="text-sm font-bold text-neutral-900">
                    - ₹{formatCurrency(discountAmount)}
                  </span>
                  <span className="text-[10px] text-neutral-400 block font-medium">
                    ({discountPercent}% of ₹{formatCurrency(subtotal)})
                  </span>
                </div>
              </div>
              <div className="relative w-full">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={discountPercent || ''}
                  onChange={(e) => setDiscountPercent(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                  placeholder="Enter discount % (e.g. 5)"
                  className="w-full text-sm font-semibold px-3.5 py-2.5 pr-8 rounded-xl bg-white border border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 outline-none transition"
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-bold text-neutral-400">%</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[0, 2, 5, 7.5, 10, 15].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercent(pct)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold border transition ${
                      discountPercent === pct
                        ? 'bg-neutral-900 border-neutral-900 text-white'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Row 4: Balance Sub. Total */}
            <div className="flex items-center justify-between bg-neutral-50 px-3.5 py-3 rounded-xl border border-neutral-200">
              <div>
                <span className="text-xs font-bold text-neutral-800 block">
                  4. Balance Sub. Total
                </span>
                <span className="text-[10px] text-neutral-500">
                  Basic + Pkg/Freight - Discount
                </span>
              </div>
              <span className="text-base font-bold text-neutral-900 tracking-tight">
                ₹{formatCurrency(balanceSubTotal)}
              </span>
            </div>

            {/* Row 5: GST Selection & Amount */}
            <div className="space-y-2 border-b border-neutral-100 pb-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-700 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-neutral-500" />
                  <span>5. Add : GST Tax ({gstRate}%)</span>
                </span>
                <span className="text-sm font-bold text-neutral-900">
                  + ₹{formatCurrency(gstAmount)}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[0, 5, 12, 18, 28].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setGstRate(rate)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition ${
                      gstRate === rate
                        ? 'bg-neutral-900 border-neutral-900 text-white'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
            </div>

            {/* Row 6: GRAND TOTAL */}
            <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 flex items-baseline justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 block">
                  6. GRAND TOTAL
                </span>
                <span className="text-[11px] text-neutral-500 italic line-clamp-2 max-w-[210px] mt-0.5">
                  {numberToWordsIndian(grandTotal)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-neutral-900 tracking-tight">
                  ₹{formatCurrency(grandTotal)}
                </span>
                <span className="block text-[10px] text-neutral-500 font-medium mt-0.5">
                  Inclusive of GST
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {currentStep === 5 && (
        <PiStep5Generate pi={currentPi} company={company} onSave={handleSave} onFinish={onFinish} />
      )}

      {/* Nav Buttons */}
      <div className="mt-6 flex items-center justify-between gap-3 pt-2">
        {currentStep > 1 && (
          <button onClick={handlePrev}
            className="flex-1 py-3.5 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-800 font-semibold text-xs rounded-2xl flex items-center justify-center gap-1.5 active:scale-95 transition">
            <ArrowLeft className="w-4 h-4" /><span>Previous Step</span>
          </button>
        )}
        {currentStep < totalSteps ? (
          <button onClick={handleNext}
            className="flex-1 py-3.5 font-semibold text-xs rounded-2xl flex items-center justify-center gap-1.5 active:scale-95 transition bg-neutral-900 hover:bg-neutral-800 text-white">
            <span>Next Step ({currentStep + 1}/{totalSteps})</span><ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={async () => { await handleSave(); onFinish(); }}
            className="flex-1 py-3.5 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs rounded-2xl flex items-center justify-center gap-1.5 active:scale-95 transition">
            <CheckCircle2 className="w-4 h-4" /><span>Save & Finish</span>
          </button>
        )}
      </div>
    </div>
  );
};

// Step 5 component for PI with crisp visual document preview
interface PiStep5Props {
  pi: ProformaInvoice;
  company: CompanyDetails;
  onSave: () => Promise<void>;
  onFinish?: () => void;
}

const PiStep5Generate: React.FC<PiStep5Props> = ({ pi, company, onSave }) => {
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auto-save upon arriving at Step 5
  useEffect(() => {
    onSave().then(() => setIsSaved(true)).catch(console.error);
  }, []);

  // Generate crisp visual image preview
  useEffect(() => {
    let active = true;
    let urlToRevoke: string | null = null;

    generateProformaInvoiceImageBlob(pi, company, 'image/jpeg')
      .then((blob) => {
        if (!active) return;
        const url = URL.createObjectURL(blob);
        urlToRevoke = url;
        setPreviewImageUrl(url);
      })
      .catch((err) => {
        console.error('Failed to generate PI preview:', err);
      });

    return () => {
      active = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [pi, company]);

  const handleDownloadPhotoAndPDF = async () => {
    try {
      await onSave();
      setIsSaved(true);

      downloadProformaInvoicePDF(pi, company);
      await downloadProformaInvoiceJPG(pi, company);

      setToastMessage('📸 Photo & 📄 PDF downloaded & saved to Proforma Invoices!');
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      console.error('Error downloading PI:', err);
      downloadProformaInvoicePDF(pi, company);
      setToastMessage('📄 PDF downloaded & saved to Proforma Invoices!');
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const handleShare = async () => {
    try {
      await onSave();
      setIsSaved(true);
      await openProformaInvoiceShareSheet(pi, company);
    } catch (err) {
      console.error('Share PI error:', err);
    }
  };

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="flex items-center justify-between bg-white border border-neutral-200 rounded-2xl p-3.5">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">5</div>
          <div>
            <h3 className="font-bold text-neutral-900 text-sm">Download & Share Proforma Invoice</h3>
            <p className="text-xs text-neutral-500">Auto-saved to Proforma Invoices • Includes Bank Details</p>
          </div>
        </div>
        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border flex items-center gap-1 ${isSaved ? 'bg-neutral-100 text-neutral-800 border-neutral-200' : 'bg-neutral-50 text-neutral-600 border-neutral-200'}`}>
          <FileCheck className="w-3.5 h-3.5" /><span>{isSaved ? 'Auto-Saved' : 'Saving...'}</span>
        </span>
      </div>

      {/* Success Toast */}
      {toastMessage && (
        <div className="bg-neutral-100 border border-neutral-300 text-neutral-900 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-neutral-900 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Clean 2-Button Action Row: Share & Download */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleShare}
          className="py-3.5 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-2xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Share2 className="w-4 h-4 sm:w-5 sm:h-5 text-neutral-700 shrink-0" />
          <span>Share Proforma</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadPhotoAndPDF}
          className="py-3.5 px-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <FileDown className="w-4 h-4 sm:w-5 sm:h-5 text-neutral-300 shrink-0" />
          <span>Download PDF</span>
        </button>
      </div>

      {/* Preview Section Header */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 px-1 pt-1">
        <Eye className="w-4 h-4 text-neutral-500" />
        <span>Proforma Invoice Preview</span>
      </div>

      {/* Visual Document Preview */}
      {previewImageUrl ? (
        <div className="bg-white rounded-2xl border border-neutral-300 overflow-hidden p-1 sm:p-2">
          <img
            src={previewImageUrl}
            alt="Proforma Invoice Preview"
            className="w-full h-auto rounded-xl object-contain"
          />
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-12 text-center text-neutral-400 border border-neutral-200">
          <div className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-semibold text-neutral-600">Generating crisp proforma invoice preview...</p>
        </div>
      )}
    </div>
  );
};
