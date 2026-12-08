import { Box } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export function NoDashboardModules() {
  return (
    <Card>
      <CardContent className="flex min-h-48 flex-col items-center justify-center text-center">
        <Box className="mb-4 size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">No dashboard modules available</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Dashboard sections follow permissions assigned to your current role.
        </p>
      </CardContent>
    </Card>
  )
}
