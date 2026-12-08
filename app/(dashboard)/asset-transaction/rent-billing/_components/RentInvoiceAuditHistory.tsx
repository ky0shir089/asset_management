import type { rentInvoiceDetail } from "@/data/rent-billing"

type Invoice = NonNullable<rentInvoiceDetail>

export function RentInvoiceAuditHistory({
  events,
}: {
  events: Invoice["events"]
}) {
  return (
    <section className="space-y-3" aria-labelledby="invoice-audit-heading">
      <h2 id="invoice-audit-heading" className="text-lg font-semibold">
        Activity history
      </h2>
      {events.length ? (
        <ol className="space-y-2">
          {events.map((event) => (
            <li
              key={event.id}
              className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm"
            >
              <span className="font-medium">
                {event.action.replaceAll("_", " ")} · {event.userName}
              </span>
              <time
                dateTime={event.createdAt.toISOString()}
                className="text-muted-foreground"
              >
                {new Intl.DateTimeFormat("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Jakarta",
                }).format(event.createdAt)}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">No activity recorded.</p>
      )}
    </section>
  )
}
