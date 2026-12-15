import { successResponse } from "@/lib/api/responses"
import { listGlobeSignatures } from "@/lib/domains/messages/service"

export async function GET() {
  try {
    return successResponse(await listGlobeSignatures())
  } catch (error) {
    // The globe is decorative; an empty globe beats a 500 on the homepage.
    console.error("Failed to load globe signatures:", error)
    return successResponse([])
  }
}
