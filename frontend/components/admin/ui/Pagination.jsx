import { SecondaryButton } from "./Button";

export default function Pagination({ page, totalPages, onPrevious, onNext }) {
  return (
    <div className="tw:flex tw:items-center tw:gap-3 tw:mt-4">
      <SecondaryButton onClick={onPrevious} disabled={page <= 1}>
        Previous
      </SecondaryButton>
      <span className="tw:text-sm tw:text-text-secondary">
        Page {page} of {totalPages}
      </span>
      <SecondaryButton onClick={onNext} disabled={page >= totalPages}>
        Next
      </SecondaryButton>
    </div>
  );
}
