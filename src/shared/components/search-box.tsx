"use client";

import { Search } from "lucide-react";
import { useDebouncedCallback } from "use-debounce";
import { Input } from "@/components/ui/input";

/** a search field that reports once the typing stops */
export default function SearchBox({
  defaultValue,
  placeholder,
  onSearch,
  className = "",
}: {
  defaultValue: string;
  placeholder: string;
  onSearch: (value: string) => void;
  className?: string;
}) {
  const search = useDebouncedCallback((value: string) => onSearch(value.trim()), 400);
  return (
    <div className={`relative ${className}`}>
      <Search
        size={16}
        className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
      />
      <Input
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => search(e.target.value)}
        className="w-full h-11 ps-9 bg-white border-gray-200"
      />
    </div>
  );
}
