"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type PendingSubmission = {
  form: HTMLFormElement
  submitter: HTMLElement | null
}

export function FormSubmitConfirmation() {
  const [pending, setPending] = useState<PendingSubmission | null>(null)
  const bypass = useRef(new WeakSet<HTMLFormElement>())

  useEffect(() => {
    function confirmSubmission(event: SubmitEvent) {
      const form = event.target
      if (!(form instanceof HTMLFormElement)) return
      if (bypass.current.delete(form) || !event.isTrusted) return
      if (
        form.getAttribute("data-confirm-submit") === "false" ||
        form.getAttribute("method")?.toLowerCase() === "get"
      ) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      setPending({ form, submitter: event.submitter })
    }

    document.addEventListener("submit", confirmSubmission, true)
    return () => document.removeEventListener("submit", confirmSubmission, true)
  }, [])

  function submitForm() {
    if (!pending?.form.isConnected) {
      setPending(null)
      return
    }

    if (!pending.form.reportValidity()) {
      setPending(null)
      return
    }

    setPending(null)
    bypass.current.add(pending.form)
    try {
      if (pending.submitter) {
        pending.form.requestSubmit(pending.submitter)
      } else {
        pending.form.requestSubmit()
      }
    } finally {
      bypass.current.delete(pending.form)
    }
  }

  return (
    <Dialog
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) setPending(null)
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Confirm submission</DialogTitle>
          <DialogDescription>
            Submit this form? Your changes will be sent for processing.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => setPending(null)}
          >
            Cancel
          </Button>
          <Button type="button" className="h-11" onClick={submitForm}>
            Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
