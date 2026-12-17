import React, { useState, useRef, useEffect } from 'react';
import { CompanyDetails } from '../../types';
import { exportFullBackup, importFullBackup, saveCompanyDetails } from '../../db/db';
import {
  Building2,
  Save,
  Download,
  Upload,
  Check,
  Landmark,
  Hash,
  ChevronDown,
  ChevronUp,
  Database,
} from 'lucide-react';

interface SettingsViewProps {
  company: CompanyDetails;
  onCompanyUpdated: (details: CompanyDetails) => void;
  onDataRestored: () => void;
}

type SectionKey = 'company' | 'numbering' | 'bank' | 'backup';

export const SettingsView: React.FC<SettingsViewProps> = ({
  company: initialCompany,
  onCompanyUpdated,
  onDataRestored,
}) => {
  const [formData, setFormData] = useState<CompanyDetails>(initialCompany);
  const [openSection, setOpenSection] = useState<SectionKey | null>('company');
  const [hasChanges, setHasChanges] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormData(initialCompany);
    setHasChanges(false);
  }, [initialCompany]);

  const updateField = <K extends keyof CompanyDetails>(key: K, value: CompanyDetails[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
    if (saveSuccess) setSaveSuccess(false);
  };

  const toggleSection = (key: SectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCompanyDetails(formData);
    onCompanyUpdated(formData);
    setHasChanges(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleExportBackup = async () => {
    try {
      const backup = await exportFullBackup();
      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      a.download = `Apex_Quotation_Backup_${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg('Backup downloaded successfully.');
      setTimeout(() => setBackupMsg(null), 3000);
    } catch (err) {
      console.error('Backup failed:', err);
      alert('Failed to generate backup.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Restoring will replace all existing quotations, customers, and settings with the file data. Proceed?')) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const success = await importFullBackup(json);
      if (success) {
        setBackupMsg('Database restored successfully.');
        setTimeout(() => setBackupMsg(null), 3000);
        onDataRestored();
      } else {
        alert('Invalid backup file format.');
      }
    } catch (err) {
      console.error('Restore error:', err);
      alert('Failed to read backup file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const inputClass =
    'w-full text-sm px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 placeholder-neutral-400 focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 outline-none transition';
  const labelClass = 'block text-xs font-semibold text-neutral-600 mb-1';

  return (
    <form onSubmit={handleSave} className="space-y-3 pb-24 pt-2">
      {/* Status Toast */}
      {(saveSuccess || backupMsg) && (
        <div className="bg-neutral-100 border border-neutral-300 text-neutral-900 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-neutral-900 shrink-0" />
          <span>{backupMsg || 'Settings saved successfully.'}</span>
        </div>
      )}

      {/* 1. Company Details */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('company')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-neutral-900">Company Profile</div>
              <div className="text-xs text-neutral-500 truncate">
                {formData.name || 'Set company name & letterhead'}
              </div>
            </div>
          </div>
          {openSection === 'company' ? (
            <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
          )}
        </button>

        {openSection === 'company' && (
          <div className="px-4 pb-4 pt-2 border-t border-neutral-100 space-y-3">
            <div>
              <label className={labelClass}>Company Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                className={`${inputClass} font-semibold`}
              />
            </div>

            <div>
              <label className={labelClass}>Address *</label>
              <input
                type="text"
                required
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Phone Numbers *</label>
                <input
                  type="text"
                  required
                  value={formData.phones}
                  onChange={(e) => updateField('phones', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>GSTN Number *</label>
                <input
                  type="text"
                  required
                  value={formData.gstn}
                  onChange={(e) => updateField('gstn', e.target.value.toUpperCase())}
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelClass}>Signatory Name *</label>
                <input
                  type="text"
                  required
                  value={formData.signatoryName}
                  onChange={(e) => updateField('signatoryName', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer text-xs font-medium text-neutral-700 select-none">
              <input
                type="checkbox"
                checked={formData.showStamp}
                onChange={(e) => updateField('showStamp', e.target.checked)}
                className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900 accent-neutral-900"
              />
              <span>Show official stamp & seal on PDFs</span>
            </label>
          </div>
        )}
      </div>

      {/* 2. Document Numbering */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('numbering')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0">
              <Hash className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-neutral-900">Document Numbering</div>
              <div className="text-xs text-neutral-500 truncate">
                {formData.quotePrefix}{formData.nextQuoteNumber} • {formData.poPrefix || 'PO-'}{formData.nextPoNumber || 101} • {formData.piPrefix || 'PI-'}{formData.nextPiNumber || 101}
              </div>
            </div>
          </div>
          {openSection === 'numbering' ? (
            <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
          )}
        </button>

        {openSection === 'numbering' && (
          <div className="px-4 pb-4 pt-2 border-t border-neutral-100 space-y-3">
            {/* Quotation */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Quotation Prefix</label>
                <input
                  type="text"
                  value={formData.quotePrefix}
                  onChange={(e) => updateField('quotePrefix', e.target.value)}
                  placeholder="Q-"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Next Quote No.</label>
                <input
                  type="number"
                  value={formData.nextQuoteNumber}
                  onChange={(e) => updateField('nextQuoteNumber', parseInt(e.target.value) || 101)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Purchase Order */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>PO Prefix</label>
                <input
                  type="text"
                  value={formData.poPrefix || 'PO-'}
                  onChange={(e) => updateField('poPrefix', e.target.value)}
                  placeholder="PO-"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Next PO No.</label>
                <input
                  type="number"
                  value={formData.nextPoNumber || 101}
                  onChange={(e) => updateField('nextPoNumber', parseInt(e.target.value) || 101)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Proforma Invoice */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Proforma Prefix</label>
                <input
                  type="text"
                  value={formData.piPrefix || 'PI-'}
                  onChange={(e) => updateField('piPrefix', e.target.value)}
                  placeholder="PI-"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Next PI No.</label>
                <input
                  type="number"
                  value={formData.nextPiNumber || 101}
                  onChange={(e) => updateField('nextPiNumber', parseInt(e.target.value) || 101)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Bank Details */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('bank')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-neutral-900">Bank Details</div>
              <div className="text-xs text-neutral-500 truncate">
                {formData.bankName ? `${formData.bankName}${formData.ifscCode ? ` • ${formData.ifscCode}` : ''}` : 'Shown on Proforma Invoice PDF'}
              </div>
            </div>
          </div>
          {openSection === 'bank' ? (
            <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
          )}
        </button>

        {openSection === 'bank' && (
          <div className="px-4 pb-4 pt-2 border-t border-neutral-100 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Bank Name</label>
                <input
                  type="text"
                  value={formData.bankName || ''}
                  onChange={(e) => updateField('bankName', e.target.value)}
                  placeholder="e.g. ICICI Bank"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Account Number</label>
                <input
                  type="text"
                  value={formData.accountNo || ''}
                  onChange={(e) => updateField('accountNo', e.target.value)}
                  placeholder="e.g. 636305000164"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>IFSC Code</label>
                <input
                  type="text"
                  value={formData.ifscCode || ''}
                  onChange={(e) => updateField('ifscCode', e.target.value.toUpperCase())}
                  placeholder="e.g. ICIC0006363"
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelClass}>Branch Name</label>
                <input
                  type="text"
                  value={formData.branchName || ''}
                  onChange={(e) => updateField('branchName', e.target.value)}
                  placeholder="e.g. Sangli Main Branch"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Backup & Restore */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('backup')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-neutral-900">Backup & Restore</div>
              <div className="text-xs text-neutral-500">Export or restore offline app data</div>
            </div>
          </div>
          {openSection === 'backup' ? (
            <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
          )}
        </button>

        {openSection === 'backup' && (
          <div className="px-4 pb-4 pt-2 border-t border-neutral-100 space-y-3">
            <p className="text-xs text-neutral-500">
              Save a copy of your quotations, customers, and settings, or restore from a previous backup file.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="py-2.5 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition"
              >
                <Download className="w-4 h-4 text-neutral-700" />
                <span>Export Data</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 px-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition"
              >
                <Upload className="w-4 h-4 text-neutral-700" />
                <span>Restore Data</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </div>
          </div>
        )}
      </div>

      {/* Unified Save Button */}
      <button
        type="submit"
        className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition ${
          saveSuccess
            ? 'bg-neutral-900 text-white'
            : hasChanges
              ? 'bg-neutral-900 hover:bg-neutral-800 text-white'
              : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
        }`}
      >
        {saveSuccess ? (
          <>
            <Check className="w-4 h-4" />
            <span>Saved</span>
          </>
        ) : (
          <>
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </>
        )}
      </button>
    </form>
  );
};
