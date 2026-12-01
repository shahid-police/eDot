export function LoadingState({ label = "Loading..." }) {
  return <p className="tw:py-8 tw:text-center tw:text-sm tw:text-text-secondary">{label}</p>;
}

export function ErrorState({ message }) {
  return (
    <div className="tw:rounded-md tw:border tw:border-admin-danger/30 tw:bg-admin-danger/5 tw:px-4 tw:py-3 tw:text-sm tw:text-admin-danger">
      {message}
    </div>
  );
}

export function EmptyState({ message = "Nothing here yet." }) {
  return <p className="tw:py-8 tw:text-center tw:text-sm tw:text-text-secondary">{message}</p>;
}
