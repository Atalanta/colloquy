import { chromium } from "playwright";
import type { Conversation, Message } from "./conversation.ts";
export async function share(
  url: string,
  headed: boolean,
  html: boolean,
  executablePath?: string,
): Promise<Conversation | string> {
  const browser = await chromium.launch({ executablePath, headless: !headed });
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });

    const scroller = page.locator('[data-testid="share-transcript-scroller"]');
    await page.locator("[data-message-bubble]").first().waitFor({
      timeout: 20_000,
    });
    if (html) return await page.content();
    const rows = new Map<string, Message & { y: number }>();
    await scroller.evaluate((el) => el.scrollTop = 0);
    await page.waitForTimeout(150);
    for (let i = 0; i < 500; i++) {
      const { batch, atBottom } = await scroller.evaluate(readWindow);
      for (const r of batch) rows.set(r.key, r);
      if (atBottom) {
        if (!rows.size) throw new Error("Empty transcript");
        return {
          provider: "Grok",
          title: await page.title(),
          url,
          id: await scroller.getAttribute("data-conversation-id") ?? undefined,
          messages: [...rows.values()].sort((a, b) => a.y - b.y),
        };
      }
      await page.waitForTimeout(150);
    }
    throw new Error("Transcript exceeds scroll limit");
  } finally {
    await browser.close();
  }
}

function readWindow(el: Element) {
  const batch = Array.from(
    el.querySelectorAll<HTMLElement>("[data-plane-row]"),
  ).flatMap((row) => {
    const bubble = row.querySelector<HTMLElement>(
      "[data-message-bubble]",
    );
    if (!bubble) return [];
    const saved: Array<() => void> = [];
    function replace(element: Element, text: string) {
      const span = document.createElement("span");
      span.textContent = text;
      element.replaceWith(span);
      saved.push(() => span.replaceWith(element));
    }
    try {
      for (
        const chrome of Array.from(
          bubble.querySelectorAll(
            '[data-no-copy],[data-pdf-exclude],[data-testid="conversation-trace-slot"],[data-testid$="message-actions"]',
          ),
        )
      ) replace(chrome, "");
      for (const math of Array.from(bubble.querySelectorAll(".katex"))) {
        const tex = math.querySelector(
          'annotation[encoding="application/x-tex"]',
        )?.textContent;
        const d = math.closest(".katex-display") ? "$$" : "$";
        if (tex != null) replace(math, d + tex + d);
      }
      for (
        const a of Array.from(
          bubble.querySelectorAll<HTMLAnchorElement>("a[href]"),
        )
      ) {
        if (!a.closest("pre")) {
          replace(
            a,
            "[" + a.innerText + "](" +
              a.href.replaceAll("(", "%28").replaceAll(")", "%29") + ")",
          );
        }
      }
      for (const pre of Array.from(bubble.querySelectorAll("pre"))) {
        const code = (pre.querySelector("code") ?? pre).innerText;
        const mark = (code.match(/`{3,}/g) ?? []).reduce(
          (d, s) => s.length >= d.length ? s + "`" : d,
          "```",
        );
        const original = Array.from(pre.childNodes);
        pre.textContent = mark + "\n" + code +
          (code.endsWith("\n") ? "" : "\n") + mark;
        saved.push(() => pre.replaceChildren(...original));
      }
      const y = Number(
        row.style.transform.match(/translateY\((-?[\d.]+)px\)/)?.[1] ?? 0,
      );
      return [{
        key: row.dataset.planeRow!,
        y,
        speaker: bubble.dataset.testid === "user-message" ? "User" : "Grok",
        body: bubble.innerText.trim(),
        id: bubble.dataset.messageId ?? row.dataset.messageId,
        parent: bubble.dataset.parentId ?? row.dataset.parentId,
        created: bubble.dataset.timestamp ??
          bubble.querySelector("time")?.dateTime,
      }];
    } finally {
      for (const restore of saved.reverse()) restore();
    }
  });
  const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
  el.scrollTop += el.clientHeight * 0.8;
  return { batch, atBottom };
}
