/**
 * Object Name : sendLink.ts
 * Description : Hands a text or a link to the friend
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * The system share window where there is one, the clipboard otherwise.
 */
export type ShareOutcome = "shared" | "unsupported" | "failed" | "cancelled";

export function isUserCancellation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { name?: unknown; message?: unknown };
  return (
    value.name === "AbortError" ||
    (typeof value.message === "string" && /cancel|abort/i.test(value.message))
  );
}

export async function shareText(text: string, url?: string): Promise<ShareOutcome> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return "unsupported";
  }
  try {
    await navigator.share({ text, url });
    return "shared";
  } catch (error) {
    return isUserCancellation(error) ? "cancelled" : "failed";
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** For a single button: share, or copy when sharing is not possible here. */
export async function sendLink(
  text: string,
  url: string,
): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  const outcome = await shareText(text, url);
  if (outcome === "shared" || outcome === "cancelled") return outcome;
  return (await copyText(`${text}\n${url}`)) ? "copied" : "failed";
}
