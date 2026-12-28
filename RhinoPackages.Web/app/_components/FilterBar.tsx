import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Switch } from "@headlessui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/solid";
import { AdjustmentsHorizontalIcon, XMarkIcon } from "@heroicons/react/20/solid";
import { Filters } from "@/app/_components/api";
import { DataUpdated } from "./DataUpdated";
import type { DataTimestamp } from "./packageModel";
import { defaultParams, isNarrowed, moreFiltersCount, usePackageContext } from "./PackageContext";
import OwnersControl from "./OwnersControl";
import { statusDefinitions } from "./packageInfo";

/**
 * Desktop filters, above the list. The visitor's own Rhino and system narrow
 * the list most, so they are always on screen; the rest is behind "More filters".
 */
export default function FilterBar({ dataDate }: { dataDate?: DataTimestamp }) {
  const { controls } = usePackageContext();
  const moreCount = moreFiltersCount(controls);
  const [open, setOpen] = useState(moreCount > 0);
  const panelId = useId();

  return (
    <div role="search" className="py-3">
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <SearchBar />
        </div>
        <RhinoSelect className="w-36" />
        <SystemSelect className="w-40" />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={panelId}
          className="pkg-button flex-shrink-0 whitespace-nowrap"
        >
          <AdjustmentsHorizontalIcon className="h-4 w-4 text-gray-500 dark:text-zinc-400" aria-hidden="true" />
          {moreCount > 0 ? `More filters (${moreCount})` : "More filters"}
        </button>
      </div>
      <div id={panelId} hidden={!open} className="mt-3 border-t border-gray-200 pt-3 dark:border-zinc-800">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div className="w-56">
            <OwnersControl />
          </div>
          <TypeSelect className="w-40" />
          <StatusToggles className="flex-row items-center gap-x-6 pb-2" />
          <ResetButton className="ml-auto px-3 py-2" />
        </div>
        <div className="mt-2">
          <SiteNote dataDate={dataDate} />
        </div>
      </div>
      <FilterError />
    </div>
  );
}

/**
 * The phone sheet's controls: everything but the search box, which stays on
 * screen above the list. The sheet's own footer has Reset and "Show N packages".
 */
export function SheetFilters() {
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <RhinoSelect className="w-full" />
      <SystemSelect className="w-full" />
      <OwnersControl />
      <TypeSelect className="w-full" />
      <StatusToggles className="w-full flex-col gap-3" />
      <FilterError />
    </div>
  );
}

function FilterError() {
  const { status } = usePackageContext();
  if (!status.isError) return null;
  return (
    <p role="alert" className="mt-3 text-sm text-red-500 dark:text-red-400">
      {status.message}
    </p>
  );
}

function StatusToggles({ className }: { className: string }) {
  return (
    <div role="group" aria-label="Status" className={`flex ${className}`}>
      <StatusToggle title="Maintained" param="maintained" hint={statusDefinitions.maintained} />
      <StatusToggle title="No Rhino 8+ build" param="deprecated" hint={statusDefinitions.noRhino8} />
      <a
        href="/faq#status"
        className="pkg-quiet-link self-start py-1 text-xs text-gray-500 md:self-center dark:text-zinc-400"
      >
        What do these mean?
      </a>
    </div>
  );
}

/**
 * The footer's data date and Rhino Version Archive link, repeated with the
 * filters. The list scrolls without end, so on the home page the footer is
 * effectively out of reach, and these two would not be reachable at all.
 */
