"use client"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { ChevronsUpDown } from "lucide-react"
import { useEffect, useState } from "react"
import { searchAssetCodes } from "../action"

export interface AssetCodeOption {
  id: string
  code: string
  name: string
}

interface AssetCodeCommandSelectProps {
  value: string
  onValueChange: (value: string) => void
  initialAssetCode?: AssetCodeOption | null
  id?: string
  invalid?: boolean
}

export function AssetCodeCommandSelect({
  value,
  onValueChange,
  initialAssetCode,
  id,
  invalid,
}: AssetCodeCommandSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [options, setOptions] = useState<AssetCodeOption[]>([])
  const [selectedOption, setSelectedOption] = useState<AssetCodeOption | null>(
    null
  )
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const trimmedSearch = search.trim()
  const searchMessage = searchError
    ? "Unable to load asset codes"
    : isSearching
      ? "Searching asset codes..."
      : trimmedSearch.length > 0 && trimmedSearch.length < 3
        ? "Type at least 3 characters to search"
        : "No asset code found"
  const selectedCode =
    options.find((option) => option.id === value) ??
    (selectedOption?.id === value ? selectedOption : null) ??
    (initialAssetCode?.id === value ? initialAssetCode : null)

  useEffect(() => {
    if (!open) return

    let ignore = false
    const timeout = window.setTimeout(
      async () => {
        try {
          setIsSearching(true)
          const results = await searchAssetCodes(trimmedSearch)
          if (!ignore) setOptions(results)
        } catch {
          if (!ignore) {
            setOptions([])
            setSearchError(true)
          }
        } finally {
          if (!ignore) setIsSearching(false)
        }
      },
      trimmedSearch.length >= 3 ? 500 : 0
    )

    return () => {
      ignore = true
      window.clearTimeout(timeout)
    }
  }, [open, trimmedSearch])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
            aria-invalid={invalid}
          />
        }
      >
        <span className={cn("truncate", !selectedCode && "text-muted-foreground")}>
          {selectedCode ? selectedCode.name : "Asset Code"}
        </span>
        <ChevronsUpDown className="size-4 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={(value) => {
              setSearch(value)
              setSearchError(false)
            }}
            placeholder="Search asset code..."
          />
          <CommandList>
            <CommandEmpty>{searchMessage}</CommandEmpty>
            <CommandGroup>
              {options.map((code) => {
                const selected = code.id === value
                return (
                  <CommandItem
                    key={code.id}
                    value={`${code.name}`}
                    data-checked={selected}
                    onSelect={() => {
                      onValueChange(code.id)
                      setSelectedOption(code)
                      setOpen(false)
                      setSearch("")
                      setOptions([])
                    }}
                  >
                    <span>{code.name}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
