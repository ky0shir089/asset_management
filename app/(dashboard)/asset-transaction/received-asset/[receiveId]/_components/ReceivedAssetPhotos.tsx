import { PhotoCarousel } from "@/components/photo-carousel"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Images } from "lucide-react"
import type { receivedAssetShow } from "@/data/received-asset"

type ReceivedAsset = Awaited<ReturnType<typeof receivedAssetShow>>

export function ReceivedAssetPhotos({ data }: { data: ReceivedAsset }) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Images className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>Asset Photos ({data.photos.length})</CardTitle>
            <CardDescription>
              Asset photos and inspection documentation.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {data.photos.length > 0 ? (
          <PhotoCarousel photos={data.photos} />
        ) : (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No photos uploaded for this asset.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
