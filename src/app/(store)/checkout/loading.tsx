import { PageLoadingState } from "@/components/ui/loading-indicator";

export default function CheckoutLoading() {
  return (
    <PageLoadingState
      title="Preparing checkout"
      description="Loading delivery options, payment summary, and secure checkout details."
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
            d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3"
          />
        </svg>
      }
    />
  );
}
