import { PageLoadingState } from "@/components/ui/loading-indicator";

export default function TrackOrderLoading() {
  return (
    <PageLoadingState
      title="Searching for your order"
      description="Verifying the order number and customer contact details."
      icon={
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-6 w-6"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.75 3v11.25A2.25 2.25 0 006 16.5h3.75m0 0l-1.5-1.5m1.5 1.5l-1.5 1.5M13.5 7.5h3m-3 3h4.5"
          />
        </svg>
      }
    />
  );
}
