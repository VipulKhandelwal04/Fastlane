/**
 * Onboarding document types — the single source of truth for a document id's
 * display label and icon. Previously this map was copy-pasted across Overview,
 * TrackApplication, OnboardingReview and RecordDetailCompliance (with the labels
 * drifting between "GST certificate" and "GST Certificate"); those all read from
 * here now. Labels are sentence-case so they read naturally inline
 * ("your incorporation document needs re-upload").
 */
export interface DocType {
  id: string;
  label: string;
  icon: string;
}

export const DOC_TYPES: DocType[] = [
  { id: 'gst', label: 'GST certificate', icon: 'description' },
  { id: 'pan', label: 'PAN card', icon: 'badge' },
  { id: 'incorporation', label: 'Incorporation document', icon: 'corporate_fare' },
  { id: 'msme', label: 'MSME certificate', icon: 'workspace_premium' },
];

const byId = (id: string): DocType | undefined => DOC_TYPES.find((d) => d.id === id);

/** Display label for a document id, falling back to the raw id if unknown. */
export const docLabel = (id: string): string => byId(id)?.label ?? id;

/** Display label + icon for a document id (used where the icon is rendered too). */
export const docMeta = (id: string): { name: string; icon: string } => {
  const d = byId(id);
  return { name: d?.label ?? id, icon: d?.icon ?? 'description' };
};
