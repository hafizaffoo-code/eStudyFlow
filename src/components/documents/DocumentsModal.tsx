import React, { useState } from 'react';
import { FileText, CheckCircle2, AlertTriangle, XCircle, Plus, Loader2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { ui } from '../common/ui';
import { useAuth } from '../../context/AuthContext';
import { DocumentStatus } from '../../types';

interface DocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentsModal: React.FC<DocumentsModalProps> = ({ isOpen, onClose }) => {
  const { documents, updateDocumentStatus, addDocument } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const cycleStatus = async (docId: string, current: DocumentStatus) => {
    const next: DocumentStatus = 
      current === 'ready' ? 'expiring_soon' : 
      current === 'expiring_soon' ? 'missing' : 'ready';
    setUpdatingId(docId);
    try {
      await updateDocumentStatus(docId, next);
      setError(null);
    } catch (cause) {
      console.error('Could not update document status:', cause);
      setError('Impossible de sauvegarder le statut du document.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddDocument = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    try {
      await addDocument(label, expiryDate || undefined);
      setLabel('');
      setExpiryDate('');
      setShowForm(false);
      setError(null);
    } catch (cause) {
      console.error('Could not add document:', cause);
      setError('Impossible d’ajouter ce document.');
    } finally {
      setSaving(false);
    }
  };

  const readyCount = documents.filter(d => d.status === 'ready').length;

  return (
    <Modal
      onClose={onClose}
      icon={<FileText className="w-5 h-5" />}
      title="Mes documents"
      description={`${readyCount} sur ${documents.length} documents prêts`}
      footer={
        <>
          <span className="mr-auto hidden text-xs text-[#6B7280] sm:inline">Les statuts sont sauvegardés dans ton compte.</span>
          <button type="button" onClick={onClose} className={`${ui.btnSecondary} ${ui.sizeMd}`}>
            Fermer
          </button>
        </>
      }
    >
        <p className="mb-4 text-xs leading-relaxed text-[#6B7280]">
          Suis les statuts et échéances de tes documents. Les fichiers eux-mêmes ne sont pas téléversés ni stockés.
        </p>

        {!showForm ? (
          <button type="button" onClick={() => setShowForm(true)} className={`${ui.btnSoft} ${ui.sizeSm} mb-4`}>
            <Plus className="h-4 w-4" />
            Ajouter un document
          </button>
        ) : (
          <form onSubmit={handleAddDocument} className="mb-4 space-y-3 rounded-xl border border-gray-200 bg-[#F8F9FB] p-4">
            <label className={ui.label}>Nom du document
              <input autoFocus required maxLength={100} value={label} onChange={event => setLabel(event.target.value)} className={`${ui.input} mt-1.5 font-normal`} />
            </label>
            <label className={ui.label}>Date d’expiration (facultative)
              <input type="date" value={expiryDate} onChange={event => setExpiryDate(event.target.value)} className={`${ui.input} mt-1.5 font-normal`} />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowForm(false)} className={`${ui.btnGhost} ${ui.sizeSm}`}>
                Annuler
              </button>
              <button type="submit" disabled={saving || !label.trim()} className={`${ui.btnPrimary} ${ui.sizeSm}`}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        )}
        {error && <p role="alert" className={`mb-3 ${ui.alertError}`}>{error}</p>}

        {/* Documents List */}
        <div className="space-y-2">
          {documents.length === 0 ? (
            <div className={ui.emptyState}>
              <FileText className="mx-auto mb-2 h-6 w-6 text-gray-300" />
              Tu n’as pas encore ajouté de document à suivre.
            </div>
          ) : documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-3.5 text-xs"
              >
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-[#17181C]">{doc.label}</h3>
                  {doc.expiryDate && (
                    <p className="text-xs text-[#6B7280]">Expire le : {doc.expiryDate}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => cycleStatus(doc.id, doc.status)}
                  disabled={updatingId === doc.id}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                    doc.status === 'ready'
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : doc.status === 'expiring_soon'
                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                  title="Changer le statut"
                  aria-label={`Changer le statut de ${doc.label}`}
                >
                  {updatingId === doc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (
                    <>
                      {doc.status === 'ready' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {doc.status === 'expiring_soon' && <AlertTriangle className="w-3.5 h-3.5" />}
                      {doc.status === 'missing' && <XCircle className="w-3.5 h-3.5" />}
                    </>
                  )}
                  <span>
                    {doc.status === 'ready' ? 'Prêt' : doc.status === 'expiring_soon' ? 'Bientôt expiré' : 'Manquant'}
                  </span>
                </button>
              </div>
          ))}
        </div>
    </Modal>
  );
};