export function SiteNote({ dataDate }: { dataDate?: DataTimestamp }) {
  return (
    <div className="flex flex-col items-start gap-x-6 gap-y-1 text-xs md:flex-row text-gray-500 dark:text-zinc-400">
      {dataDate && (
        <a href="/faq#updates" className="pkg-quiet-link py-1">
          Data updated <DataUpdated {...dataDate} />
        </a>
      )}
      <a
        href="https://rhinoversions.github.io"
        target="_blank"
        rel="noopener noreferrer"
        className="pkg-quiet-link py-1"
      >
        Rhino Version Archive
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

/**
 * Clears every param, search and keyword included. Dimmed rather than removed
 * while nothing narrows the list, so the layout does not jump. `className`
 * carries the size, which differs between the filter bar and the sheet footer.
 */
export function ResetButton({ className }: { className: string }) {
  const { navigate, controls } = usePackageContext();
  const narrowed = isNarrowed(controls);

  return (
    <button
      type="button"
      aria-disabled={!narrowed}
      title={!narrowed ? "No filters active" : "Reset all filters"}
      onClick={(e) => {
        if (!narrowed) {
          e.preventDefault();
          return;
        }
        navigate(defaultParams);
      }}
      className={`flex items-center justify-center rounded-md bg-white text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:focus-visible:ring-brand-400 ${className} ${
        !narrowed
          ? "cursor-not-allowed opacity-50"
          : "hover:bg-gray-50 active:bg-gray-200 dark:hover:bg-zinc-700 dark:active:bg-zinc-600"
      }`}
    >
      Reset filters
    </button>
  );
}

const labelClass = "mb-1 block text-xs font-medium text-gray-500 dark:text-zinc-400";

interface SelectProps {
  className: string;
}

function RhinoSelect({ className }: SelectProps) {
  return (
    <FilterSelect
      label="Your Rhino"
      any="Any version"
      className={className}
      options={[
        [Filters.Rhino9, "Rhino 9 WIP"],
        [Filters.Rhino8, "Rhino 8"],
        [Filters.Rhino7, "Rhino 7"],
        [Filters.Rhino6, "Rhino 6"],
      ]}
    />
  );
}

function SystemSelect({ className }: SelectProps) {
  return (
    <FilterSelect
      label="Your system"
      any="Windows or Mac"
      className={className}
      options={[
        [Filters.Windows, "Windows"],
        [Filters.Mac, "Mac"],
      ]}
    />
  );
}

function TypeSelect({ className }: SelectProps) {
  return (
    <FilterSelect
      label="Plugin type"
      any="Any type"
      className={className}
      options={[
        [Filters.Rhino, "Rhino"],
        [Filters.Grasshopper, "Grasshopper"],
      ]}
    />
  );
}

/** One group of ?filters= bits as a select. */
function FilterSelect({
  label,
  any,
  options,
  className,
}: {
  label: string;
  any: string;
  options: [Filters, string][];
  className: string;
}) {
  const { navigate, controls } = usePackageContext();
  const id = useId();
  const group = options.reduce((bits, [bit]) => bits | bit, 0);
  const value = controls.filters & group;
  // Links shared before this was a select can hold several bits of one group.
  const combined = options.filter(([bit]) => value & bit);

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => navigate({ filters: (controls.filters & ~group) | Number(e.target.value) })}
        className={selectClass}
      >
        <option value={Filters.None}>{any}</option>
        {combined.length > 1 && <option value={value}>{combined.map(([, name]) => name).join(" or ")}</option>}
        {options.map(([bit, name]) => (
          <option key={bit} value={bit}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

const selectClass =
  "w-full rounded-md border-0 bg-white py-2.5 pl-3 pr-8 text-base text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-shadow focus:ring-2 focus:ring-inset focus:ring-brand-500 sm:py-2 sm:text-sm dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-700 dark:focus:ring-brand-500";

function StatusToggle({
  title,
  param,
  hint,
}: {
  title: string;
  param: "maintained" | "deprecated";
  hint: string;
}) {
  const { navigate, controls } = usePackageContext();

  return (
    <Toggle
      title={title}
      hint={hint}
      checked={controls[param]}
      onChange={(checked) => navigate({ [param]: checked })}
    />
  );
}

// The off track's border is what separates it from the page (3:1 or more in
// both themes); the fill alone is too close to the background to see.
function Toggle({
  title,
  checked,
  onChange,
  hint,
}: {
  title: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <Switch.Group as="div" className="flex min-h-[2.75rem] w-full items-center justify-between md:min-h-0 md:w-auto">
      <Switch.Label
        as="label"
        className="flex min-w-0 flex-1 cursor-pointer select-none items-center self-stretch pr-3 text-sm text-gray-900 dark:text-zinc-300"
        title={hint}
      >
        {title}
      </Switch.Label>
      <Switch as={Fragment} checked={checked} onChange={onChange}>
        {({ checked }) => (
          <button
            type="button"
            aria-label={title}
            className={`${
              checked
                ? "border-transparent bg-brand-500 dark:bg-brand-600"
                : "border-gray-500 bg-gray-200 dark:border-zinc-500 dark:bg-zinc-700"
            } relative inline-flex h-5 w-11 flex-shrink-0 cursor-pointer rounded-full border-[0.125rem] transition-colors duration-200 ease-in-out before:absolute before:inset-x-0 before:-inset-y-3 md:before:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950`}
          >
            <span
              aria-hidden="true"
              className={`${
                checked ? "translate-x-6" : "translate-x-0"
              } pointer-events-none absolute inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
            />
          </button>
        )}
      </Switch>
    </Switch.Group>
  );
}

export function SearchBar() {
  const { controls, navigate } = usePackageContext();
  // The desktop filter bar and the phone's sticky bar each mount one, so a fixed
  // id would be on the page twice.
  const inputId = useId();
  const [localSearch, setLocalSearch] = useState(controls.search);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (localSearch !== controls.search) {
        navigate({ search: localSearch });
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [localSearch, controls.search, navigate]);

  useEffect(() => {
    setLocalSearch(controls.search);
  }, [controls.search]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in another input
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)
      ) {
        if (
          inputRef.current &&
          inputRef.current.offsetWidth > 0 &&
          window.getComputedStyle(inputRef.current).display !== "none"
        ) {
          e.preventDefault();
          inputRef.current.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const clearSearch = () => {
    setLocalSearch("");
    navigate({ search: "" });
    inputRef.current?.focus();
  };

  return (
    <div className="group relative flex w-full rounded-md shadow-sm">
      <label htmlFor={inputId} className="sr-only">
        Search packages
      </label>
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <MagnifyingGlassIcon
          className="h-5 w-5 text-gray-400 transition-colors group-focus-within:text-brand-500 dark:group-focus-within:text-brand-400"
          aria-hidden="true"
        />
      </div>
      <input
        id={inputId}
        ref={inputRef}
        type="text"
        role="searchbox"
        spellCheck={false}
        autoComplete="off"
        aria-label="Search packages (Press / to focus)"
        aria-keyshortcuts="/"
        title="Search packages (Press / to focus)"
        placeholder="Search packages..."
        value={localSearch}
        onChange={(e) => setLocalSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (localSearch) {
              e.preventDefault();
              clearSearch();
            } else {
              inputRef.current?.blur();
            }
          }
        }}
        className="w-full rounded-md border-0 bg-white py-2.5 pl-10 pr-14 text-base sm:py-2 sm:text-sm text-gray-900 ring-1 ring-inset ring-gray-300 transition-shadow placeholder:text-gray-500 focus:ring-2 focus:ring-inset focus:ring-brand-500 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400 dark:ring-zinc-700 dark:focus:ring-brand-500"
      />
      {!localSearch && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
          <kbd className="hidden rounded border border-gray-200 px-1.5 font-sans text-[0.65rem] font-medium text-gray-500 group-focus-within:hidden dark:border-zinc-700 dark:text-zinc-400 sm:inline-block">
            /
          </kbd>
        </div>
      )}
      {localSearch && (
        <button
          type="button"
          onClick={clearSearch}
          title="Clear search (Esc)"
          aria-label="Clear search (Esc)"
          aria-keyshortcuts="Escape"
          className="absolute inset-y-1 right-1 flex items-center justify-center rounded-md px-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 dark:focus-visible:ring-brand-400"
        >
          <span className="hidden items-center gap-1 sm:flex">
            <kbd className="rounded border border-gray-200 px-1.5 font-sans text-[0.65rem] font-medium text-gray-500 dark:border-zinc-700 dark:text-zinc-400">
              Esc
            </kbd>
          </span>
          <XMarkIcon className="h-5 w-5 sm:ml-1" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
