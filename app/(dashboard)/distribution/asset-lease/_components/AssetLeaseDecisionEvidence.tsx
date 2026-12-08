import AssetLeasePhotoInput from "@/components/asset-lease-photo-input"
import { Label } from "@/components/ui/label"

export type LeaseDecisionDetail = { id: string; assetNumber: string; assetName: string }
type Props = { prefix: string; details: LeaseDecisionDetail[]; photos: Record<string, File[]>; errors: Record<string, string>; onChange: (detailId: string, files: File[]) => void; disabled: boolean }

export default function AssetLeaseDecisionEvidence({ prefix, details, photos, errors, onChange, disabled }: Props) {
  return <section className="space-y-3" aria-labelledby={`${prefix}-evidence-title`}><div><h3 id={`${prefix}-evidence-title`} className="font-medium">Required evidence</h3><p className="text-sm text-muted-foreground">Upload 1–10 photos for every asset, maximum 1 MB each.</p></div>{details.map((detail) => <div key={detail.id} className="space-y-2 rounded-lg border p-3" data-invalid={Boolean(errors[detail.id])}><div><p className="font-medium">{detail.assetNumber}</p><p className="text-sm text-muted-foreground">{detail.assetName}</p></div><Label htmlFor={`${prefix}-photos-${detail.id}`}>Photos</Label><AssetLeasePhotoInput id={`${prefix}-photos-${detail.id}`} files={photos[detail.id] ?? []} onChange={(files) => onChange(detail.id, files)} describedBy={`${prefix}-evidence-title ${prefix}-photos-${detail.id}-error`} disabled={disabled} />{errors[detail.id] && <p id={`${prefix}-photos-${detail.id}-error`} className="text-sm text-destructive" role="alert">{errors[detail.id]}</p>}</div>)}</section>
}
