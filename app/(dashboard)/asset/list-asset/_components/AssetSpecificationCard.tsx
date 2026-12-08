import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { AssetMaintenanceDetail } from "@/data/maintenance"
import { Cpu, FileText } from "lucide-react"
import { EmptyState, InfoItem } from "./AssetDetailShared"

type SpecificationProps = Pick<
  AssetMaintenanceDetail,
  "asset" | "specifications" | "photos"
>

export function AssetSpecificationCard({
  asset,
  specifications,
  photos,
}: SpecificationProps) {
  return (
    <Card aria-labelledby="asset-specification-title">
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Cpu className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>
              <h2 id="asset-specification-title">Spesifikasi Asset</h2>
            </CardTitle>
            <CardDescription>
              Identifikasi fisik dan rincian teknis asset.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 id="physical-id-title" className="mb-2 text-sm font-medium">
            Identifikasi fisik
          </h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            <InfoItem label="Nomor seri" value={asset.serialNumber || "-"} />
            <InfoItem label="Nomor aktiva" value={asset.aktiva || "-"} />
            <InfoItem
              label="QR Code"
              value={
                asset.qrCodePath ? (
                  <a
                    href={asset.qrCodePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    Lihat QR
                  </a>
                ) : (
                  "-"
                )
              }
            />
          </dl>
        </div>

        <section className="border-t pt-4" aria-labelledby="tech-spec-title">
          <h3 id="tech-spec-title" className="mb-2 text-sm font-medium">
            Spesifikasi teknis
          </h3>
          {specifications.length ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              {specifications.map((spec) => (
                <InfoItem
                  key={spec.id}
                  label={spec.name}
                  value={spec.value || "-"}
                />
              ))}
            </dl>
          ) : (
            <EmptyState>
              Belum ada rincian spesifikasi teknis untuk asset ini.
            </EmptyState>
          )}
        </section>

        {photos.length > 0 && (
          <section
            className="border-t pt-4"
            aria-labelledby="asset-photos-title"
          >
            <h3 id="asset-photos-title" className="mb-2 text-sm font-medium">
              Foto asset ({photos.length})
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo) => {
                const isPdf = photo.path.toLowerCase().endsWith(".pdf")
                return (
                  <a
                    key={photo.id}
                    href={photo.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative flex flex-col overflow-hidden rounded-lg border bg-muted/20 transition-colors hover:border-primary/50"
                  >
                    {isPdf ? (
                      <div className="flex aspect-video w-full items-center justify-center bg-muted text-muted-foreground">
                        <FileText className="size-8" aria-hidden="true" />
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo.path}
                        alt={photo.name}
                        className="aspect-video w-full object-cover transition-transform group-hover:scale-105"
                        loading="lazy"
                      />
                    )}
                    <span className="truncate p-2 text-xs font-medium text-muted-foreground">
                      {photo.name}
                    </span>
                  </a>
                )
              })}
            </div>
          </section>
        )}
      </CardContent>
    </Card>
  )
}
