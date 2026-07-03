import homeFixture from "../../fixtures/home.json";
import { Screen } from "@/sdui/schema";

// Decoupling client from server via a static, versioned JSON contract is the
// SDUI thesis: the client can be built and run against this fixture before
// the BFF exists, and continues to work if the BFF is ever unreachable.
const BFF_URL = process.env.EXPO_PUBLIC_BFF_URL;

export async function fetchHomeScreen(variant?: string): Promise<Screen> {
  if (BFF_URL) {
    const url = new URL("/api/screen/home", BFF_URL);
    if (variant) url.searchParams.set("variant", variant);

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`BFF responded ${response.status}`);
    }
    return Screen.parse(await response.json());
  }

  return Screen.parse(homeFixture);
}
