import { PageLoadingState } from "@/components/ui/loading-indicator";

export default function OrdersLoading() {
  return (
    <PageLoadingState
      title="Loading orders"
      description="Pulling your order history and delivery states."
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
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
          />
        </svg>
      }
    />
  );
}
