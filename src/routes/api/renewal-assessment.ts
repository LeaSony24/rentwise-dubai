import { createFileRoute } from "@tanstack/react-router";

import { handleRenewalAssessmentRequest } from "@/lib/renewal-proxy";

export const Route = createFileRoute("/api/renewal-assessment")({
  server: {
    handlers: {
      POST: ({ request }) => handleRenewalAssessmentRequest(request),
    },
  },
});
